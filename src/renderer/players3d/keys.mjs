// The buttons on the bar, as real keys: each era's own material, photographed once standing up and once pushed in.
// The page shows the photographs (so a button costs nothing while it waits) and the icon stays on top of them.
import * as K from './pro.mjs';
const { THREE, std, phy, tex, rr, ext, lathe, put, grp, studio } = K;

export const PAD = 10;                                                  // room round the key for its shadow (px)
export const KEYS = { key: [44, 44], big: [56, 56], wide: [96, 44], mini: [30, 30] };   // sizes on the page (px)

const chrome = () => std({ color: 0xffffff, metalness: 1, roughness: .08 });
// turned metal: the light falls on it in rays from the middle (u runs round a turned shape)
const spun = c => std({ color: c, metalness: .3, roughness: .36, map: tex(512, 4, (g, w, h) => { const k = g.createLinearGradient(0, 0, w, 0); [[0, .86], [.07, 1], [.16, .82], [.27, .93], [.35, .8], [.46, .98], [.57, 1], [.66, .82], [.76, .92], [.86, .78], [1, .86]].forEach(([q, v]) => { const n = Math.round(v * 255); k.addColorStop(q, `rgb(${n},${n},${n})`); }); g.fillStyle = k; g.fillRect(0, 0, w, h); }) });
const gel = (c, glow = 0) => phy({ color: c, roughness: .07, clearcoat: 1, clearcoatRoughness: .01, emissive: c, emissiveIntensity: glow });
const gloss = c => phy({ color: c, roughness: .12, clearcoat: 1, clearcoatRoughness: .02 });

// what each era's keys are made of: [the cap, the ring round it, how domed the cap is]
const LOOK = {
  vinyls: { key: [() => spun(0xf0ebe2), () => std({ color: 0x2a1c12, roughness: .5 }), -.6], big: [() => spun(0xe6bb68), () => std({ color: 0x2a1c12, roughness: .5 }), -.8], wide: [() => gel(0xf0982a, .12), () => std({ color: 0x2a1c12, roughness: .5 }), 1], mini: [() => spun(0xf0ebe2), () => std({ color: 0x2a1c12, roughness: .5 }), -.4] },
  y2k: { key: [() => gel(0xb79bff, .1), chrome, 2.4], big: [() => gel(0xff5cc6, .1), chrome, 3], wide: [() => gel(0x9a5cff, .14), chrome, 1.6], mini: [() => gel(0xd9c8ff, .08), chrome, 1.4] },
  aero: { key: [() => gloss(0xe8f0ff), chrome, 2], big: [() => gel(0x1c95f2, .22), chrome, 3], wide: [() => gel(0x1c95f2, .22), chrome, 1.6], mini: [() => gloss(0xe8f0ff), chrome, 1.2] },
  tokyo: { key: [() => spun(0xf4f2ee), () => std({ color: 0x2c2b28, roughness: .45 }), -.4], big: [() => spun(0xf4f2ee), () => std({ color: 0x2c2b28, roughness: .45 }), -.6], wide: [() => gloss(0xd8321e), () => std({ color: 0x2c2b28, roughness: .45 }), .4], mini: [() => spun(0xf4f2ee), () => std({ color: 0x2c2b28, roughness: .45 }), -.3] },
  ipod: { key: [() => gloss(0xe8f0ff), () => std({ color: 0xb4b8bd, roughness: .5 }), .8], big: [() => gloss(0xe8f0ff), () => std({ color: 0xb4b8bd, roughness: .5 }), 1], wide: [() => gloss(0x15171a), () => std({ color: 0xb4b8bd, roughness: .5 }), .8], mini: [() => gloss(0xe8f0ff), () => std({ color: 0xb4b8bd, roughness: .5 }), .6] },
};

function build(theme, kind, down) {
  const g = new THREE.Group(), [w, h] = KEYS[kind], [cap, ring, dome] = LOOK[theme][kind], r = h / 2, square = kind === 'wide' && theme === 'tokyo' ? 7 : r;
  const ringW = kind === 'mini' ? 1.6 : 2.4, up = down ? .8 : kind === 'mini' ? 3.4 : 5;
  // the ring it sits in
  const s = rr(w, h, square); s.holes.push(rr(w - ringW * 2, h - ringW * 2, Math.max(1, square - ringW))); put(g, ext(s, 2.4, .7, 5, 32), ring());
  put(g, ext(rr(w - 2, h - 2, square - 1), .4, .05), std({ color: 0x0b0b0c, roughness: .9 }));
  const m = cap(), c = grp(g, [0, 0, up - 2]), cr = r - ringW - .7;
  if (kind === 'wide') put(c, ext(rr(w - ringW * 2 - 1.4, h - ringW * 2 - 1.4, Math.max(1, square - ringW - .7)), 5 + Math.abs(dome), 1.6 + Math.max(0, dome), 10, 32), m);
  else {                                                               // turned on a lathe: domed out, or dished in
    const pts = [[0, 0], [cr, 0], [cr, 4], [cr - .35, 4.8], [cr - 1.2, 5.1]]; for (let i = 1; i <= 14; i++) { const q = 1 - i / 14; pts.push([(cr - 1.2) * q, 5.1 + dome * (1 - q * q)]); }
    put(c, lathe(pts, 96).rotateX(Math.PI / 2), m);
  }
  return g;
}

const shots = new Map();
export function keyStills(theme, dark) {
  const id = theme + (dark ? '-dark' : ''); if (shots.has(id)) return shots.get(id);
  const out = {}, canvas = document.createElement('canvas'), R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  try {
    R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.NeutralToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.setPixelRatio(3);
    const scene = new THREE.Scene(); scene.environment = studio(R); scene.environmentIntensity = dark ? .42 : .62; scene.environmentRotation.set(Math.PI / 2, 0, 0);
    const key = new THREE.DirectionalLight(0xffffff, dark ? .8 : 1.15); key.position.set(-40, 70, 90); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 260 }); key.shadow.radius = 5; key.shadow.normalBias = .3; scene.add(key);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.ShadowMaterial({ opacity: dark ? .5 : .28 })); floor.receiveShadow = true; scene.add(floor);
    for (const kind in KEYS) for (const down of [false, true]) {
      const W = KEYS[kind][0] + PAD * 2, H = KEYS[kind][1] + PAD * 2, cam = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 1, 400); cam.position.set(0, -34, 150); cam.lookAt(0, 0, 0); R.setSize(W, H, false);
      const g = build(theme, kind, down); scene.add(g); R.setClearColor(0, 0); R.clear(); R.render(scene, cam); out[kind + (down ? '-down' : '')] = canvas.toDataURL('image/png');
      scene.remove(g); g.traverse(o => { o.geometry?.dispose?.(); o.material?.map?.dispose(); o.material?.dispose?.(); });
    }
  } finally { R.dispose(); R.forceContextLoss?.(); }
  shots.set(id, out); return out;
}

// Puts the pictures where the stylesheet looks for them. Without WebGL the drawn buttons stay.
export function dressKeys(theme, dark) {
  try { const s = keyStills(theme, dark); for (const k in s) document.body.style.setProperty(`--${k}`, `url(${s[k]})`); document.body.classList.add('gl-keys'); } catch { document.body.classList.remove('gl-keys'); }
}
