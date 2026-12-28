// Tokyo's shelf hangs in front of the window: the same rain, the same city as in its room, alive behind the songs.
import { THREE } from './kit.mjs';
import { RAIN, createWipe } from './rain.mjs';
import { VIEW } from './home.mjs';

const HOME = new URL('../home/', import.meta.url);
const px = k => parseFloat(document.body.style.getPropertyValue(k)) || 0;

export function createHomeRain(host, { fps = 30 } = {}) {
  let canvas = null, R = null, mat = null, on = false, raf = 0, last = 0, clock = 20, flow = 1, playing = true, name = '', wipe = null, still = false, wiping = 0;
  const tex = {}, scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const tokyo = () => document.body.dataset.theme === 'tokyo', wanted = () => tokyo() && !document.body.classList.contains('room') && !document.hidden;
  async function load(file) {
    if (tex[file]) return tex[file];
    const r = await fetch(new URL(file, HOME)); if (!r.ok && r.status) throw new Error(`home: ${file} ${r.status}`);
    const t = new THREE.Texture(await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', colorSpaceConversion: 'none', premultiplyAlpha: 'none' }));
    t.flipY = false; t.generateMipmaps = file.startsWith('city'); t.minFilter = t.generateMipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true;
    return tex[file] = t;
  }
  function make() {
    canvas = document.createElement('canvas'); canvas.className = 'home-rain'; canvas.setAttribute('aria-hidden', 'true');
    R = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: false, powerPreference: 'high-performance' }); R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.SRGBColorSpace; host.prepend(canvas);
    wipe = createWipe(THREE); const none = new THREE.DataTexture(new Uint8Array(4), 1, 1), V = (x, y, z) => ({ value: new THREE.Vector3(x, y, z) }), N = () => ({ value: none }); none.needsUpdate = true;
    // the shelf's eye: straight ahead, a little above the board, 150 away; `fwd` leans to the middle of the picture
    mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
      uniforms: { B: N(), A: N(), place: { value: new THREE.Vector4() }, city: N(), sheet: N(), wipe: { value: wipe.t }, eye: V(0, 25, 150), right: V(1, 0, 0), up: V(0, 1, 0), fwd: V(0, ((VIEW.up - VIEW.down) / 2 - 25) / 150, -1), tanv: { value: new THREE.Vector2(VIEW.w / 300, (VIEW.up + VIEW.down) / 300) }, pane: { value: new THREE.Vector4(-1e4, -1e4, 1, -30) }, time: { value: 20 }, wet: { value: .72 }, said: { value: 0 }, flash: { value: 0 } },
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform sampler2D B,A;uniform vec4 place;${RAIN}
        void main(){vec2 u=(gl_FragCoord.xy-place.xy)/place.zw,q=clamp(u,0.,1.);vec3 c=texture2D(B,q).rgb;float a=texture2D(A,q).r;if(a<.996)c+=(1.-a)*rainy(u);gl_FragColor=vec4(c,1.);}` });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); m.frustumCulled = false; scene.add(m);
  }
  async function look() {
    if (!wanted()) { on = false; canvas?.classList.toggle('on', tokyo()); return; }
    const n = `tokyo-${document.body.classList.contains('dark') ? 'night' : 'day'}`;
    try {
      if (!canvas) make();
      if (n !== name) { const [b, a, c] = await Promise.all([load(`${n}-wall.webp`), load(`${n}-cover.webp`), load('city.webp')]); name = n; Object.assign(mat.uniforms.B, { value: b }); mat.uniforms.A.value = a; mat.uniforms.city.value = c; }
    } catch (e) { console.warn('[home rain]', e.message); return; }
    if (!wanted()) return;
    canvas.classList.add('on'); on = true; last = 0; if (!raf) raf = requestAnimationFrame(tick);
  }
  function draw(dt) {
    const w = window.innerWidth, h = window.innerHeight; if (canvas.width !== w || canvas.height !== h) { R.setPixelRatio(1); R.setSize(w, h, false); }
    const W = px('--home-w') || w, H = px('--home-h') || h; mat.uniforms.place.value.set(px('--home-x'), h - px('--home-y') - H, W, H);
    clock += dt * flow; wiping = Math.max(0, wiping - dt); wipe.step(dt); mat.uniforms.time.value = clock; R.render(scene, cam);
  }
  function tick(now) {
    raf = 0; if (!on) return; raf = requestAnimationFrame(tick);
    if (last && now - last < 1000 / fps - 3) return;
    const dt = last ? Math.min(.1, (now - last) / 1000) : .03; last = now;
    flow += ((playing ? 1 : 0) - flow) * Math.min(1, dt * 1.6);          // the rain holds its breath with the song
    if (flow < .01 && !playing && !wiping) { flow = 0; if (still) return; still = true; } else still = false;
    draw(dt);
  }
  // your hand wipes the glass here too
  document.addEventListener('pointermove', e => {
    if (!on || !wipe) return; const W = px('--home-w');
    if (!W || e.target.closest?.('button,input,.dock,.top')) { wipe.lift(); return; }
    wipe.move((e.clientX - px('--home-x')) / W, 1 - (e.clientY - px('--home-y')) / px('--home-h')); wiping = 15;
  }, { passive: true });
  const again = () => { still = false; }; window.addEventListener('resize', again);
  const mo = new MutationObserver(look); mo.observe(document.body, { attributes: true, attributeFilter: ['data-theme', 'class'] }); document.addEventListener('visibilitychange', look); look();
  return { setPlaying(v) { playing = !!v; }, get on() { return on; }, destroy() { on = false; mo.disconnect(); cancelAnimationFrame(raf); R?.dispose(); canvas?.remove(); } };
}
