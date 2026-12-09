// The stage the real 3D players stand on: one canvas inside the player box, soft room light,
// a shadow on the room's own floor, the lean toward the mouse, and the give when something lands.
import { THREE, spring } from './kit.mjs';
import { RoomEnvironment } from '../vendor/three/environments/RoomEnvironment.js';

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

export function createStage(host) {
  if (!canRun3D()) return null;
  const canvas = document.createElement('canvas');
  canvas.className = 'gl3d';
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return null; }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  const camera = new THREE.PerspectiveCamera(26, 1, 1, 600);
  const key = new THREE.DirectionalLight(0xfff2e2, 2.4); key.position.set(-40, 70, 40); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 220 });
  key.shadow.radius = 6; key.shadow.bias = -.0004;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, .5); fill.position.set(40, 20, 40); scene.add(fill);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.ShadowMaterial({ opacity: .3 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  const S = { sag: { x: 0, v: 0 }, yaw: { x: 0, v: 0 }, pitch: { x: 0, v: 0 } };
  let dev = null, style = null, want = false, waiters = [], frameFit = null, raf = 0, last = 0, building = null, lastBusy = 0, skip = 0;
  const api = {
    thud(k = 4) { S.sag.v -= k; },
    started() { dev?.setPlaying(want); const w = waiters; waiters = []; w.forEach(f => f()); },
  };

  function fit() {
    if (!dev) return;
    // Frame the player: the whole thing with its media path in view, seen a little from above.
    const box = new THREE.Box3().setFromObject(dev.body);
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const vfov = camera.fov * Math.PI / 180, hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
    const R = sphere.radius / Math.sin(Math.min(vfov, hfov) / 2) * (dev.view.zoom || 1.02);
    frameFit = { R, look: sphere.center.clone().add(new THREE.Vector3(0, dev.view.lift || 0, 0)) };
  }
  function size() {
    const r = host.getBoundingClientRect();
    const w = host.clientWidth || r.width, h = host.clientHeight || r.height;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min((window.devicePixelRatio || 1) * 1.6, 3));   // the box is scaled up in focus
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    fit();
  }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(size) : null;
  ro?.observe(host);

  function tick(now) {
    raf = 0;
    if (document.hidden) { last = 0; return; }   // resumes on visibilitychange
    const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60; last = now;
    const t = now / 1000;
    const dark = document.body.classList.contains('dark');
    key.intensity = dark ? 1.4 : 2.4; scene.environmentIntensity = (dark ? .5 : .9) * (dev?.view.env || 1);
    ground.material.opacity = dark ? .5 : .3;
    // the lean from deviceLife (degrees in CSS vars) turns into a small turn of the camera
    const cs = host.style;
    spring(S.yaw, (parseFloat(cs.getPropertyValue('--ry')) || 0) * .018, dt, 1.1, .75);
    spring(S.pitch, -(parseFloat(cs.getPropertyValue('--rx')) || 0) * .012, dt, 1.1, .75);
    spring(S.sag, 0, dt, 3.2, .35);
    // When nothing is happening (no song going in, not playing, nothing settling) draw a few frames a second only.
    const settling = Math.abs(S.sag.x) + Math.abs(S.sag.v) + Math.abs(S.yaw.v) + Math.abs(S.pitch.v) > 1e-3;
    if (dev?.busy || want || settling) lastBusy = now;
    const idle = now - lastBusy > 3000;
    if (idle && (skip = (skip + 1) % 10) !== 0) { raf = requestAnimationFrame(tick); return; }
    if (dev && frameFit) {
      dev.update(idle ? Math.min(.05, dt * 10) : dt, t, api);
      dev.body.position.y = S.sag.x * .25 + (dev.humming ? Math.sin(t * 2) * .05 : 0);
      const yaw = dev.view.yaw + S.yaw.x, pitch = dev.view.pitch + S.pitch.x, { R, look } = frameFit;
      camera.position.set(look.x + Math.sin(yaw) * Math.cos(pitch) * R, look.y + Math.sin(pitch) * R, look.z + Math.cos(yaw) * Math.cos(pitch) * R);
      camera.lookAt(look);
      renderer.render(scene, camera);
    }
    raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(tick); };
  document.addEventListener('visibilitychange', wake);

  function dispose(obj) {
    obj.traverse(o => {
      o.geometry?.dispose?.();
      for (const m of [].concat(o.material || [])) { for (const k in m) if (m[k]?.isTexture) m[k].dispose(); m.dispose?.(); }
    });
  }

  return {
    canvas,
    get style() { return style; },
    get busy() { return !!dev?.busy; },
    // Put a player on the stage. Returns when it stands there.
    async show(name, track = null, color) {
      if (!BUILDERS[name]) name = 'turntable';
      if (name === style && dev) return;
      style = name;
      const mine = building = (async () => (await BUILDERS[name]()).build())();
      const next = await mine;
      if (building !== mine) return;          // another theme was picked while this one was building
      if (dev) { scene.remove(dev.root); dispose(dev.root); }
      dev = next; scene.add(dev.root);
      size(); wake();
      if (track) { dev.place(track, color); dev.setPlaying(want); }
    },
    // The song goes in: the old media comes out first, the new one is put in with care.
    insert(track, color) {
      if (!dev) return Promise.resolve();
      return new Promise(res => { waiters.push(res); dev.insert(track, color); wake(); });
    },
    eject() { dev?.eject?.(); },
    setPlaying(on) { want = !!on; if (dev && !dev.busy) dev.setPlaying(want); },
    setLcd(text) { dev?.setLcd?.(text); },
    setProgress(f) { dev?.setProgress?.(f); },
    thud(k) { api.thud(k); },
    destroy() { cancelAnimationFrame(raf); ro?.disconnect(); document.removeEventListener('visibilitychange', wake); if (dev) dispose(dev.root); renderer.dispose(); canvas.remove(); },
  };
}
