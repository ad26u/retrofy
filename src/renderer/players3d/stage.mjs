// The stage the real 3D players stand on: one canvas inside the player box, soft room light,
// a shadow on the room's own floor, the lean toward the mouse, and the give when something lands.
// Every player is built once and kept, and the others are built and warmed up while the app is idle,
// so changing era is instant. In focus mode the player's own buttons, keys, lids and doors work.
import { THREE, spring } from './kit.mjs';
import { studio, contactTex, clamp, onPhoto } from './pro.mjs';
import { liveIn } from './home.mjs';
import { createRoomView, ROOM_OF } from './roomView.mjs';

const BUILDERS = {
  turntable: () => import('./turntable.mjs'),
  minidisc: () => import('./minidisc.mjs'),
  tapedeck: () => import('./tapedeck.mjs'),
  cdplayer: () => import('./cdplayer.mjs'),
  dock: () => import('./dock.mjs'),
};
export const STYLES_3D = Object.keys(BUILDERS);

export function canRun3D() {
  if (typeof window === 'undefined' || typeof window.WebGL2RenderingContext === 'undefined') return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();   // only a test: give the context back
    return !!gl;
  } catch { return false; }
}

const idle = fn => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 200));

export function createStage(host, { roomView = createRoomView } = {}) {
  if (!canRun3D()) return null;
  const canvas = document.createElement('canvas');
  canvas.className = 'gl3d';
  const ROOM = { top: .6, side: .14, bottom: .24 };
  Object.assign(canvas.style, { inset: 'auto', left: `${-ROOM.side * 100}%`, top: `${-ROOM.top * 100}%`, width: `${(1 + ROOM.side * 2) * 100}%`, height: `${(1 + ROOM.top + ROOM.bottom) * 100}%` });
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return null; }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;   // keeps colours true
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.environment = studio(renderer);
  const camera = new THREE.PerspectiveCamera(26, 1, 1, 600);
  const key = new THREE.DirectionalLight(0xfff1df, 1.75); key.position.set(-34, 70, 42); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 10, far: 170 });
  key.shadow.radius = 5; key.shadow.bias = -.0003; key.shadow.normalBias = .05;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xe4eeff, .9); rim.position.set(46, 38, -46); scene.add(rim);
  liveIn(renderer, scene, { key, rim, changed: () => wake() });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.ShadowMaterial({ opacity: .24 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const soft = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: contactTex(), transparent: true, depthWrite: false }));
  soft.rotation.x = -Math.PI / 2; soft.position.y = .02; scene.add(soft);

  const S = { sag: { x: 0, v: 0 }, yaw: { x: 0, v: 0 }, pitch: { x: 0, v: 0 }, face: { x: -1, v: 0 } };
  const cache = new Map();                 // style -> Promise<player>
  let dev = null, style = null, want = false, waiters = [], pending = null, frameFit = null, raf = 0, last = 0, lastTick = 0, lastBusy = 0, skip = 0;
  let building = false, early = null, vol = .5, onAction = () => {}, onVolume = () => {}, hover = null, dpr = window.devicePixelRatio;
  // In focus the same player stands in its room instead of here: the room draws it, everything else stays as it is.
  let room = null, roomOn = false, roomBad = false, song = { track: null, color: undefined }, ms = 0, lyrics = null, nextUp = null, before = null, wordsOn = true, handOn = () => {};
  const inFocus = () => document.body.classList.contains('focus');
  const api = {
    thud(k = 4) { S.sag.v -= k; },
    started() {
      if (pending) { const p = pending; pending = null; dev.insert(p.track, p.color); return; }   // a newer song came while this one went in
      dev?.setPlaying(want);
      const w = waiters; waiters = []; w.forEach(f => f());
    },
  };

  const get = name => {
    if (!cache.has(name)) cache.set(name, BUILDERS[name]().then(m => m.build()));
    return cache.get(name);
  };
  // Build the other players now, and draw each once off screen so its shaders and textures are ready.
  let warmed = false;
  function warmTheRest() {
    if (warmed) return; warmed = true;
    const rt = new THREE.WebGLRenderTarget(64, 64);
    const queue = STYLES_3D.filter(s => s !== style);
    const step = () => {
      const name = queue.shift();
      if (!name) { rt.dispose(); return; }
      get(name).then(d => idle(() => {
        if (d !== dev) {
          const shown = dev?.root; if (shown) shown.visible = false;
          scene.add(d.root); d.root.position.y = 0;
          try { renderer.setRenderTarget(rt); renderer.render(scene, camera); } finally { renderer.setRenderTarget(null); }
          scene.remove(d.root); if (shown) shown.visible = true;
        }
        idle(step);
      })).catch(() => idle(step));
    };
    idle(step);
  }

  // the room next door is made ready while you are still at the shelf
  let aheadT = 0;
  function lookIn() {   // one picture with the player in it, so its own pieces are known there too
    scene.remove(dev.root); room.attach(dev);
    try { room.setSong(song.track, song.color); room.setNext(...(nextUp || [null])); if (before) room.setLast(...before); room.draw(0, ms); } finally { room.detach(); scene.add(dev.root); wake(); }
  }
  function ahead() {
    clearTimeout(aheadT); const name = style;
    aheadT = setTimeout(() => idle(async () => { if (style !== name || inFocus() || document.hidden) return; try { if (!(await self.prepareRoom())) return; await room.warm?.(); if (style === name) self.lookIn(); } catch { /* it is made ready on the way in, then */ } }), 1200);
  }
  // in the room the song is changed by the room itself: out of the player, into its sleeve, onto the pile, and the next one in
  function changeInRoom(track, color) {
    const r = room, done = r.change(track, color); if (nextUp?.[0] && nextUp[0].uri !== track?.uri) r.setNext(...(pending ? [pending.track, pending.color] : nextUp));
    done.then(() => { wake(); if (pending) { const p = pending; pending = null; if (roomOn && room === r) changeInRoom(p.track, p.color); else dev?.insert(p.track, p.color); return; } api.started(); });
  }
  async function openRoom() {
    if (roomBad || !inFocus() || !dev || typeof document === 'undefined') return;
    const name = style, player = dev;
    try {
      if (!room) { room = roomView(document.getElementById('library') || document.body); handOn(room.canvas); room.showWords(wordsOn); }
      if (await room.load(ROOM_OF[name]) === false) return;
    } catch (e) { console.warn('[room]', e.message); if (!room) roomBad = true; closeRoom(); return; }   // the plain focus view still works
    if (!inFocus() || style !== name || dev !== player) return;
    if (dev.busy) { dev.media.adopt?.(song.track, song.color); dev.adopt?.(song.track); setTimeout(() => api.started(), 0); }   // a song on its way in is simply there when you arrive
    scene.remove(player.root); room.attach(player);
    room.setLyrics(lyrics); room.setSong(song.track, song.color); room.setNext(...(nextUp || [null])); if (before) room.setLast(...before);
    roomOn = true; document.body.classList.add('room'); wake();
  }
  function closeRoom() {
    document.body.classList.remove('room');
    if (!roomOn) return;
    roomOn = false; room.hover(null); room.detach(); if (dev) scene.add(dev.root); size(); wake();
  }

  function fit() {
    if (!dev) return;
    // each player says where to stand; a narrower box stands further back
    const v = dev.view; frameFit = { R: v.dist * Math.max(1, 1.42 / camera.aspect), look: new THREE.Vector3(...v.look) };
    soft.scale.set(v.foot[0] * 1.3, v.foot[1] * 1.4, 1); if (!scene.userData.home) key.color.set(v.cool ? 0xffffff : 0xfff1df);
  }
  function size() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    // sharp enough for its size: in focus the box is scaled up 1.5x, so it draws more pixels only then
    renderer.setPixelRatio(Math.min((window.devicePixelRatio || 1) * (inFocus() ? 1.6 : 1.05), 3));
    // The picture reaches past the box (most of all above it), so an open lid or a song coming in is never cut off.
    const W = Math.round(w * (1 + ROOM.side * 2)), H = Math.round(h * (1 + ROOM.top + ROOM.bottom));
    renderer.setSize(W, H, false);
    camera.aspect = w / h; camera.setViewOffset(w, h, -Math.round(w * ROOM.side), -Math.round(h * ROOM.top), W, H);
    fit();
  }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(size) : null;
  ro?.observe(host);

  function tick(now) {
    raf = 0;
    if (document.hidden) { last = 0; lastTick = 0; return; }   // resumes on visibilitychange
    if (window.__retrofyHold) { raf = requestAnimationFrame(tick); return; }   // frame-by-frame checks drive it with advance()
    const dt = last ? Math.min(.2, (now - last) / 1000) : 1 / 60;          // since the last drawn frame
    const sdt = lastTick ? Math.min(.05, (now - lastTick) / 1000) : 1 / 60;  // since the last tick, for the springs
    lastTick = now;
    if (window.devicePixelRatio !== dpr) { dpr = window.devicePixelRatio; size(); }   // the page zoom changed (big screens)
    const t = now / 1000;
    const dark = document.body.classList.contains('dark');
    if (!scene.userData.home) { key.intensity = dark ? 1.15 : 1.75; scene.environmentIntensity = dark ? .52 : .9; } soft.material.opacity = dark ? 1 : .85;
    ground.material.opacity = dark ? .42 : .24;
    // the lean from deviceLife (degrees in CSS vars) turns into a small turn of the camera
    const cs = host.style;
    spring(S.yaw, (parseFloat(cs.getPropertyValue('--ry')) || 0) * .018, sdt, 1.1, .75);
    spring(S.pitch, -(parseFloat(cs.getPropertyValue('--rx')) || 0) * .012, sdt, 1.1, .75);
    spring(S.sag, 0, sdt, 3.2, .35);
    // on the shelf the player turns toward the shelf; in focus it faces you the way it was designed
    spring(S.face, inFocus() ? 1 : -1, sdt, .8, .85);
    // When nothing is happening (no song going in, not playing, nothing settling) draw a few frames a second only.
    const settling = Math.abs(S.sag.x) + Math.abs(S.sag.v) + Math.abs(S.yaw.v) + Math.abs(S.pitch.v) + Math.abs(S.face.v) > 1e-3;
    if (dev?.busy || settling || hover) lastBusy = now;
    // Full rate while something moves (a song going in, your hand, settling); 30 a second while it just plays
    // (a turning record or reels look the same); a few a second when nothing happens at all.
    const quiet = now - lastBusy > 3000, lively = dev?.busy || hover || settling || now - lastBusy < 600;
    const every = lively ? 0 : roomOn && room.ambient ? 15 : quiet && !want ? 160 : 31;
    if (last && now - last < every) { raf = requestAnimationFrame(tick); return; }
    last = now;
    if (dev && frameFit) {
      dev.update(dt, t, api);
      if (roomOn) { if (room.draw(dt, ms, { playing: want, hurry: !!pending })) lastBusy = now; raf = requestAnimationFrame(tick); return; }
      dev.body.position.y = S.sag.x * .25 + (dev.humming ? Math.sin(t * 2) * .05 : 0);
      const yaw = dev.view.yaw * S.face.x + S.yaw.x, pitch = dev.view.pitch + S.pitch.x, { R, look } = frameFit;
      camera.position.set(look.x + Math.sin(yaw) * Math.cos(pitch) * R, look.y + Math.sin(pitch) * R, look.z + Math.cos(yaw) * Math.cos(pitch) * R);
      camera.lookAt(look);
      renderer.render(scene, camera);
    }
    raf = requestAnimationFrame(tick);
  }
  // wake up and draw every frame again for a while (something changed)
  const wake = () => { lastBusy = performance.now(); skip = 0; if (!raf && !document.hidden) raf = requestAnimationFrame(tick); };
  document.addEventListener('visibilitychange', wake); onPhoto(wake);
  let wasFocus = inFocus();
  new MutationObserver(() => { if (inFocus() !== wasFocus) { wasFocus = inFocus(); size(); if (wasFocus) openRoom(); else closeRoom(); } wake(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });   // focus (sharper), dark

  // ---------- your hand on the player (focus mode only) ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function hit(e) {
    if (!dev?.controls || !inFocus()) return null;
    if (roomOn) { room.ndc(e, ndc); ray.setFromCamera(ndc, room.camera); }
    else {
      const r = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
    }
    const objs = dev.controls.map(c => c.obj);
    const h = ray.intersectObjects(objs, true)[0];
    if (!h) return roomOn && room.overLamp(ndc) ? { c: { obj: null }, action: 'lamp', label: 'Switch the lamp' } : null;
    const c = dev.controls.find(k => { let o = h.object; while (o) { if (o === k.obj) return true; o = o.parent; } return false; });
    if (!c) return null;
    const more = c.turn && !c.only ? ' · turn it for volume' : '';
    if (c.zone) { const z = c.zone(c.obj.worldToLocal(h.point.clone())); return z ? { c, action: z[0], label: z[1] + more } : (c.turn ? { c, action: null, label: 'Turn it for volume' } : null); }
    return { c, action: c.action, label: c.label + more };
  }
  // What your hand is over lights up a little, and a small label says what it does.
  let tip = null, lit = null;
  const glow = new THREE.Color(0x6ab8ff);
  function light(obj) {
    if (lit === obj) return;
    if (roomOn) { lit = obj; room.hover(obj); return; }
    lit?.traverse(m => { if (m.isMesh && m.userData.base) m.material = m.userData.base; });
    lit = obj;
    obj?.traverse(m => {
      if (!m.isMesh || !m.material?.emissive) return;
      if (!m.userData.base) { m.userData.base = m.material; m.userData.lit = m.material.clone(); m.userData.lit.emissive = glow; m.userData.lit.emissiveIntensity = .5; m.userData.lit.emissiveMap = null; }
      m.material = m.userData.lit;
    });
  }
  function showTip(h, e) {
    if (!tip) { tip = document.createElement('div'); tip.className = 'gl-tip'; document.body.appendChild(tip); }
    tip.classList.toggle('on', !!h);
    if (h) { tip.textContent = h.label; tip.style.left = `${e.clientX + 16}px`; tip.style.top = `${e.clientY + 18}px`; }
  }
  // Turning a dial, knob or click wheel changes the volume; the scroll wheel over the player does too.
  let turning = null, turned = false, sayTimer = 0, at = { x: 0, y: 0 };
  const angleAt = (c, e) => {
    if (roomOn) { const q = room.toScreen(c.obj.getWorldPosition(new THREE.Vector3())); return Math.atan2(e.clientY - q.y, e.clientX - q.x); }
    const r = canvas.getBoundingClientRect(), p = c.obj.getWorldPosition(new THREE.Vector3()).project(camera);
    return Math.atan2(e.clientY - (r.top + (1 - p.y) / 2 * r.height), e.clientX - (r.left + (p.x + 1) / 2 * r.width));
  };
  const stopTurn = () => { turning = null; };
  const leaveHand = () => { hover = null; canvas.style.cursor = ''; if (room) room.canvas.style.cursor = ''; light(null); showTip(null); };
  new MutationObserver(() => { if (!inFocus()) leaveHand(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  handOn = el => {
    el.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      const h = hit(e);
      turned = false;
      if (!h?.c.turn && !h?.c.slide) return;
      turning = { c: h.c, a: angleAt(h.c, e), y: e.clientY, sum: 0 };
      el.setPointerCapture?.(e.pointerId);
    });
    el.addEventListener('pointerup', stopTurn); el.addEventListener('pointercancel', stopTurn);
    el.addEventListener('wheel', e => {
      if (!inFocus() || !dev) return;
      e.preventDefault(); e.stopPropagation();
      at = { x: e.clientX, y: e.clientY };
      onVolume(e.deltaY < 0 ? .04 : -.04);
    }, { passive: false });
    el.addEventListener('pointermove', e => {
      at = { x: e.clientX, y: e.clientY };
      if (turning?.c.slide) {                    // a slider: up is louder
        const d = turning.y - e.clientY; turning.y = e.clientY; turning.sum += Math.abs(d); if (turning.sum > 3) turned = true;
        onVolume(d / 130); wake(); return;
      }
      if (turning) {
        const a = angleAt(turning.c, e);
        let da = a - turning.a; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
        turning.a = a; turning.sum += da;
        if (Math.abs(turning.sum) > .2) turned = true;
        if (turned) { turning.c.spin?.(da); onVolume(da / (2 * Math.PI) * .6); lastBusy = performance.now(); wake(); }
        return;
      }
      const h = hit(e);
      hover = h;
      el.style.cursor = h ? 'pointer' : '';
      light(h?.c.obj || null); showTip(h, e);
      if (h) wake();
    });
    el.addEventListener('pointerleave', leaveHand);
    el.addEventListener('click', e => {
      const h = hit(e);
      if (!h || !dev) return;
      e.stopPropagation();                      // a press on the player is not a click that leaves focus
      if (turned || !h.action) { turned = false; return; }   // that was a turn, not a press
      if (h.action === 'lamp') { room.switchLamp(); wake(); return; }
      h.c.press?.(); if (roomOn) room.pressed();
      lastBusy = performance.now(); wake();
      if (h.action === 'vol+' || h.action === 'vol-') { onVolume(h.action === 'vol+' ? .05 : -.05); return; }
      if (h.action === 'lid' && roomOn) { onAction('toggle', h.action); return; }
      if (h.action === 'lid') {
        if (dev.setLid?.(!dev.lidOpen)) onAction(dev.lidOpen ? 'pause' : 'play', h.action);
        return;
      }
      if ((h.action === 'toggle' || h.action === 'play') && dev.lidOpen) { dev.setLid(false); onAction('play', h.action); return; }
      onAction(h.action, h.action);
    });
  };
  handOn(canvas);

  function dispose(obj) {
    obj.traverse(o => {
      o.geometry?.dispose?.();
      for (const m of [].concat(o.material || [])) { for (const k in m) if (m[k]?.isTexture) m[k].dispose(); m.dispose?.(); }
    });
  }

  const self = {
    canvas,
    get style() { return style; },
    get busy() { return !!dev?.busy || (roomOn && !!room.busy); },
    set onAction(fn) { onAction = typeof fn === 'function' ? fn : () => {}; },
    set onVolume(fn) { onVolume = typeof fn === 'function' ? fn : () => {}; },
    // A short word next to your hand (the volume while you turn it).
    say(text) {
      if (!inFocus()) return;
      if (!tip) { tip = document.createElement('div'); tip.className = 'gl-tip'; document.body.appendChild(tip); }
      tip.textContent = text; tip.classList.add('on');
      tip.style.left = `${at.x + 16}px`; tip.style.top = `${at.y + 18}px`;
      clearTimeout(sayTimer); sayTimer = setTimeout(() => { if (!hover) tip.classList.remove('on'); else tip.textContent = hover.label; }, 1200);
    },
    // Put a player on the stage. A player already built is shown at once.
    async show(name, track = null, color) {
      if (!BUILDERS[name]) name = 'turntable';
      if (name === style && dev) return;
      style = name; song = { track, color };
      if (roomOn) { roomOn = false; room.detach(); }
      building = true;
      const next = await get(name);
      if (style !== name) return;              // another era was picked while this one was building
      building = false; if (early) { ({ track, color } = early); early = null; song = { track, color }; }
      if (dev && dev !== next) { dev.setPlaying(false); scene.remove(dev.root); }
      dev = next; scene.add(dev.root); dev.setVolume?.(vol);
      if (track) { dev.place(track, color); dev.setPlaying(want); } else if (dev.loaded) dev.eject?.();
      size(); wake(); openRoom();
      warmTheRest(); ahead();
    },
    // The song goes in: the old media comes out while the new one is brought in, like a hand trading one for another.
    insert(track, color) {
      if (song.track && song.track.uri !== track?.uri) before = [song.track, song.color];
      song = { track, color }; nextUp = null;   // what comes after this one is said right after
      if (roomOn && dev && !building) return new Promise(res => { waiters.push(res); if (room.busy) { pending = { track, color }; room.setNext(track, color); } else changeInRoom(track, color); wake(); });
      if (!dev) { early = { track, color }; return Promise.resolve(); }   // the player is still being built: it will be there already
      if (building) early = { track, color };   // the next era's player is on its way and should hold this one too
      return new Promise(res => {
        waiters.push(res);
        if (dev.busy) pending = { track, color }; else dev.insert(track, color);
        lastBusy = performance.now(); wake();
      });
    },
    eject() { song = { track: null }; if (roomOn) room.setSong(null); early = null; if (building) early = { track: null }; dev?.eject?.(); wake(); },
    setPlaying(on) { want = !!on; if (dev && !dev.busy && !(roomOn && room.busy)) dev.setPlaying(want); wake(); },
    setLcd(text) { dev?.setLcd?.(text); },
    setProgress(f, at) { if (Number.isFinite(at)) ms = at; dev?.setProgress?.(f, at); },
    // the room is loaded before it is walked into, so there is no wait inside
    prepareRoom() { if (roomBad) return null; try { if (!room) { room = roomView(document.getElementById('library') || document.body); handOn(room.canvas); room.showWords(wordsOn); } return room.load(ROOM_OF[style]).catch(() => false); } catch { roomBad = true; return null; } },
    get roomOpen() { return roomOn; },
    // one picture of the room at the window's size, before anyone sees it
    lookIn() { if (room?.ready && room.warm && dev && !dev.busy && !building && !roomOn && !inFocus()) lookIn(); },
    // you come in from the side; `sec` is how long the way is
    comeIn(sec) { if (!roomOn) return; const t0 = performance.now(); let was = 1; const go = () => { const u = clamp((performance.now() - t0) / 1000 / sec), k = (1 - u) ** 3; if (!roomOn) return; room.slide(u >= 1 ? 0 : k, u >= 1 ? 0 : (was - k) * 60); was = k; wake(); if (u < 1) requestAnimationFrame(go); }; go(); },
    setLyrics(l) { lyrics = l; room?.setLyrics(l); wake(); },
    setNext(track, color) { nextUp = [track, color]; if (roomOn) { room.setNext(...(pending ? [pending.track, pending.color] : nextUp)); wake(); } },
    showWords(on) { wordsOn = !!on; room?.showWords(wordsOn); wake(); },
    // the level shows on the player's own slider, knobs or dial
    setVolume(v) { vol = clamp(v); dev?.setVolume?.(vol); wake(); },
    thud(k) { api.thud(k); wake(); },
    // Where the media sits, on screen: where a song dropped by hand should go.
    seatRect() {
      const r = canvas.getBoundingClientRect();
      if (!dev?.seatPoint || !r.width) return r;
      const p = dev.body.localToWorld(dev.seatPoint.clone()).project(camera);
      const x = r.left + (p.x + 1) / 2 * r.width, y = r.top + (1 - p.y) / 2 * r.height, s = Math.min(r.width / (1 + ROOM.side * 2), r.height / (1 + ROOM.top + ROOM.bottom)) * .34;
      return new DOMRect(x - s / 2, y - s / 2, s, s);
    },
    // For frame-by-frame checks: run the player forward by `sec` in small steps and draw once.
    advance(sec, step = 1 / 60) {
      if (!dev || !frameFit) return;
      if (roomOn) { for (let t = 0; t < sec; t += step) { dev.update(step, performance.now() / 1000 + t, api); room.draw(step, ms, { playing: want, hurry: !!pending }); } return; }
      for (let t = 0; t < sec; t += step) { dev.update(step, performance.now() / 1000 + t, api); spring(S.face, inFocus() ? 1 : -1, step, .8, .85); spring(S.sag, 0, step, 3.2, .35); }
      dev.body.position.y = S.sag.x * .25;
      const yaw = dev.view.yaw * S.face.x, pitch = dev.view.pitch, { R, look } = frameFit;
      camera.position.set(look.x + Math.sin(yaw) * Math.cos(pitch) * R, look.y + Math.sin(pitch) * R, look.z + Math.cos(yaw) * Math.cos(pitch) * R);
      camera.lookAt(look); renderer.render(scene, camera);
    },
    destroy() { room?.destroy(); cancelAnimationFrame(raf); ro?.disconnect(); document.removeEventListener('visibilitychange', wake); cache.forEach(p => p.then(d => dispose(d.root))); renderer.dispose(); canvas.remove(); },
  };
  return self;
}
