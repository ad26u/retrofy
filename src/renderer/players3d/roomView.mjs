// The room each player lives in, shown in focus. The room itself was worked out ahead in Blender (rooms-src/), once with
// black covers and once with white ones; between the two is the light that falls on a cover, so any cover can stand there
// in the room's own light. The moving parts (arm, lid, door) come in every position. What follows the song is drawn here:
// the cover on its stand, the label, the displays, the next song on the pile and the words.
import { THREE, coverCanvas } from './kit.mjs';
import { studio } from './pro.mjs';
import { SHEET, sayAt, layout } from './roomWords.mjs';

export const ROOM_OF = { turntable: 'vinyls', tapedeck: 'y2k', cdplayer: 'aero', minidisc: 'tokyo', dock: 'ipod' };
const HOME = new URL('../rooms/', import.meta.url);
// how each room says its words: the lettering, and what the letters are made of
const WORDS = {
  vinyls: { font: '400 {}px "DM Serif Display",Georgia,serif', kind: 0, ink: [.20, .13, .10] },
  y2k: { font: '800 {}px Syne,Inter,"Segoe UI",sans-serif', kind: 1, ink: [1, .56, .86], size: 132 },
  aero: { font: '800 {}px "Nunito Sans",Inter,"Segoe UI",sans-serif', kind: 0, ink: [.02, .27, .62] },
  tokyo: { font: '700 {}px "Zen Maru Gothic",Inter,"Segoe UI",sans-serif', kind: 2, ink: [.05, .06, .13] },
  ipod: { font: '600 {}px Inter,"Segoe UI",sans-serif', kind: 0, ink: [.13, .13, .14] },
};
const LIGHT = { vinyls: [0xffb27a, .7, .2], y2k: [0xd9a8ff, .9, .36], aero: [0xfff4e6, 2.2, .8], tokyo: [0xffc79a, 1.1, .35], ipod: [0xfff2e2, 2.2, .85] };
const clamp = v => Math.max(0, Math.min(1, v));

// Cover the window with the 16:9 room. Words and player are kept in: a tall window loses the sides, a wide one the desk.
export function fitRoom(w, h, aspect = 16 / 9) {
  const W = Math.max(w, h * aspect), H = W / aspect;
  return { x: Math.min(0, Math.max(w - W, (w - W) * .42)), y: (h - H) * .2, w: W, h: H };
}
// Which rendered position is closest to where the part is now.
export function nearest(states, v) {
  let best = 0, d = Infinity;
  states.forEach((s, i) => { const e = Array.isArray(s) ? Math.abs(s[0] - v[0]) + Math.abs(s[1] - v[1]) * 1.5 : Math.abs(s - v); if (e < d) { d = e; best = i; } });
  return best;
}

const bitmap = async path => {
  const r = await fetch(new URL(path, HOME)); if (!r.ok && r.status) throw new Error(`room: ${path} ${r.status}`);
  return createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
};
const plate = img => { const t = new THREE.Texture(img); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; };

const FULL = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
// a colour on paper, laid in the room's light: from the black room toward the white one
const LAY = `uniform sampler2D B,W;uniform vec4 rect;
  vec3 lay(vec3 c){return pow(clamp(c/.9,0.,1.12),vec3(.47));}
  vec2 spot(){return (gl_FragCoord.xy-rect.xy)/rect.zw;}`;

export function createRoomView(host) {
  const canvas = document.createElement('canvas'); canvas.id = 'room'; canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping; renderer.autoClear = false;
  host.appendChild(canvas);

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 16 / 9, 20, 900), env = studio(renderer);
  scene.environment = env;
  const lamp = new THREE.DirectionalLight(0xffffff, 1); lamp.position.set(-40, 80, 60); scene.add(lamp);
  const place = new THREE.Group(); place.matrixAutoUpdate = false; scene.add(place);
  const rect = { value: new THREE.Vector4(0, 0, 1, 1) }, tB = { value: null }, tW = { value: null };

  // ---------- the room put together from its parts ----------
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), one = new THREE.Scene(); quad.frustumCulled = false; one.add(quad);
  const copyM = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null } }, vertexShader: FULL, fragmentShader: 'uniform sampler2D t;varying vec2 vUv;void main(){gl_FragColor=texture2D(t,vUv);}' });
  // a part is laid in with soft edges, so its frame never shows
  const partM = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, uniforms: { t: { value: null }, box: { value: new THREE.Vector4() }, k: { value: 1 } },
    vertexShader: 'uniform vec4 box;varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(mix(box.xy,box.zw,uv)*2.-1.,0.,1.);}',
    fragmentShader: 'uniform sampler2D t;uniform vec4 box;uniform float k;varying vec2 vUv;void main(){vec2 p=mix(box.xy,box.zw,vUv);vec2 s=(box.zw-box.xy);vec2 lo=vUv*s/.012,hi=(1.-vUv)*s/.012;float e=1.;if(box.x>.001)e=min(e,lo.x);if(box.y>.001)e=min(e,lo.y);if(box.z<.999)e=min(e,hi.x);if(box.w<.999)e=min(e,hi.y);gl_FragColor=vec4(texture2D(t,vUv).rgb,smoothstep(0.,1.,e)*k);}' });
  const baseM = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { B: tB, W: tW, rect, avg: { value: new THREE.Color(.3, .3, .3) }, hov: { value: new THREE.Vector4(-1, -1, 1, 1) }, hk: { value: 0 }, press: { value: 0 }, seed: { value: 0 } },
    vertexShader: FULL, fragmentShader: `${LAY} uniform vec3 avg;uniform vec4 hov;uniform float hk,press,seed;
      void main(){vec2 u=spot();vec3 b=texture2D(B,u).rgb,c=b+(texture2D(W,u).rgb-b)*lay(avg);
        vec2 q=(u-hov.xy)/hov.zw;float h=smoothstep(1.25,.55,length(q));c*=1.+h*(hk*.22-press*.3);c+=h*hk*vec3(.035,.045,.06);
        float n=fract(sin(dot(gl_FragCoord.xy+seed,vec2(12.9898,78.233)))*43758.5453);c+=(n-.5)/170.;gl_FragColor=vec4(c,1.);}` });

  // something printed: a cover, a label. It rests in one place but may be on its way there (`rest` is where its light is read)
  const paperM = (map, opt = {}) => new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, ...opt.set,
    uniforms: { B: tB, W: tW, rect, map: { value: map }, k: { value: 1 }, off: { value: new THREE.Vector3() } },
    vertexShader: 'uniform vec3 off;varying vec2 vUv;varying vec4 at;void main(){vUv=uv;at=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.)+viewMatrix*vec4(off,0.));}',
    fragmentShader: `${LAY} uniform sampler2D map;uniform float k;varying vec2 vUv;varying vec4 at;void main(){vec2 u=at.xy/at.w*.5+.5;vec4 m=texture2D(map,vUv);vec3 b=texture2D(B,u).rgb,w=texture2D(W,u).rgb;gl_FragColor=vec4(b+(w-b)*lay(m.rgb),m.a*k);}` });
  // something lit from inside: a display, a small lamp
  const lightM = (map, color) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    uniforms: { map: { value: map }, on: { value: map ? 1 : 0 }, c: { value: color || new THREE.Color(1, 1, 1) }, k: { value: 1 } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform sampler2D map;uniform float on,k;uniform vec3 c;varying vec2 vUv;void main(){vec3 e=on>.5?pow(texture2D(map,vUv).rgb,vec3(.4545)):1.-exp(-c*k);gl_FragColor=vec4(e*(on>.5?k:1.),1.);}' });
  const holdM = new THREE.MeshBasicMaterial({ colorWrite: false });        // only hides what is behind it
  const noneM = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });

  const card = m => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(12), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); const o = new THREE.Mesh(g, m); o.frustumCulled = false; scene.add(o); return o; };
  const corners = (o, q) => { o.geometry.attributes.position.array.set(q.flat()); o.geometry.attributes.position.needsUpdate = true; };
  const blank = new THREE.DataTexture(new Uint8Array([225, 220, 212, 255]), 1, 1); blank.colorSpace = THREE.SRGBColorSpace; blank.needsUpdate = true;
  const loose = { set: { depthTest: false, depthWrite: false } };
  const covers = [0, 1].map(i => { const o = card(paperM(blank, loose)); o.renderOrder = 2 + i; return o; });
  const piles = [0, 1].map(i => { const o = card(paperM(blank, loose)); o.renderOrder = 2 + i; return o; });

  const sheet = document.createElement('canvas'); sheet.width = SHEET.w; sheet.height = SHEET.h;
  const ink = sheet.getContext('2d'), sheetT = new THREE.CanvasTexture(sheet); sheetT.minFilter = THREE.LinearMipmapLinearFilter; sheetT.anisotropy = 8;
  const wordM = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false,
    uniforms: { B: tB, W: tW, rect, map: { value: sheetT }, clear: { value: null }, cbox: { value: new THREE.Vector4(0, 0, 1, 1) }, ink: { value: new THREE.Color() }, kind: { value: 0 }, k: { value: 1 } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `${LAY} uniform sampler2D map,clear;uniform vec4 cbox;uniform vec3 ink;uniform float kind,k;varying vec2 vUv;
      float near(float r){float s=0.;for(int i=0;i<16;i++){float t=float(i)*2.399963,q=sqrt((float(i)+.5)/16.)*r;s+=texture2D(map,vUv+vec2(cos(t),sin(t)*2.4)*q,2.5).a;}return s/16.;}
      void main(){float a=texture2D(map,vUv).a*k;vec2 u=spot();vec3 b=texture2D(B,u).rgb;
        if(kind<.5)gl_FragColor=vec4(ink*(.35+.8*dot(b,vec3(.3,.5,.2))),a*.9);
        else if(kind<1.5){float g=(near(.012)+near(.035))*k*.5;vec3 c=mix(b+ink*g*.5*(1.-b),mix(ink,vec3(1.),.62*a),a);gl_FragColor=vec4(c,max(a,min(1.,g*3.)));}
        else{vec2 q=(u-cbox.xy)/(cbox.zw-cbox.xy);a=pow(a,.68);float m=min(1.,(near(.02)+near(.05))*k*1.5);vec3 c=mix(texture2D(clear,q).rgb*.8,ink,.45);
          vec3 mist=mix(b,vec3(.60,.66,.82),m*.62);gl_FragColor=vec4(mix(mist,c,a),max(a,m));}}` });
  const words = card(wordM); words.renderOrder = 1;

  // ---------- a room and its parts ----------
  let era = null, info = null, ready = false, turn = 0, bigB = null, bigW = null, tex = {}, waiting = null;
  let device = null, kinds = [], real = null, away = 0, lastKey = '', dpr = 1, fit = { x: 0, y: 0, w: 1, h: 1 }, size = { w: 0, h: 0 };
  const target = (w, h) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, colorSpace: THREE.NoColorSpace });
  const boxOf = b => new THREE.Vector4(b[0], 1 - b[3], b[2], 1 - b[1]);   // the picture is measured from its top
  function drop() { Object.values(tex).forEach(t => { t.image?.close?.(); t.dispose(); }); tex = {}; bigB?.dispose(); bigW?.dispose(); bigB = bigW = null; ready = false; info = null; }

  async function load(name) {
    if (era === name) return waiting;
    era = name; const me = ++turn; drop(); lastKey = ''; away = 0;
    waiting = (async () => {
      const at = await (await fetch(new URL(`${name}/room.json`, HOME))).json();
      const list = ['b', 'w']; const P = at.parts;
      if (P.arm) P.arm.states.forEach((_, i) => list.push(`arm${i}`, `arm${i}w`));
      if (P.empty) list.push('empty'); if (P.lid) P.lid.states.forEach((_, i) => list.push(`lid${i}`)); if (P.clear) list.push('clear');
      const got = await Promise.all(list.map(n => bitmap(`${name}/${n}.webp`)));
      await document.fonts?.load?.(WORDS[name].font.replace('{}', 40)).catch?.(() => {});
      if (me !== turn) { got.forEach(b => b.close()); return false; }
      list.forEach((n, i) => { tex[n] = plate(got[i]); });
      info = at; bigB = target(got[0].width, got[0].height); bigW = target(got[1].width, got[1].height); tB.value = bigB.texture; tW.value = bigW.texture;
      camera.fov = 2 * Math.atan(Math.tan(at.cam.hfov * Math.PI / 360) / (16 / 9)) * 180 / Math.PI; camera.updateProjectionMatrix();
      camera.position.set(...at.cam.pos); camera.lookAt(...at.cam.look); camera.updateMatrixWorld();
      place.matrix.set(...at.device.flat()); place.matrixWorldNeedsUpdate = true;
      covers.forEach(o => corners(o, at.cover)); piles.forEach(o => corners(o, at.next)); corners(words, at.words);
      const v = q => new THREE.Vector3(...q), up = v(at.cover[3]).sub(v(at.cover[0])).normalize(), side = v(at.cover[1]).sub(v(at.cover[0])).normalize(); cover.up = up; cover.out = side.clone().cross(up);
      const s = WORDS[name]; wordM.uniforms.ink.value.setRGB(...s.ink, THREE.LinearSRGBColorSpace); wordM.uniforms.kind.value = s.kind; if (P.clear) { wordM.uniforms.clear.value = tex.clear; wordM.uniforms.cbox.value.copy(boxOf(P.clear.box)); }
      const [c, i, e] = LIGHT[name]; lamp.color.set(c); lamp.intensity = i; scene.environmentIntensity = e;
      said.key = null; ready = true; return true;
    })();
    waiting.catch(() => { if (me === turn) { era = null; waiting = null; } });
    return waiting;
  }

  // ---------- the player: hidden parts only cover what is behind them; its label and displays are drawn in the room's light ----------
  function attach(dev) {
    if (device === dev) return;
    detach(); device = dev; kinds = []; real = null; place.add(dev.root); dev.body.position.set(0, 0, 0); dev.root.visible = true;
    const media = new Set(); dev.media.two.forEach(m => m.g.traverse(o => media.add(o)));
    const arm = new Set(); dev.parts.swing?.traverse(o => arm.add(o));
    dev.root.traverse(o => {
      if (!o.isMesh) return;
      const q = o.userData.base || o.material, song = q.map?.userData.song, live = q.emissiveMap?.userData.live, glow = !live && q.emissive?.getHex();
      const m = song ? paperM(q.map) : live ? lightM(q.emissiveMap) : glow ? lightM(null, q.emissive) : q.transparent || q.isShaderMaterial || arm.has(o) ? noneM : holdM;
      kinds.push({ o, q, m, glow, song, media: media.has(o), cast: o.castShadow, order: o.renderOrder, bow: q.isShaderMaterial ? q.uniforms.k.value : 0 });
    });
  }
  function detach() { if (!device) return; kinds.forEach(k => { k.o.material = k.q; k.o.castShadow = k.cast; k.o.renderOrder = k.order; if (k.q.isShaderMaterial) k.q.uniforms.k.value = k.bow; }); place.remove(device.root); device = null; kinds = []; real = null; }
  function dress(flying) {
    if (real === flying) return; real = flying;
    kinds.forEach(k => { k.o.material = k.media && flying ? k.q : k.m; k.o.castShadow = false; k.o.renderOrder = k.media && flying ? 5 : k.m === holdM ? -1 : 3; if (k.q.isShaderMaterial) k.q.uniforms.k.value = flying ? k.bow * .3 : k.bow; });
  }

  // Which of the prepared positions to show.
  function pose() {
    const P = info.parts, busy = device.busy; let key = '', goal = 0, part = null;
    const lid = device.parts.hinge || device.parts.door;
    if (P.arm) {
      const yaw = device.parts.swing.rotation.y, i = nearest(P.arm.states, [yaw, device.parts.lift.rotation.x]);
      goal = (busy && yaw > -.06) || !device.loaded ? 1 : 0; part = goal || away > .01 ? 'empty' : null; key = `arm${i}`;
    } else if (P.lid) {
      const a = lid ? lid.rotation.x : 0, i = lid ? nearest(P.lid.states, a) : 0;
      goal = busy || !device.loaded || (lid && Math.abs(a) > .02) ? 1 : 0; part = `lid${i}`;
    } else if (busy || device.lidOpen) goal = 1;
    return { key, goal, part };
  }
  function lay(rt, base, list) {
    renderer.setRenderTarget(rt);   // it brings its own size; setViewport here would count the screen's scale twice
    quad.material = copyM; copyM.uniforms.t.value = base; renderer.render(one, flat);
    quad.material = partM; for (const [t, box, k] of list) { if (!t || k <= 0) continue; partM.uniforms.t.value = t; partM.uniforms.box.value.copy(boxOf(box)); partM.uniforms.k.value = k; renderer.render(one, flat); }
    renderer.setRenderTarget(null);
  }
  function compose(dt) {
    const { key, goal, part } = pose(), P = info.parts;
    away += Math.sign(goal - away) * Math.min(Math.abs(goal - away), dt / .16);
    dress(away > .5 || (goal > 0 && !P.lid && !P.arm));
    const now = `${key}|${part}|${away.toFixed(2)}`;
    if (now === lastKey) return; lastKey = now;
    const armB = key && [tex[key], P.arm.box, 1], box = (P.empty && part === 'empty' ? P.empty : P.lid)?.box;
    lay(bigB, tex.b, [armB, box && [tex[part], box, away]].filter(Boolean));
    lay(bigW, tex.w, [key && [tex[`${key}w`], P.arm.box, 1], box && [tex[part], box, away]].filter(Boolean));
  }

  // ---------- the cover, and the next song on the pile ----------
  const cover = { front: 0, u: 1, up: null, out: null, uri: null }, pile = { front: 0, u: 1, uri: null };
  const small = document.createElement('canvas'); small.width = small.height = 8; const smallG = small.getContext('2d', { willReadFrequently: true });
  const hue = { now: new THREE.Color(.3, .3, .3), to: new THREE.Color(.3, .3, .3) };
  function printed(mesh, track, color, onArt) {
    const u = mesh.material.uniforms; if (u.map.value !== blank) u.map.value.dispose();
    if (!track) { u.map.value = blank; return; }
    let t = null; const c = coverCanvas(track, color, () => { if (t) { t.needsUpdate = true; onArt?.(c); } }, { size: 1024 });
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; u.map.value = t; onArt?.(c);
  }
  const mean = c => { try { smallG.drawImage(c, 0, 0, 8, 8); const d = smallG.getImageData(0, 0, 8, 8).data; let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } hue.to.setRGB(r / 64 / 255, g / 64 / 255, b / 64 / 255, THREE.SRGBColorSpace); } catch { /* keep the last one */ } };
  function swap(set, meshes, track, color, first, onArt) {
    if ((track?.uri || null) === set.uri && set.uri !== undefined && !first) return;
    set.uri = track?.uri || null; set.front = 1 - set.front; set.u = first ? 1 : 0;
    const top = meshes[set.front]; top.renderOrder = 3; meshes[1 - set.front].renderOrder = 2; printed(top, track, color, onArt);
  }
  function move(dt) {
    cover.u = Math.min(1, cover.u + dt / .7); pile.u = Math.min(1, pile.u + dt / .5);
    const e = 1 - (1 - cover.u) ** 3, a = covers[cover.front].material.uniforms, b = covers[1 - cover.front].material.uniforms;
    // the new sleeve is set down in front of the old one
    if (cover.up) a.off.value.copy(cover.up).multiplyScalar((1 - e) * 9).addScaledVector(cover.out, (1 - e) * 5);
    a.k.value = clamp(cover.u * 3); b.off.value.set(0, 0, 0); b.k.value = cover.u < 1 ? 1 : 0;
    piles[pile.front].material.uniforms.k.value = pile.u; piles[1 - pile.front].material.uniforms.k.value = pile.u < 1 ? 1 : 0;
    hue.now.lerp(hue.to, 1 - Math.exp(-dt * 3)); baseM.uniforms.avg.value.copy(hue.now);
  }

  // ---------- the words ----------
  let lyr = null, song = null, show = true; const said = { key: null, step: -1, fade: 1, next: null };
  function write(ms, dt) {
    const want = show ? sayAt(song ? lyr : null, ms, song || { uri: 'none', name: 'Retrofy' }) : { key: 'off', text: '', part: 1 };
    if (want.key !== said.key) {
      said.fade -= dt / .22;                                      // the old line goes, then the new one is there
      if (said.fade > 0 && said.key !== null) { wordM.uniforms.k.value = said.fade; return true; }
      said.key = want.key; said.step = -1; said.fade = 0;
    }
    said.fade = Math.min(1, said.fade + dt / .35); wordM.uniforms.k.value = said.fade;
    const step = Math.round(want.part * 40);
    if (step !== said.step) {
      said.step = step; const s = WORDS[era], font = px => s.font.replace('{}', px);
      ink.clearRect(0, 0, SHEET.w, SHEET.h); ink.textBaseline = 'top'; ink.fillStyle = '#fff';
      for (const w of layout(want, (t, px) => { ink.font = font(px); return ink.measureText(t).width; }, { size: s.size || 172 })) {
        ink.font = font(w.size); ink.direction = w.rtl ? 'rtl' : 'ltr'; ink.textAlign = w.rtl ? 'right' : 'left';
        ink.globalAlpha = w.a; ink.filter = w.blur ? `blur(${w.blur}px)` : 'none'; ink.fillText(w.word, w.x, w.y + 14);
      }
      ink.globalAlpha = 1; ink.filter = 'none'; sheetT.needsUpdate = true;
    }
    return said.fade < 1;
  }

  // ---------- your hand ----------
  const hov = { k: 0, on: 0, press: 0 }, bb = new THREE.Box3(), p = new THREE.Vector3();
  function hover(obj) {
    hov.on = obj ? 1 : 0; if (!obj || !info) return;
    bb.setFromObject(obj); let x0 = 9, y0 = 9, x1 = -9, y1 = -9;
    for (let i = 0; i < 8; i++) { p.set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).project(camera); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
    baseM.uniforms.hov.value.set((x0 + x1) / 4 + .5, (y0 + y1) / 4 + .5, (x1 - x0) / 4 + .004, (y1 - y0) / 4 + .004);
  }

  function resize() {
    const w = host.clientWidth || window.innerWidth, h = window.innerHeight; dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w === size.w && h === size.h && dpr === size.d) return; size = { w, h, d: dpr };
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); fit = fitRoom(w, h);
    rect.value.set(fit.x * dpr, (h - fit.y - fit.h) * dpr, fit.w * dpr, fit.h * dpr);
  }
  let seed = 0;
  return {
    canvas, camera, load, attach, detach, hover,
    get ready() { return ready; }, get era() { return era; },
    pressed() { hov.press = 1; },
    // where the mouse is, as the camera sees it; and the other way round
    ndc(e, out) { const r = canvas.getBoundingClientRect(); return out.set((e.clientX - r.left - fit.x) / fit.w * 2 - 1, 1 - (e.clientY - r.top - fit.y) / fit.h * 2); },
    toScreen(v) { v.project(camera); const r = canvas.getBoundingClientRect(); return { x: r.left + fit.x + (v.x + 1) / 2 * fit.w, y: r.top + fit.y + (1 - v.y) / 2 * fit.h }; },
    setSong(track, color, first = false) { song = track || null; swap(cover, covers, song, color, first, mean); },
    setNext(track, color) { swap(pile, piles, track, color, false); },
    setLyrics(l) { lyr = l; said.step = -1; },
    showWords(on) { show = !!on; },
    // Draws the room; true while something in it is still moving.
    draw(dt, ms) {
      if (!ready || !device) return false;
      resize(); compose(dt); move(dt); const w = write(ms, dt);
      hov.k += (hov.on - hov.k) * Math.min(1, dt * 12); hov.press *= Math.pow(.002, dt); baseM.uniforms.hk.value = hov.k; baseM.uniforms.press.value = hov.press; seed = (seed + 7.13) % 100; baseM.uniforms.seed.value = seed;
      for (const k of kinds) if (k.glow) k.m.uniforms.k.value = (k.q.emissiveIntensity || 0) * .55;
      renderer.setViewport(0, 0, size.w, size.h); renderer.clear();
      quad.material = baseM; renderer.render(one, flat);
      renderer.setViewport(fit.x, size.h - fit.y - fit.h, fit.w, fit.h); renderer.render(scene, camera);
      return w || cover.u < 1 || pile.u < 1 || (away > 0 && away < 1) || Math.abs(hov.on - hov.k) > .02 || hov.press > .02;
    },
    destroy() { detach(); turn++; drop(); renderer.dispose(); canvas.remove(); },
  };
}
