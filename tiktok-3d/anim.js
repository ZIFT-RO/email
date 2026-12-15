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
  g.fillStyle = bg; g.fillRect(0, 0, wpx, hpx); g.fillStyle = fg; g.font = `${weight} ${size}px Inter`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, wpx / 2, hpx / 2 + size * 0.04);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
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
// ---------- BALANCE SCALE (on homes slab) ----------
const SCB = V3(0, 0, 0);
const PIVOT_Y = 3.5, L = 2.05, HANG = 1.95, K = 2.2;
const scaleG = new THREE.Group(); scaleG.position.copy(SCB); scene.add(scaleG);
const scaleInner = new THREE.Group(); scaleInner.scale.setScalar(K); scaleG.add(scaleInner);
{
  const c = (rt, rb, h, seg, m, y) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); o.position.y = y; return o; };
  scaleInner.add(c(0.95, 1.0, 0.2, 12, M.navy, 0.1), c(0.62, 0.66, 0.18, 12, M.off, 0.29), c(0.27, 0.27, 0.6, 16, M.navy, 0.68), c(0.33, 0.33, 0.14, 16, M.off, 1.03),
    c(0.11, 0.11, PIVOT_Y - 1.0, 16, M.navy, (PIVOT_Y + 1.0) / 2), box(0.52, 0.52, 0.52, M.off, 0, PIVOT_Y, 0), c(0.07, 0.07, 0.25, 12, M.navy, PIVOT_Y + 0.38));
  const dot = c(0.12, 0.12, 0.03, 20, M.navy, PIVOT_Y); dot.rotation.z = Math.PI / 2; dot.position.x = 0.27; scaleInner.add(dot);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), M.off); ball.position.y = PIVOT_Y + 0.6; scaleInner.add(ball);
}
const beam = new THREE.Group(); beam.position.y = PIVOT_Y; scaleInner.add(beam);
beam.add(box(0.15, 0.15, 2 * L + 0.35, M.navy));
for (const s of [1, -1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.045, 8, 16), M.off); r.position.z = s * L; beam.add(r); }
function makePan() { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.78, 0.08, 14), M.navy));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.045, 6, 14), M.navy); rim.rotation.x = Math.PI / 2; rim.position.y = 0.06; g.add(rim); return g; }
const pans = [makePan(), makePan()]; pans.forEach(p => scaleInner.add(p));
const strGeo = new THREE.CylinderGeometry(0.018, 0.018, 1, 6); strGeo.translate(0, 0.5, 0);
const strings = []; for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(strGeo, M.navy); scaleInner.add(s); strings.push(s); }
shadowy(scaleG);
function panLocal(side, th) { const z = side === 0 ? L : -L; const ry = PIVOT_Y - z * Math.sin(th), rz = z * Math.cos(th); return { ring: V3(0, ry, rz), pan: V3(0, ry - HANG, rz) }; }
const up = V3(0, 1, 0);
function poseScale(th) {
  beam.rotation.x = th;
  for (let side = 0; side < 2; side++) { const { ring, pan } = panLocal(side, th); pans[side].position.copy(pan);
    for (let k = 0; k < 3; k++) { const a = k * 2 * Math.PI / 3 + 0.5; const rim = pan.clone().add(V3(Math.cos(a) * 0.84, 0.07, Math.sin(a) * 0.84));
      const s = strings[side * 3 + k]; const d = ring.clone().sub(rim); s.position.copy(rim); s.scale.set(1, d.length() - 0.12, 1); s.quaternion.setFromUnitVectors(up, d.normalize()); } }
}
const panHomes = (side, th, s) => panLocal(side, th).pan.multiplyScalar(K * s).add(SCB); // local to homes
function panTag(side, text, bg, fg) { const t = sign(text, 1.25, 0.34, bg, fg); t.position.set(0.55, 0.3, 0.55); t.rotation.set(-0.25, Math.PI / 4, 0, 'YXZ'); pans[side].add(shadowy(t)); return t; }
const tagC = panTag(0, '100 LEI/AN', '#E8892B', '#FFFFFF'), tagS = panTag(1, '50 LEI/AN', '#1B2A41', '#F3EEE3');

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
// shops facing plaza on block (0,-1)
const sh1 = shop({ label: 'REDUCERI -70%', labelBg: '#E8892B', labelFg: '#FFFFFF', awning: M.orange, wallM: M.wall2 }); sh1.position.set(-2.2, 0, -11.5); plaza.add(sh1);
const sh2 = shop({ label: 'ATELIER', labelBg: '#1B2A41', labelFg: '#F3EEE3', awning: M.navy }); sh2.position.set(2.2, 0, -11.5); plaza.add(sh2);
// people
const crowd = [];
for (let i = 0; i < 26; i++) { const p = person({ coat: [NAVY, 0x8F9196, 0xD8D2C6, 0x6E6F72, 0xB9B4AA, ORANGE][rnd() * 6 | 0], hair: [0x2E2A26, 0x4A3B2E, 0x7A6A55][rnd() * 3 | 0] });
  const a = rnd() * Math.PI * 2, r = 4 + rnd() * 8; p.position.set(Math.cos(a) * r, 0, Math.sin(a) * r + (rnd() < 0.3 ? -5 : 0)); p.rotation.y = rnd() * 6.3; walkPose(p, rnd() * 6); plaza.add(p); crowd.push(p); }
const rich = person({ coat: NAVY, pants: 0x2A2F38, hair: 0x4A3B2E }); rich.position.set(2.6, 0, -8.6); rich.rotation.y = 0.3; walkPose(rich, 0.7); plaza.add(rich);
const rb = shoeBox(M.navy); rb.position.set(0.05, -0.83, 0); rb.rotation.y = Math.PI / 2; rb.scale.setScalar(0.78); rich.userData.armR.add(rb);
const poor = person({ coat: 0x8F9196, pants: 0x55585E }); poor.position.set(-1.8, 0, -8.4); poor.rotation.y = 0.5; walkPose(poor, -0.5); plaza.add(poor);
const pb = shoeBox(M.orange); pb.position.set(-0.05, -0.83, 0); pb.rotation.y = Math.PI / 2; pb.scale.setScalar(0.78); poor.userData.armL.add(pb);
shadowy(plaza);

// the scale in the plaza (big, open space)
scaleG.position.set(0, 0, 0.6); poseScale(0.18);
const tC = sign('100 LEI/AN', 1.25, 0.34, '#E8892B', '#FFFFFF'); tC.position.set(0.55, 0.3, 0.55); tC.rotation.set(-0.25, Math.PI / 4, 0, 'YXZ'); pans[0].add(shadowy(tC));
const tS = sign('50 LEI/AN', 1.25, 0.34, '#1B2A41', '#F3EEE3'); tS.position.set(0.55, 0.3, 0.55); tS.rotation.set(-0.25, Math.PI / 4, 0, 'YXZ'); pans[1].add(shadowy(tS));
const bC = shoeBox(M.orange), bS = shoeBox(M.navy); scene.add(bC, bS);
const placeBox = (b, side) => { b.position.copy(pans[side].getWorldPosition(V3(0, 0, 0))).add(V3(-0.25, 0.1, -0.25)); b.scale.setScalar(K * 0.9); b.rotation.y = 0.78; };

// ---- cameras & looks ----
const pcam = new THREE.PerspectiveCamera(35, W / H, 0.5, 900);
let activeCam = camera;
const fog = new THREE.Fog(0xF3EEE3, 40, 160);
window.look = function (n) {
  scene.updateMatrixWorld(true); placeBox(bC, 0); placeBox(bS, 1);
  const tgt = V3(0, 3.2, -0.5);
  let bg = 0xF3EEE3, sunC = 0xfffdf8, sunI = 1.7, hemiI = 1.9, emis = 0x000000, fogC = 0xF3EEE3, fogN = 45, fogF = 170, sunDir = V3(-4, 20, -6), lampsOn = false, dof = false;
  if (n === 1) { // golden hour, perspective, long shadows
    activeCam = pcam; pcam.fov = 30; pcam.position.set(30, 17, 34); pcam.lookAt(V3(0, 2.6, -2));
    bg = 0xF4D9B8; fogC = 0xF1D6B6; fogN = 55; fogF = 190; sunC = 0xffcf96; sunI = 3.0; hemiI = 1.0; sunDir = V3(-18, 8, 12);
  } else if (n === 2) { // bright isometric endless city
    activeCam = camera; camera.zoom = 0.62; const d = V3(1, 0.82, 1).normalize(); camera.position.copy(tgt).addScaledVector(d, 120); camera.lookAt(tgt);
    bg = 0xF3EEE3; fogC = 0xF3EEE3; fogN = 150; fogF = 260; sunDir = V3(-4, 20, -6);
  } else if (n === 3) { // low hero angle, wide open, perspective from street level
    activeCam = pcam; pcam.fov = 44; pcam.position.set(7.5, 1.5, 10.5); pcam.lookAt(V3(0, 5.0, -1));
    bg = 0xE9EDF0; fogC = 0xE9EDF0; fogN = 30; fogF = 150; sunC = 0xffffff; sunI = 2.0; hemiI = 1.6; sunDir = V3(-6, 16, -4);
  } else if (n === 4) { // blue hour, lit windows
    activeCam = pcam; pcam.fov = 30; pcam.position.set(30, 17, 34); pcam.lookAt(V3(0, 2.6, -2));
    bg = 0x1E2A3D; fogC = 0x1E2A3D; fogN = 30; fogF = 120; sunC = 0x8fa6c8; sunI = 0.6; hemiI = 0.55; emis = 0xffffff; sunDir = V3(10, 20, -8); lampsOn = true;
  }
  scene.background = new THREE.Color(bg); scene.fog = new THREE.Fog(fogC, fogN, fogF);
  sun.color.set(sunC); sun.intensity = sunI; hemi.intensity = hemiI; if (n === 4) { hemi.color.set(0x8fa0c0); hemi.groundColor.set(0x2a3346); } else { hemi.color.set(0xfffaf0); hemi.groundColor.set(0xc9c3b8); }
  facadeMats.forEach((m, i) => { m.emissive.set(emis); });
  buildings.forEach(b => { const m = b.material[0]; const i = m.userData.fi; const src = n === 4 ? facadeNight[i].t : facadeDay[i]; if (m.map.source !== src.source) { const r = m.map.repeat.clone(); m.map = src.clone(); m.map.repeat.copy(r); m.map.needsUpdate = true; } });
  buildings.forEach(b => { (Array.isArray(b.material) ? b.material : [b.material]).forEach(m => { if (m.emissive) m.emissive.set(emis); }); });
  fill.intensity = n === 4 ? 0.15 : 0.5;
  sun.target.position.copy(tgt); scene.add(sun.target); sun.position.copy(tgt).add(sunDir);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 120 }); sun.shadow.camera.updateProjectionMatrix();
  activeCam.updateProjectionMatrix();
  (activeCam === pcam ? compP : compO).render();
};
function mkComposer(cam) { const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
  const c = new EffectComposer(renderer, rt); c.addPass(new RenderPass(scene, cam));
  const ao = new GTAOPass(scene, cam, W, H); ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1, scale: 1.2, samples: 16 }); ao.blendIntensity = 0.7;
  c.addPass(ao); c.addPass(new OutputPass()); return c; }
const compO = mkComposer(camera), compP = mkComposer(pcam);
document.fonts.ready.then(() => { window.READY = true; });

// ---- residential edge (south of plaza) ----
function house(wallM, doorM) {
  const g = new THREE.Group();
  g.add(box(3.4, 2.4, 2.2, wallM, 0, 1.2, 0));
  const rs = new THREE.Shape([new THREE.Vector2(-1.3, 0), new THREE.Vector2(1.3, 0), new THREE.Vector2(0, 1.0)]);
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(rs, { depth: 3.8, bevelEnabled: false }), M.dgrey); roof.rotation.y = Math.PI / 2; roof.position.set(-1.9, 2.4, 0); g.add(roof);
  g.add(box(0.7, 1.5, 0.05, doorM, 0.6, 0.75, 1.11), box(0.8, 0.7, 0.05, M.glass, -0.8, 1.4, 1.11), box(1.2, 0.12, 0.7, M.grey, 0.6, 0.06, 1.45));
  return shadowy(g);
}
const res = new THREE.Group(); scene.add(res);
const hA = house(M.wall2, M.orange); hA.position.set(2.3, 0, 11.5); hA.rotation.y = Math.PI; res.add(hA);
const hB = house(M.wall, M.navy); hB.position.set(-2.3, 0, 11.5); hB.rotation.y = Math.PI; res.add(hB);
// pyramid of 10 orange boxes in front of house A (front faces -z now)
const slotsR = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 4 - r; c++) slotsR.push(V3(3.9 - c * 0.55 - r * 0.27, r * 0.3, 9.4));
const stackR = slotsR.map(p => { const b = shoeBox(M.orange); b.position.copy(p); b.rotation.y = (rnd() - 0.5) * 0.3; res.add(b); return b; });
const pCr = person({ coat: 0x8F9196, pants: 0x55585E }); pCr.position.set(1.5, 0, 8.4); pCr.rotation.y = Math.PI + 0.5; res.add(pCr);
const pRr = person({ coat: NAVY, pants: 0x2A2F38, hair: 0x4A3B2E }); pRr.position.set(-2.2, 0, 8.6); pRr.rotation.y = Math.PI - 0.4; res.add(pRr);
const rbx = shoeBox(M.navy); rbx.position.set(0.05, -0.83, 0); rbx.rotation.y = Math.PI / 2; rbx.scale.setScalar(0.78); pRr.userData.armR.add(rbx);
const l10 = sign('10 PERECHI', 1.7, 0.42, '#E8892B', '#FFFFFF'); l10.position.set(2.4, 0.25, 7.2); l10.rotation.set(-0.15, Math.PI - 0.0, 0, 'YXZ'); res.add(l10);
const l1 = sign('1 PERECHE', 1.6, 0.42, '#1B2A41', '#F3EEE3'); l1.position.set(-2.3, 0.25, 7.2); l1.rotation.set(-0.15, Math.PI, 0, 'YXZ'); res.add(l1);
shadowy(res);

window.story = function (n) {
  look(1); // golden setup
  if (n === 1) { pcam.fov = 32; pcam.position.set(9, 4, 0.5); pcam.lookAt(V3(0, 1.6, -10.5)); scaleG.visible = false; bC.visible = bS.visible = false; }
  if (n === 2) { pcam.fov = 46; pcam.position.set(0, 7.5, -7.5); pcam.lookAt(V3(0, 1.4, 10)); scaleG.visible = false; bC.visible = bS.visible = false; }
  if (n === 4) { pcam.fov = 22; pcam.position.set(5.5, 2.2, -4.5); pcam.lookAt(V3(2.3, 1.0, -8.6)); scaleG.visible = false; bC.visible = bS.visible = false; }
  if (n === 3) { pcam.fov = 30; pcam.position.set(30, 17, 34); pcam.lookAt(V3(0, 2.6, -2)); scaleG.visible = true; bC.visible = bS.visible = true; }
  crowd.forEach(p => { const d = Math.hypot(p.position.x - pcam.position.x, p.position.z - pcam.position.z); p.visible = !(n === 2 && p.position.z > 2) && !(n !== 3 && n !== 4 && d < 12); }); plaza.children.forEach(o => { if (o.userData.isLamp) o.visible = n !== 2; });
  pcam.updateProjectionMatrix(); compP.render();
};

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

// price tags above shops
function roofSign(text, bg, fg, x) { const g = new THREE.Group(); const s = sign(text, 1.6, 0.58, bg, fg); s.position.y = 0.6; g.add(s, box(0.06, 0.36, 0.06, M.navy, -0.55, 0.18, 0), box(0.06, 0.36, 0.06, M.navy, 0.55, 0.18, 0));
  g.position.set(x, 2.68, -11.0); scene.add(shadowy(g)); return g; }
const ps100 = roofSign('100 LEI', '#E8892B', '#FFFFFF', -2.2), ps500 = roofSign('500 LEI', '#1B2A41', '#F3EEE3', 2.2);

// crowd motion setup
const crowdData = crowd.map((p, i) => ({ x0: p.position.x, z0: p.position.z, h: rnd() * Math.PI * 2, sp: 0.5 + rnd() * 0.5, still: rnd() < 0.25, ph: rnd() * 6 }));
const carData = cars.map(c => ({ p0: c.position.clone(), dir: V3(Math.sin(c.rotation.y + Math.PI / 2), 0, Math.cos(c.rotation.y + Math.PI / 2)), sp: 3 + rnd() * 2 }));

const yearEl = document.getElementById('year'), yearNum = yearEl.querySelector('b');
const formEl = document.getElementById('formula');
const T_DROP = (i) => 6.15 + i * 0.52, T_SCALE = 11.35;

const camKeys = [ // t, pos, target, fov
  [0, V3(10, 3.6, 1.5), V3(0.5, 1.6, -10.5), 32],
  [3.3, V3(8.6, 3.3, -0.6), V3(0.8, 1.5, -10.2), 32],
  [4.6, V3(6.8, 2.7, -1.2), V3(2.6, 1.0, -5.6), 27],
  [5.35, V3(5.8, 2.7, 0.2), V3(2.2, 1.0, -4.0), 27],
  [6.45, V3(0, 7.5, -7.5), V3(0, 1.4, 10), 54],
  [11.1, V3(0, 7.1, -6.3), V3(0, 1.4, 10), 59],
  [12.6, V3(-2.0, 12.5, -12.0), V3(0, 4.2, 6.5), 52],
  [14.3, V3(30, 19, 34), V3(0, 5.0, 4.0), 32],
  [19, V3(27, 17.5, 35), V3(0, 5.2, 4.0), 31]
];
function camAt(t) {
  for (let i = 0; i < camKeys.length - 1; i++) { const a = camKeys[i], b = camKeys[i + 1];
    if (t <= b[0]) { let u = (t - a[0]) / (b[0] - a[0]); u = (i === 0 || i === 4 || i === 8) ? u : eio(u);
      return { pos: a[1].clone().lerp(b[1], u), tgt: a[2].clone().lerp(b[2], u), fov: lerp(a[3], b[3], u) }; } }
  const k = camKeys[camKeys.length - 1]; return { pos: k[1].clone(), tgt: k[2].clone(), fov: k[3] };
}
function scaleTheta(t) { return 0.2 * spring(t - 16.8, 2.6, 7.5); }

look(1); // golden-hour lighting setup
tagC.visible = false; tagS.visible = false;
const SCZ = 5.5; scaleG.rotation.y = Math.PI / 2; [tC, tS].forEach(tg => tg.rotation.set(-0.25, -Math.PI / 4, 0, 'YXZ'));
l10.position.set(3.1, 0.25, 7.7); l1.position.set(-3.1, 0.25, 7.7);
const panOff = V3(-0.25, 0.1, -0.25);
window.renderAt = function (t) {
  const cam = camAt(t);
  pcam.position.copy(cam.pos); pcam.fov = cam.fov; pcam.lookAt(cam.tgt); pcam.updateProjectionMatrix();

  // cars
  cars.forEach((c, i) => { const d = carData[i]; c.position.copy(d.p0).addScaledVector(d.dir, ((t * d.sp + i * 7) % 60) - 30); });
  // crowd
  crowd.forEach((p, i) => { const d = crowdData[i];
    if (d.still) { walkPose(p, 0); } else { const s = t * d.sp; p.position.set(d.x0 + Math.sin(d.h) * s, 0, d.z0 + Math.cos(d.h) * s); p.rotation.y = d.h; walkPose(p, t * 8 * d.sp + d.ph); }
    const dc = Math.hypot(p.position.x - pcam.position.x, p.position.z - pcam.position.z);
    const dr = Math.hypot(p.position.x - rich.position.x, p.position.z - rich.position.z);
    const homesT = t > 5.6 && t < 13.6 && p.position.z > -1.5 && Math.abs(p.position.x) < 9;
    const foreT = t > 11.5 && t < 13.05 && p.position.z > -4 && Math.abs(p.position.x) < 9; // passers-by in front of the camera
    p.visible = dc > 6 && !homesT && !foreT && !(t > 3.2 && t < 5.8 && dr < 4.5) && Math.abs(p.position.x) < 15 && Math.abs(p.position.z) < 15 && !(p.position.z > 4 && p.position.z < 13 && Math.abs(p.position.x) < 6); });

  plaza.children.forEach(o => { if (o.userData.isLamp) o.visible = !(t > 5.3 && t < 13.5); });
  // shop customers
  drive(poor, [[0.2, -1.14, -10.3], [2.2, -1.0, -7.2], [3.7, -1.0, -7.2], [5.2, -1.14, -10.3]], t, 0);
  const pv = 1 - seg(t, 5.05, 5.25); poor.scale.setScalar(S0(pv)); poor.visible = pv > 0.01;
  drive(rich, [[0.6, 3.26, -10.3], [2.6, 3.0, -7.0], [3.6, 3.0, -7.0], [5.8, 2.1, -3.6]], t, 0.2);
  ps100.scale.setScalar(S0(pop(t, 0.5))); ps500.scale.setScalar(S0(pop(t, 1.3)));

  // years at the houses
  stackR.forEach((b, i) => { const tl = T_DROP(i); const u = seg(t, tl - 0.3, tl); const p = slotsR[i].clone(); p.y += (1 - ein(u)) * 4;
    b.position.copy(p); const sq = 1 - 0.15 * Math.sin(Math.PI * seg(t, tl, tl + 0.18)); b.scale.set(1, sq, 1); b.visible = t >= tl - 0.3; });
  const yr = t < T_DROP(0) ? 0 : Math.min(10, 1 + Math.floor((t - T_DROP(0) + 1e-4) / 0.52));
  const ph = yr >= 1 ? seg(t, T_DROP(yr - 1) - 0.3, T_DROP(yr - 1)) : 0;
  pCr.position.y = Math.sin(Math.PI * ph) * 0.1; pCr.userData.armR.rotation.x = -Math.sin(Math.PI * ph) * 1.3; pCr.userData.armL.rotation.x = -Math.sin(Math.PI * ph) * 1.3;
  pRr.userData.armL.rotation.x = 0.05 * Math.sin(t * 1.5);
  l10.scale.setScalar(S0(pop(t, 10.3))); l1.scale.setScalar(S0(pop(t, 10.55)));

  // scale rises from the ground
  const rise = eout(seg(t, T_SCALE, T_SCALE + 0.9));
  scaleG.visible = t >= T_SCALE; scaleG.position.set(0, lerp(-10, 0, rise), SCZ);
  poseScale(scaleTheta(t));
  tS.scale.setScalar(S0(pop(t, 13.55))); tC.scale.setScalar(S0(pop(t, 15.6)));
  scene.updateMatrixWorld(true);
  const fly = (b, from, side, t0) => { const u = eio(seg(t, t0, t0 + 0.8)); const dst = pans[side].getWorldPosition(V3(0, 0, 0)).add(panOff);
    b.position.copy(arc(from, dst, u, 2.5)); b.rotation.y = lerp(0, 0.78, u); b.scale.setScalar(lerp(1, K * 0.9, u)); b.visible = t >= t0; };
  const topSlot = slotsR[9].clone(); const handBox = rbx.getWorldPosition(V3(0, 0, 0));
  fly(bC, topSlot, 0, T_SCALE + 0.9); fly(bS, handBox, 1, T_SCALE + 1.0);
  stackR[9].visible = stackR[9].visible && t < T_SCALE + 0.9; rbx.visible = t < T_SCALE + 1.0;

  // overlays
  const yA = seg(t, 6.0, 6.25) * (1 - seg(t, T_SCALE - 0.1, T_SCALE + 0.2));
  yearEl.style.opacity = yA; yearNum.textContent = Math.max(yr, 1);
  const kick = yr >= 1 ? seg(t, T_DROP(yr - 1), T_DROP(yr - 1) + 0.18) : 1;
  yearNum.style.transform = `scale(${1 + 0.12 * Math.sin(Math.PI * kick)})`;
  document.getElementById('band').style.opacity = Math.max(yA, eout(seg(t, 12.1, 12.6)));
  const fA = eout(seg(t, 12.2, 12.65)); formEl.style.opacity = fA; formEl.style.transform = `translateY(${(1 - fA) * 40}px)`;

  // sun follows the view
  sun.target.position.copy(cam.tgt); sun.position.copy(cam.tgt).add(V3(-18, 8, 12));
  compP.render();
};
document.fonts.ready.then(() => { window.renderAt(0); window.READY2 = true; });
