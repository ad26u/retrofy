// iPod era: a piano-black speaker dock with cones that move with the music, and a white-and-chrome
// pocket player with a click wheel. The old player rises out and drifts away; the next glides in, lines up
// over the connector, slides down with a click, wakes with a soft glow and shows the song.
import { THREE, RoundedBoxGeometry, canvasTex, mesh, liveTex, seg, eio, eout, lerp3, once, finishes, coverCanvas, wrapText, titleOf, artistOf, plan, within, leave, arrive } from './kit.mjs';

export function build() {
  const M = finishes();
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const W = 34, H = 11, D = 11;
  const black = new THREE.MeshPhysicalMaterial({ color: 0x08080a, roughness: .12, clearcoat: 1, clearcoatRoughness: .03 });
  const base = mesh(new RoundedBoxGeometry(W, H, D, 8, 4.2), black); base.position.y = H / 2 + .5; body.add(base);
  // the speakers: chrome rings, paper cones that move, a fine metal mesh over them
  const cones = [];
  for (const x of [-10, 10]) {
    const g = new THREE.Group(); g.position.set(x, H / 2 + .5, D / 2 + .05); body.add(g);
    g.add(mesh(new THREE.TorusGeometry(4.1, .32, 16, 64), M.chrome));
    const cone = mesh(new THREE.ConeGeometry(3.8, 1.6, 64, 1, true), new THREE.MeshStandardMaterial({ color: 0x1b1b1e, roughness: .9, side: THREE.DoubleSide }), { cast: false });
    cone.rotation.x = -Math.PI / 2; cone.position.z = -.6; g.add(cone);
    const cap = mesh(new THREE.SphereGeometry(1.2, 32, 16, 0, 6.283, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: .4, metalness: .3 })); cap.rotation.x = Math.PI / 2; cap.position.z = -.2; g.add(cap);
    cones.push(g);
  }
  const meshTex = canvasTex(256, 256, gx => { gx.clearRect(0, 0, 256, 256); gx.fillStyle = 'rgba(200,200,205,.85)'; for (let y = 0; y < 256; y += 6) for (let x = 0; x < 256; x += 6) gx.fillRect(x, y, 3.2, 1.2); }, true);
  meshTex.wrapS = meshTex.wrapT = THREE.RepeatWrapping; meshTex.repeat.set(5, 2);
  const grille = mesh(new THREE.PlaneGeometry(W - 6, H - 3), new THREE.MeshStandardMaterial({ map: meshTex, transparent: true, metalness: .8, roughness: .35, alphaTest: .05 }), { cast: false });
  grille.position.set(0, H / 2 + .5, D / 2 + .5); body.add(grille);
  const led = mesh(new THREE.SphereGeometry(.28, 16, 8), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffffff, emissiveIntensity: 0 })); led.position.set(0, 1.9, D / 2 + .2); body.add(led);
  const slot = mesh(new RoundedBoxGeometry(7, .6, 2.2, 2, .25), M.dark, { cast: false }); slot.position.set(0, H + .45, 0); body.add(slot);
  const cradle = mesh(new RoundedBoxGeometry(8.2, .5, 3.2, 3, .22), M.chrome); cradle.position.set(0, H + .55, 0); body.add(cradle);
  const conn = mesh(new THREE.BoxGeometry(2.4, .5, .5), M.satin); conn.position.set(0, H + .9, 0); body.add(conn);
  // two pocket players (white face, chrome back, a live screen and a click wheel), so the old one can leave while
  // the next one comes
  const wl = canvasTex(256, 256, g => { g.clearRect(0, 0, 256, 256); g.fillStyle = '#9aa0a8'; g.font = 'bold 26px Arial'; g.textAlign = 'center'; g.fillText('MENU', 128, 40); g.fillText('▶❚❚', 128, 240); g.fillText('◀◀', 30, 138); g.fillText('▶▶', 226, 138); });
  const wheelMat = new THREE.MeshPhysicalMaterial({ color: 0xeef0f2, roughness: .45, clearcoat: .3 });
  function makePlayer() {
    const g = new THREE.Group(); g.visible = false; body.add(g);
    const pFront = mesh(new RoundedBoxGeometry(6.4, 10.8, .55, 4, .6), M.white); pFront.position.z = .25; g.add(pFront);
    const pBack = mesh(new RoundedBoxGeometry(6.4, 10.8, .5, 4, .6), M.chrome); pBack.position.z = -.2; g.add(pBack);
    const lcd = liveTex(256, 220);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 4.47), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: lcd.t, emissiveIntensity: 1, roughness: .1 })); scr.position.set(0, 2.35, .53); g.add(scr);
    const glass = mesh(new THREE.PlaneGeometry(5.5, 4.75), new THREE.MeshPhysicalMaterial({ color: 0x000000, transparent: true, opacity: .15, roughness: .02, clearcoat: 1 }), { cast: false }); glass.position.set(0, 2.35, .54); g.add(glass);
    const wheel = mesh(new THREE.CylinderGeometry(2.25, 2.25, .12, 64), wheelMat); wheel.rotation.x = Math.PI / 2; wheel.position.set(0, -2.75, .55); g.add(wheel);
    const hub = mesh(new THREE.CylinderGeometry(.8, .8, .16, 48), M.white); hub.rotation.x = Math.PI / 2; hub.position.set(0, -2.75, .6); g.add(hub);
    const wlm = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), new THREE.MeshBasicMaterial({ map: wl, transparent: true })); wlm.position.set(0, -2.75, .62); g.add(wlm);
    const st = { g, wheel, hub, song: null, art: null, power: 0, boot: 0 };
    st.draw = prog => {
      const x = lcd.g, w = 256, h = 220; x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
      if (st.power > 0) {
        x.globalAlpha = st.power;
        if (st.boot < 1) {                               // start-up: a soft white glow with the name
          x.fillStyle = '#f4f6f8'; x.fillRect(0, 0, w, h); x.fillStyle = '#333'; x.font = 'bold 30px Arial'; x.textAlign = 'center'; x.fillText('Retrofy', 128, 120); x.textAlign = 'left';
        } else {                                         // now playing
          x.fillStyle = '#f4f6f8'; x.fillRect(0, 0, w, h);
          x.fillStyle = '#d9dde2'; x.fillRect(0, 0, w, 26); x.fillStyle = '#222'; x.font = 'bold 15px Arial'; x.textAlign = 'center'; x.fillText('Now Playing', 128, 18); x.textAlign = 'left';
          if (st.art) x.drawImage(st.art, 12, 38, 112, 112);
          x.fillStyle = '#111'; x.font = 'bold 17px Arial'; wrapText(x, titleOf(st.song), 134, 62, 112, 20, 2);
          x.fillStyle = '#555'; x.font = '15px Arial'; x.fillText(artistOf(st.song).slice(0, 14), 134, 120);
          x.fillStyle = '#c5cad0'; x.fillRect(12, 172, 232, 10); x.fillStyle = '#3a8ee6'; x.fillRect(12, 172, 232 * prog, 10);
        }
        x.globalAlpha = 1;
      }
      lcd.t.needsUpdate = true;
    };
    st.set = (track, color) => { st.song = track; st.art = coverCanvas(track, color); };
    return st;
  }
  const players = [makePlayer(), makePlayer()];
  let cur = 0;
  // in the dock; lifted just clear of it; back to the shelf side (left, low); coming from it (higher, nearer)
  const SEAT = [0, H + .5 + 5.4, 0], HOVER = [0, H + .5 + 5.4 + 4.2, 0];
  const OUT_VIA = [-10, H + 14, -2], ASIDE = [-32, H + 12, -4];
  const AWAY = [-28, H + 22, 12], IN_VIA = [-8, H + 18, 4];
  const hold = (pl, p, k) => { pl.g.position.set(...p); pl.g.rotation.set(-.35 * k, -.5 * k, .3 * k); };
  hold(players[0], SEAT, 0);   // so the framing counts the player in its dock
  let T = -1, L = null, loaded = false, playing = false, next = null, leaving = null, prog = 0, press = 0;
  // the click wheel and its centre button work in focus mode
  const zone = local => {
    const up = -local.z, a = Math.atan2(up, local.x);
    if (Math.abs(a - Math.PI / 2) < Math.PI / 4) return null;                     // MENU does nothing here
    if (Math.abs(a + Math.PI / 2) < Math.PI / 4) return ['toggle', 'Play / pause'];
    return Math.abs(a) < Math.PI / 4 ? ['next', 'Next song'] : ['prev', 'Previous song'];
  };
  const controls = [
    { get obj() { return players[cur].hub; }, action: 'toggle', label: 'Play / pause', press() { press = 1; }, update() {} },
    { get obj() { return players[cur].wheel; }, zone, turn: true, press() { press = 1; }, update() {} },
  ];

  return {
    root, body, view: { yaw: -.36, pitch: .22, zoom: .86, env: .8 }, controls,
    seatPoint: new THREE.Vector3(...SEAT),
    get humming() { return false; },
    get busy() { return T >= 0; },
    get loaded() { return loaded; },
    place(track, color) { const pl = players[cur]; pl.set(track, color); pl.g.visible = true; hold(pl, SEAT, 0); pl.power = 1; pl.boot = 1; players[1 - cur].g.visible = false; loaded = true; },
    insert(track, color) {
      playing = false; T = 0;
      leaving = loaded ? players[cur] : null;
      if (leaving) cur = 1 - cur;
      next = players[cur]; next.set(track, color); next.power = 0; next.boot = 0; next.g.visible = true; hold(next, AWAY, 1);
      L = plan(!!leaving); loaded = false; prog = 0;
    },
    eject() { if (loaded && T < 0) { playing = false; T = 0; leaving = players[cur]; next = null; L = plan(true); loaded = false; } },
    setPlaying(on) { playing = !!on && loaded; },
    setProgress(f) { if (Number.isFinite(f)) prog = Math.max(0, Math.min(1, f)); },
    update(dt, t, api) {
      if (T >= 0) {
        const p = T; T += dt;
        if (leaving) {                             // the screen dims, it rises out of the dock and goes back to the shelf
          leaving.power = 1 - eio(seg(T, 0, .3));
          const u = within(T, L.out);
          if (u > 0) hold(leaving, leave(u, SEAT, HOVER, OUT_VIA, ASIDE), eio(Math.max(0, (u - .3) / .7)));
          if (u >= 1) { leaving.g.visible = false; leaving = null; }
        }
        if (next) {                                // glides in, lines up over the connector, slides down with a click, wakes up
          const a = within(T, L.in), d = eio(within(T, L.seat));
          next.g.visible = T >= L.in[0];
          hold(next, d > 0 ? lerp3(HOVER, SEAT, d) : arrive(a, AWAY, IN_VIA, HOVER), 1 - eout(a));
          if (once(T, p, L.seat[1])) api.thud(3);
          next.power = eio(seg(T, L.seat[1] + .1, L.seat[1] + .45)); next.boot = T > L.end + .3 ? 1 : 0;
        }
        if (T > L.end + .35) { T = -1; loaded = !!next; if (next) { next.boot = 1; next = null; api.started(); } }
      }
      players.forEach(pl => { if (pl.g.visible) pl.draw(pl === players[cur] ? prog : 0); });
      press = Math.max(0, press - dt * 6);
      players[cur].wheel.position.z = .55 - press * .06; players[cur].hub.position.z = .6 - press * .08;
      const beat = playing ? Math.max(0, Math.sin(t * 7.6)) ** 6 * .35 + Math.sin(t * 23) * .03 : 0;
      cones.forEach(c => { c.children[1].position.z = -.6 + beat; c.children[2].position.z = -.2 + beat; });
      led.material.emissiveIntensity = playing ? 1.6 : 0;
    },
  };
}
