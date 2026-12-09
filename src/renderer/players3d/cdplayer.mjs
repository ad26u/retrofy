// Aero: a glossy aqua portable CD player (body modelled in Sculta) with a pearl lid, a round window
// and earphones plugged in. The lid lifts, the old disc floats off, the new one glides in, settles onto
// the spindle with a small wobble, the lid clicks shut and the disc spins up under the window.
import { THREE, RoundedBoxGeometry, mesh, liveTex, seg, eio, eout, ein, lerp, bez, once, finishes, parseGLB, part, coverTexture, titleOf, artistOf } from './kit.mjs';
import { CDPLAYER_GLB } from './models.mjs';

export async function build() {
  const M = finishes();
  const model = await parseGLB(CDPLAYER_GLB);
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const aqua = new THREE.MeshPhysicalMaterial({ color: 0x1fa3ee, roughness: .1, clearcoat: 1, clearcoatRoughness: .03, sheen: .4, sheenColor: new THREE.Color(0xc8f4ff) });
  const pearl = new THREE.MeshPhysicalMaterial({ color: 0xd2efff, roughness: .22, clearcoat: 1, clearcoatRoughness: .05, iridescence: .35, iridescenceIOR: 1.3 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xeaf8ff, roughness: .02, transmission: .96, thickness: .5, ior: 1.45, clearcoat: 1 });
  const cord = new THREE.MeshPhysicalMaterial({ color: 0xf7f7f8, roughness: .3, clearcoat: .6 });
  body.add(part(model, 'body', aqua), part(model, 'spindle', M.chrome), part(model, 'buttons', M.satin), part(model, 'jack', M.chrome), part(model, 'cable', cord), part(model, 'buds', cord));
  const TOP = 2.9, WZ = -.6;          // top of the body; the disc sits over the well at z = -0.6
  // the disc: iridescent, with the cover printed on the label ring
  const disc = new THREE.Group(); disc.visible = false; disc.position.set(0, TOP - .7, WZ); body.add(disc);
  const cdMat = new THREE.MeshPhysicalMaterial({ color: 0xc9d3dd, metalness: 1, roughness: .1, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [250, 900] });
  const ann = new THREE.Shape(); ann.absarc(0, 0, 12, 0, Math.PI * 2); const hole = new THREE.Path(); hole.absarc(0, 0, .78, 0, Math.PI * 2, true); ann.holes.push(hole);
  const cdGeo = new THREE.ExtrudeGeometry(ann, { depth: .12, bevelEnabled: false, curveSegments: 96 }); cdGeo.rotateX(-Math.PI / 2); cdGeo.translate(0, -.06, 0);
  disc.add(mesh(cdGeo, cdMat));
  const ringMat = new THREE.MeshStandardMaterial({ roughness: .5 });
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.2, 8.2, 96), ringMat); ring.rotation.x = -Math.PI / 2; ring.position.y = .07; disc.add(ring);
  // the lid swings up from its hinge at the back
  const hinge = new THREE.Group(); hinge.position.set(0, TOP, -14.05); body.add(hinge);
  hinge.add(part(model, 'lid', pearl), part(model, 'trim', M.chrome), part(model, 'window', glass), part(model, 'badge', M.satin));
  // the little display on the front of the lid
  const lcd = liveTex(512, 96);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 1.3), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: lcd.t, emissiveIntensity: 1.15, roughness: .2 }));
  screen.rotation.x = -Math.PI / 2; screen.position.set(-.6, 1.0, 24.75); hinge.add(screen);
  const bezel = mesh(new RoundedBoxGeometry(8, .2, 2, 2, .08), new THREE.MeshPhysicalMaterial({ color: 0x0a1a2a, roughness: .05, clearcoat: 1 }), { cast: false }); bezel.position.set(0, .86, 24.75); hinge.add(bezel);
  const led = mesh(new THREE.SphereGeometry(.3, 16, 8), new THREE.MeshStandardMaterial({ color: 0x0a3a12, emissive: 0x7dffb0, emissiveIntensity: 0 })); led.position.set(4.4, .98, 24.75); hinge.add(led);
  // the disc: seated on the spindle, hovering just above it, and far away
  const SEAT = [0, TOP - .7, WZ], HOVER = [0, TOP + 2.6, WZ], AWAY = [6, TOP + 22, WZ + 16], VIA = [2, TOP + 12, WZ + 3];
  let T = -1, T0 = 0, loaded = false, playing = false, song = null, next = null, scroll = 0, spin = 0, settle = 0, lidK = 0;
  const label = ({ track, color }) => { ringMat.map?.dispose(); ringMat.map = coverTexture(track, color); ringMat.needsUpdate = true; };
  const place = (p, tilt) => { disc.position.set(...p); disc.rotation.x = tilt; };
  function drawLcd() {
    const g = lcd.g; g.fillStyle = '#04162a'; g.fillRect(0, 0, 512, 96);
    g.fillStyle = '#8be3ff'; g.shadowColor = '#5ad1ff'; g.shadowBlur = 12; g.font = 'bold 44px Arial';
    const txt = T >= 0 ? (loaded && T < T0 ? 'Open' : 'Reading…') : playing ? `${titleOf(song)}  ·  ${artistOf(song)}` : disc.visible ? 'Paused' : 'Retrofy';
    const w = g.measureText(txt).width, x = w > 470 ? 20 - (scroll % (w + 80)) : (512 - w) / 2;
    g.fillText(txt, x, 64); if (w > 470) g.fillText(txt, x + w + 80, 64); g.shadowBlur = 0; lcd.t.needsUpdate = true;
  }
  return {
    root, body, view: { yaw: -.32, pitch: .62, zoom: .8, env: 1 },
    get humming() { return false; },
    place(track, color) { song = track; label({ track, color }); disc.visible = true; place(SEAT, 0); loaded = true; },
    insert(track, color) { next = { track, color }; T0 = loaded ? 1.45 : .45; T = 0; playing = false; if (!loaded) { song = track; label(next); disc.visible = true; place(AWAY, .9); } },
    eject() { if (loaded && T < 0) { next = null; T0 = 99; T = 0; playing = false; } },
    setPlaying(on) { playing = !!on && loaded; },
    get busy() { return T >= 0; },
    update(dt, t, api) {
      let lid = 0;
      if (T >= 0) {
        const p = T; T += dt;
        lid = eio(seg(T, 0, .5)) * (1 - eio(seg(T, T0 + 1.35, T0 + 1.85)));
        if (loaded && T < T0) {                    // the old disc rises off the spindle and floats away
          const up = eio(seg(T, .45, .85)), off = ein(seg(T, .85, 1.4));
          place(off > 0 ? bez(HOVER, VIA, AWAY, off) : SEAT.map((v, i) => lerp(v, HOVER[i], up)), .9 * off);
          if (T >= 1.4) {
            loaded = false;
            if (!next) { disc.visible = false; T = -1; } else { song = next.track; label(next); place(AWAY, .9); }
          }
        } else if (T >= T0) {                      // the new one glides in flat, then lowers onto the spindle
          const fly = eout(seg(T, T0, T0 + .8)), down = eio(seg(T, T0 + .75, T0 + 1.25));
          place(down > 0 ? HOVER.map((v, i) => lerp(v, SEAT[i], down)) : bez(AWAY, VIA, HOVER, fly), .9 * (1 - fly));
          if (once(T, p, T0 + 1.25)) { settle = 1; api.thud(1); }
          if (once(T, p, T0 + 1.85)) api.thud(2.5);  // the lid clicks shut
          if (T > T0 + 2.0) { T = -1; loaded = true; api.started(); }
        }
      }
      settle = Math.max(0, settle - dt * 1.6);     // a small wobble that dies away once it lands
      if (settle > 0) { disc.rotation.x = Math.sin(settle * 22) * .03 * settle; disc.rotation.z = Math.cos(settle * 19) * .03 * settle; } else if (T < 0) disc.rotation.z = 0;
      lidK += (lid - lidK) * Math.min(1, dt * 10);
      hinge.rotation.x = -1.2 * lidK;
      spin = lerp(spin, playing ? 1 : 0, 1 - Math.exp(-dt * 2.2));   // spins up, coasts down
      disc.rotation.y -= dt * 9 * spin; if (playing) scroll += dt * 80;
      led.material.emissiveIntensity = playing ? 2.5 : 0;
      drawLcd();
    },
  };
}
