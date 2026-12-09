// Y2K: a translucent violet tape deck (body modelled in Sculta) with chrome piano keys, gears you can see,
// a door that tips open, and a level meter. STOP pops, the old tape lifts out, the new one drops into
// the door, the door carries it home with a click, PLAY goes down and the reels spin up.
import { THREE, RoundedBoxGeometry, canvasTex, mesh, spring, eio, eout, lerp, lerp3, once, finishes, parseGLB, part, titleOf, artistOf, plan, within, leave, arrive } from './kit.mjs';
import { TAPEDECK_GLB } from './models.mjs';

export async function build() {
  const M = finishes();
  const model = await parseGLB(TAPEDECK_GLB);
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const W = 32, H = 13, D = 12;
  const shellMat = new THREE.MeshPhysicalMaterial({ color: 0xb79cff, roughness: .12, transmission: .55, thickness: 3, ior: 1.45, clearcoat: 1, clearcoatRoughness: .05, attenuationColor: new THREE.Color(0x7a4dff), attenuationDistance: 12 });
  body.add(part(model, 'shell', shellMat));
  // the handle is screwed into the top: chrome towers, pivots, a bar and a rubber grip
  body.add(part(model, 'mounts', M.chrome), part(model, 'handle', M.chrome), part(model, 'grip', new THREE.MeshStandardMaterial({ color: 0x1e1828, roughness: .85 })), part(model, 'feet', M.rubber));
  // the insides you can see through the plastic: a dark chassis and turning gears
  const chassis = mesh(new RoundedBoxGeometry(W - 4, H - 4, D - 4, 3, .6), M.dark, { cast: false }); chassis.position.y = H / 2 + .8; body.add(chassis);
  const gears = [];
  for (const [x, y, r] of [[7, 3, 2.2], [10.5, 5.5, 1.5], [7.5, 8.5, 1.2], [11.5, 9, 1.8]]) {
    const gg = new THREE.Group(); gg.position.set(x, y + .8, D / 2 - 2.2); body.add(gg);
    const gm = mesh(new THREE.CylinderGeometry(r, r, .5, 24), M.satin); gm.rotation.x = Math.PI / 2; gg.add(gm);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; const t = mesh(new THREE.BoxGeometry(.4, .4, .5), M.satin); t.position.set(Math.cos(a) * (r + .15), Math.sin(a) * (r + .15), 0); gg.add(t); }
    gears.push({ gg, s: 1.4 / r * (gears.length % 2 ? -1 : 1) });
  }
  // chrome front bezel around the cassette door
  const FZ = D / 2 - 1;      // the face of the recesses cut into the body
  const bezel = mesh(new RoundedBoxGeometry(15.5, 9, .6, 3, .25), M.chrome); bezel.position.set(-6.5, 6.8, FZ + .3); body.add(bezel);
  const well = mesh(new RoundedBoxGeometry(14, 7.6, .3, 3, .12), M.dark); well.position.set(-6.5, 6.8, FZ + .5); body.add(well);
  // the door: a clear pane in a chrome frame, hinged at the bottom, tips toward you
  const DZ = FZ + 1.75;
  const doorHinge = new THREE.Group(); doorHinge.position.set(-6.5, 3.05, DZ); body.add(doorHinge);
  const pane = mesh(new RoundedBoxGeometry(14, 7.5, .25, 3, .2), new THREE.MeshPhysicalMaterial({ color: 0xe9e2ff, roughness: .05, transmission: .9, thickness: .4, clearcoat: 1 })); pane.position.y = 3.75; doorHinge.add(pane);
  for (const [w, h, x, y] of [[14.4, .45, 0, .2], [.45, 7.3, -7, 3.85], [.45, 7.3, 7, 3.85]]) { const f = mesh(new RoundedBoxGeometry(w, h, 1.35, 2, .15), M.chrome); f.position.set(x, y, -.5); doorHinge.add(f); }
  const doorLabel = canvasTex(256, 40, g => { g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, 256, 40); g.fillStyle = '#ffffff'; g.font = 'bold 20px Arial'; g.fillText('AUTO REVERSE · DOLBY', 10, 27); });
  const dl = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.4), new THREE.MeshBasicMaterial({ map: doorLabel, transparent: true, opacity: .8 })); dl.position.set(0, 6.6, .14); doorHinge.add(dl);
  // two cassettes riding in the door, so the old one can leave while the new one comes
  function makeTape() {
    const cass = new THREE.Group(); cass.visible = false; doorHinge.add(cass);
    const cMat = new THREE.MeshPhysicalMaterial({ color: 0xff4fa3, roughness: .2, transmission: .35, thickness: 1, clearcoat: 1 });
    cass.add(mesh(new RoundedBoxGeometry(11, 6.8, .9, 3, .25), cMat));
    const labelMat = new THREE.MeshStandardMaterial({ roughness: .8 });
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 3.2), labelMat); lab.position.set(0, .9, .47); cass.add(lab);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 1.8), new THREE.MeshPhysicalMaterial({ color: 0x222222, roughness: .1, transmission: .6 })); win.position.set(0, -1.35, .48); cass.add(win);
    const reels = [];
    for (const x of [-2, 2]) {
      const r = new THREE.Group(); r.position.set(x, -1.35, .51); cass.add(r);
      const hub = mesh(new THREE.CylinderGeometry(.85, .85, .1, 24), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .4 })); hub.rotation.x = Math.PI / 2; r.add(hub);
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; const t = mesh(new THREE.BoxGeometry(.18, .3, .12), M.dark); t.position.set(Math.cos(a) * .45, Math.sin(a) * .45, .05); t.rotation.z = a; r.add(t); }
      reels.push(r);
    }
    return {
      g: cass, reels,
      setLabel(track, color) {
        labelMat.map?.dispose();
        labelMat.map = canvasTex(512, 176, g => { g.fillStyle = '#fff4fb'; g.fillRect(0, 0, 512, 176); g.fillStyle = color; g.fillRect(0, 0, 512, 26); g.fillStyle = '#222'; g.font = 'italic 44px Georgia'; g.fillText(titleOf(track).slice(0, 22), 20, 90); g.font = '28px Georgia'; g.fillStyle = '#555'; g.fillText(artistOf(track).slice(0, 30), 20, 140); });
        labelMat.needsUpdate = true; cMat.color.set(color);
      },
    };
  }
  const tapes = [makeTape(), makeTape()];
  let cur = 0;
  // chrome piano keys on top
  const keys = [], KEYS = ['REW', 'PLAY', 'FF', 'STOP'];
  KEYS.forEach((k, i) => {
    const g = new THREE.Group(); g.position.set(-11.5 + i * 3.4, H - .3, 2.2); body.add(g);
    const kb = mesh(new RoundedBoxGeometry(3, 1.1, 5, 3, .35), M.chrome); kb.position.y = .3; g.add(kb);
    const tex = canvasTex(128, 48, gx => { gx.clearRect(0, 0, 128, 48); gx.fillStyle = '#333'; gx.font = 'bold 26px Arial'; gx.textAlign = 'center'; gx.fillText(k, 64, 34); });
    const tl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .9), new THREE.MeshBasicMaterial({ map: tex, transparent: true })); tl.rotation.x = -Math.PI / 2; tl.position.set(0, .87, 1.4); g.add(tl);
    keys.push({ g, down: { x: 0, v: 0 }, t: 0 });
  });
  // level meter: two rows of lights on the right
  const meter = [];
  for (let row = 0; row < 2; row++) for (let i = 0; i < 10; i++) {
    const m = new THREE.MeshStandardMaterial({ color: 0x101010, emissive: i > 7 ? 0xff3b6b : 0x7cf3ff, emissiveIntensity: 0 });
    const b = mesh(new RoundedBoxGeometry(.7, 1.2, .3, 2, .1), m, { cast: false }); b.position.set(4 + i * 1, 11.6 - row * 1.8, FZ + .15); body.add(b); meter.push({ m, i, row });
  }
  // a small round speaker
  const spk = new THREE.Group(); spk.position.set(9, 4.6, FZ + .05); body.add(spk);
  spk.add(mesh(new THREE.TorusGeometry(3.05, .3, 16, 64), M.chrome));
  const grille = canvasTex(256, 256, g => { g.fillStyle = '#222'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#555'; for (let y = 6; y < 256; y += 12) for (let x = 6 + (y / 12 % 2) * 6; x < 256; x += 12) { g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill(); } });
  const cone = mesh(new THREE.CircleGeometry(3, 48), new THREE.MeshStandardMaterial({ map: grille, metalness: .6, roughness: .4 }), { cast: false }); cone.position.z = .05; spk.add(cone);

  // the tape in door coordinates: seated behind the pane; just above the open door (whole tape clear of the pane);
  // back to the shelf side (left, a little low); and coming from the shelf side, higher and nearer, so they pass
  const SEAT = [0, 3.9, -.62], HOVER = [0, 11.6, -.62];
  const OUT_VIA = [-9, 15, -1], ASIDE = [-30, 13, 1];
  const AWAY = [-26, 22, 9], IN_VIA = [-6, 19, -.62];
  const doorS = { x: 0, v: 0 };
  let T = -1, L = null, loaded = false, playing = false, spin = 0, next = null, leaving = null, lidOpen = false;
  const hold = (tp, p, k) => { tp.g.position.set(...p); tp.g.rotation.set(-.6 * k, .3 * k, .25 * k); };
  hold(tapes[0], SEAT, 0);   // so the framing counts the tape in its seat
  // the keys can be pressed in focus mode; the door opens and closes by hand
  const names = { REW: ['prev', 'Previous song'], PLAY: ['play', 'Play'], FF: ['next', 'Next song'], STOP: ['pause', 'Stop'] };
  const controls = keys.map((k, i) => {
    const [action, label] = names[KEYS[i]];
    let held = 0;
    return { obj: k.g, action, label, press() { held = .18; k.t = 1; }, update(dt) { if (held > 0 && (held -= dt) <= 0) k.t = i === 1 && playing ? 1 : 0; } };
  });
  controls.push({ obj: doorHinge, action: 'lid', label: 'Open or close the door', press() {}, update() {} });
  return {
    root, body, view: { yaw: -.42, pitch: .26, zoom: .84 }, controls,
    seatPoint: new THREE.Vector3(-6.5, 6.8, FZ + 1.2),
    get humming() { return playing; },
    get busy() { return T >= 0; },
    get loaded() { return loaded; },
    get lidOpen() { return lidOpen; },
    place(track, color) { const tp = tapes[cur]; tp.setLabel(track, color); tp.g.visible = true; hold(tp, SEAT, 0); tapes[1 - cur].g.visible = false; loaded = true; },
    insert(track, color) {
      playing = false; lidOpen = false; T = 0; keys[1].t = 0; keys[3].t = 1;
      leaving = loaded ? tapes[cur] : null;
      if (leaving) cur = 1 - cur;
      next = tapes[cur]; next.setLabel(track, color); next.g.visible = true; hold(next, AWAY, 1);
      L = plan(!!leaving); loaded = false;
    },
    eject() { if (loaded && T < 0) { playing = false; T = 0; keys[3].t = 1; leaving = tapes[cur]; next = null; L = plan(true); loaded = false; } },
    // the door by hand: open it and the tape stops; close it and it plays on
    setLid(on) { if (!loaded || T >= 0) return false; lidOpen = !!on; if (lidOpen) { playing = false; keys[1].t = 0; } return true; },
    setPlaying(on) {
      if (on && lidOpen) lidOpen = false;
      const was = playing; playing = !!on && loaded && !lidOpen;
      if (was === playing) return;
      keys[1].t = playing ? 1 : 0;
      if (!playing) { keys[3].t = 1; setTimeout(() => { keys[3].t = 0; }, 220); }
    },
    update(dt, t, api) {
      let door = lidOpen ? 1 : 0;
      if (T >= 0) {
        const p = T; T += dt;
        if (once(T, p, .22)) keys[3].t = 0;
        door = T < L.close[0] ? 1 : 0;           // pops open at once, shuts when the new tape is in
        if (leaving) {
          const u = within(T, L.out);
          if (u > 0) hold(leaving, leave(u, SEAT, HOVER, OUT_VIA, ASIDE), eio(Math.max(0, (u - .3) / .7)));
          if (u >= 1) { leaving.g.visible = false; leaving = null; }
        }
        if (next) {
          const a = within(T, L.in), d = eio(within(T, L.seat));
          next.g.visible = T >= L.in[0];          // it appears only when it starts on its way in
          hold(next, d > 0 ? lerp3(HOVER, SEAT, d) : arrive(a, AWAY, IN_VIA, HOVER), 1 - eout(a));
          if (once(T, p, L.seat[1])) api.thud(1.2);
        }
        if (once(T, p, L.close[1])) api.thud(4);   // the door clicks shut
        if (T > L.end) { T = -1; loaded = !!next; next = null; if (loaded) api.started(); }
      }
      // the door has a spring: it pops open past its stop and settles, and shuts with a small bounce
      spring(doorS, door, dt, door ? 2.6 : 3.2, door ? .42 : .6);
      doorHinge.rotation.x = .55 * Math.max(-.03, doorS.x);
      keys.forEach(k => { spring(k.down, k.t ? -.55 : 0, dt, 3, .6); k.g.position.y = H - .3 + k.down.x; });
      controls.forEach(c => c.update(dt));
      spin = lerp(spin, playing ? 1 : 0, 1 - Math.exp(-dt * 3));   // reels spin up and coast down
      tapes[cur].reels.forEach(r => { r.rotation.z -= dt * 3.2 * spin; }); gears.forEach(g => { g.gg.rotation.z += dt * g.s * spin; });
      meter.forEach(({ m, i, row }) => { const lv = playing ? (.45 + .55 * Math.abs(Math.sin(t * (5 + row) + i * .5) * Math.cos(t * 1.7 + row))) * 10 : 0; m.emissiveIntensity = i < lv ? 2.2 : 0; });
    },
  };
}
