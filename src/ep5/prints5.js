// Petyus kalandjai – 5. rész: lábnyomok a friss hóban.
// Aki a friss (mély) hóban lép – Petyus, apa, anya, Lili, a gyerekek, a felnőttek –, annak a lépései nyomot hagynak: bal, jobb,
// felváltva, a haladás irányába fordítva; a húzott szánkó két talpa csíkot. A nyom kékes árnyék a hó tetején, lassan betemeti a
// hó (a színe a hóéba fakul), PRINT_LIFE mp múlva eltűnik. Egy InstancedMesh, körpufferben (a legrégebbi adja át a helyét).
import * as THREE from 'three';
import { G } from '../state.js';
import { scene } from '../scene.js';
import { HILL } from './world5.js';
import { LIFE5 } from './life5.js';
import { snowTop } from './terrain5.js';

export const PRINT_LIFE = 150;   // s
const MAX = 2500, STEP = 0.36, SIDE = 0.11;
const FRESH = new THREE.Color(0xbac8d9), SNOW = new THREE.Color(0xeef3f8);
export const PRINTS = { mesh: null, born: new Float32Array(MAX).fill(-1e9), n: 0, last: new Map(), fadeT: 0 };
const M = new THREE.Matrix4(), Qt = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), C = new THREE.Color();

export function buildPrints5() {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.004, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), MAX);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.receiveShadow = true;
  M.makeScale(0, 0, 0); for (let i = 0; i < MAX; i++) { m.setMatrixAt(i, M); m.setColorAt(i, SNOW); }
  scene.add(m); PRINTS.mesh = m; PRINTS.born.fill(-1e9); PRINTS.n = 0; PRINTS.last.clear();
}

const deep = (x, z) => { const T = HILL.T, i = Math.floor((x - T.x0) / T.cell), j = Math.floor((z - T.z0) / T.cell); return i >= 0 && j >= 0 && i < T.cols && j < T.rows && T.snow[j * T.cols + i] > 0; };
function stamp(x, z, yaw, w, l) {
  const k = PRINTS.n++ % MAX, m = PRINTS.mesh;
  P.set(x, snowTop(HILL.T, x, z) + 0.004, z); Qt.setFromAxisAngle(Y, yaw); S.set(w, 1, l);
  m.setMatrixAt(k, M.compose(P, Qt, S)); m.setColorAt(k, FRESH); PRINTS.born[k] = G.clockT;
  m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
}
// one walker: a print every STEP m, left and right in turn (w, l: the boot's size)
function walker(key, a, w, l) {
  if (!a || a.sit > 0) return;
  const p = a.pos; let s = PRINTS.last.get(key);
  if (!s) { PRINTS.last.set(key, { x: p.x, z: p.z, foot: 0 }); return; }
  const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz);
  if (d > 3) { s.x = p.x; s.z = p.z; return; }   // (placed somewhere else: no trail)
  if (d < STEP) return;
  const yaw = Math.atan2(dx, dz), side = s.foot ? SIDE : -SIDE;
  s.x = p.x; s.z = p.z; s.foot ^= 1;
  const fx = p.x + Math.cos(yaw) * side, fz = p.z - Math.sin(yaw) * side;
  if (deep(fx, fz)) stamp(fx, fz, yaw, w, l);
}
// a sled dragged through the fresh snow: its two runners' grooves
function sledTrail(key, sled) {
  const p = sled.position; let s = PRINTS.last.get(key);
  if (!s) { PRINTS.last.set(key, { x: p.x, z: p.z }); return; }
  const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz);
  if (d > 3) { s.x = p.x; s.z = p.z; return; }
  if (d < 0.3) return;
  s.x = p.x; s.z = p.z;
  const yaw = Math.atan2(dx, dz);
  for (const o of [-0.17, 0.17]) { const x = p.x + Math.cos(yaw) * o, z = p.z - Math.sin(yaw) * o; if (deep(x, z)) stamp(x, z, yaw, 0.05, 0.34); }
}

export function updatePrints5(dt) {
  if (!PRINTS.mesh || !HILL.T) return;
  walker('me', G.petike, 0.14, 0.22); walker('dad', G.petya, 0.16, 0.29); walker('mom', G.angi, 0.14, 0.26);
  LIFE5.extra.forEach((a, i) => walker('x' + i, a, 0.14, 0.22));
  LIFE5.kids.forEach((k, i) => { if (k.st !== 'slide') walker('k' + i, k.a, 0.13, 0.21); if (k.sled) sledTrail('s' + i, k.sled); });
  LIFE5.adults.forEach((p, i) => walker('a' + i, p.a, 0.16, 0.28));
  // the snow fills them in: the colour fades to the snow's, at the end they go
  if ((PRINTS.fadeT -= dt) > 0) return;
  PRINTS.fadeT = 0.5;
  const m = PRINTS.mesh, now = G.clockT; let dirty = false;
  for (let k = 0; k < MAX; k++) {
    const age = now - PRINTS.born[k]; if (age < 0 || age > PRINT_LIFE + 1) continue;
    if (age > PRINT_LIFE) { M.makeScale(0, 0, 0); m.setMatrixAt(k, M); m.instanceMatrix.needsUpdate = true; PRINTS.born[k] = -1e9; continue; }
    m.setColorAt(k, C.copy(FRESH).lerp(SNOW, Math.pow(age / PRINT_LIFE, 1.5))); dirty = true;
  }
  if (dirty) m.instanceColor.needsUpdate = true;
}
