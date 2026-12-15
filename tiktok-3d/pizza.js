import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const W = 1080, H = 1920;
const NAVY = 0x1B2A41, OFF = 0xECE6DA, BG = 0xF3EEE3, ORANGE = 0xE8892B;
let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
document.getElementById('wrap').prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(BG);
const FR = 17.4;
const camera = new THREE.OrthographicCamera(-FR * W / H / 2, FR * W / H / 2, FR / 2, -FR / 2, 0.1, 300);

scene.add(new THREE.HemisphereLight(0xfffaf0, 0xc9c3b8, 1.9));
const sun = new THREE.DirectionalLight(0xfffdf8, 1.7);
sun.position.set(-4, 20, -6); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 });
sun.shadow.radius = 8; sun.shadow.blurSamples = 16; sun.shadow.bias = -0.0004;
scene.add(sun);
const fill = new THREE.DirectionalLight(0xfff4e6, 0.5); fill.position.set(8, 6, 6); scene.add(fill);

const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true, ...o });
const M = {
  navy: mat(NAVY, { roughness: 0.7 }), off: mat(OFF), grey: mat(0xA9A8A3), dgrey: mat(0x6E6F72),
  asphalt: mat(0x55585E, { roughness: 0.95 }), glass: mat(0x24344D, { roughness: 0.25, metalness: 0.1 }),
  orange: mat(ORANGE), skin: mat(0xE3C9AE), wall: mat(0xE4DED2), wall2: mat(0xD3CEC4), tree: mat(0x9AA494),
  trunk: mat(0x8B7D6B), boot: mat(0xEEE7DA), box: mat(0xC9B79C), boxLid: mat(0xB8A486), worn: mat(0xC8BEAD)
};
const shadowy = (o) => { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };

// ---------- concrete ----------
function concrete(withCrack, base = '#c4c3be') {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 160; i++) { const x = rnd() * 1024, y = rnd() * 1024, r = 40 + rnd() * 160, v = 185 + rnd() * 30 | 0;
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${v},${v},${v - 3},0.12)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(90,88,84,${0.15 + rnd() * 0.25})`; g.beginPath(); g.arc(rnd() * 1024, rnd() * 1024, 0.6 + rnd() * 1.4, 0, 7); g.fill(); }
  if (withCrack) { let x = 1024, y = 300; g.strokeStyle = '#5f5d58'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y);
    for (let i = 0; i < 24; i++) { x -= 30 + rnd() * 10; y += 12 + (rnd() - 0.5) * 30; g.lineTo(x, y); } g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const mTop = new THREE.MeshStandardMaterial({ map: concrete(true), roughness: 0.95 });
const sideTex = concrete(false); sideTex.wrapS = sideTex.wrapT = THREE.RepeatWrapping; sideTex.repeat.set(1, 0.08);
const mSide = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.95, color: 0xe6e5e1 });

function textTex(text, bg, fg, wpx, hpx, size, weight = 800) {
  const c = document.createElement('canvas'); c.width = wpx; c.height = hpx; const g = c.getContext('2d');
  const draw = () => { g.fillStyle = bg; g.fillRect(0, 0, wpx, hpx); g.fillStyle = fg; g.font = `${weight} ${size}px Inter`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, wpx / 2, hpx / 2 + size * 0.04);
  };  draw();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; (window.TEXTS = window.TEXTS || []).push(() => { draw(); t.needsUpdate = true; }); return t;
}
function sign(text, w, h, bg, fg, frame = NAVY) {
  const g = new THREE.Group();
  const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: textTex(text, bg, fg, w * 300 | 0, h * 300 | 0, h * 300 * 0.55), roughness: 0.8 }));
  f.position.z = 0.031; g.add(box(w + 0.06, h + 0.06, 0.06, mat(frame)), f); return g;
}

// ---------- props ----------
function person({ coat = NAVY, pants = 0x3A3F47, hair = 0x2E2A26, scale = 1 } = {}) {
  const g = new THREE.Group(); const mc = mat(coat), mp = mat(pants), shoeM = mat(0x2A2A2C);
  const limb = (w, h, d, m, px, py, extra) => { const piv = new THREE.Group(); piv.position.set(px, py, 0);
    const geo = new THREE.BoxGeometry(w, h, d); geo.translate(0, -h / 2, 0); piv.add(new THREE.Mesh(geo, m)); if (extra) extra(piv); g.add(piv); return piv; };
  const shoe = (piv) => { const s = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.08, 0.27), shoeM); s.position.set(0, -0.6, 0.045); piv.add(s); };
  const hand = (piv) => { const h = new THREE.Mesh(new THREE.IcosahedronGeometry(0.065, 0), M.skin); h.position.y = -0.6; piv.add(h); };
  const legL = limb(0.165, 0.6, 0.19, mp, -0.1, 0.64, shoe), legR = limb(0.165, 0.6, 0.19, mp, 0.1, 0.64, shoe);
  const hip = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.22), mp); hip.position.y = 0.64; g.add(hip);
  const tg = new THREE.CylinderGeometry(0.25, 0.215, 0.74, 8); tg.scale(1, 1, 0.68); const torso = new THREE.Mesh(tg, mc); torso.position.y = 0.97; torso.rotation.y = Math.PI / 8; g.add(torso);
  const sh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.2), mc); sh.position.y = 1.3; g.add(sh);
  const armL = limb(0.115, 0.56, 0.14, mc, -0.275, 1.33, hand), armR = limb(0.115, 0.56, 0.14, mc, 0.275, 1.33, hand);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.12, 8), M.skin); neck.position.y = 1.4; g.add(neck);
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), M.skin); head.position.y = 1.59; head.scale.set(0.95, 1.05, 1); g.add(head);
  const hairM = new THREE.Mesh(new THREE.SphereGeometry(0.185, 10, 5, 0, Math.PI * 2, 0, Math.PI * 0.52), mat(hair)); hairM.position.set(0, 1.63, -0.045); hairM.rotation.x = -0.55; g.add(hairM);
  g.userData = { legL, legR, armL, armR }; g.scale.setScalar(scale);
  return shadowy(g);
}
function walkPose(p, ph) { const s = Math.sin(ph) * 0.45; p.userData.legL.rotation.x = s; p.userData.legR.rotation.x = -s; p.userData.armL.rotation.x = -s * 0.8; p.userData.armR.rotation.x = s * 0.8; }
function shoeBox(lid = M.boxLid) { const g = new THREE.Group(); g.add(box(0.5, 0.22, 0.3, M.box, 0, 0.11, 0), box(0.52, 0.06, 0.32, lid, 0, 0.24, 0)); return shadowy(g); }
function car(color = NAVY) {
  const g = new THREE.Group(); const mc = mat(color, { roughness: 0.55 });
  g.add(box(2.1, 0.45, 0.95, mc, 0, 0.42, 0)); const cab = box(1.15, 0.42, 0.85, mc, -0.1, 0.85, 0); g.add(cab);
  g.add(box(1.17, 0.3, 0.8, M.glass, -0.1, 0.86, 0)); // windows band
  for (const [x, z] of [[-0.65, 0.47], [0.65, 0.47], [-0.65, -0.47], [0.65, -0.47]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 10), M.dgrey); w.rotation.x = Math.PI / 2; w.position.set(x, 0.22, z); g.add(w);
  }
  g.add(box(0.05, 0.1, 0.22, M.off, 1.06, 0.48, 0.3), box(0.05, 0.1, 0.22, M.off, 1.06, 0.48, -0.3));
  return shadowy(g);
}
function tree(h = 1.6) { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, h * 0.45, 6), M.trunk); t.position.y = h * 0.22;
  const c = new THREE.Mesh(new THREE.IcosahedronGeometry(h * 0.33, 0), M.tree); c.position.y = h * 0.62; g.add(t, c); return shadowy(g); }
function lamp() { const g = new THREE.Group(); g.add(box(0.07, 2.2, 0.07, M.navy, 0, 1.1, 0), box(0.4, 0.07, 0.07, M.navy, 0.17, 2.2, 0), box(0.18, 0.1, 0.16, M.off, 0.34, 2.15, 0)); return shadowy(g); }

function shop({ label, labelBg, labelFg, awning, price, priceBg, priceFg, w = 3.2, d = 2.4, h = 2.6, wallM = M.wall }) {
  const g = new THREE.Group();
  g.add(box(w, h, d, wallM, 0, h / 2, 0));
  g.add(box(w + 0.1, 0.15, d + 0.1, M.off, 0, h + 0.07, 0)); // roof trim
  // front faces +z
  g.add(box(w * 0.62, 1.25, 0.05, M.glass, -w * 0.12, 1.05, d / 2 + 0.01));
  g.add(box(0.62, 1.6, 0.05, M.navy, w * 0.33, 0.8, d / 2 + 0.01)); // door
  const aw = box(w * 0.98, 0.08, 0.7, awning, 0, 1.95, d / 2 + 0.33); aw.rotation.x = 0.28; g.add(aw);
  const s = sign(label, w * 0.8, 0.42, labelBg, labelFg); s.position.set(0, 2.32, d / 2 + 0.01); g.add(s);
  // window display: boots on shelf
  g.add(box(w * 0.58, 0.06, 0.3, M.off, -w * 0.12, 0.55, d / 2 - 0.12));
  if (price) { const p = sign(price, 0.9, 0.32, priceBg, priceFg); p.position.set(-w * 0.12, 1.45, d / 2 + 0.06); g.add(p); }
  return shadowy(g);
}

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// =================== OPEN WORLD ===================
// assumes: THREE, scene, renderer, camera(ortho), sun, fill, M, mat, box, shadowy, person, walkPose, shoeBox, car, tree, lamp, shop, sign, V3, scale parts
scene.remove(scene.children.find(o => o.isHemisphereLight));
const hemi = new THREE.HemisphereLight(0xfffaf0, 0xc9c3b8, 1.9); scene.add(hemi);

// ---- textures ----
function facadeTex(wall, win, lit, cols = 4, rows = 6) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 384; const g = c.getContext('2d');
  const e = document.createElement('canvas'); e.width = 256; e.height = 384; const ge = e.getContext('2d');
  g.fillStyle = wall; g.fillRect(0, 0, 256, 384); ge.fillStyle = '#000'; ge.fillRect(0, 0, 256, 384);
  const cw = 256 / cols, rh = 384 / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = i * cw + cw * 0.22, y = j * rh + rh * 0.2, w = cw * 0.56, h = rh * 0.55;
    g.fillStyle = win; g.fillRect(x, y, w, h);
    if (rnd() < lit) { ge.fillStyle = `rgb(255,${170 + rnd() * 50 | 0},${90 + rnd() * 40 | 0})`; ge.fillRect(x, y, w, h); g.fillStyle = '#f3c58a'; g.fillRect(x, y, w, h); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const te = new THREE.CanvasTexture(e); te.colorSpace = THREE.SRGBColorSpace; te.wrapS = te.wrapT = THREE.RepeatWrapping;
  return { t, te };
}
const walls = ['#E8E2D6', '#DDD7CB', '#CFCBC3', '#E2DCCF', '#B9B8B3', '#2B3A52'];
const facadeDay = walls.map((w, i) => { const { t } = facadeTex(w, i === 5 ? '#3A4A62' : '#8D96A3', 0, 3, 5); return t; });
seed = 11;
const facadeNight = walls.map((w, i) => facadeTex(w, i === 5 ? '#16202F' : '#2A3A52', 0.4, 3, 5));
const facadeMats = walls.map((w, i) => new THREE.MeshStandardMaterial({ map: facadeDay[i], emissiveMap: facadeNight[i].te, emissive: 0x000000, roughness: 0.9 }));
const roofMat = mat(0xC9C5BC);

// ---- ground ----
const GROUND = 520;
const gtex = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#C8C6C0'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(80,80,78,${rnd() * 0.12})`; g.fillRect(rnd() * 512, rnd() * 512, 2, 2); }
  g.strokeStyle = 'rgba(120,118,112,0.35)'; g.lineWidth = 2; for (let i = 0; i <= 512; i += 128) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(GROUND / 4, GROUND / 4); t.anisotropy = 8; return t; })();
const groundM = new THREE.MeshStandardMaterial({ map: gtex, roughness: 0.95 });
const ground2 = new THREE.Mesh(new THREE.PlaneGeometry(GROUND, GROUND), groundM); ground2.rotation.x = -Math.PI / 2; ground2.receiveShadow = true; scene.add(ground2);

// ---- city grid ----
const BLOCK = 9, ROAD = 3.2, PITCH = BLOCK + ROAD, N = 9;
const city = new THREE.Group(); scene.add(city);
for (let i = -N; i <= N; i++) {
  const p = i * PITCH + PITCH / 2;
  city.add(box(ROAD, 0.03, GROUND, M.asphalt, p, 0.015, 0), box(GROUND, 0.03, ROAD, M.asphalt, 0, 0.016, p));
  for (let k = -N * 3; k <= N * 3; k++) { city.add(box(0.1, 0.035, 0.8, M.off, p, 0.03, k * 2.2), box(0.8, 0.036, 0.1, M.off, k * 2.2, 0.031, p)); }
}
const buildings = [];
for (let bx = -N; bx <= N; bx++) for (let bz = -N; bz <= N; bz++) {
  const cx = bx * PITCH, cz = bz * PITCH;
  if (Math.abs(bx) <= 1 && Math.abs(bz) <= 1) continue; // plaza 3x3
  const d = Math.hypot(bx, bz);
  const lots = rnd() < 0.15 ? 1 : 4;
  for (let l = 0; l < lots; l++) {
    const w = lots === 1 ? BLOCK - 1 : BLOCK / 2 - 0.6, ox = lots === 1 ? 0 : (l % 2 ? 1 : -1) * BLOCK / 4, oz = lots === 1 ? 0 : (l < 2 ? 1 : -1) * BLOCK / 4;
    if (rnd() < 0.22) { const t = tree(2.2 + rnd()); t.position.set(cx + ox, 0, cz + oz); city.add(t); continue; }
    const h = 2.5 + rnd() * (d < 2.5 ? 3 : 7) + (rnd() < 0.06 && d > 3 ? 8 : 0);
    const fi = rnd() < 0.08 ? 5 : (rnd() * 5 | 0); const m = facadeMats[fi].clone(); m.userData.fi = fi; m.map = m.map.clone(); m.map.repeat.set(Math.round(w / 2), Math.max(1, Math.round(h / 3))); m.map.needsUpdate = true;
    m.emissiveMap = m.emissiveMap.clone(); m.emissiveMap.repeat.copy(m.map.repeat); m.emissiveMap.needsUpdate = true;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), [m, m, roofMat, roofMat, m, m]);
    b.position.set(cx + ox, h / 2, cz + oz); b.castShadow = b.receiveShadow = true; city.add(b); buildings.push(b);
    if (rnd() < 0.4) city.add(shadowy(box(w * 0.3, 0.5, w * 0.3, roofMat, cx + ox + w * 0.2, h + 0.25, cz + oz - w * 0.2)));
  }
  // sidewalk trees
  for (let k = 0; k < 2; k++) { if (rnd() < 0.5) { const t = tree(1.6); t.position.set(cx + (rnd() - 0.5) * BLOCK, 0, cz + BLOCK / 2 + 0.6); city.add(t); } }
}
// cars on roads
const cars = [];
for (let i = 0; i < 70; i++) { const c = car([NAVY, 0x8E9196, 0xD9D3C7, 0x6E6F72, ORANGE][rnd() * 5 | 0]); const along = rnd() < 0.5; const lane = (rnd() * 2 * N - N | 0) * PITCH + PITCH / 2;
  const pos = (rnd() - 0.5) * 200; const side = rnd() < 0.5 ? 0.7 : -0.7;
  if (along) { c.position.set(lane + side, 0, pos); c.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; } else { c.position.set(pos, 0, lane + side); c.rotation.y = side > 0 ? 0 : Math.PI; }
  if (Math.abs(c.position.x) < 19 && Math.abs(c.position.z) < 19) continue; city.add(c); cars.push(c); }

// ---- plaza (block 0,0) ----
const plaza = new THREE.Group(); scene.add(plaza);
plaza.add(box(3 * PITCH - ROAD, 0.07, 3 * PITCH - ROAD, mat(0xDDD9D0), 0, 0.035, 0));
for (let i = -6; i <= 6; i++) for (const zz of [-14, 14]) { const t = tree(2.0); t.position.set(i * 2.4, 0, zz); plaza.add(t); const t2 = tree(2.0); t2.position.set(zz, 0, i * 2.4); plaza.add(t2); }

for (let i = 0; i < 4; i++) { const l = lamp(); l.userData.isLamp = true; const a = i / 4 * Math.PI * 2 + 0.4; l.position.set(Math.cos(a) * 3.2, 0, Math.sin(a) * 3.2); plaza.add(l); }
const crowd = [];
for (let i = 0; i < 26; i++) { const p = person({ coat: [NAVY, 0x8F9196, 0xD8D2C6, 0x6E6F72, 0xB9B4AA, ORANGE][rnd() * 6 | 0], hair: [0x2E2A26, 0x4A3B2E, 0x7A6A55][rnd() * 3 | 0] });
  const a = rnd() * Math.PI * 2, r = 4 + rnd() * 8; p.position.set(Math.cos(a) * r, 0, Math.sin(a) * r + (rnd() < 0.3 ? -5 : 0)); p.rotation.y = rnd() * 6.3; walkPose(p, rnd() * 6); plaza.add(p); crowd.push(p); }
shadowy(plaza);
const pcam = new THREE.PerspectiveCamera(35, W / H, 0.5, 900);
function mkComposer(cam) { const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
  const c = new EffectComposer(renderer, rt); c.addPass(new RenderPass(scene, cam));
  const ao = new GTAOPass(scene, cam, W, H); ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1, scale: 1.2, samples: 16 }); ao.blendIntensity = 0.7;
  c.addPass(ao); c.addPass(new OutputPass()); return c; }
const compP = mkComposer(pcam);

// =================== ANIMATION (style A) ===================
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eio = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const eout = x => 1 - Math.pow(1 - x, 3);
const ein = x => x * x * x;
const backOut = x => { const c1 = 1.9, c3 = c1 + 1; return x <= 0 ? 0 : 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const spring = (s, k = 5, w = 9) => s <= 0 ? 0 : 1 - Math.exp(-k * s) * Math.cos(w * s);
const lerp = (a, b, u) => a + (b - a) * u;
const pop = (t, t0, d = 0.45) => backOut(seg(t, t0, t0 + d));
const S0 = x => Math.max(x, 0.0001);
function arc(p0, p1, u, h) { const p = p0.clone().lerp(p1, u); p.y += Math.sin(Math.PI * u) * h; return p; }
function path(keys, t) {
  if (t <= keys[0][0]) return { x: keys[0][1], z: keys[0][2], moving: false, head: null };
  for (let i = 0; i < keys.length - 1; i++) { const [ta, xa, za] = keys[i], [tb, xb, zb] = keys[i + 1];
    if (t <= tb) { const u = (t - ta) / (tb - ta); const moving = xa !== xb || za !== zb; return { x: lerp(xa, xb, u), z: lerp(za, zb, u), moving, head: moving ? Math.atan2(xb - xa, zb - za) : null }; } }
  const k = keys[keys.length - 1]; return { x: k[1], z: k[2], moving: false, head: null };
}
function drive(p, keys, t, restHead) {
  const r = path(keys, t); p.position.x = r.x; p.position.z = r.z;
  if (r.moving) { p.rotation.y = r.head; walkPose(p, t * 9); } else { walkPose(p, 0); if (restHead !== undefined) p.rotation.y = restHead; }
}

// =================== PIZZA 30 MIN — main ===================
// timeline (seconds) — retime after the voice is generated
const T = window.TL || { bro: 8.3, idea: 19.5, grow: 26.8, clock: 34.5, crash: 45.6, law: 51.9, brk: 60.8, hall: 67.8, loop: 78.0, end: 81.6 };
const PIZ = V3(0, 0, -11.5);

// ---------- models ----------
function scooter(boxC = ORANGE) {
  const g = new THREE.Group(); const mb = mat(0xD8D2C6, { roughness: 0.5 }), mdark = mat(0x2A2A2C);
  g.add(box(0.34, 0.16, 0.95, mb, 0, 0.3, 0));            // floor board
  g.add(box(0.36, 0.34, 0.42, mb, 0, 0.5, -0.24));        // rear body
  g.add(box(0.3, 0.09, 0.46, mdark, 0, 0.71, -0.2));      // seat
  const col = box(0.12, 0.72, 0.14, mb, 0, 0.68, 0.43); col.rotation.x = -0.25; g.add(col);
  g.add(box(0.62, 0.05, 0.06, mdark, 0, 1.03, 0.52));     // handlebar
  g.add(box(0.12, 0.08, 0.05, M.off, 0, 0.88, 0.56));     // headlight
  g.userData.wheels = [];
  for (const z of [0.44, -0.42]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 14), mdark); w.rotation.z = Math.PI / 2; w.position.set(0, 0.17, z); g.add(w); g.userData.wheels.push(w); }
  const pb = new THREE.Group(); pb.add(box(0.46, 0.4, 0.46, mat(boxC), 0, 0, 0)); pb.add(box(0.48, 0.05, 0.48, M.off, 0, 0.2, 0)); pb.position.set(0, 0.97, -0.5); g.add(pb); g.userData.pbox = pb;
  const rider = person({ coat: ORANGE, pants: 0x3A3F47, hair: 0x2E2A26 }); rider.position.set(0, 0.1, -0.12);
  rider.userData.legL.rotation.x = rider.userData.legR.rotation.x = -1.35; rider.userData.armL.rotation.x = rider.userData.armR.rotation.x = -1.15;
  g.add(rider); g.userData.rider = rider;
  // helmet
  const hm = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(0xF3EEE3, { roughness: 0.4 })); hm.position.set(0, 1.62 + 0.1, -0.12); g.add(hm);
  return shadowy(g);
}
function beetle(c = 0x9DB4C4) {
  const g = new THREE.Group(); const mc = mat(c, { roughness: 0.5, flatShading: false });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mc); body.scale.set(0.62, 0.62, 1.15); body.position.y = 0.32; g.add(body);
  g.add(box(1.2, 0.2, 2.1, mc, 0, 0.32, 0));
  const glass = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.glass); glass.scale.set(0.5, 0.52, 0.62); glass.position.set(0, 0.42, -0.1); g.add(glass);
  const roof = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mc); roof.scale.set(0.47, 0.55, 0.5); roof.position.set(0, 0.45, -0.12); g.add(roof);
  for (const [x, z] of [[-0.55, 0.65], [0.55, 0.65], [-0.55, -0.7], [0.55, -0.7]]) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mc); f.scale.set(0.7, 0.9, 1); f.position.set(x, 0.3, z); g.add(f);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 12), M.dgrey); w.rotation.z = Math.PI / 2; w.position.set(x, 0.2, z); g.add(w); }
  for (const x of [-0.3, 0.3]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), M.off); l.position.set(x, 0.48, 1.0); g.add(l); }
  g.add(box(1.25, 0.06, 0.08, M.off, 0, 0.25, 1.13), box(1.25, 0.06, 0.08, M.off, 0, 0.25, -1.13));
  return shadowy(g);
}
function clock(r = 1.25) {
  const g = new THREE.Group();
  const face = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.14, 40), mat(0xF7F3EA, { flatShading: false })); face.rotation.x = Math.PI / 2; g.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.09, 8, 40), M.navy); rim.position.z = 0.07; g.add(rim);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const tk = box(i % 3 ? 0.05 : 0.09, i % 3 ? 0.16 : 0.26, 0.04, M.navy, Math.sin(a) * r * 0.8, Math.cos(a) * r * 0.8, 0.09); tk.rotation.z = -a; g.add(tk); }
  const mkHand = (len, w, m) => { const p = new THREE.Group(); const h = box(w, len, 0.04, m, 0, len / 2 - 0.08, 0); p.add(h); p.position.z = 0.12; g.add(p); return p; };
  const hh = mkHand(r * 0.5, 0.1, M.navy), mh = mkHand(r * 0.78, 0.07, M.navy), sh = mkHand(r * 0.82, 0.03, M.orange);
  g.add(box(0.14, 0.14, 0.06, M.orange, 0, 0, 0.16));
  g.userData = { hh, mh, sh }; return shadowy(g);
}
function setClock(c, minutes) { c.userData.mh.rotation.z = -minutes / 60 * Math.PI * 2; c.userData.hh.rotation.z = -minutes / 720 * Math.PI * 2; c.userData.sh.rotation.z = -minutes * Math.PI * 2; }
function trafficLight() {
  const g = new THREE.Group(); g.add(box(0.1, 2.6, 0.1, M.navy, 0, 1.3, 0)); g.add(box(0.34, 0.95, 0.3, mat(0x2A2A2C), 0, 2.95, 0));
  const L = []; [0xff3b2f, 0xffb02e, 0x3bd16f].forEach((c, i) => { const m = new THREE.MeshStandardMaterial({ color: 0x333333, emissive: c, emissiveIntensity: 0, roughness: 0.4 });
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), m); b.position.set(0, 3.25 - i * 0.3, 0.16); g.add(b); L.push(m); });
  g.userData.L = L; return shadowy(g);
}

// ---------- the pizzeria ----------
const pizzeria = shop({ label: 'PIZZA', labelBg: '#E8892B', labelFg: '#FFFFFF', awning: M.orange, w: 3.6, d: 2.6, h: 2.8 });
pizzeria.position.copy(PIZ); scene.add(pizzeria);
const bigClock = clock(1.15); bigClock.position.set(PIZ.x, 4.55, PIZ.z + 1.0); scene.add(bigClock);
const clockPole = shadowy(box(0.14, 1.2, 0.14, M.navy, PIZ.x, 3.4, PIZ.z + 1.0)); scene.add(clockPole);
const sign30 = new THREE.Group(); { const s = sign('30 MIN', 1.5, 0.55, '#1B2A41', '#F3EEE3'); s.position.y = 0.6; sign30.add(s, box(0.06, 0.35, 0.06, M.navy, -0.55, 0.17, 0), box(0.06, 0.35, 0.06, M.navy, 0.55, 0.17, 0)); }
sign30.position.set(PIZ.x + 1.0, 2.88, PIZ.z + 0.2); scene.add(shadowy(sign30));
// brothers + beetle (1960)
const bro1 = person({ coat: 0xD8D2C6, pants: 0x3A3F47, hair: 0x2E2A26 }), bro2 = person({ coat: 0x6E6F72, pants: 0x3A3F47, hair: 0x4A3B2E });
bro1.position.set(-0.7, 0, PIZ.z + 2.4); bro2.position.set(0.4, 0, PIZ.z + 2.4); scene.add(bro1, bro2);
const vw = beetle(); vw.position.set(4.2, 0, PIZ.z + 3.6); vw.rotation.y = Math.PI / 2; scene.add(vw);
// scooters
const sc = scooter(); scene.add(sc);
const fleet = []; for (let i = 0; i < 10; i++) { const s = scooter(); s.visible = false; scene.add(s); fleet.push(s); }
// car for the near miss + traffic light
const RD = PITCH + PITCH / 2; // road centre line at x/z = ±18.3
const tl = trafficLight(); tl.position.set(RD - 2.0, 0, RD - 2.0); tl.rotation.y = -Math.PI / 2; scene.add(tl);
const xcar = car(0xD9D3C7); scene.add(xcar);

// map pins over the city (growth)
const pins = []; const pinGeo = new THREE.ConeGeometry(0.9, 2.2, 10); pinGeo.rotateX(Math.PI); pinGeo.translate(0, 1.1, 0);
const pinHead = new THREE.SphereGeometry(0.95, 14, 10);
const pinM = mat(ORANGE, { roughness: 0.5, flatShading: false }), pinDot = mat(0xffffff);
const cand = buildings.filter(b => Math.hypot(b.position.x, b.position.z) > 14).map(b => ({ b, r: Math.hypot(b.position.x, b.position.z) + rnd() * 25 })).sort((a, b) => a.r - b.r);
for (let i = 0; i < Math.min(160, cand.length); i++) { const b = cand[i].b; const g = new THREE.Group(); g.add(new THREE.Mesh(pinGeo, pinM)); const hd = new THREE.Mesh(pinHead, pinM); hd.position.y = 2.6; g.add(hd);
  const d = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), pinDot); d.position.set(0, 2.6, 0.62); g.add(d);
  g.position.set(b.position.x, b.geometry.parameters.height + 0.2, b.position.z); g.scale.setScalar(0.0001); scene.add(g); pins.push(g); }
const pinOrder = pins.map((p, i) => i / pins.length);

// ---------- the ramp (break) ----------
const RAMP = V3(150, 0, 0);
const crackTex = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 2048; const g = c.getContext('2d');
  g.fillStyle = '#b9b7b1'; g.fillRect(0, 0, 1024, 2048);
  for (let i = 0; i < 260; i++) { const x = rnd() * 1024, y = rnd() * 2048, r = 30 + rnd() * 140, v = 150 + rnd() * 60 | 0; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${v},${v},${v - 4},0.25)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(70,68,64,${0.1 + rnd() * 0.3})`; g.fillRect(rnd() * 1024, rnd() * 2048, 2, 2); }
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(40,38,36,${0.05 + rnd() * 0.12})`; g.beginPath(); g.ellipse(rnd() * 1024, rnd() * 2048, 10 + rnd() * 60, 5 + rnd() * 30, rnd() * 3, 0, 7); g.fill(); }
  const crack = (x, y, n, w, dx, dy, dep = 0) => { g.strokeStyle = '#2f2d2a'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < n; i++) { x += dx + (rnd() - 0.5) * 40; y += dy + (rnd() - 0.5) * 40; g.lineTo(x, y); if (dep < 2 && rnd() < 0.25) { g.stroke(); crack(x, y, 4 + rnd() * 6 | 0, w * 0.5, (rnd() - 0.5) * 50, (rnd() - 0.5) * 50, dep + 1); g.strokeStyle = '#2f2d2a'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); } } g.stroke(); };
  crack(0, 1000, 26, 7, 42, 4); crack(520, 0, 30, 5, 3, 36); crack(1024, 1500, 20, 4, -45, 10); crack(200, 2048, 18, 4, 20, -40);
  g.fillStyle = '#26241f'; g.beginPath(); g.ellipse(512, 1010, 140, 60, 0.1, 0, 7); g.fill(); // pothole
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
const rampG = new THREE.Group(); rampG.position.copy(RAMP); scene.add(rampG);
const RL = 14, RW = 6, RA = 0.13;
const rampSlab = new THREE.Mesh(new THREE.BoxGeometry(RW, 0.4, RL), [mSide, mSide, new THREE.MeshStandardMaterial({ map: crackTex, roughness: 0.95 }), mSide, mSide, mSide]);
rampSlab.rotation.x = -RA; rampSlab.position.set(0, Math.sin(RA) * RL / 2 - 0.2, 0); rampG.add(rampSlab);
for (const x of [-RW / 2 - 0.25]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.6, RL), mSide); w.rotation.x = -RA; w.position.set(x, Math.sin(RA) * RL / 2 + 0.6, 0); rampG.add(w); }
const garage = new THREE.Mesh(new THREE.BoxGeometry(30, 9, 20), [mSide, mSide, roofMat, roofMat, mSide, mSide]); garage.position.set(0, 4.5, -RL / 2 - 10); rampG.add(garage);
rampG.add(box(RW + 1, 2.2, 0.3, mat(0x1d1f24), 0, 4.4, -RL / 2 - 0.05)); // garage mouth
// chunks of broken concrete near the hole
const RS = Math.sin(RA) * RL / 2 + 0.0; for (let i = 0; i < 9; i++) { const ch = new THREE.Mesh(new THREE.DodecahedronGeometry(0.06 + rnd() * 0.09, 0), mat(0xA9A7A1)); const z = (rnd() - 0.5) * 1.6; ch.position.set((rnd() - 0.5) * 1.6, RS + z * Math.tan(RA) + 0.03, z); rampG.add(ch); }
shadowy(rampG);
const rampSc = scooter(); const rampHold = new THREE.Group(); rampHold.add(rampSc); scene.add(rampHold);
const pizzaFly = new THREE.Group(); { const b = box(0.46, 0.06, 0.46, mat(0xE2C9A0), 0, 0, 0); pizzaFly.add(b); } scene.add(shadowy(pizzaFly));
const rampY = (z) => Math.sin(RA) * (RL / 2 - z) * Math.cos(RA) + 0.0; // height on ramp at local z (approx)

// ---------- the hall (ZIFT) ----------
const HALL = V3(-170, 0, 0); const HW = 34, HL = 90, HH = 12;
const hall = new THREE.Group(); hall.position.copy(HALL); scene.add(hall);
const pmrem = new THREE.PMREMGenerator(renderer);
import('three/addons/environments/RoomEnvironment.js').then(m => { window.ENVMAP = pmrem.fromScene(new m.RoomEnvironment(), 0.04).texture; floorM.envMap = window.ENVMAP; floorM.needsUpdate = true; window.ENV_READY = true; });
const floorTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#9a9a97'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 220; i++) { const x = rnd() * 1024, y = rnd() * 1024, r = 40 + rnd() * 200, v = 140 + rnd() * 30 | 0; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${v},${v},${v},0.18)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  g.strokeStyle = 'rgba(60,60,58,0.55)'; g.lineWidth = 2; for (let i = 0; i <= 1024; i += 256) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 1024); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(1024, i); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(HW / 6, HL / 6); t.anisotropy = 8; return t; })();
const floorM = new THREE.MeshPhysicalMaterial({ map: floorTex, roughness: 0.22, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.2 });
const hfloor = new THREE.Mesh(new THREE.PlaneGeometry(HW, HL), floorM); hfloor.rotation.x = -Math.PI / 2; hfloor.position.y = 0.05; hfloor.receiveShadow = true; hall.add(hfloor);
const wallM2 = new THREE.MeshStandardMaterial({ color: 0xDCD8CF, roughness: 0.9, side: THREE.BackSide });
const shell = new THREE.Mesh(new THREE.BoxGeometry(HW, HH, HL), wallM2); shell.position.y = HH / 2; hall.add(shell);
const skyM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4e2, emissiveIntensity: 1.6 });
for (let z = -HL / 2 + 6; z < HL / 2 - 3; z += 9) { const s = new THREE.Mesh(new THREE.BoxGeometry(HW * 0.6, 0.05, 2.2), skyM); s.position.set(0, HH - 0.05, z); hall.add(s);
  for (const x of [-HW / 4, HW / 4]) { const c = box(0.5, HH, 0.5, mat(0x1B2A41), x, HH / 2, z + 4.5); c.castShadow = true; hall.add(c); }
  const beam = box(HW, 0.6, 0.35, mat(0x1B2A41), 0, HH - 0.6, z + 4.5); hall.add(beam); }
const hallLights = []; for (let z = -HL / 2 + 6; z < HL / 2; z += 18) { const p = new THREE.PointLight(0xfff1dc, 60, 40, 1.6); p.position.set(0, HH - 1.5, z); hall.add(p); hallLights.push(p); }
hall.traverse(o => { if (o.isPointLight) o.visible = false; });

// ---------- DOM ----------
const $ = id => document.getElementById(id);
const setTxt = (el, a, y = 0, s = 1) => { el.style.opacity = a; el.style.transform = `translateY(${y}px) scale(${s})`; };
const canvas = renderer.domElement;

// ---------- lighting presets ----------
const LG = { bg: 0xF4D9B8, fogC: 0xF1D6B6, fogN: 55, fogF: 190, sunC: 0xffcf96, sunI: 3.0, hemiI: 1.0 };
const LD = { bg: 0x9AA0AA, fogC: 0x9AA0AA, fogN: 30, fogF: 120, sunC: 0xb7c2d6, sunI: 0.9, hemiI: 0.75 };
function setLight(L, tgt, dir = V3(-18, 8, 12)) {
  scene.background = new THREE.Color(L.bg); scene.fog = new THREE.Fog(L.fogC, L.fogN, L.fogF);
  sun.color.set(L.sunC); sun.intensity = L.sunI; hemi.intensity = L.hemiI; hemi.color.set(0xfffaf0); hemi.groundColor.set(0xc9c3b8);
  sun.target.position.copy(tgt); sun.position.copy(tgt).add(dir); }
const mixL = (a, b, u) => { const o = {}; for (const k in a) { if (k === 'bg' || k === 'fogC' || k === 'sunC') o[k] = new THREE.Color(a[k]).lerp(new THREE.Color(b[k]), u).getHex(); else o[k] = lerp(a[k], b[k], u); } return o; };
scene.add(sun.target); fill.intensity = 0.5;
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 120 }); sun.shadow.camera.updateProjectionMatrix();

// crowd motion
const crowdData = crowd.map((p) => ({ x0: p.position.x, z0: p.position.z, h: rnd() * Math.PI * 2, sp: 0.5 + rnd() * 0.5, still: rnd() < 0.25, ph: rnd() * 6 }));
const carData = cars.map(c => ({ p0: c.position.clone(), dir: V3(Math.sin(c.rotation.y + Math.PI / 2), 0, Math.cos(c.rotation.y + Math.PI / 2)), sp: 3 + rnd() * 2 }));

function cam(pos, tgt, fov) { pcam.position.copy(pos); pcam.fov = fov; pcam.lookAt(tgt); pcam.updateProjectionMatrix(); }
function camLerp(keys, t) { // [t, pos, tgt, fov]
  if (t <= keys[0][0]) return cam(keys[0][1], keys[0][2], keys[0][3]);
  for (let i = 0; i < keys.length - 1; i++) { const a = keys[i], b = keys[i + 1]; if (t <= b[0]) { const u = eio((t - a[0]) / (b[0] - a[0])); return cam(a[1].clone().lerp(b[1], u), a[2].clone().lerp(b[2], u), lerp(a[3], b[3], u)); } }
  const k = keys[keys.length - 1]; cam(k[1], k[2], k[3]);
}
// scooter route out of the pizzeria to the intersection
const RT = [[0, PIZ.x - 0.6, PIZ.z + 1.6], [0.5, -3.6, -6.5], [1.6, -3.6, 9.5], [2.2, 3.5, RD - 0.7], [5.5, RD - 3, RD - 0.7], [6.6, RD + 14, RD - 0.7]];
function placeScooter(s, t, keys) { const r = path(keys, t); s.position.set(r.x, 0, r.z); if (r.head !== null) s.rotation.y = r.head; s.userData.wheels.forEach(w => w.rotation.x = t * 20); return r; }

function hideAll(t) { [bro1, bro2, vw, sc, xcar, rampSc, pizzaFly].forEach(o => o.visible = false); rampHold.visible = t >= T.brk && t < T.hall; fleet.forEach(f => f.visible = false); }

window.renderAt = function (t) {
  hideAll(t);
  let filter = '';
  const fadeEl = $('fade'); let fade = 0;
  // ambient life
  cars.forEach((c, i) => { const d = carData[i]; c.position.copy(d.p0).addScaledVector(d.dir, ((t * d.sp + i * 7) % 60) - 30); });
  crowd.forEach((p, i) => { const d = crowdData[i]; if (d.still) walkPose(p, 0); else { const s = (t % 30) * d.sp; p.position.set(d.x0 + Math.sin(d.h) * s, 0, d.z0 + Math.cos(d.h) * s); p.rotation.y = d.h; walkPose(p, t * 8 * d.sp + d.ph); }
    p.visible = !(t >= T.bro && t < T.grow && p.position.z < 0) && Math.abs(p.position.x) < 13 && Math.abs(p.position.z) < 13 && !(Math.abs(p.position.x - PIZ.x) < 4 && p.position.z < -5) && !(p.position.x > -1 && p.position.x < 3 && p.position.z > -8); });
  const era80 = !(t >= T.bro && t < T.idea + 2.5);
  bigClock.visible = clockPole.visible = era80 || (t >= T.idea + 2.5);
  sign30.visible = era80 || t >= T.idea + 2.8;
  pins.forEach(p => p.scale.setScalar(0.0001));
  ['cap', 'yr', 'cnt', 'timer', 'badge', 'end', 'end2'].forEach(id => setTxt($(id), 0));
  $('band').style.opacity = 0;
  $('yr').classList.toggle('darkt', t >= T.crash && t < T.law); $('cnt').classList.toggle('darkt', t >= T.law && t < T.brk);
  let tgt = V3(0, 2, -8), L = LG;

  if (t < T.bro) { // ---------- HOOK ----------
    const u = t / T.bro;
    setClock(bigClock, 10 + t * 4.5);
    bigClock.scale.setScalar(S0(1)); sign30.scale.setScalar(1);
    sc.visible = t > 1.3; placeScooter(sc, Math.max(0, t - 1.3) * 1.25, RT);
    const sp = sc.position.clone().add(V3(0, 0.8, 0));
    if (t < 3.4) { const a = eio(seg(t, 1.3, 2.0)); const p0 = V3(1.4, 2.6, -0.4), p1 = V3(6.8, 1.9, 1.5);
      const tg = V3(0, 4.9, -11).lerp(sp, a); cam(p0.clone().lerp(p1, eio(seg(t, 1.3, 3.4))), tg, lerp(42, 46, a)); }
    else { const u = eio(seg(t, 3.4, 5.4)); const p = V3(6.8, 1.9, 1.5).lerp(V3(44, 54, 58), u); const tg = sp.clone().lerp(V3(0, 0, 0), u); cam(p, tg, lerp(46, 40, u)); }
    // teaser: pins flood the city then collapse
    pins.forEach((p, i) => { const a = pop(t, 4.6 + pinOrder[i] * 1.2, 0.3); const dn = seg(t, 6.75 + pinOrder[i] * 0.4, 7.1 + pinOrder[i] * 0.4); p.scale.setScalar(S0(a * (1 - dn) * 1.25)); });
    $('band').style.opacity = 1 - seg(t, 3.4, 3.9);
    const a1 = eout(seg(t, 0.15, 0.5)) * (1 - seg(t, 3.3, 3.6)); setTxt($('cap'), a1, (1 - a1) * 30); $('cap').innerHTML = '30 MINUTE<small>SAU E GRATIS</small>';
    tgt = V3(0, 0, -4);
    if (t > 6.7) { const sh = Math.sin(t * 80) * 6 * (1 - seg(t, 6.7, 7.5)); canvas.style.transform = `translate(${sh}px,${sh * 0.6}px)`; } else canvas.style.transform = '';
  } else if (t < T.idea) { // ---------- 1960 ----------
    canvas.style.transform = '';
    const lt = t - T.bro, D = T.idea - T.bro;
    filter = 'sepia(0.45) saturate(0.85)';
    bro1.visible = true; bro1.rotation.y = 0; walkPose(bro1, 0);
    // bro2 walks to the beetle and drives off
    const walkStart = 5.4, walkEnd = 7.4;
    bro2.visible = lt < walkEnd;
    const w = seg(lt, walkStart, walkEnd); bro2.position.set(lerp(0.4, 3.6, w), 0, lerp(PIZ.z + 2.4, PIZ.z + 3.0, w)); if (w > 0 && w < 1) { bro2.rotation.y = Math.atan2(3.2, 0.6); walkPose(bro2, lt * 9); } else { bro2.rotation.y = 0; walkPose(bro2, 0); }
    if (lt > 1.2 && lt < walkStart) { bro2.rotation.y = -0.5; bro1.rotation.y = 0.5; }
    vw.visible = true; const dr = ein(seg(lt, walkEnd + 0.3, D)); vw.position.set(4.2 + dr * 30, 0, PIZ.z + 3.6); vw.rotation.y = Math.PI / 2;
    bro1.rotation.y = lt > walkEnd ? 1.2 : bro1.rotation.y;
    camLerp([[0, V3(1.2, 1.9, PIZ.z + 10.5), V3(0.6, 2.6, PIZ.z), 36], [5.0, V3(0.8, 1.8, PIZ.z + 8.2), V3(0.8, 2.2, PIZ.z + 1.0), 36], [7.6, V3(-1.5, 2.4, PIZ.z + 9), V3(4.5, 0.8, PIZ.z + 3.4), 38], [D, V3(-2.5, 2.8, PIZ.z + 10), V3(8, 0.8, PIZ.z + 3.6), 40]], lt);
    const y1 = eout(seg(lt, 0.3, 0.7)) * (1 - seg(lt, 4.5, 4.9)); setTxt($('yr'), y1, (1 - y1) * 20); $('yr').innerHTML = '1960<small>MICHIGAN</small>';
    const c1 = eout(seg(lt, 8.4, 8.8)) * (1 - seg(lt, D - 0.4, D)); setTxt($('cap'), c1, (1 - c1) * 30); $('cap').innerHTML = '½ AFACERE<small>= 1 BROSCUȚĂ VECHE</small>';
    $('band').style.opacity = Math.max(y1, c1);
    tgt = V3(1, 1, PIZ.z + 2);
  } else if (t < T.grow) { // ---------- IDEA ----------
    const lt = t - T.idea, D = T.grow - T.idea;
    bro1.visible = lt < 5.3; bro1.rotation.y = 0; bro1.userData.armR.rotation.x = -2.6 * Math.sin(Math.PI * seg(lt, 0.4, 2.0));
    bigClock.scale.setScalar(S0(pop(lt, 2.5, 0.5))); sign30.scale.setScalar(S0(pop(lt, 2.9, 0.5)));
    setClock(bigClock, 30 * seg(lt, 3.0, D) * 1.0);
    sc.visible = lt > 5.3; placeScooter(sc, (lt - 5.3) * 1.0, RT);
    if (lt < 5.3) camLerp([[0, V3(0.8, 1.8, PIZ.z + 10.5), V3(0.2, 4.4, PIZ.z), 40], [5.3, V3(0.6, 2.2, PIZ.z + 11.5), V3(0.2, 4.6, PIZ.z), 44]], lt);
    else { const sp = sc.position.clone().add(V3(0, 0.8, 0)); const a = eio(seg(lt, 5.3, 6.0)); cam(V3(0.6, 2.2, PIZ.z + 11.5).lerp(V3(7.0, 2.2, 3.0), eio(seg(lt, 5.3, D))), V3(0.2, 4.6, PIZ.z).lerp(sp, a), lerp(44, 46, a)); }
    const c1 = eout(seg(lt, 2.5, 2.9)) * (1 - seg(lt, D - 0.4, D)); setTxt($('cap'), c1, (1 - c1) * 30); $('cap').innerHTML = '30 DE MINUTE<small>SAU E GRATIS</small>';
    $('band').style.opacity = c1; tgt = V3(1, 1, -4);
  } else if (t < T.clock) { // ---------- GROWTH ----------
    const lt = t - T.grow, D = T.clock - T.grow;
    camLerp([[0, V3(6, 6, 10), V3(0, 1, -4), 44], [1.6, V3(40, 52, 58), V3(0, 0, 0), 42], [D, V3(58, 74, 74), V3(0, 0, 0), 42]], lt);
    const g = seg(lt, 1.2, 3.9);
    pins.forEach((p, i) => p.scale.setScalar(S0(pop(lt, 1.2 + pinOrder[i] * 2.7, 0.35) * 1.3)));
    const n = Math.round(lerp(300, 2000, eio(g)) / 10) * 10;
    const c1 = eout(seg(lt, 1.0, 1.4)) * (1 - seg(lt, 4.3, 4.6)); setTxt($('cnt'), c1, (1 - c1) * 30); $('cnt').innerHTML = `${n.toLocaleString('ro-RO')}${g >= 1 ? '+' : ''}<small>PIZZERII</small>`;
    const c2 = eout(seg(lt, 4.6, 5.0)) * (1 - seg(lt, D - 0.3, D)); setTxt($('cap'), c2, (1 - c2) * 30); $('cap').innerHTML = '28 MIN<small>TIMP MEDIU DE LIVRARE</small>';
    $('band').style.opacity = Math.max(c1, c2);
    for (let i = 0; i < 6; i++) { const f = fleet[i]; f.visible = true; placeScooter(f, ((lt * 0.4 + i * 0.37) % 1) * 6.6, RT); }
    tgt = V3(0, 0, 0);
  } else if (t < T.crash) { // ---------- CLOCK DOESN'T STOP ----------
    const lt = t - T.clock, D = T.crash - T.clock;
    sc.visible = true; const r = placeScooter(sc, lt, [[0, -70, RD + 0.7], [D, RD - 8, RD + 0.7]]);
    const sp = sc.position; const dir = V3(Math.sin(sc.rotation.y), 0, Math.cos(sc.rotation.y));
    cam(sp.clone().addScaledVector(dir, -5.2).add(V3(0, 2.6, 0)), sp.clone().addScaledVector(dir, 6).add(V3(0, 0.6, 0)), 44);
    const secs = 29 * 60 + 24 + Math.floor(lt * 2.0); const tA = eout(seg(lt, 0.2, 0.5)); setTxt($('timer'), tA); $('timer').textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    $('timer').style.color = secs >= 29 * 60 + 40 ? '#C0392B' : '#1B2A41';
    const b = pop(lt, 7.1, 0.5) * (1 - seg(lt, D - 0.4, D)); setTxt($('badge'), b > 0 ? 1 : 0, 0, S0(b));
    $('band').style.opacity = tA * (1 - seg(lt, D - 0.3, D)); tgt = sp.clone();
  } else if (t < T.law) { // ---------- RED LIGHT ----------
    const lt = t - T.crash, D = T.law - T.crash;
    const L1 = mixL(LG, LD, seg(lt, 0.5, 2.5)); L = L1;
    filter = `saturate(${lerp(1, 0.55, seg(lt, 0.5, 2.5))})`;
    tl.userData.L[0].emissiveIntensity = 2.2; tl.userData.L[2].emissiveIntensity = 0;
    sc.visible = true; placeScooter(sc, lerp(4.0, 6.0, seg(lt, 0, 2.4)), RT);
    xcar.visible = true; const cu = eout(seg(lt, 0.4, 2.1)); xcar.position.set(RD + 0.8, 0, lerp(RD + 30, RD + 2.7, cu)); xcar.rotation.y = Math.PI / 2;
    xcar.rotation.x = -0.05 * Math.sin(Math.PI * seg(lt, 1.6, 2.2));
    camLerp([[0, V3(RD - 13, 1.5, RD - 1.3), V3(RD - 1, 1.0, RD + 0.4), 50], [2.2, V3(RD - 8, 1.4, RD - 1.3), V3(RD + 1, 1.0, RD + 0.8), 48], [D, V3(RD - 6.5, 1.5, RD - 1.3), V3(RD + 1, 2.2, RD + 1.0), 38]], lt);
    const y1 = eout(seg(lt, 1.6, 2.0)) * (1 - seg(lt, D - 0.3, D)); setTxt($('yr'), y1, (1 - y1) * 20); $('yr').innerHTML = '1988<small>20 DE MORȚI ÎN ACCIDENTE</small>';
    $('band').style.opacity = y1; $('band').classList.add('dark'); tgt = V3(RD, 1, RD);
  } else if (t < T.brk) { // ---------- 1993 ----------
    const lt = t - T.law, D = T.brk - T.law;
    L = LD; filter = 'saturate(0.5)';
    setClock(bigClock, 29.6);
    const fall = seg(lt, 7.0, 7.6); sign30.rotation.x = ein(fall) * 1.4; sign30.position.y = 2.88 - ein(fall) * 2.4; sign30.position.z = PIZ.z + 0.2 + ein(fall) * 1.6;
    camLerp([[0, V3(0.8, 1.4, PIZ.z + 12.5), V3(0.6, 4.4, PIZ.z), 40], [D, V3(0.8, 1.5, PIZ.z + 14), V3(0.6, 4.6, PIZ.z), 42]], lt);
    const m = Math.round(78e6 * eout(seg(lt, 2.0, 4.0)));
    const c1 = eout(seg(lt, 0.3, 0.6)) * (1 - seg(lt, 6.6, 7.0)); setTxt($('cnt'), c1); $('cnt').innerHTML = lt < 2.0 ? `1993<small>UN SINGUR PROCES</small>` : `${m.toLocaleString('ro-RO')} $<small>1993 · UN SINGUR PROCES</small>`;
    $('band').style.opacity = c1; $('band').classList.add('dark'); tgt = V3(0, 2, PIZ.z);
  } else if (t < T.hall) { // ---------- BREAK: the ramp ----------
    const lt = t - T.brk, D = T.hall - T.brk;
    sign30.rotation.x = 0; sign30.position.set(PIZ.x + 1.0, 2.88, PIZ.z + 0.2);
    L = { bg: 0x8E9196, fogC: 0x8E9196, fogN: 20, fogF: 80, sunC: 0xd8dde6, sunI: 1.4, hemiI: 0.9 };
    filter = `grayscale(${lerp(0.85, 0.6, seg(lt, 2, D))}) contrast(1.08)`;
    const RS = Math.sin(RA) * RL / 2;
    rampSc.visible = true; rampHold.position.set(RAMP.x + 0.1, RS + 0.12 + 0.45 * Math.tan(RA), RAMP.z + 0.45); rampHold.rotation.set(0, Math.PI, 0); rampSc.rotation.set(0.42, 0, 0.12); rampSc.position.set(0, 0.0, 0);
    pizzaFly.visible = true; pizzaFly.position.set(RAMP.x - 0.2, RS + 1.9, RAMP.z - 1.2); pizzaFly.rotation.set(0.5, 0.3, 0.4);
    camLerp([[0, V3(RAMP.x + 6.5, RS + 2.4, RAMP.z + 3.2), V3(RAMP.x, RS + 0.7, RAMP.z), 38], [3.8, V3(RAMP.x + 5.2, RS + 2.8, RAMP.z + 2.4), V3(RAMP.x, RS + 0.4, RAMP.z - 0.2), 36], [D, V3(RAMP.x + 0.1, RS + 1.1, RAMP.z - 0.1), V3(RAMP.x, RS - 0.5, RAMP.z - 0.15), 30]], lt);
    fade = eout(seg(lt, D - 2.0, D - 1.0));
    tgt = V3(RAMP.x, 0, RAMP.z);
  } else { // ---------- HALL + END ----------
    const lt = t - T.hall, D = T.end - T.hall;
    L = { bg: 0xDCD8CF, fogC: 0xDCD8CF, fogN: 40, fogF: 140, sunC: 0xfff1dc, sunI: 1.6, hemiI: 1.3 };
    hall.traverse(o => { if (o.isPointLight) o.visible = true; });
    fade = 1 - seg(lt, 0, 1.2);
    const loopT = T.loop - T.hall;
    camLerp([[0, V3(HALL.x + 2, 0.7, HALL.z + 40), V3(HALL.x, 0.6, HALL.z), 44], [7.0, V3(HALL.x + 1, 1.6, HALL.z + 22), V3(HALL.x, 2.0, HALL.z - 20), 44], [D, V3(HALL.x + 0.5, 3.2, HALL.z + 14), V3(HALL.x, 3.0, HALL.z - 30), 42]], lt);
    const e1 = eout(seg(lt, 6.9, 7.4)) * (1 - seg(lt, 9.4, 9.8)); setTxt($('cap'), e1, (1 - e1) * 20); $('cap').innerHTML = 'NOI O SEMNĂM.<small>PE FIECARE PARDOSEALĂ.</small>';
    const e2 = eout(seg(lt, 9.7, 10.4)); setTxt($('end'), e2, (1 - e2) * 30);
    const e3 = eout(seg(lt, 10.2, 10.8)); setTxt($('end2'), e3, (1 - e3) * 20);
    $('band').classList.remove('dark'); $('band').style.opacity = Math.max(e1, e2);
    tgt = V3(HALL.x, 0, HALL.z);
    if (t >= T.end - 0.35) { // snap back to the opening frame for the loop
      hall.traverse(o => { if (o.isPointLight) o.visible = false; });
      return window.renderAt(0.001);
    }
  }
  if (!(t >= T.hall)) hall.traverse(o => { if (o.isPointLight) o.visible = false; });
  if (t < T.crash || t >= T.brk) $('band').classList.remove('dark');
  tl.userData.L[0].emissiveIntensity = (t >= T.crash && t < T.law) ? 2.2 : 0; tl.userData.L[2].emissiveIntensity = (t < T.crash) ? 1.8 : 0;
  crowd.forEach(p => { if (Math.hypot(p.position.x - pcam.position.x, p.position.z - pcam.position.z) < 7) p.visible = false; });
  plaza.children.forEach(o => { if (o.userData.isLamp) o.visible = Math.hypot(o.position.x - pcam.position.x, o.position.z - pcam.position.z) > 6; });
  setLight(L, tgt);
  canvas.style.filter = filter; fadeEl.style.opacity = fade;
  compP.render();
};
document.fonts.load('800 100px Inter').catch(() => {}).then(() => (window.TEXTS || []).forEach(f => f())).then(() => document.fonts.ready).then(() => { const w = () => window.ENV_READY ? (window.renderAt(0.001), window.READY = true) : setTimeout(w, 50); w(); });
