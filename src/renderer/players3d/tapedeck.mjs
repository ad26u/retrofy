// Y2K: a translucent violet tape deck (body modelled in Sculta) with chrome piano keys, gears you can see,
// a door that tips open, and a level meter. STOP pops, the old tape lifts out, the new one drops into
// the door, the door carries it home with a click, PLAY goes down and the reels spin up.
import { THREE, RoundedBoxGeometry, canvasTex, mesh, spring, seg, eio, eout, ein, lerp, bez, once, finishes, parseGLB, part, titleOf, artistOf } from './kit.mjs';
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
  // the cassette
  const cass = new THREE.Group(); cass.visible = false; doorHinge.add(cass);   // rides in the door
  const cMat = new THREE.MeshPhysicalMaterial({ color: 0xff4fa3, roughness: .2, transmission: .35, thickness: 1, clearcoat: 1 });
  cass.add(mesh(new RoundedBoxGeometry(11, 6.8, .9, 3, .25), cMat));
  const labelMat = new THREE.MeshStandardMaterial({ roughness: .8 });
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 3.2), labelMat); lab.position.set(0, .9, .47); cass.add(lab);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 1.8), new THREE.MeshPhysicalMaterial({ color: 0x222222, roughness: .1, transmission: .6 })); win.position.set(0, -1.35, .48); cass.add(win);
  const reels = [];
  for (const x of [-2, 2]) { const r = new THREE.Group(); r.position.set(x, -1.35, .51); cass.add(r);
    const hub = mesh(new THREE.CylinderGeometry(.85, .85, .1, 24), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .4 })); hub.rotation.x = Math.PI / 2; r.add(hub);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; const t = mesh(new THREE.BoxGeometry(.18, .3, .12), M.dark); t.position.set(Math.cos(a) * .45, Math.sin(a) * .45, .05); t.rotation.z = a; r.add(t); }
    reels.push(r); }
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

  // the tape in door coordinates: seated behind the pane, hovering above the open door, and far away
  const SEAT = [0, 3.9, -.62], HOVER = [0, 11.6, -.62], AWAY = [3, 21, 10], VIA = [0, 18, -.62];
  let T = -1, T0 = 0, loaded = false, playing = false, spin = 0, next = null, stopUp = 0, doorK = 0;
  const setLabel = ({ track, color }) => {
    labelMat.map?.dispose();
    labelMat.map = canvasTex(512, 176, g => { g.fillStyle = '#fff4fb'; g.fillRect(0, 0, 512, 176); g.fillStyle = color; g.fillRect(0, 0, 512, 26); g.fillStyle = '#222'; g.font = 'italic 44px Georgia'; g.fillText(titleOf(track).slice(0, 22), 20, 90); g.font = '28px Georgia'; g.fillStyle = '#555'; g.fillText(artistOf(track).slice(0, 30), 20, 140); });
    labelMat.needsUpdate = true; cMat.color.set(color);
  };
  const place = (p, rx, rz) => { cass.position.set(...p); cass.rotation.set(rx, 0, rz); };
  place(SEAT, 0, 0);   // so the framing counts the tape in its seat
  return {
    root, body, view: { yaw: -.42, pitch: .26, zoom: .84 },
    get humming() { return playing; },
    place(track, color) { setLabel({ track, color }); cass.visible = true; place(SEAT, 0, 0); loaded = true; },
    insert(track, color) { next = { track, color }; T0 = loaded ? 1.6 : .35; T = 0; playing = false; keys[1].t = 0; keys[3].t = 1; if (!loaded) { setLabel(next); cass.visible = true; place(AWAY, -.6, .25); } },
    eject() { if (loaded && T < 0) { next = null; T0 = 99; T = 0; playing = false; keys[1].t = 0; keys[3].t = 1; } },
    setPlaying(on) {
      const was = playing; playing = !!on && loaded;
      if (was === playing) return;
      keys[1].t = playing ? 1 : 0;
      if (!playing) { keys[3].t = 1; stopUp = .25; }
    },
    get busy() { return T >= 0; },
    update(dt, t, api) {
      let door = 0;
      if (stopUp > 0 && (stopUp -= dt) <= 0) keys[3].t = 0;
      if (T >= 0) {
        const p = T; T += dt;
        if (once(T, p, .25)) keys[3].t = 0;
        door = eio(seg(T, 0, .45)) * (1 - eio(seg(T, T0 + 1.4, T0 + 1.85)));
        if (loaded && T < T0) {                     // the old tape lifts out of the door and leaves
          const up = eio(seg(T, .4, 1.0)), off = ein(seg(T, 1.0, 1.5));
          place(off > 0 ? bez(HOVER, VIA, AWAY, off) : SEAT.map((v, i) => lerp(v, HOVER[i], up)), -.6 * off, .25 * off);
          if (T >= 1.5) {
            loaded = false;
            if (!next) { cass.visible = false; T = -1; } else { setLabel(next); place(AWAY, -.6, .25); }
          }
        } else if (T >= T0) {                       // the new one glides in, then drops into the door
          const fly = eout(seg(T, T0, T0 + .75)), drop = eio(seg(T, T0 + .72, T0 + 1.3));
          const at = drop > 0 ? HOVER.map((v, i) => lerp(v, SEAT[i], drop)) : bez(AWAY, VIA, HOVER, fly);
          place(at, -.6 * (1 - fly), .25 * (1 - fly));
          if (once(T, p, T0 + 1.3)) api.thud(1.2);
          if (once(T, p, T0 + 1.85)) api.thud(4);   // the door clicks shut
          if (T > T0 + 2.1) { T = -1; loaded = true; api.started(); }
        }
      }
      doorK += (door - doorK) * Math.min(1, dt * 10);   // follows the timeline, and closes softly after an eject
      doorHinge.rotation.x = .55 * doorK;
      keys.forEach(k => { spring(k.down, k.t ? -.55 : 0, dt, 3, .6); k.g.position.y = H - .3 + k.down.x; });
      spin = lerp(spin, playing ? 1 : 0, 1 - Math.exp(-dt * 3));   // reels spin up and coast down
      reels.forEach(r => { r.rotation.z -= dt * 3.2 * spin; }); gears.forEach(g => { g.gg.rotation.z += dt * g.s * spin; });
      meter.forEach(({ m, i, row }) => { const lv = playing ? (.45 + .55 * Math.abs(Math.sin(t * (5 + row) + i * .5) * Math.cos(t * 1.7 + row))) * 10 : 0; m.emissiveIntensity = i < lv ? 2.2 : 0; });
    },
  };
}
