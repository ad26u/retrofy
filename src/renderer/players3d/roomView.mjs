// The room each player lives in, shown in focus. The room itself was worked out ahead in Blender (rooms-src/), once with
// black covers and once with white ones; between the two is the light that falls on a cover, so any cover can stand there
// in the room's own light. Everything that moves was worked out picture by picture as well (the arm at every angle, a song
// on its whole way from the shelf to the player to the pile of played ones), and is shown at exactly the right frame.
// What follows the song is drawn here: the covers, the label, the displays, the words, the rain.
import { THREE, coverCanvas } from './kit.mjs';
import { SHEET, sayAt, layout } from './roomWords.mjs';
import { createClip } from './clip.mjs';
import { RAIN, createWipe } from './rain.mjs';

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
// the lamp you can switch: where it stands (x, z), how wide and how tall (cm)
const LAMP = { vinyls: [68, -28, 13, 32], y2k: [70, -28, 7, 35], tokyo: [72, -26, 10, 33], ipod: [70, -28, 12, 24] };
// every kind of music has its own box: how its front is laid out (width, height, white border, words under the picture)
const FRONT = { y2k: { w: 714, h: 1086, m: 0, paper: '#f4effc', ink: '#2a1650', font: '800 {}px Syne,Inter,sans-serif' }, ipod: { w: 684, h: 984, m: 30, paper: '#fbfbfa', ink: '#1a1a1c', font: '600 {}px Inter,sans-serif' } };
export function front(era, art, track, make = () => document.createElement('canvas')) {
  const f = FRONT[era]; if (!f) return art;
  const c = make(); c.width = f.w; c.height = f.h; const g = c.getContext('2d'); if (!g) return art;
  g.fillStyle = f.paper; g.fillRect(0, 0, f.w, f.h); const s = f.w - f.m * 2; g.drawImage(art, f.m, f.m, s, s);
  const say = (t, y, px, a) => { const rtl = /[\u0590-\u08ff]/.test(t); g.globalAlpha = a; g.fillStyle = f.ink; g.direction = rtl ? 'rtl' : 'ltr'; g.textAlign = rtl ? 'right' : 'left'; do { g.font = f.font.replace('{}', px); px -= 2; } while (px > 24 && g.measureText(t).width > f.w - 72); g.fillText(t, rtl ? f.w - 36 : 36, y, f.w - 72); g.globalAlpha = 1; };
  say(String(track?.name || ''), f.w + 92, 62, 1); say(String([].concat(track?.artists || '').join(', ')), f.w + 160, 40, .7);
  return c;
}
const clamp = v => Math.max(0, Math.min(1, v));

// Cover the window with the 16:9 room. Words and player are kept in: a tall window loses the sides, a wide one the desk.
export function fitRoom(w, h, aspect = 16 / 9) {
  const W = Math.max(w, h * aspect), H = W / aspect;
  return { x: Math.min(0, Math.max(w - W, (w - W) * .42)), y: (h - H) * .2, w: W, h: H };
}
// The arm's picture for where the arm is: `yaw` is [first, last, how many], every one of them at each of the `lift`s.
export function armFrame({ yaw: [a, b, n], lift }, y, l) {
  const i = Math.round(clamp((y - a) / (b - a)) * (n - 1)); let j = 0;
  lift.forEach((v, k) => { if (Math.abs(v - l) < Math.abs(lift[j] - l)) j = k; });
  return i * lift.length + j;
}
// After a change of song everything has moved one place on: what played lies on the pile, what waited plays.
export const movedOn = c => ({ top: c.now, now: c.next, next: c.new, new: c.top });

const get = async path => { const r = await fetch(new URL(path, HOME)); if (!r.ok && r.status) throw new Error(`room: ${path} ${r.status}`); return r; };
const bitmap = async path => createImageBitmap(await (await get(path)).blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
const plate = (img, mips = false) => { const t = new THREE.Texture(img); t.flipY = false; t.generateMipmaps = mips; t.magFilter = THREE.LinearFilter; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; };

const FULL = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
// a colour on paper, laid in the room's light: from the black room toward the white one
const LAY = `uniform sampler2D B,W;uniform vec4 rect;
  vec3 lay(vec3 c){return pow(clamp(c/.9,0.,1.12),vec3(.47));}
  vec2 spot(){return (gl_FragCoord.xy-rect.xy)/rect.zw;}`;
// the room leans a little with the mouse: near things more than far ones. `at` is where a thing stands without the lean
const LEAN = `uniform vec2 lean;vec4 placed(vec4 v,out vec4 at){at=projectionMatrix*v;vec4 p=at;p.xy+=2.*lean*(70./-v.z-.33)*p.w;return p;}`;

export function createRoomView(host, { clipOf = createClip } = {}) {
  const canvas = document.createElement('canvas'); canvas.id = 'room'; canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = false;
  host.appendChild(canvas);

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 16 / 9, 20, 900);
  const place = new THREE.Group(); place.matrixAutoUpdate = false; scene.add(place);
  const rect = { value: new THREE.Vector4(0, 0, 1, 1) }, tB = { value: null }, tW = { value: null }, lean = { value: new THREE.Vector2() };
  const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;

  // ---------- the room put together: at rest, plus whatever is moving ----------
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), one = new THREE.Scene(); quad.frustumCulled = false; one.add(quad);
  const V4 = () => ({ value: new THREE.Vector4(0, 0, 1, 1) }), T = () => ({ value: black }), F = v => ({ value: v });
  const mixM = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { rest: T(), restB: T(), restW: T(), cover: T(), off: T(), swap: T(), arm: T(), lava0: T(), lava1: T(), sun0: T(), sun1: T(), sbox: V4(), abox: V4(), lbox: V4(), p: F(0), planes: F(2), son: F(0), aon: F(0), lon: F(0), lf: F(0), gon: F(0), gf: F(0), lamp: F(1), hasOff: F(0), hasCover: F(0), sh: F(700), ah: F(300) },
    vertexShader: FULL, fragmentShader: `uniform sampler2D rest,restB,restW,cover,off,swap,arm,lava0,lava1,sun0,sun1;uniform vec4 sbox,abox,lbox;uniform float p,planes,son,aon,lon,lf,gon,gf,lamp,hasOff,hasCover,sh,ah;varying vec2 vUv;
      vec2 into(vec4 b){return vec2((vUv.x-b.x)/(b.z-b.x),((1.-vUv.y)-b.y)/(b.w-b.y));}
      bool within(vec2 q){return q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.;}
      vec2 film(vec2 q,float k,float n,float h){return vec2(q.x,(k+clamp(q.y,.75/h,1.-.75/h))/n);}
      float far(vec3 a,vec3 b){vec3 d=abs(a-b);return max(d.x,max(d.y,d.z));}
      void main(){vec3 r=texture2D(rest,vUv).rgb,rb=texture2D(restB,vUv).rgb,c=r;float a=hasCover>.5?texture2D(cover,vUv).r:1.,moved=0.,own=0.;
        if(aon>.5){vec2 q=into(abox);if(within(q)){vec3 f=texture2D(arm,film(q,p,2.,ah)).rgb;c=mix(c,f,smoothstep(.008,.03,far(f,r)));}}
        if(lon>.5){vec2 q=into(lbox);if(within(q)){vec2 e=smoothstep(vec2(0.),vec2(.06),q)*smoothstep(vec2(1.),vec2(.94),q);vec3 f=mix(texture2D(lava0,q).rgb,texture2D(lava1,q).rgb,lf);c+=(f-rb)*e.x*e.y;}}
        if(son>.5){vec2 q=into(sbox);if(within(q)){vec3 f=texture2D(swap,film(q,p,planes,sh)).rgb;own=smoothstep(.04,.14,max(far(texture2D(swap,film(q,0.,planes,sh)).rgb,rb),far(texture2D(swap,film(q,1.,planes,sh)).rgb,texture2D(restW,vUv).rgb)));moved=smoothstep(.012,.035,far(f,r))*smoothstep(0.,.02,q.y);c=mix(c,f,moved);if(planes>2.5)a=mix(a,texture2D(swap,film(q,2.,planes,sh)).r,smoothstep(0.,.02,q.y));}}
        if(gon>.5){vec2 q=vec2(vUv.x,1.-vUv.y);vec3 v=(mix(texture2D(sun0,q).rgb,texture2D(sun1,q).rgb,gf)*255.-128.)/127.,d=v*abs(v)*(1.-own);
          vec3 rw=texture2D(restW,vUv).rgb;c+=d;if(p<.5)c-=max(rw-rb-.012,0.)*clamp(d/(rw+.03),-1.,6.);c=max(c,0.);}   // measured with white covers: a black one shows only its part of it
        if(hasOff>.5)c*=mix((texture2D(off,vUv).rgb+.012)/(r+.012),vec3(1.),lamp);
        gl_FragColor=vec4(c,p<.5?a:moved);}` });
  const base = wet => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { B: tB, W: tW, D: T(), rect, lean, avg: { value: new THREE.Color(.3, .3, .3) }, hov: { value: new THREE.Vector4(-1, -1, 1, 1) }, hk: F(0), press: F(0), seed: F(0), blur: F(0),
      ...(wet ? { city: T(), sheet: { value: sheetT }, wipe: { value: wipe.t }, eye: { value: new THREE.Vector3() }, right: { value: new THREE.Vector3() }, up: { value: new THREE.Vector3() }, fwd: { value: new THREE.Vector3() }, tanv: { value: new THREE.Vector2() }, pane: V4(), time: F(20), wet: F(.8), said: F(1), flash: F(0) } : {}) },
    vertexShader: FULL, fragmentShader: `${LAY} uniform sampler2D D;uniform vec2 lean;uniform vec3 avg;uniform vec4 hov;uniform float hk,press,seed,blur;${wet ? RAIN : ''}
      float deep(vec2 u){return max(.292,texture2D(D,clamp(u,0.,1.)).r);}
      vec3 seen(vec2 o){vec2 u=o;if(dot(lean,lean)>1e-9){float d=.52,q=.52;for(int i=0;i<16;i++){q=d;d-=.0145;u=o-lean*(d-.33);if(deep(u)>=d)break;}for(int i=0;i<4;i++){float m=(d+q)*.5;if(deep(o-lean*(m-.33))>=m)d=m;else q=m;}u=o-lean*(d-.33);}u=clamp(u,0.,1.);   // the nearest thing on this line of sight, so nothing is seen twice
       
        vec4 k=texture2D(B,u);vec3 b=k.rgb,c=b+(texture2D(W,u).rgb-b)*lay(avg);${wet ? 'if(k.a<.996&&u.y>.25)c+=(1.-k.a)*rainy(u);' : ''}return c;}
      void main(){vec2 u=spot();vec3 c;if(blur>.0005){c=vec3(0.);for(int i=0;i<13;i++)c+=seen(u+vec2(blur*(float(i)/12.-.5),0.));c/=13.;}else c=seen(u);
        vec2 q=(u-hov.xy)/hov.zw;float h=smoothstep(1.25,.55,length(q));c*=1.+h*(hk*.22-press*.3);c+=h*hk*vec3(.035,.045,.06);
        float n=fract(sin(dot(gl_FragCoord.xy+seed,vec2(12.9898,78.233)))*43758.5453);c+=(n-.5)/170.;gl_FragColor=vec4(c,1.);}` });

  // something printed: a cover, a label, in the light of the place where it is right now
  const paperM = (map, off = -2) => new THREE.ShaderMaterial({ transparent: true, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: off, polygonOffsetUnits: off * 2,
    uniforms: { B: tB, W: tW, rect, lean, map: { value: map }, k: { value: 1 } },
    vertexShader: `${LEAN} varying vec2 vUv;varying vec4 at;void main(){vUv=uv;gl_Position=placed(modelViewMatrix*vec4(position,1.),at);}`,
    fragmentShader: `${LAY} uniform sampler2D map;uniform float k;varying vec2 vUv;varying vec4 at;void main(){vec2 u=at.xy/at.w*.5+.5;vec4 m=texture2D(map,vUv);vec3 b=texture2D(B,u).rgb,w=texture2D(W,u).rgb;if(m.a*k<.01)discard;gl_FragColor=vec4(b+(w-b)*lay(m.rgb),m.a*k);}` });
  // something lit from inside: a display, a small lamp
  const lightM = (map, color) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    uniforms: { lean, map: { value: map }, on: { value: map ? 1 : 0 }, c: { value: color || new THREE.Color(1, 1, 1) }, k: { value: 1 } },
    vertexShader: `${LEAN} varying vec2 vUv;varying vec4 at;void main(){vUv=uv;gl_Position=placed(modelViewMatrix*vec4(position,1.),at);}`,
    fragmentShader: 'uniform sampler2D map;uniform float on,k;uniform vec3 c;varying vec2 vUv;void main(){vec3 e=on>.5?pow(texture2D(map,vUv).rgb,vec3(.4545)):1.-exp(-c*k);gl_FragColor=vec4(e*(on>.5?k:1.),1.);}' });
  const holdM = new THREE.MeshBasicMaterial({ colorWrite: false });        // only hides what is behind it
  const noneM = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });

  const card = m => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(12), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); const o = new THREE.Mesh(g, m); o.frustumCulled = false; scene.add(o); return o; };
  const corners = (o, q) => { o.geometry.attributes.position.array.set(q.flat()); o.geometry.attributes.position.needsUpdate = true; };
  const blank = new THREE.DataTexture(new Uint8Array([225, 220, 212, 255]), 1, 1); blank.colorSpace = THREE.SRGBColorSpace; blank.needsUpdate = true;
  // four sleeves: the song on its stand, the one after it, the one after that (outside the picture), and the last one played
  const PLACES = ['top', 'next', 'now', 'new'], sleeves = Object.fromEntries(PLACES.map(k => { const o = card(paperM(blank)); o.renderOrder = 2; return [k, o]; }));

  const sheet = document.createElement('canvas'); sheet.width = SHEET.w; sheet.height = SHEET.h;
  const ink = sheet.getContext('2d'), sheetT = new THREE.CanvasTexture(sheet); sheetT.minFilter = THREE.LinearMipmapLinearFilter; sheetT.anisotropy = 8;
  const wordM = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false,
    uniforms: { B: tB, W: tW, rect, lean, size: { value: 1 }, map: { value: sheetT }, ink: { value: new THREE.Color() }, kind: { value: 0 }, k0: { value: 1 } },
    vertexShader: `${LEAN} varying vec2 vUv;varying vec4 at;void main(){vUv=uv;gl_Position=placed(modelViewMatrix*vec4(position,1.),at);}`,
    fragmentShader: `${LAY} uniform sampler2D map;uniform vec3 ink;uniform float kind,k0;varying vec2 vUv;varying vec4 at;
      float near(float r){float s=0.;for(int i=0;i<16;i++){float t=float(i)*2.399963,q=sqrt((float(i)+.5)/16.)*r;s+=texture2D(map,vUv+vec2(cos(t),sin(t)*2.4)*q,2.5).a;}return s/16.;}
      void main(){float a=texture2D(map,vUv).a;vec2 u=at.xy/at.w*.5+.5;vec3 b=texture2D(B,u).rgb;float k=k0*(1.-texture2D(W,u).a);a*=k;
        if(kind<.5)gl_FragColor=vec4(ink*(.35+.8*dot(b,vec3(.3,.5,.2))),a*.9);
        else {float g=(near(.012)+near(.035))*k*.5;vec3 c=mix(b+ink*g*.5*(1.-b),mix(ink,vec3(1.),.62*a),a);gl_FragColor=vec4(c,max(a,min(1.,g*3.)));}}` });
  const words = card(wordM); words.renderOrder = 1;
  const wipe = createWipe(THREE), dryM = base(false), wetM = base(true); let baseM = dryM;

  // ---------- a room and its parts ----------
  let era = null, info = null, ready = false, turn = 0, bigB = null, bigW = null, tex = {}, clips = {}, waiting = null;
  let device = null, kinds = [], dpr = 1, fit = { x: 0, y: 0, w: 1, h: 1 }, size = { w: 0, h: 0 }, stale = true;
  const target = (w, h) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, type: THREE.HalfFloatType, colorSpace: THREE.NoColorSpace });
  // a film's current frame as a texture; two of them for slow loops, so one frame melts into the next
  const screenOf = () => { const t = new THREE.Texture(); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; return t; };
  function film(buf, gop, ahead, twice) {
    const a = screenOf(), b = twice ? screenOf() : null, f = { a, b, at: -1, before: -1 };
    f.clip = clipOf(buf, { gop, ahead, onFrame(i) {
      let t = a; if (twice) { t = f.b; f.b = f.a; f.a = t; f.before = f.at; }
      t.image = f.clip.frame; t.needsUpdate = true; try { renderer.initTexture(t); } catch { /* next one */ } t.image = { width: f.clip.w, height: f.clip.h }; f.at = i; stale = true;
    } });
    return f;
  }
  function drop() { Object.values(tex).forEach(t => { t.image?.close?.(); t.dispose(); }); tex = {}; Object.values(clips).forEach(f => { f.clip.close(); f.a.dispose(); f.b?.dispose(); }); clips = {}; bigB?.dispose(); bigW?.dispose(); bigB = bigW = null; ready = false; info = null;
    for (const k of ['rest', 'restB', 'restW', 'cover', 'off', 'swap', 'arm', 'lava0', 'lava1', 'sun0', 'sun1']) mixM.uniforms[k].value = black; tB.value = tW.value = black; }

  async function load(name) {
    if (era === name) return waiting;
    finish(); era = name; const me = ++turn; drop(); PLACES.forEach(k => printed(k, null));   // another era, another kind of box
    waiting = (async () => {
      const at = await (await get(`${name}/room.json`)).json();
      const list = ['b', 'w', 'depth', ...(at.off ? ['off', 'offw'] : []), ...(name === 'tokyo' ? ['a', 'city'] : [])], films = ['swap', ...['arm', 'loop', 'light'].filter(k => at[k])];
      const [got, bufs] = await Promise.all([Promise.all(list.map(n => bitmap(`${name}/${n}.webp`))), Promise.all(films.map(async n => (await get(`${name}/${n}.ivf`)).arrayBuffer()))]);
      await document.fonts?.load?.(WORDS[name].font.replace('{}', 40)).catch?.(() => {});
      if (me !== turn) { got.forEach(b => b.close()); return false; }
      list.forEach((n, i) => { tex[n] = plate(got[i], n === 'city'); });
      films.forEach((n, i) => { clips[n] = n === 'swap' ? film(bufs[i], 30, 3) : n === 'arm' ? film(bufs[i], 4, 0) : film(bufs[i], 24, 0, true); });
      info = at; bigB = target(got[0].width, got[0].height); bigW = target(got[1].width, got[1].height); tB.value = bigB.texture; tW.value = bigW.texture;
      const u = mixM.uniforms; u.restB.value = tex.b; u.restW.value = tex.w; u.hasOff.value = tex.off ? 1 : 0; u.cover.value = tex.a || black; u.hasCover.value = tex.a ? 1 : 0;
      u.sbox.value.set(...at.swap.box); u.planes.value = at.swap.planes; u.sh.value = clips.swap.clip.h / at.swap.planes; if (at.arm) { u.abox.value.set(...at.arm.box); u.ah.value = clips.arm.clip.h / 2; } if (at.loop) u.lbox.value.set(...at.loop.box);
      camera.fov = 2 * Math.atan(Math.tan(at.cam.hfov * Math.PI / 360) / (16 / 9)) * 180 / Math.PI; camera.updateProjectionMatrix();
      camera.position.set(...at.cam.pos); camera.lookAt(...at.cam.look); camera.updateMatrixWorld();
      baseM = name === 'tokyo' ? wetM : dryM; baseM.uniforms.D.value = tex.depth;
      if (baseM === wetM) { const w = wetM.uniforms; w.city.value = tex.city; w.eye.value.copy(camera.position); camera.matrixWorld.extractBasis(w.right.value, w.up.value, w.fwd.value); w.fwd.value.negate(); const t = Math.tan(at.cam.hfov * Math.PI / 360); w.tanv.value.set(t, t * 9 / 16); w.pane.value.set(at.words[3][0], at.words[3][1], at.words[1][0] - at.words[0][0], at.words[0][2]); }
      place.matrix.set(...at.device, 0, 0, 0, 1); place.matrixWorldNeedsUpdate = true;
      stand(at.rest); corners(words, at.words); words.visible = name !== 'tokyo';
      const s = WORDS[name]; wordM.uniforms.ink.value.setRGB(...s.ink, THREE.LinearSRGBColorSpace); wordM.uniforms.kind.value = s.kind;
      clips.swap.clip.seek(0); clips.arm?.clip.seek(0);
      said.key = null; stale = true; lamp.k = lamp.on = 1; ready = true; return true;
    })();
    waiting.catch(() => { if (me === turn) { era = null; waiting = null; } });
    return waiting;
  }
  // Everything the room needs goes to the graphics card ahead of time, a piece per frame, so walking in never waits for it.
  const spare = new THREE.Mesh(new THREE.PlaneGeometry(.01, .01), [holdM, noneM, lightM(null), paperM(blank)]); [0, 1, 2, 3].forEach(i => spare.geometry.addGroup(0, 6, i)); spare.frustumCulled = false; spare.visible = false; spare.position.z = -400; scene.add(spare);
  async function warm() {
    const me = turn, next = () => new Promise(f => requestAnimationFrame(f)), same = () => me === turn && ready && !device;
    for (const t of Object.values(tex)) { await next(); if (!same()) return; renderer.initTexture(t); }
    await next(); if (!same()) return; resize(); compose();
    await next(); if (!same()) return; quad.material = baseM; renderer.render(one, flat);
    await next(); if (!same()) return; spare.visible = true; renderer.render(scene, camera); spare.visible = false;
  }
  const stand = f => { for (const k of PLACES) corners(sleeves[k], f.q[k]); };

  // ---------- the player: hidden parts only cover what is behind them; its label and displays are drawn in the room's light ----------
  function attach(dev) {
    if (device === dev) return;
    detach(); device = dev; kinds = []; place.add(dev.root); dev.body.position.set(0, 0, 0); dev.root.visible = true;
    const arm = new Set(), gone = new Set(), media = new Set(); dev.parts.swing?.traverse(o => arm.add(o)); (dev.parts.extra || []).forEach(g => g.traverse(o => gone.add(o))); dev.media.two.forEach(m => m.g.traverse(o => media.add(o)));
    dev.root.traverse(o => {
      if (!o.isMesh) return;
      const q = o.userData.base || o.material, song = !gone.has(o) && q.map?.userData.song, live = !gone.has(o) && q.emissiveMap?.userData.live, glow = !live && !gone.has(o) && q.emissive?.getHex();
      const m = song ? paperM(q.map, -3) : live ? lightM(q.emissiveMap) : glow ? lightM(null, q.emissive) : q.transparent || q.isShaderMaterial || arm.has(o) || gone.has(o) ? noneM : holdM;
      kinds.push({ o, q, m, glow, song, media: media.has(o), cast: o.castShadow, order: o.renderOrder });
    });
    dress(false);
  }
  function detach() { if (!device) return; finish(); kinds.forEach(k => { k.o.material = k.q; k.o.castShadow = k.cast; k.o.renderOrder = k.order; }); place.remove(device.root); device = null; kinds = []; }
  // while a song is on its way the player's own body hides nothing: the pictures already know what is in front
  function dress(moving) { kinds.forEach(k => { k.o.material = moving && k.m === holdM ? noneM : k.m; k.o.castShadow = false; k.o.renderOrder = k.m === holdM ? -1 : k.song ? 3 : 4; }); }

  // ---------- a change of song: the old one goes to the pile, the next one plays ----------
  let sw = null; const inv = new THREE.Matrix4(), mm = new THREE.Matrix4();
  const setAt = (unit, m) => { unit.g.visible = !!m; if (!m) return; unit.g.matrixAutoUpdate = false; unit.g.matrix.copy(inv).multiply(mm.set(...m, 0, 0, 0, 1)); unit.g.matrixWorldNeedsUpdate = true; };
  function change(track, color) {
    finish(); song = track || null; if (!ready || !device || clips.swap.clip.dead) { swapNow(track, color); return Promise.resolve(); }
    const { two, now } = device.media, other = two[0] === now ? two[1] : two[0];
    device.setPlaying(false); device.parts.rush = true; other.set(track, color); printed('next', track, color);
    return new Promise(done => { sw = { t: 0, wait: 0, done, track, color, old: device.loaded ? now : null, other, frame: -1, dressed: false }; clips.swap.clip.seek(0); });
  }
  function swapNow(track, color) { rotate(); device?.media.adopt?.(track, color); device?.adopt?.(track); printed('now', track, color); device && (device.parts.rush = false); }
  const armHome = () => !device.parts.swing || device.parts.swing.rotation.y > .015;
  function advance(dt, speed) {
    if (!sw) return false;
    const c = clips.swap; if (c.clip.dead) { finish(); return true; }
    if (sw.wait < 1.6 && (!armHome() || c.at !== 0) && sw.t === 0) { sw.wait += dt; return true; }
    if (!sw.dressed) { sw.dressed = true; dress(true); inv.copy(place.matrix).invert(); }
    const last = info.frames.length - 1; sw.t = Math.min(sw.t + dt * speed, Math.max(sw.t, (Math.max(0, c.at) + 12) / info.fps));
    c.clip.seek(Math.min(last, Math.floor(sw.t * info.fps)));
    const i = Math.max(0, Math.min(last, c.at));
    if (i !== sw.frame) {
      sw.frame = i; const f = info.frames[i]; stand(f);
      if (sw.old) setAt(sw.old, f.a); setAt(sw.other, f.b);
      if (i > 60) mean('next');
    }
    if (i >= last) finish();
    return true;
  }
  function finish() {
    if (!sw) return; const s = sw; sw = null; for (const u of device.media.two) { u.g.matrixAutoUpdate = true; u.g.visible = false; }
    device.media.adopt(s.track, s.color, s.other); device.adopt(s.track); device.parts.rush = false; dress(false); rotate(); stand(info.rest); stale = true; mean('now'); s.done();
  }
  function rotate() { const m = movedOn(Object.fromEntries(PLACES.map(k => [k, { map: sleeves[k].material.uniforms.map.value, uri: uris[k], c: arts[k] }]))); for (const k of PLACES) { sleeves[k].material.uniforms.map.value = m[k].map; uris[k] = m[k].uri; arts[k] = m[k].c; } }

  const uris = {}, arts = {}, small = document.createElement('canvas'); small.width = small.height = 8; const smallG = small.getContext('2d', { willReadFrequently: true });
  const hue = { now: new THREE.Color(.3, .3, .3), to: new THREE.Color(.3, .3, .3) };
  function printed(where, track, color) {
    const uri = track?.uri || track?.name || null; if (uris[where] === uri && (uri || uris[where] === null)) return;
    const u = sleeves[where].material.uniforms, old = u.map.value; uris[where] = uri; arts[where] = null; if (old !== blank && !Object.values(sleeves).some(s => s !== sleeves[where] && s.material.uniforms.map.value === old)) old.dispose();
    if (!track) { u.map.value = blank; return; }
    let t = null; const here = era, c = coverCanvas(track, color, () => { if (t) { if (t.image !== c) t.image = front(here, c, track); t.needsUpdate = true; if (arts.now === c && !sw) mean('now'); } }, { size: 1024 });
    t = new THREE.CanvasTexture(front(here, c, track)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; u.map.value = t; arts[where] = c; if (where === 'now') mean('now');
  }
  function mean(where) { const c = arts[where]; if (!c) return; try { smallG.drawImage(c, 0, 0, 8, 8); const d = smallG.getImageData(0, 0, 8, 8).data; let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } hue.to.setRGB(r / 64 / 255, g / 64 / 255, b / 64 / 255, THREE.SRGBColorSpace); } catch { /* keep the last one */ } }

  // ---------- what moves by itself ----------
  let flow = 0, clock = 0; const lamp = { on: 1, k: 1 };
  function loop(f, spec, dt, on, mix) {
    if (!f || f.clip.dead) return; f.x = ((f.x ?? 0) + dt * spec.fps) % spec.n; f.clip.seek(Math.ceil(f.x) % spec.n);
    if (f.before >= 0) { mixM.uniforms[on].value = 1; mixM.uniforms[mix].value = clamp(((f.x - f.before + spec.n) % spec.n) / ((f.at - f.before + spec.n) % spec.n || 1)); stale = true; }
  }
  function compose() {
    const u = mixM.uniforms, P = info;
    if (P.arm && device) { clips.arm.clip.seek(armFrame(P.arm, device.parts.swing.rotation.y, device.parts.lift.rotation.x)); u.arm.value = clips.arm.a; u.aon.value = clips.arm.at > 0 ? 1 : 0; } else u.aon.value = 0;
    if (!P.loop) u.lon.value = 0; else { u.lava0.value = clips.loop.b; u.lava1.value = clips.loop.a; } if (!P.light) u.gon.value = 0; else { u.sun0.value = clips.light.b; u.sun1.value = clips.light.a; }
    u.swap.value = clips.swap.a; u.son.value = sw?.dressed ? 1 : 0; u.lamp.value = lamp.k * lamp.k * (3 - 2 * lamp.k);
    if (!stale) return; stale = false; quad.material = mixM;
    for (const [rt, k, i] of [[bigB, 'b', 0], [bigW, 'w', 1]]) { u.rest.value = tex[k]; u.off.value = tex[i ? 'offw' : 'off'] || black; u.p.value = i; renderer.setRenderTarget(rt); renderer.render(one, flat); }   // a target brings its own size
    renderer.setRenderTarget(null);
  }

  // ---------- the words ----------
  let lyr = null, song = null, show = true; const said = { key: null, step: -1, fade: 1, next: null };
  function write(ms, dt) {
    const want = show ? sayAt(song ? lyr : null, ms, song || { uri: 'none', name: 'Retrofy' }) : { key: 'off', text: '', part: 1 };
    if (want.key !== said.key) {
      said.fade -= dt / .22;                                      // the old line goes, then the new one is there
      if (said.fade > 0 && said.key !== null) { wordM.uniforms.k0.value = said.fade; return true; }
      said.key = want.key; said.step = -1; said.fade = 0;
    }
    said.fade = Math.min(1, said.fade + dt / .35); wordM.uniforms.k0.value = said.fade;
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

  const mouse = new THREE.Vector2(), in_ = { v: 0, k: 0 };
  canvas.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left - fit.x) / fit.w, y = 1 - (e.clientY - r.top - fit.y) / fit.h; mouse.set(x * 2 - 1, y * 2 - 1); if (era === 'tokyo') wipe.move(x, y); });
  canvas.addEventListener('pointerleave', () => { mouse.set(0, 0); wipe.lift(); });
  const lampBox = new THREE.Box3();
  function overLamp(at) {
    const l = info?.off && LAMP[era]; if (!l) return false; let x0 = 9, y0 = 9, x1 = -9, y1 = -9; lampBox.set(new THREE.Vector3(l[0] - l[2], 0, l[1]), new THREE.Vector3(l[0] + l[2], l[3], l[1]));
    for (let i = 0; i < 4; i++) { p.set(i & 1 ? lampBox.max.x : lampBox.min.x, i & 2 ? lampBox.max.y : lampBox.min.y, l[1]).project(camera); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
    return at.x > x0 && at.x < x1 && at.y > y0 && at.y < y1;
  }

  function resize() {
    const w = window.innerWidth, h = window.innerHeight; dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w === size.w && h === size.h && dpr === size.d) return; size = { w, h, d: dpr };
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); fit = fitRoom(w, h);
    rect.value.set(fit.x * dpr, (h - fit.y - fit.h) * dpr, fit.w * dpr, fit.h * dpr);
  }
  let seed = 0, flash = 0; const own = new THREE.Vector2();
  return {
    canvas, camera, load, warm, attach, detach, hover, change,
    get ready() { return ready; }, get era() { return era; }, get busy() { return !!sw; },
    get ambient() { return flow > .01 || in_.k > 0; },     // something slow is moving: smooth is enough, every frame is not needed
    pressed() { hov.press = 1; },
    overLamp, switchLamp() { lamp.on = 1 - lamp.on; },
    // you come in from the side: how far you still have to go (1..0) and how fast (for the blur)
    slide(k, speed = 0) { in_.k = k; in_.v = speed; },
    // where the mouse is, as the camera sees it; and the other way round
    ndc(e, out) { const r = canvas.getBoundingClientRect(); return out.set((e.clientX - r.left - fit.x) / fit.w * 2 - 1, 1 - (e.clientY - r.top - fit.y) / fit.h * 2); },
    toScreen(v) { v.project(camera); const r = canvas.getBoundingClientRect(); return { x: r.left + fit.x + (v.x + 1) / 2 * fit.w, y: r.top + fit.y + (1 - v.y) / 2 * fit.h }; },
    setSong(track, color) { song = track || null; if (!sw) printed('now', song, color); },
    setNext(track, color) { if (sw) { if (track?.uri !== sw.track?.uri) printed('new', track, color); } else printed('next', track, color); },
    setLast(track, color) { if (!sw) printed('top', track, color); },      // the song before this one lies on the pile
    setLyrics(l) { lyr = l; said.step = -1; },
    showWords(on) { show = !!on; },
    // Draws the room; true while something in it is moving fast.
    draw(dt, ms, { playing = true, hurry = false } = {}) {
      if (!ready || !device) return false;
      resize(); const moving = advance(dt, hurry ? 2.2 : 1);
      flow += ((playing || sw ? 1 : 0) - flow) * Math.min(1, dt * 1.6); if (flow < .01 && !playing) flow = 0; clock += dt * flow;
      if (flow > 0) { if (info.loop) loop(clips.loop, info.loop, dt * flow, 'lon', 'lf'); if (info.light) loop(clips.light, info.light, dt * flow, 'gon', 'gf'); }
      const lk = lamp.k; lamp.k += Math.sign(lamp.on - lamp.k) * Math.min(Math.abs(lamp.on - lamp.k), dt / .28); if (lk !== lamp.k) stale = true;
      compose(); hue.now.lerp(hue.to, 1 - Math.exp(-dt * 3)); const u = baseM.uniforms; u.avg.value.copy(hue.now);
      const w = write(ms, dt), still = sw ? 0 : 1, lx = -mouse.x * .05 * still, ly = -mouse.y * .025 * still, e = Math.min(1, dt * (sw ? 14 : 4)), dx = lx - lean.value.x, dy = ly - lean.value.y;
      own.x += (lx - own.x) * e; own.y += (ly - own.y) * e; lean.value.set(own.x + in_.k * .55, own.y); u.blur.value = Math.min(.09, Math.abs(in_.v) * .022);
      hov.k += (hov.on - hov.k) * Math.min(1, dt * 12); hov.press *= Math.pow(.002, dt); u.hk.value = hov.k; u.press.value = hov.press; seed = (seed + 7.13) % 100; u.seed.value = seed;
      if (baseM === wetM) { wipe.step(dt); u.time.value = 20 + clock; u.said.value = said.fade; u.wet.value = .72; flash *= Math.pow(.03, dt); if (sw && sw.frame === 20) flash = .55; u.flash.value = flash * (.7 + .3 * Math.sin(clock * 60)); }
      if (WORDS[era].kind === 1) wordM.uniforms.k0.value = said.fade * (.95 + .05 * Math.sin(clock * 2.1) - (Math.sin(clock * .7) > .996 ? .35 : 0));
      for (const k of kinds) if (k.glow) k.m.uniforms.k.value = (k.q.emissiveIntensity || 0) * .55;
      renderer.setViewport(0, 0, size.w, size.h); renderer.clear();
      quad.material = baseM; renderer.render(one, flat);
      renderer.setViewport(fit.x, size.h - fit.y - fit.h, fit.w, fit.h); renderer.render(scene, camera);
      return moving || w || lk !== lamp.k || Math.abs(dx) + Math.abs(dy) > .0008 || Math.abs(hov.on - hov.k) > .02 || hov.press > .02 || in_.k > 0;
    },
    destroy() { detach(); turn++; drop(); renderer.dispose(); canvas.remove(); },
  };
}
