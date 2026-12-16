// Petyus kalandjai – 5. rész: hóesés. Pelyhek a kép közepe (belső nézetben Petyus) körül egy dobozban: lassan, imbolyogva
// hullanak, a szél kicsit sodorja őket, időnként sűrűbben esik; ami földet ér vagy kisodródik a dobozból, a túloldalon / fent
// újra indul. Egyetlen InstancedMesh (apró, fénytől független fehér lapocskák), a minőségi szint szerint ritkítva.
import * as THREE from 'three';
import { camTarget, scene } from '../scene.js';
import { G } from '../state.js';
import { Q } from '../quality.js';
import { snowTop } from './terrain5.js';
let TT = null;   // (the place's terrain: the hill's or the market's – buildSnow5(T))

const R = (a, b) => a + Math.random() * (b - a);
const HALF = 26, TOP = 16;   // (the box round the view: ±26 m, up to 16 m above the ground)
export const SNOW = { list: [], mesh: null, wind: 0.5, windT: 0, dense: 1, denseT: 20 };

export function buildSnow5(T) {
  TT = T;
  const n = Q.level >= 2 ? 2200 : Q.level === 1 ? 1300 : 600;
  const geo = new THREE.BoxGeometry(0.075, 0.075, 0.075);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const mesh = new THREE.InstancedMesh(geo, mat, n); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(mesh); SNOW.mesh = mesh; SNOW.list.length = 0;
  const c = camTarget;
  for (let i = 0; i < n; i++) { const x = c.x + R(-HALF, HALF), z = c.z + R(-HALF, HALF); SNOW.list.push({ x, z, y: snowTop(TT, x, z) + R(0, TOP), v: R(0.55, 1.0), ph: R(0, 6.28), sw: R(0.15, 0.4), s: R(0.7, 1.35) }); }
}

const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
export function updateSnow5(dt) {
  const S = SNOW, mesh = S.mesh; if (!mesh) return;
  // the wind: a slow drift (south-east, as the hill faces), changing now and then; heavier and lighter spells of snow
  if ((S.windT -= dt) <= 0) { S.windT = R(6, 14); S.windTo = R(0.1, 1.1); }
  S.wind += ((S.windTo ?? 0.5) - S.wind) * Math.min(1, dt * 0.3);
  if ((S.denseT -= dt) <= 0) { S.denseT = R(20, 45); S.denseTo = Math.random() < 0.35 ? 1 : R(0.45, 0.8); }
  S.dense += ((S.denseTo ?? 1) - S.dense) * Math.min(1, dt * 0.15);
  const c = G.fps ? G.petike.pos : camTarget, t = G.clockT, wx = S.wind * 0.8, wz = S.wind * 0.45;
  const k = (G.fps ? 1 : Math.max(1, G.zoom || 1)) * 1.2, shown = Math.floor(S.list.length * S.dense);   // (zoomed out: bigger flakes, still seen)
  mesh.count = shown;
  for (let i = 0; i < shown; i++) {
    const f = S.list[i];
    f.y -= f.v * dt; f.x += (wx + Math.sin(t * 1.3 + f.ph) * f.sw) * dt; f.z += (wz + Math.cos(t * 1.1 + f.ph) * f.sw * 0.6) * dt;
    // out of the box: back in on the other side (the view moves with Petyus)
    if (f.x < c.x - HALF) f.x += 2 * HALF; else if (f.x > c.x + HALF) f.x -= 2 * HALF;
    if (f.z < c.z - HALF) f.z += 2 * HALF; else if (f.z > c.z + HALF) f.z -= 2 * HALF;
    const g = snowTop(TT, f.x, f.z);
    if (f.y < g || f.y > g + TOP + 4) { f.y = g + TOP - R(0, 3); f.x = c.x + R(-HALF, HALF); f.z = c.z + R(-HALF, HALF); }
    e.set(f.ph + t * 0.7, f.ph, 0); q.setFromEuler(e); sc.setScalar(f.s * k); ps.set(f.x, f.y, f.z); m4.compose(ps, q, sc); mesh.setMatrixAt(i, m4);
  }
  mesh.instanceMatrix.needsUpdate = true;
}
