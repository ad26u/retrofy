// Tokyo: a brushed-silver MiniDisc deck with a glowing display and a jog dial.
// The disc is brought to the slot, the flap swings in, it slides home with a click, and the display reads it.
import { THREE, RoundedBoxGeometry, canvasTex, rnd, seg, eio, eout, ein, lerp3, bez, once, titleOf, artistOf } from './kit.mjs';

export function build() {
  const hairline = canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { g.fillStyle = Math.random() < .5 ? `rgba(255,255,255,${rnd(.05, .18)})` : `rgba(40,40,40,${rnd(.05, .18)})`; g.fillRect(0, Math.random() * h, w, rnd(.3, 1.2)); }
  }, { srgb: false });
  const M = {
    silver: new THREE.MeshStandardMaterial({ color: 0xc9c6bf, metalness: 1, roughness: .34, roughnessMap: hairline }),
    top: new THREE.MeshStandardMaterial({ color: 0xb5b3ae, metalness: 1, roughness: .4, roughnessMap: hairline }),
    dark: new THREE.MeshStandardMaterial({ color: 0x18191c, metalness: .3, roughness: .5 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0b0e10, roughness: .08, clearcoat: 1, clearcoatRoughness: .05 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: .1 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x0d0d0d, roughness: .95 }),
    led: new THREE.MeshStandardMaterial({ color: 0x220808, emissive: 0xff2a2a, emissiveIntensity: 0 }),
  };
  const add = (parent, geo, mat, p = [0, 0, 0], r) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; m.position.set(...p); if (r) m.rotation.set(...r); parent.add(m); return m; };

  // the display: redrawn every frame, glowing like a VFD
  const disp = document.createElement('canvas'); disp.width = 512; disp.height = 128;
  const dg = disp.getContext('2d');
  const dispTex = new THREE.CanvasTexture(disp); dispTex.colorSpace = THREE.SRGBColorSpace;
  const dispMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: dispTex, emissiveIntensity: 1.4, roughness: .2 });
  let text = 'RETROFY', sub = 'NO DISC', mode = 'empty', scroll = 0, clock = 0;
  function draw() {
    const w = 512, h = 128, c = '#8ff7e4';
    dg.fillStyle = '#000'; dg.fillRect(0, 0, w, h);
    dg.fillStyle = 'rgba(120,255,230,.06)'; for (let x = 0; x < w; x += 4) dg.fillRect(x, 0, 1, h);
    dg.shadowColor = c; dg.shadowBlur = 10; dg.fillStyle = c; dg.font = 'bold 40px "Courier New",monospace';
    dg.save(); dg.beginPath(); dg.rect(16, 10, w - 32, 60); dg.clip();
    const tw = dg.measureText(text).width, x = tw > w - 40 ? 16 - (scroll % (tw + 80)) : 16;
    dg.fillText(text, x, 54); if (tw > w - 40) dg.fillText(text, x + tw + 80, 54);
    dg.restore();
    dg.font = '24px "Courier New",monospace'; dg.fillStyle = mode === 'play' ? '#ffb46b' : c; dg.shadowColor = dg.fillStyle;
    dg.fillText(sub, 16, 108);
    if (mode === 'play' || mode === 'pause') {
      const m = Math.floor(clock / 60), s = String(Math.floor(clock % 60)).padStart(2, '0');
      dg.fillStyle = c; dg.shadowColor = c; dg.fillText(`${m}:${s}`, w - 110, 108);
    }
    if (mode === 'play') for (let i = 0; i < 12; i++) { const lv = .3 + .7 * Math.abs(Math.sin(clock * 6 + i * .7) * Math.cos(clock * 2.3 + i)); dg.fillStyle = i > 9 ? '#ff6b6b' : c; dg.fillRect(250 + i * 12, 112 - lv * 26, 8, lv * 26 * .9 + 2); }
    dg.shadowBlur = 0; dispTex.needsUpdate = true;
  }

  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const W = 30, H = 6.4, D = 22;
  add(body, new RoundedBoxGeometry(W, H, D, 5, .8), M.top, [0, H / 2 + .8, 0]);
  add(body, new RoundedBoxGeometry(W + .2, H + .3, 1.4, 5, .5), M.silver, [0, H / 2 + .8, D / 2 - .2]);
  const FZ = D / 2 + .52;
  add(body, new THREE.BoxGeometry(8.6, .9, .4), M.dark, [-9.5, 4.9, FZ - .15]);
  const flapPivot = new THREE.Group(); flapPivot.position.set(-9.5, 5.35, FZ + .02); body.add(flapPivot);
  add(flapPivot, new THREE.BoxGeometry(8.5, .85, .12), M.silver, [0, -.43, 0]);
  const mdLogo = canvasTex(256, 64, g => { g.clearRect(0, 0, 256, 64); g.fillStyle = '#4a4a4a'; g.font = 'bold 30px Arial'; g.fillText('MD', 10, 42); g.font = '18px Arial'; g.fillText('MiniDisc  MDLP', 70, 40); });
  add(body, new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({ map: mdLogo, transparent: true }), [-10, 3.1, FZ + .01]).castShadow = false;
  add(body, new RoundedBoxGeometry(10.5, 3.1, .3, 3, .2), M.glass, [2.2, 4.4, FZ]);
  add(body, new THREE.PlaneGeometry(9.8, 2.45), dispMat, [2.2, 4.4, FZ + .16]).castShadow = false;
  for (let i = 0; i < 6; i++) add(body, new THREE.CylinderGeometry(.38, .38, .35, 24), M.silver, [-2.2 + i * 1.75, 2.05, FZ + .1], [Math.PI / 2, 0, 0]);
  const dial = new THREE.Group(); dial.position.set(11, 3.9, FZ + .25); body.add(dial);
  add(dial, new THREE.CylinderGeometry(2.3, 2.35, 1.1, 64), M.chrome, [0, 0, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; add(dial, new THREE.BoxGeometry(.12, .12, 1.05), M.silver, [Math.cos(a) * 2.33, Math.sin(a) * 2.33, 0]); }
  add(dial, new THREE.CylinderGeometry(2.05, 2.05, .05, 64), M.silver, [0, 0, .56], [Math.PI / 2, 0, 0]);
  add(dial, new THREE.SphereGeometry(.3, 16, 8), M.dark, [1.3, .8, .55]).scale.z = .3;
  add(body, new THREE.SphereGeometry(.22, 16, 8), M.led, [-13.4, 2.1, FZ + .05]);
  add(body, new RoundedBoxGeometry(1.6, .8, .4, 2, .15), M.silver, [-13, 3.4, FZ + .1]);
  for (const [x, z] of [[-W / 2 + 3, -D / 2 + 3], [W / 2 - 3, -D / 2 + 3], [-W / 2 + 3, D / 2 - 3], [W / 2 - 3, D / 2 - 3]]) add(body, new THREE.CylinderGeometry(1.4, 1.6, .8, 32), M.rubber, [x, .4, z]);
  // the disc: a coloured cartridge with a label and a metal shutter
  const cart = new THREE.Group(); cart.visible = false; body.add(cart);
  const cartMat = new THREE.MeshPhysicalMaterial({ color: 0xc8323a, roughness: .25, clearcoat: .6 });
  add(cart, new RoundedBoxGeometry(7, .5, 7.2, 3, .2), cartMat);
  const labelMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8 });
  add(cart, new THREE.PlaneGeometry(5.6, 2.6), labelMat, [0, .26, 1.8], [-Math.PI / 2, 0, 0]).castShadow = false;
  add(cart, new THREE.BoxGeometry(4.2, .54, 3), M.chrome, [0, 0, -1.6]);
  const setLabel = (track, color) => {
    cartMat.color.set(color || '#c8323a');
    labelMat.map?.dispose();
    labelMat.map = canvasTex(512, 240, (g, w) => {
      g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, w, 240);
      g.fillStyle = '#222'; g.font = 'bold 44px "Zen Maru Gothic",Arial'; g.fillText(titleOf(track).slice(0, 18), 24, 80);
      g.fillStyle = '#666'; g.font = '30px Arial'; g.fillText(artistOf(track).slice(0, 26), 24, 130);
      g.strokeStyle = color || '#c8323a'; g.lineWidth = 6; g.beginPath(); g.moveTo(24, 170); g.lineTo(w - 24, 170); g.stroke();
      g.fillStyle = '#999'; g.font = '22px Arial'; g.fillText('MD 74 · STEREO', 24, 212);
    });
    labelMat.needsUpdate = true;
  };

  // the disc's path: inside, just in front of the slot, and in your hand up and to the front
  const IN = [-9.5, 4.9, FZ - 7.5], FRONT = [-9.5, 4.9, FZ + 4.2], VIA = [-8, 9, FZ + 9], AWAY = [-3, 15, FZ + 15];
  let T = -1, T0 = 0, loaded = false, playing = false, next = null, track = null, flap = 0, spin = 0;
  const hold = (p, k) => { cart.position.set(...p); cart.rotation.set(.55 * k, -.25 * k, .1 * k); };
  const show = (tr) => { track = tr; text = `${titleOf(tr)}  ·  ${artistOf(tr)}`.toUpperCase(); };

  return {
    root, body, view: { yaw: -.38, pitch: .3, zoom: .78 },
    get humming() { return playing; },
    get busy() { return T >= 0; },
    place(tr, color) { setLabel(tr, color); show(tr); loaded = true; mode = 'pause'; sub = 'PAUSE'; },
    insert(tr, color) {
      next = { tr, color }; playing = false; T = 0;
      T0 = loaded ? 1.35 : .05;
      if (!loaded) { setLabel(tr, color); cart.visible = true; hold(AWAY, 1); }
      else { mode = 'eject'; text = 'EJECT'; sub = ''; }
    },
    eject() { if (loaded && T < 0) { next = null; playing = false; T = 0; T0 = 99; mode = 'eject'; text = 'EJECT'; sub = ''; } },
    setPlaying(on) {
      playing = !!on && loaded;
      if (!loaded) return;
      mode = playing ? 'play' : 'pause'; sub = playing ? 'PLAY' : 'PAUSE';
    },
    setProgress(f, ms) { if (Number.isFinite(ms)) clock = ms / 1000; },
    update(dt, t, api) {
      let open = 0;
      if (T >= 0) {
        const p = T; T += dt;
        if (loaded && T < T0) {
          // the flap opens, the disc slides out to the front, then it is taken away
          open = 1 - eio(seg(T, 1.0, 1.25));
          if (once(T, p, .2)) cart.visible = true;
          const out = eio(seg(T, .2, .75)), off = ein(seg(T, .75, 1.3));
          hold(off > 0 ? bez(FRONT, VIA, AWAY, off) : lerp3(IN, FRONT, out), off);
          if (T >= 1.3) {
            loaded = false;
            if (!next) { cart.visible = false; T = -1; text = 'RETROFY'; sub = 'NO DISC'; mode = 'empty'; }
            else { setLabel(next.tr, next.color); hold(AWAY, 1); }
          }
        } else if (T >= T0) {
          // brought to the slot, levelled, slid home; the flap closes behind it and the display reads the disc
          const come = eout(seg(T, T0, T0 + .7)), slide = eio(seg(T, T0 + .75, T0 + 1.3));
          open = seg(T, T0 + .45, T0 + .7) * (1 - eio(seg(T, T0 + 1.3, T0 + 1.5)));
          if (T < T0 + 1.3) hold(slide > 0 ? lerp3(FRONT, IN, slide) : bez(AWAY, VIA, FRONT, come), 1 - come);
          if (once(T, p, T0 + 1.3)) { cart.visible = false; api.thud(5); mode = 'load'; text = 'READING…'; sub = 'TOC'; clock = 0; }
          if (T > T0 + 1.95) { T = -1; loaded = true; show(next.tr); mode = 'pause'; sub = 'PAUSE'; api.started(); }
        }
      }
      flap += ((open ? -1.2 * open : 0) - flap) * Math.min(1, dt * 12);
      flapPivot.rotation.x = flap;
      if (playing) { clock += dt; scroll += dt * 70; }
      spin += ((playing ? .4 : 0) - spin) * Math.min(1, dt * 2);
      dial.rotation.z -= spin * dt;
      M.led.emissiveIntensity = playing ? 2.4 : mode === 'load' ? (Math.sin(t * 11) > 0 ? 1.2 : 0) : 0;
      draw();
    },
  };
}
