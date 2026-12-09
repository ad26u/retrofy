// iPod era: a piano-black speaker dock with cones that move with the music, and a white-and-chrome
// pocket player with a click wheel. The old player rises out and drifts away; the next glides in, lines up
// over the connector, slides down with a click, wakes with a soft glow and shows the song.
import { THREE, RoundedBoxGeometry, canvasTex, mesh, liveTex, seg, eio, eout, ein, lerp, bez, once, finishes, coverCanvas, wrapText, titleOf, artistOf } from './kit.mjs';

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
  // the pocket player: glossy white face, polished chrome back, a bright screen, three buttons
  const player = new THREE.Group(); player.visible = false; body.add(player);
  const pFront = mesh(new RoundedBoxGeometry(6.4, 10.8, .55, 4, .6), M.white); pFront.position.z = .25; player.add(pFront);
  const pBack = mesh(new RoundedBoxGeometry(6.4, 10.8, .5, 4, .6), M.chrome); pBack.position.z = -.2; player.add(pBack);
  // its screen is drawn live: dark, then a soft start-up glow, then the cover with the song and a progress line
  const lcd = liveTex(256, 220);
  const artMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: lcd.t, emissiveIntensity: 1, roughness: .1 });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 4.47), artMat); scr.position.set(0, 2.35, .53); player.add(scr);
  const scrGlass = mesh(new THREE.PlaneGeometry(5.5, 4.75), new THREE.MeshPhysicalMaterial({ color: 0x000000, transparent: true, opacity: .15, roughness: .02, clearcoat: 1 }), { cast: false }); scrGlass.position.set(0, 2.35, .54); player.add(scrGlass);
  // the click wheel
  const wheel = mesh(new THREE.CylinderGeometry(2.25, 2.25, .12, 64), new THREE.MeshPhysicalMaterial({ color: 0xeef0f2, roughness: .45, clearcoat: .3 })); wheel.rotation.x = Math.PI / 2; wheel.position.set(0, -2.75, .55); player.add(wheel);
  const hub = mesh(new THREE.CylinderGeometry(.8, .8, .16, 48), M.white); hub.rotation.x = Math.PI / 2; hub.position.set(0, -2.75, .58); player.add(hub);
  const wl = canvasTex(256, 256, g => { g.clearRect(0, 0, 256, 256); g.fillStyle = '#9aa0a8'; g.font = 'bold 26px Arial'; g.textAlign = 'center'; g.fillText('MENU', 128, 40); g.fillText('▶❚❚', 128, 240); g.fillText('◀◀', 30, 138); g.fillText('▶▶', 226, 138); });
  const wlm = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), new THREE.MeshBasicMaterial({ map: wl, transparent: true })); wlm.position.set(0, -2.75, .62); player.add(wlm);
  let T = -1, T0 = 0, loaded = false, playing = false, song = null, next = null, art = null, power = 0, boot = 0, prog = 0;
  const SEAT = [0, H + .5 + 5.4, 0], HOVER = [0, H + .5 + 5.4 + 4.2, 0], AWAY = [13, H + 21, 14], VIA = [4, H + 15, 4];
  const place = (p, k) => { player.position.set(...p); player.rotation.set(-.35 * k, .5 * k, -.3 * k); };
  place(SEAT, 0);   // so the framing counts the player in its dock
  function drawScreen() {
    const g = lcd.g, w = 256, h = 220; g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    if (power > 0) {
      g.globalAlpha = power;
      if (boot < 1) {                                  // start-up: a soft white glow with the name
        g.fillStyle = '#f4f6f8'; g.fillRect(0, 0, w, h); g.fillStyle = '#333'; g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.fillText('Retrofy', 128, 120); g.textAlign = 'left';
      } else {                                         // now playing
        g.fillStyle = '#f4f6f8'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#d9dde2'; g.fillRect(0, 0, w, 26); g.fillStyle = '#222'; g.font = 'bold 15px Arial'; g.textAlign = 'center'; g.fillText('Now Playing', 128, 18); g.textAlign = 'left';
        if (art) g.drawImage(art, 12, 38, 112, 112);
        g.fillStyle = '#111'; g.font = 'bold 17px Arial'; wrapText(g, titleOf(song), 134, 62, 112, 20, 2);
        g.fillStyle = '#555'; g.font = '15px Arial'; g.fillText(artistOf(song).slice(0, 14), 134, 120);
        g.fillStyle = '#c5cad0'; g.fillRect(12, 172, 232, 10); g.fillStyle = '#3a8ee6'; g.fillRect(12, 172, 232 * prog, 10);
      }
      g.globalAlpha = 1;
    }
    lcd.t.needsUpdate = true;
  }

  return {
    root, body, view: { yaw: -.36, pitch: .22, zoom: .86, env: .8 },
    get humming() { return false; },
    place(track, color) { song = track; art = coverCanvas(track, color); player.visible = true; place(SEAT, 0); loaded = true; power = 1; boot = 1; },
    insert(track, color) { next = { track, color }; T0 = loaded ? 1.4 : .1; T = 0; playing = false; if (!loaded) { song = track; art = coverCanvas(track, color); player.visible = true; place(AWAY, 1); power = 0; boot = 0; } },
    eject() { if (loaded && T < 0) { next = null; T0 = 99; T = 0; playing = false; } },
    setPlaying(on) { playing = !!on && loaded; },
    setProgress(f) { if (Number.isFinite(f)) prog = Math.max(0, Math.min(1, f)); },
    get busy() { return T >= 0; },
    update(dt, t, api) {
      if (T >= 0) {
        const p = T; T += dt;
        if (loaded && T < T0) {                    // the screen dims, the player rises out and drifts away
          power = 1 - eio(seg(T, 0, .3));
          const up = eio(seg(T, .25, .7)), off = ein(seg(T, .7, 1.3));
          place(off > 0 ? bez(HOVER, VIA, AWAY, off) : SEAT.map((v, i) => lerp(v, HOVER[i], up)), off);
          if (T >= 1.3) {
            loaded = false; boot = 0; prog = 0;
            if (!next) { player.visible = false; T = -1; } else { song = next.track; art = coverCanvas(next.track, next.color); place(AWAY, 1); }
          }
        } else if (T >= T0) {                      // glides in upright over the dock, then slides down onto the connector
          const fly = eout(seg(T, T0, T0 + .85)), down = eio(seg(T, T0 + .8, T0 + 1.35));
          place(down > 0 ? HOVER.map((v, i) => lerp(v, SEAT[i], down)) : bez(AWAY, VIA, HOVER, fly), 1 - fly);
          if (once(T, p, T0 + 1.35)) api.thud(3);  // click
          power = eio(seg(T, T0 + 1.45, T0 + 1.8)); boot = T > T0 + 2.25 ? 1 : 0;
          if (T > T0 + 2.3) { T = -1; loaded = true; api.started(); }
        }
      }
      drawScreen();
      const beat = playing ? Math.max(0, Math.sin(t * 7.6)) ** 6 * .35 + Math.sin(t * 23) * .03 : 0;
      cones.forEach(c => { c.children[1].position.z = -.6 + beat; c.children[2].position.z = -.2 + beat; });
      led.material.emissiveIntensity = playing ? 1.6 : 0;
    },
  };
}
