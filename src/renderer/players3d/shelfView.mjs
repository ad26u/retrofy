// The shelf in real 3D: a board across the room in the era's material, with the songs standing on it.
// shelf3d.mjs still decides everything (which one is in front, scrolling, dragging, dropping); this only draws it.
// It draws only while something moves, so a still shelf costs nothing.
import * as K from './pro.mjs';
import { caseMaker } from './cases.mjs';
import { shelfPose, SHELF_FEEL } from '../shelfLayout.mjs';
import { colorFor } from '../eras.mjs';
import { liveIn, VIEW } from './home.mjs';
const { THREE, RoundedBoxGeometry, std, phy, rr, ext, slab, lathe, put, grp, many, tex, print, F, brush, wood, studio, clamp, eout } = K;

const U = 10;                    // px per unit at scale 1
const FAR = 150, EYE = 25;       // how far the camera stands, and how high above the board (units)
const FRONT = 11, BACK = -29;    // the board's front and back edge
const NEAR = 2;                  // cases this close to the front get a sharp cover and what's inside
// Putting a playlist up (seconds): the songs are carried as one stack, set down, and spread out from behind the front one.
const FLY = .72, OPEN = .66, SLIDE = .6, FAN = .2, PULL = FLY + .16, WHOLE = PULL + .52, HELD = 4;   // HELD: how many you see in the stack
const LEAVE = 1.65;              // the way back is the same, that much faster
const soft = (a, b, u) => { const x = clamp((u - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); };
const settleOut = u => 1 - Math.pow(1 - clamp(u), 3.6);

// ---------- the boards ----------
function board(theme) {
  const g = new THREE.Group(), L = 330, D = FRONT - BACK, ZC = (FRONT + BACK) / 2, brass = std({ color: 0xe0b562, metalness: 1, roughness: .24 }), chrome = std({ color: 0xc4c8d4, metalness: 1, roughness: .16 });
  // a board with rounded front edges: its cross-section pulled along the wall
  const bar = (h, r, mat, y = 0) => { const s = rr(D, h, r); const m = ext(s, L, .01, 1, 10).translate(0, 0, -L / 2).rotateY(Math.PI / 2); mat.dispose(); return put(g, m, new THREE.ShadowMaterial({ opacity: .42 }), [0, y - h / 2, ZC], null, false).receiveShadow = true; };   // the board itself is in the wall's picture; here it only takes the songs' shadows
  const sign = (x, y, z, w, h, r, d, mat, draw, b = .12) => { const q = grp(g, [x, y, z]); put(q, ext(rr(w, h, r), d, b, 5), mat); print(q, w - .4, h - .3, draw, [0, 0, d + .012]); return q; };
  const word = (c, w, h, ink, size, gap = .5, font = F, weight = 700) => { c.fillStyle = ink; c.font = `${weight} ${size}px ${font}`; c.textAlign = 'center'; c.letterSpacing = `${gap}px`; c.fillText('RETROFY', w / 2 + gap / 2, h / 2 + .04); };
  let H = 4, gloss = 0;
  if (theme === 'vinyls') {
    H = 5; bar(H, 1.1, phy({ ...wood('walnut', { rep: [1 / 62, 1 / 62], depth: .8 }), roughness: 1, clearcoat: .2, clearcoatRoughness: .3, envMapIntensity: .6 }));
    const s = sign(0, -H / 2, FRONT, 15, 2.7, .3, .3, brass, (c, a, b) => { c.shadowColor = 'rgba(255,240,200,.8)'; c.shadowOffsetY = 1.5; word(c, a, b, '#4a2f0c', 1.35, .75, '"DM Serif Display", Georgia, serif', 400); });
    many(s, lathe([[0, 0], [.26, 0], [.22, .12], [0, .16]], 20).rotateX(Math.PI / 2), std({ color: 0xa87a30, metalness: 1, roughness: .3 }), 2, (o, i) => o.position.set(i ? 6.7 : -6.7, 0, .3));
  } else if (theme === 'y2k') {
    H = 3.4; gloss = .3; bar(H, .9, phy({ color: 0xbfeee6, roughness: .03, transparent: true, opacity: .42, clearcoat: 1, clearcoatRoughness: .01 }));
    sign(0, -H - 2.6, FRONT - 2.4, 18.4, 3, 1.45, .9, phy({ color: 0xf6eaff, metalness: .9, roughness: .12, iridescence: 1, iridescenceIOR: 1.6 }), (c, a, b) => word(c, a, b, '#4b2a92', 1.5, .45, 'Syne, Arial, sans-serif', 800), .4);
    for (const x of [-7, 7]) put(g, new THREE.CylinderGeometry(.11, .11, 1.7, 12), chrome, [x, -H - .6, FRONT - 2], null, false);
  } else if (theme === 'aero') {
    H = 3.4; gloss = .26; bar(H, 1.2, phy({ color: 0xffffff, roughness: .08, clearcoat: 1, clearcoatRoughness: .02 }));
    sign(0, -H - 2.2, FRONT - 1.6, 16.6, 3, 1.48, 1, phy({ color: 0x1287ea, roughness: .08, clearcoat: 1, clearcoatRoughness: .01, sheen: .5 }), (c, a, b) => word(c, a, b, '#fff', 1.35, .7, '"Nunito Sans", Arial, sans-serif', 800), .46);
  } else if (theme === 'tokyo') {
    H = 3.4; gloss = .12; bar(H, .5, phy({ ...wood('oak', { rep: [1 / 62, 1 / 62], depth: .7 }), roughness: .95, clearcoat: .15, clearcoatRoughness: .35, envMapIntensity: .8 }));
    const s = sign(0, -H - 2.3, FRONT - 2, 16, 3, .16, .22, std({ color: 0xfbf7ee, roughness: .8 }), (c, a, b) => { c.fillStyle = '#d2321f'; c.beginPath(); c.roundRect(.7, .5, 1.75, 1.75, .28); c.fill(); c.fillStyle = '#fff'; c.font = '700 1.2px serif'; c.textAlign = 'center'; c.fillText('音', 1.58, 1.42); c.translate(1.2, 0); word(c, a, b, '#26231d', 1.25, .6, '"Zen Maru Gothic", sans-serif', 700); }, .05);
    for (const x of [-6.6, 6.6]) put(s, new THREE.CylinderGeometry(.07, .07, 1.6, 10), brass, [x, 2, .1], null, false);
  } else {
    H = 3; gloss = .12; bar(H, .8, phy({ color: 0x0a0b0d, roughness: .05, clearcoat: 1, clearcoatRoughness: .01, envMapIntensity: .22 }));
    sign(0, -H - 1.9, FRONT - 1.6, 14.4, 2.5, .5, .4, phy({ color: 0xe9ebee, metalness: 1, roughness: .34, roughnessMap: brush(), anisotropy: .6 }), (c, a, b) => word(c, a, b, '#3a3d42', 1.1, .62));
  }
  return { g, H, gloss };
}

export function createShelfView(host, { below = () => 0 } = {}) {
  const canvas = document.createElement('canvas'); canvas.className = 'shelf-gl'; canvas.setAttribute('aria-hidden', 'true');
  let R; try { R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return null; }
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.02; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.autoClear = false;
  host.appendChild(canvas);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 2, 10, 400), songs = new THREE.Group(), room = new THREE.Group(); scene.add(songs, room);
  scene.environment = studio(R);
  const key = new THREE.DirectionalLight(0xfff1df, 1.8); key.position.set(-34, 74, 66); key.castShadow = true; key.shadow.mapSize.set(4096, 1536);
  Object.assign(key.shadow.camera, { left: -90, right: 90, top: 70, bottom: -46, near: 10, far: 190 }); key.shadow.radius = 5; key.shadow.bias = -.0004; key.shadow.normalBias = .04; scene.add(key);
  const rim = new THREE.DirectionalLight(0xe4eeff, .8); rim.position.set(60, 40, -30); scene.add(rim);
  liveIn(R, scene, { key, rim, changed: () => { plank?.g.traverse(m => { if (m.material?.envMap) m.material.envMap = scene.environment; }); redraw(); } });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(400, 120), new THREE.ShadowMaterial({ opacity: .16 })); wall.position.set(0, 30, BACK - 1);
  // the shadow on the wall fades out below the board, so it never ends in a line
  wall.material.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('void main() {', 'varying float wy;\nvoid main() {\nwy = position.y + 30.;'); q.fragmentShader = q.fragmentShader.replace('void main() {', 'varying float wy;\nvoid main() {').replace('opacity * (', 'opacity * smoothstep( -3., 3., wy ) * ('); };
  wall.receiveShadow = true; room.add(wall);

  K.onPhoto(() => redraw());
  let theme = null, maker = null, plank = null, items = [], cases = new Map(), playing = null, w = 0, h = 0, k = 1, top = 0, last = null, hovered = -1, deal = null, out = null, away = false, slow = 0, want = 0;
  const colour = t => colorFor(theme, t);
  const redraw = () => { if (!want) want = requestAnimationFrame(() => { want = 0; if (last) draw(); }); };

  // Songs that leave are let go only after the new ones have been drawn: the graphics card then keeps what it
  // already learned about their materials, and nothing stutters.
  let leaving = [];
  function clear() { cases.forEach(c => { songs.remove(c.root); leaving.push(c); }); cases.clear(); }
  function letGo() { leaving.forEach(c => c.dispose()); leaving = []; }
  function dispose(o) { o.traverse(m => { m.geometry?.dispose?.(); for (const q of [].concat(m.material || [])) { for (const n in q) if (q[n]?.isTexture) q[n].dispose(); q.dispose?.(); } }); }
  function size(scale) {
    k = scale; const r = host.getBoundingClientRect(); if (!r.width) return;
    w = r.width; h = Math.round(Math.max(r.bottom + 60 * k, below() || 0)); top = r.top + r.height * .752;       // the board's top, where the drawn shelf had it
    // the wall's picture was taken from exactly here: same eye, same board
    const px = U * k, st = document.body.style, W = Math.max(VIEW.w * px, w); st.setProperty('--home-w', `${W}px`); st.setProperty('--home-h', `${(VIEW.up + VIEW.down) * px}px`); st.setProperty('--home-x', `${r.left + w / 2 - W / 2}px`); st.setProperty('--home-y', `${top - VIEW.up * px}px`);
    canvas.style.height = `${h}px`; canvas.style.top = `${-r.top}px`;
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); R.setSize(w, h, false);
    const pr = R.getPixelRatio(); mirror.setSize(Math.ceil(w * pr / 2), Math.ceil(h * pr / 2)); sheen.material.uniforms.size.value.set(w * pr, h * pr);
    const half = w / 2 / (U * k) * 1.8 + 40, q = key.shadow.camera; q.left = -half; q.right = half; q.updateProjectionMatrix();
  }
  // The eye is straight ahead, a little above the board; leaning moves the eye, so near things slide past far ones.
  function look(tx, ty) {
    const n = cam.near, u = n / FAR / (U * k), ex = tx, ey = EYE + ty; cam.position.set(ex, ey, FAR); cam.rotation.set(0, 0, 0); cam.updateMatrixWorld();
    const l = -w / 2 * u - ex * n / FAR, r = w / 2 * u - ex * n / FAR, t = (top * u) - ey * n / FAR, b = t - h * u;
    cam.projectionMatrix.makePerspective(l, r, t, b, n, cam.far); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }
  // A spot on the page (px) as a place in the room, z units in front of the shelf's middle.
  function placeAt(X, Y, z) {
    const f = (FAR - z) / FAR, { x: ex, y: ey } = cam.position;
    return [ex + ((X - w / 2) / (U * k) - ex) * f, ey + ((top - Y) / (U * k) - ey) * f];
  }
  // The stack on its way between a crate and the shelf. It comes up in front of the board, over its edge, and is
  // set down where the front song stands: never through the wood. at: where it was lifted out of the crate.
  const Z0 = () => FRONT + 12 + maker.D;
  function route(at) {
    const z = Z0(), a = at || { x: -260 * k, y: h - 40, h: 100 * k, ry: 0, poses: null };
    return { ...a, z, size: a.h / (maker.H * U * k * FAR / (FAR - z)) };
  }
  const E = new THREE.Euler(), O = new THREE.Vector3(), LAID = [{ dx: 0, dy: 0, dz: 0, rx: -.24, rz: 0 }, { dx: .5, dy: .5, dz: -3.4, rx: -.2, rz: .025 }, { dx: -.5, dy: 1, dz: -6.8, rx: -.15, rz: -.025 }, { dx: .5, dy: 1.5, dz: -10, rx: -.1, rz: .025 }];
  // One case at time t of the trip (0: lifted out of the crate, WHOLE: standing on the shelf). n: its place in the stack.
  function carried(c, i, i0, p, n, many, rt, t) {
    const o = c.root, u = clamp(t / FLY), a = 1 - p.pull;
    if (n && n >= HELD && t < OPEN) { o.visible = false; return; }
    o.visible = true;
    if (!n || (n < HELD && t < FLY)) {
      const [x0, y0] = placeAt(rt.x, rt.y, rt.z), go = soft(0, .92, u), up = soft(0, .7, u), over = soft(.5, .94, u), down = soft(.66, 1, u), sc = rt.size + (1 - rt.size) * soft(.02, .8, u);
      const x = x0 * (1 - go), y = y0 + (5 - y0) * up - 5 * down, z = rt.z + (5.4 - rt.z) * over, q = (rt.poses || LAID)[n] || LAID[n], loose = 1 - soft(0, .5, u), swing = Math.sin(Math.PI * clamp(u * 1.08));
      const rock = t > FLY ? .035 * Math.exp(-7 * (t - FLY)) * Math.sin(17 * (t - FLY)) : 0;
      const rx = q.rx * loose - .055 * soft(.6, 1, u) - swing * .05 - rock, ry = (rt.ry || 0) * loose + swing * clamp(x0 / 90, -1, 1) * -.16, rz = swing * clamp(x0 / 90, -1, 1) * .05;
      // behind the front song: loose as they lay in the crate, then squared up, then stepping back and turning where nobody sees
      const back = soft(.74, .92, u), turn = soft(.88, 1, u);
      O.set(q.dx * loose, q.dy * loose, q.dz * loose - maker.D * 1.04 * n * (1 - loose)).multiplyScalar(sc).applyEuler(E.set(rx, ry, rz));
      o.position.set(x + O.x * (1 - back), y + O.y * (1 - back), n ? (z + O.z) * (1 - back) - 13 * back : z + O.z);
      o.rotation.set(rx * (1 - back * (n ? 1 : 0)), ry + (n ? p.ry * Math.PI / 180 * turn : 0), rz + q.rz * loose, 'YXZ'); o.scale.setScalar(sc);
    }
    if (n && t >= OPEN) {                                           // out from behind it, the far end first
      const go = OPEN + FAN * (1 - n / many), s = settleOut((t - (n < HELD ? Math.max(FLY, go) : go)) / SLIDE);
      if (t >= FLY || n >= HELD) { o.position.set(p.x / U * s, 0, a * -13 + (1 - a) * 5.4); o.rotation.set(0, p.ry * Math.PI / 180, 0, 'YXZ'); o.scale.setScalar(1); }
      if (n >= HELD) o.visible = s > .002 || t > FLY + .1;
    }
    c.pull(p.pull * settleOut((t - PULL) / .5));
  }
  const order = (i, i0, last) => (i >= i0 ? i - i0 : last - i0 + (i0 - i));   // the ones to the right come first
  function pose(s, back = 0) {
    const f = SHELF_FEEL[theme], i0 = Math.round(s.f), many = Math.max(1, cases.size - 1);
    for (const [i, c] of cases) {
      const p = shelfPose(i - s.f, f), a = 1 - p.pull, o = c.root; c.lift = c.lift ?? 0;
      c.taken(i === s.dragI || (!!playing && items[i]?.uri === playing));
      if (deal) { carried(c, i, i0, p, order(i, i0, items.length - 1), many, deal.route, deal.t - back); continue; }
      // it stands on the board: in front it comes to the edge and leans back a touch; the others stand turned, spine out
      o.visible = true; o.scale.setScalar(1); o.position.set(p.x / U, c.lift, a * -13 + (1 - a) * 5.4); o.rotation.set(-.055 * p.pull, p.ry * Math.PI / 180, 0, 'YXZ');
      c.pull(p.pull);
    }
    if (out) for (const [i, c] of out.cases) carried(c, i, out.i0, shelfPose(i - out.i0, f), order(i, out.i0, out.last), Math.max(1, out.cases.size - 1), out.route, out.t + back * LEAVE);
  }
  function sync(s) {
    if (away) return false;                          // gathered up: nothing stands here until the next songs come
    const c0 = Math.round(s.f), span = Math.ceil((w / 2 / k - SHELF_FEEL[theme].g1) / SHELF_FEEL[theme].g) + 3;
    for (const [i, c] of cases) if (Math.abs(i - c0) > span + 3 && i !== s.dragI) { c.dispose(); cases.delete(i); }
    // a few new ones each frame, the nearest first, so filling a whole shelf never holds up a frame
    const need = []; for (let i = Math.max(0, c0 - span); i <= Math.min(items.length - 1, c0 + span); i++) if (!cases.has(i)) need.push(i);
    need.sort((a, b) => Math.abs(a - s.f) - Math.abs(b - s.f));
    for (const i of need.splice(0, 4)) { const c = maker.make(items[i], colour(items[i]), redraw); c.i = i; cases.set(i, c); songs.add(c.root); }
    for (const [i, c] of cases) c.near(Math.abs(i - s.f) < NEAR || i === s.dragI);
    return need.length > 0;
  }
  function paint(target = null) {
    const pr = target ? 1 : R.getPixelRatio(); sheen.material.uniforms.size.value.set(w * pr, h * pr);
    R.setRenderTarget(target); R.setClearColor(0, 0); R.clear();
    R.render(scene, cam);
  }
  // Pictures drawn on the way to the screen hold finished colours, exactly as the screen would get them: clear cases
  // then look the same moving, mirrored and standing still (and no material has to be prepared a second time).
  const finished = t => { t.isXRRenderTarget = true; t.texture.colorSpace = THREE.SRGBColorSpace; return t; };
  // What a glossy board mirrors: the songs upside down, drawn small (so it is a little soft) and laid on its top.
  const mirror = finished(new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
  const sheen = new THREE.Mesh(new THREE.PlaneGeometry(330, FRONT - BACK - .8).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: { t: { value: mirror.texture }, size: { value: new THREE.Vector2(1, 1) }, k: { value: 0 } }, transparent: true, premultipliedAlpha: true, depthWrite: false,
    vertexShader: 'varying float z;void main(){z=position.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform sampler2D t;uniform vec2 size;uniform float k;varying float z;void main(){vec2 p=gl_FragCoord.xy/size,o=1.6/size;vec4 c=(texture2D(t,p)*2.+texture2D(t,p+o)+texture2D(t,p-o)+texture2D(t,p+vec2(o.x,-o.y))+texture2D(t,p+vec2(-o.x,o.y)))/6.;float a=c.a*k;gl_FragColor=vec4(c.rgb/max(c.a,1e-3)*a,a);}', toneMapped: false,
  })); sheen.position.set(0, .03, (FRONT + BACK) / 2); sheen.renderOrder = 3; room.add(sheen);
  function reflect() {
    sheen.visible = !!plank.gloss; if (!plank.gloss) return; sheen.material.uniforms.k.value = plank.gloss;
    const under = songs.children.filter(o => o.visible && o.position.y < -.3); under.forEach(o => { o.visible = false; });   // still below the board: not in its mirror
    room.visible = false; songs.scale.y = -1; R.shadowMap.autoUpdate = false; R.setRenderTarget(mirror); R.setClearColor(0, 0); R.clear(); R.render(scene, cam);
    under.forEach(o => { o.visible = true; }); songs.scale.y = 1; room.visible = true; R.shadowMap.autoUpdate = true; R.setRenderTarget(null);
  }
  function draw() { if (scene.userData.home) { wall.material.opacity = .2; look(last.tx, last.ty); pose(last); reflect(); if ((deal || out) && blur) smear(blur); else paint(); return; } const dark = document.body.classList.contains('dark'); const dim = theme === 'tokyo' ? .62 : 1; key.intensity = dark ? 1.05 * dim : 1.8; scene.environmentIntensity = dark ? .42 * dim : .9; wall.material.opacity = dark ? .3 : .16; look(last.tx, last.ty); pose(last); reflect(); if ((deal || out) && blur) smear(blur); else paint(); }

  // Motion blur, the way a camera does it: several moments inside one frame, averaged.
  const N = 6; let blur = null, kit = null;
  function blurKit(W = Math.ceil(w), H = Math.ceil(h)) {   // it is moving: one pixel per pixel is plenty
    if (kit) { kit.one.setSize(W, H); kit.sum.setSize(W, H); return kit; }
    const o = { type: THREE.HalfFloatType, samples: 4 };
    const one = finished(new THREE.WebGLRenderTarget(W, H, o)), sum = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false });
    const q = new THREE.Scene(), oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
    const add = new THREE.ShaderMaterial({ uniforms: { t: { value: one.texture } }, vertexShader: vs, fragmentShader: `uniform sampler2D t;varying vec2 u;void main(){gl_FragColor=clamp(texture2D(t,u),0.,1.)/${N}.;}`, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, toneMapped: false });
    const show = new THREE.ShaderMaterial({ uniforms: { t: { value: sum.texture } }, vertexShader: vs, fragmentShader: 'uniform sampler2D t;varying vec2 u;void main(){gl_FragColor=texture2D(t,u);}', toneMapped: false, blending: THREE.NoBlending, depthTest: false, depthWrite: false });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), add); m.frustumCulled = false; q.add(m);
    return kit = { one, sum, q, oc, m, add, show, free() { one.setSize(1, 1); sum.setSize(1, 1); } };
  }
  // The blur draws into a picture first, which the graphics card has to prepare for: done once, while nothing moves.
  let warmed = null;
  function warm() {
    if (warmed === theme || deal || out || !last || !cases.size) return; warmed = theme;
    (window.requestIdleCallback || setTimeout)(() => { if (deal || out || !last) return; try { const b = blurKit(64, 32); smear(b); b.free(); draw(); } catch { /* it will do it when needed */ } });
  }
  function smear(blur) {
    R.setRenderTarget(blur.sum); R.setClearColor(0, 0); R.clear();
    for (let n = 0; n < N; n++) { pose(last, n / N * .011); paint(blur.one); R.shadowMap.autoUpdate = false; R.setRenderTarget(blur.sum); blur.m.material = blur.add; R.render(blur.q, blur.oc); }
    R.shadowMap.autoUpdate = true; R.setRenderTarget(null); R.clear(); blur.m.material = blur.show; R.render(blur.q, blur.oc);
  }

  // the ones that were taken off the shelf are back at their crate
  function home() { if (!out) return; const o = out; out = null; o.cases.forEach(c => { songs.remove(c.root); leaving.push(c); }); o.done(); }

  const ray = new THREE.Raycaster(), P = new THREE.Vector3();
  const box = i => { const c = cases.get(i); if (!c) return null; c.root.updateMatrixWorld(); let a = 1e9, b = 1e9, x = -1e9, y = -1e9; const r = canvas.getBoundingClientRect(); for (const sx of [-1, 1]) for (const sy of [0, 1]) { P.set(sx * maker.W / 2, sy * maker.H, maker.D / 2).applyMatrix4(c.root.matrixWorld).project(cam); const X = r.left + (P.x + 1) / 2 * r.width, Y = r.top + (1 - P.y) / 2 * r.height; a = Math.min(a, X); x = Math.max(x, X); b = Math.min(b, Y); y = Math.max(y, Y); } return new DOMRect(a, b, x - a, y - b); };

  return {
    canvas,
    get dealing() { return !!deal; },
    setTheme(t) { if (t === theme) return; home(); clear(); letGo(); maker?.dispose(); theme = t; maker = caseMaker(t); if (plank) { room.remove(plank.g); dispose(plank.g); } plank = board(t); room.add(plank.g); plank.g.traverse(m => { if (m.material?.metalness > .5) { m.material.envMap = scene.environment; m.material.envMapIntensity = 3.2; } else if (m.material?.envMapIntensity < 1) m.material.envMap = scene.environment; }); key.color.set({ vinyls: 0xffeed8, tokyo: 0xfff3e2 }[t] || 0xf6f9ff); },
    setItems(list, { grow = false } = {}) { items = list; away = false; if (!grow) clear(); else for (const [i, c] of cases) if (items[i] !== c.track) { c.dispose(); cases.delete(i); } },
    resize(scale) { size(scale); if (last) redraw(); },
    markPlaying(uri) { playing = uri; if (last) redraw(); },
    // s: { f, tx, ty, dragI }; returns true while its own small motions go on
    frame(s, dt, real = dt) {
      if ((deal || out) && blur && real > .045 && ++slow > 2) { blur.free(); blur = null; }   // a slow machine: smooth beats blurred
      last = s; if (!w) return false; const filling = sync(s); let busy = filling;
      for (const [i, c] of cases) { const to = i === hovered && s.dragI < 0 && Math.abs(i - s.f) >= .5 ? .9 : 0; c.lift = K.ease(c.lift ?? 0, 14, to, dt); if (Math.abs(c.lift - to) > .01) busy = true; }
      if (deal) { if (!filling || deal.t < OPEN * .9) deal.t += dt; if (deal.t > deal.end) deal = null; busy = true; }
      if (out) { out.t -= dt * LEAVE; if (out.t <= 0) home(); busy = true; }
      if (blur && !deal && !out) { blur.free(); blur = null; }
      draw(); if (leaving.length && (cases.size || !out)) letGo(); if (!busy) warm(); return busy;
    },
    pick(x, y) { const r = canvas.getBoundingClientRect(); if (!w || !last) return -1; ray.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), cam); const o = [...cases.values()].map(c => c.box), hit = ray.intersectObjects(o, true)[0]; if (!hit) return -1; let n = hit.object; for (;;) { const c = [...cases.values()].find(q => q.box === n); if (c) return c.i; n = n.parent; if (!n) return -1; } },
    hover(i) { if (i === hovered) return false; hovered = i; return true; },
    rect: box,
    zone() { const r = canvas.getBoundingClientRect(); return { left: 0, right: w, top: r.top + top - 270 * k, bottom: r.top + top + 40 * k }; },
    // The songs are carried up from their crate as one stack, set down, and spread along the board.
    deal({ from = null } = {}) {
      if (!last || !items.length) return 0; look(last.tx, last.ty); sync(last);
      slow = 0; deal = { t: 0, end: WHOLE + .1, route: route(from) }; try { blur = blurKit(); } catch { blur = null; } return items.length;
    },
    // ...and the other way: gathered behind the front one, picked up, and back down to where they came from.
    leave(at, done = () => {}) {
      if (!last || !cases.size) return false;
      home(); look(last.tx, last.ty); out = { cases: new Map(cases), i0: Math.max(0, Math.min(items.length - 1, Math.round(last.f))), last: items.length - 1, t: deal ? Math.min(deal.t, WHOLE) : WHOLE, route: route(at), done };
      cases.clear(); deal = null; away = true; hovered = -1; slow = 0; try { blur = blurKit(); } catch { blur = null; } return true;
    },
    // A picture of what is inside a case (or the album itself), for the one in your hand.
    still(i, W, H) {
      const t = items[i]; if (!t || !maker) return null; const out = document.createElement('canvas'), pr = 2; out.width = W * pr; out.height = H * pr;
      const s2 = new THREE.Scene(); s2.environment = scene.environment; s2.environmentIntensity = scene.environmentIntensity; const l = new THREE.DirectionalLight(0xfff1df, 1.8); l.position.set(-20, 40, 50); s2.add(l);
      const c = theme === 'ipod' ? maker.make(t, colour(t), () => shoot()) : maker.media(t, colour(t), () => shoot()), g = c.g || c.root; if (theme === 'ipod') { c.near(true); g.position.y = -maker.H / 2; } const turn = grp(s2); turn.add(g); turn.rotation.set(-.18, .22, 0);
      const need = { vinyls: 24, y2k: 21, aero: 18.6, tokyo: 14.6, ipod: 23 }[theme], c2 = new THREE.PerspectiveCamera(20, W / H, 1, 400); c2.position.z = need / (W / H) / 2 / Math.tan(Math.PI / 18) * 1.06; let live = true;
      function shoot() { if (!live) return; const rt = R.getPixelRatio(); R.setPixelRatio(1); R.setSize(out.width, out.height, false); R.setRenderTarget(null); R.setClearColor(0, 0); R.clear(); R.render(s2, c2); const x = out.getContext('2d'); x.clearRect(0, 0, out.width, out.height); x.drawImage(canvas, 0, 0); R.setPixelRatio(rt); R.setSize(w, h, false); if (last) draw(); }
      shoot(); out._free = () => { live = false; c.dispose(); }; return out;
    },
    destroy() { home(); clear(); letGo(); maker?.dispose(); R.dispose(); canvas.remove(); },
  };
}
