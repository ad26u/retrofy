// Aero: a glossy aqua portable CD player (body modelled in Sculta) with a pearl lid, a round window
// and earphones plugged in. The lid lifts, the old disc floats off, the new one glides in, settles onto
// the spindle with a small wobble, the lid clicks shut and the disc spins up under the window.
import { THREE, RoundedBoxGeometry, canvasTex, mesh, liveTex, spring, eio, eout, lerp, lerp3, once, finishes, parseGLB, part, coverTexture, titleOf, artistOf, plan, within, leave, arrive, pushButton } from './kit.mjs';
import { CDPLAYER_GLB } from './models.mjs';

export async function build() {
  const M = finishes();
  const model = await parseGLB(CDPLAYER_GLB);
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const aqua = new THREE.MeshPhysicalMaterial({ color: 0x1fa3ee, roughness: .1, clearcoat: 1, clearcoatRoughness: .03, sheen: .4, sheenColor: new THREE.Color(0xc8f4ff) });
  const pearl = new THREE.MeshPhysicalMaterial({ color: 0xd2efff, roughness: .22, clearcoat: 1, clearcoatRoughness: .05, iridescence: .35, iridescenceIOR: 1.3 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xeaf8ff, roughness: .02, transmission: .96, thickness: .5, ior: 1.45, clearcoat: 1 });
  const cord = new THREE.MeshPhysicalMaterial({ color: 0xf7f7f8, roughness: .3, clearcoat: .6 });
  body.add(part(model, 'body', aqua), part(model, 'spindle', M.chrome), part(model, 'jack', M.chrome), part(model, 'cable', cord), part(model, 'buds', cord));
  const TOP = 2.9, WZ = -.6;          // top of the body; the disc sits over the well at z = -0.6
  // five keys along the front edge you can press in focus mode: back, play/pause, stop, next, open
  const legend = ['⏮', '▶❚❚', '■', '⏭', '⏏'], acts = ['prev', 'toggle', 'pause', 'next', 'lid'], names = ['Previous song', 'Play / pause', 'Stop', 'Next song', 'Open the lid'];
  const keys = legend.map((sym, i) => {
    const k = mesh(new RoundedBoxGeometry(2.2, .9, .8, 3, .3), M.satin); k.position.set(-6 + i * 3, 1.7, 13.58); body.add(k);
    const tex = canvasTex(128, 64, g => { g.clearRect(0, 0, 128, 64); g.fillStyle = '#4a6a80'; g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.fillText(sym, 64, 44); });
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(1.8, .9), new THREE.MeshBasicMaterial({ map: tex, transparent: true })); lab.position.z = .41; k.add(lab);
    return k;
  });
  const controls = keys.map((k, i) => pushButton(k, acts[i], names[i], { dir: [0, 0, -1], depth: .3 }));
  // two discs (iridescent, the cover printed on the label ring), so the old one can leave while the new one comes
  const ann = new THREE.Shape(); ann.absarc(0, 0, 12, 0, Math.PI * 2); const hole = new THREE.Path(); hole.absarc(0, 0, .78, 0, Math.PI * 2, true); ann.holes.push(hole);
  const cdGeo = new THREE.ExtrudeGeometry(ann, { depth: .12, bevelEnabled: false, curveSegments: 96 }); cdGeo.rotateX(-Math.PI / 2); cdGeo.translate(0, -.06, 0);
  const cdMat = new THREE.MeshPhysicalMaterial({ color: 0xc9d3dd, metalness: 1, roughness: .1, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [250, 900] });
  function makeDisc() {
    const disc = new THREE.Group(); disc.visible = false; disc.position.set(0, TOP - .7, WZ); body.add(disc);
    disc.add(mesh(cdGeo, cdMat));
    const ringMat = new THREE.MeshStandardMaterial({ roughness: .5 });
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.2, 8.2, 96), ringMat); ring.rotation.x = -Math.PI / 2; ring.position.y = .07; disc.add(ring);
    return { g: disc, setLabel(track, color) { ringMat.map?.dispose(); ringMat.map = coverTexture(track, color); ringMat.needsUpdate = true; } };
  }
  const discs = [makeDisc(), makeDisc()];
  let cur = 0;
  // the lid swings up from its hinge at the back
  const hinge = new THREE.Group(); hinge.position.set(0, TOP, -14.05); body.add(hinge);
  hinge.add(part(model, 'lid', pearl), part(model, 'trim', M.chrome), part(model, 'window', glass), part(model, 'badge', M.satin));
  // the little display on the front of the lid
  const lcd = liveTex(512, 96);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 1.3), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: lcd.t, emissiveIntensity: 1.15, roughness: .2 }));
  screen.rotation.x = -Math.PI / 2; screen.position.set(-.6, 1.0, 24.75); hinge.add(screen);
  const bezel = mesh(new RoundedBoxGeometry(8, .2, 2, 2, .08), new THREE.MeshPhysicalMaterial({ color: 0x0a1a2a, roughness: .05, clearcoat: 1 }), { cast: false }); bezel.position.set(0, .86, 24.75); hinge.add(bezel);
  const led = mesh(new THREE.SphereGeometry(.3, 16, 8), new THREE.MeshStandardMaterial({ color: 0x0a3a12, emissive: 0x7dffb0, emissiveIntensity: 0 })); led.position.set(4.4, .98, 24.75); hinge.add(led);
  controls.push({ obj: hinge, action: 'lid', label: 'Open or close the lid', press() {}, update() {} });
  // the disc: on the spindle; just above it; back to the shelf side (left, low); coming from it (higher, nearer)
  const SEAT = [0, TOP - .7, WZ], HOVER = [0, TOP + 2.6, WZ];
  const OUT_VIA = [-12, TOP + 9, WZ - 2], ASIDE = [-34, TOP + 10, WZ - 6];
  const AWAY = [-30, TOP + 20, WZ + 14], IN_VIA = [-10, TOP + 12, WZ + 6];
  const lidS = { x: 0, v: 0 };
  let T = -1, L = null, loaded = false, playing = false, song = null, next = null, leaving = null, scroll = 0, spin = 0, settle = 0, lidOpen = false;
  const hold = (d, p, tilt) => { d.g.position.set(...p); d.g.rotation.x = tilt; };
  function drawLcd() {
    const g = lcd.g; g.fillStyle = '#04162a'; g.fillRect(0, 0, 512, 96);
    g.fillStyle = '#8be3ff'; g.shadowColor = '#5ad1ff'; g.shadowBlur = 12; g.font = 'bold 44px Arial';
    const txt = T >= 0 ? (leaving ? 'Open' : 'Reading…') : lidOpen ? 'Open' : playing ? `${titleOf(song)}  ·  ${artistOf(song)}` : loaded ? 'Paused' : 'Retrofy';
    const w = g.measureText(txt).width, x = w > 470 ? 20 - (scroll % (w + 80)) : (512 - w) / 2;
    g.fillText(txt, x, 64); if (w > 470) g.fillText(txt, x + w + 80, 64); g.shadowBlur = 0; lcd.t.needsUpdate = true;
  }
  return {
    root, body, view: { yaw: -.32, pitch: .62, zoom: .9, lift: 2, env: 1 }, controls,
    seatPoint: new THREE.Vector3(...SEAT),
    get humming() { return false; },
    get busy() { return T >= 0; },
    get loaded() { return loaded; },
    get lidOpen() { return lidOpen; },
    place(track, color) { song = track; const d = discs[cur]; d.setLabel(track, color); d.g.visible = true; hold(d, SEAT, 0); discs[1 - cur].g.visible = false; loaded = true; },
    insert(track, color) {
      playing = false; lidOpen = false; T = 0;
      leaving = loaded ? discs[cur] : null;
      if (leaving) cur = 1 - cur;
      next = { d: discs[cur], track }; next.d.setLabel(track, color); next.d.g.visible = true; hold(next.d, AWAY, .9);
      L = plan(!!leaving); loaded = false;
    },
    eject() { if (loaded && T < 0) { playing = false; T = 0; leaving = discs[cur]; next = null; L = plan(true); loaded = false; } },
    // the lid by hand: lift it and the disc stops; close it and it plays on
    setLid(on) { if (!loaded || T >= 0) return false; lidOpen = !!on; if (lidOpen) playing = false; return true; },
    setPlaying(on) { if (on && lidOpen) lidOpen = false; playing = !!on && loaded && !lidOpen; },
    update(dt, t, api) {
      let lid = lidOpen ? 1 : 0;
      if (T >= 0) {
        const p = T; T += dt;
        lid = T < L.close[0] ? 1 : 0;              // pops up at once, closes when the new disc is down
        if (leaving) {
          const u = within(T, L.out);
          if (u > 0) hold(leaving, leave(u, SEAT, HOVER, OUT_VIA, ASIDE), .9 * eio(Math.max(0, (u - .3) / .7)));
          if (u >= 1) { leaving.g.visible = false; leaving = null; }
        }
        if (next) {
          const a = within(T, L.in), d = eio(within(T, L.seat));
          next.d.g.visible = T >= L.in[0];
          hold(next.d, d > 0 ? lerp3(HOVER, SEAT, d) : arrive(a, AWAY, IN_VIA, HOVER), .9 * (1 - eout(a)));
          if (once(T, p, L.seat[1])) { settle = 1; api.thud(1); }
        }
        if (once(T, p, L.close[1])) api.thud(2.5);  // the lid clicks shut
        if (T > L.end) { T = -1; loaded = !!next; if (next) { song = next.track; next = null; api.started(); } }
      }
      const disc = discs[cur].g;
      settle = Math.max(0, settle - dt * 1.6);     // a small wobble that dies away once it lands
      if (settle > 0) { disc.rotation.x = Math.sin(settle * 22) * .03 * settle; disc.rotation.z = Math.cos(settle * 19) * .03 * settle; } else if (T < 0) disc.rotation.z = 0;
      spring(lidS, lid, dt, lid ? 2.2 : 2.8, lid ? .45 : .62);   // pops open past its stop, shuts with a little bounce
      hinge.rotation.x = -1.2 * Math.max(-.02, lidS.x);
      spin = lerp(spin, playing ? 1 : 0, 1 - Math.exp(-dt * 2.2));   // spins up, coasts down
      disc.rotation.y -= dt * 9 * spin; if (playing) scroll += dt * 80;
      led.material.emissiveIntensity = playing ? 2.5 : 0;
      controls.forEach(c => c.update(dt));
      drawLcd();
    },
  };
}
