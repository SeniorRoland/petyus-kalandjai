// Petyus kalandjai – 4. rész: hulló levelek és szél. Az őszi fákról (BIKE.trees – world4.js) levelek válnak le Petyus környékén:
// pörögve, libegve hullanak, a szél sodorja őket (WIND: lassan forduló irány, időnként széllökés – zúgás, zörgés); a földre
// esett levél ott marad egy darabig, de egy erősebb lökés tovább görgeti vagy újra felkapja; ami a vízre esik, az úszik, a folyó
// viszi. A távoli, elöregedett levelek összezsugorodnak és újra a fák közül indulnak (InstancedMesh: egy rajzolás).
import * as THREE from 'three';
import { scene, camTarget } from '../scene.js';
import { Q } from '../quality.js';
import { R } from '../util.js';
import { soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { heightAt, waterAt } from '../ep3/terrain.js';
import { BIKE } from './world4.js';

// the wind: dir – where it blows to (radians, x = sin, z = cos), k – its strength (m/s), gust – the extra of a gust now
export const WIND = { dir: 1.2, k: 0.9, gust: 0, gustT: R(6, 12), gustOn: 0, gustMax: 0, t: 0 };
const COLS = [0xd9822b, 0xc0582a, 0xe0a832, 0xa8432a, 0x8a5a2a, 0xd8b04a, 0xb8692a];
const AREA = 24;   // (round the camera's target: only there do leaves fall – the far ones are not drawn)
const FLOW = 0.35;   // (the river carries them east)
export const LEAVES = { list: [], mesh: null };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

function surface(x, z) { const T = BIKE.T, h = heightAt(T, x, z), w = waterAt(T, x, z); return w > h + 0.05 ? [w, true] : [h, false]; }
// a leaf comes off a tree near the camera's target (or, if none is near, out of the air on the windward side)
function spawn(f, air) {
  const T = BIKE.trees; let tree = null;
  for (let k = 0; k < 10 && T.length; k++) { const t = T[Math.floor(Math.random() * T.length)]; if (Math.hypot(t[0] - camTarget.x, t[1] - camTarget.z) < AREA - 2) { tree = t; break; } }
  if (tree) { const a = R(0, 6.28), r = R(0, 1.6) * tree[2]; f.x = tree[0] + Math.sin(a) * r; f.z = tree[1] + Math.cos(a) * r; f.y = heightAt(BIKE.T, f.x, f.z) + R(2.4, 5) * tree[2]; }
  else { const a = R(0, 6.28), r = R(0, AREA - 4); f.x = camTarget.x + Math.sin(a) * r - Math.sin(WIND.dir) * 6; f.z = camTarget.z + Math.cos(a) * r - Math.cos(WIND.dir) * 6; f.y = heightAt(BIKE.T, f.x, f.z) + R(3, 6); }
  if (air) f.y -= R(0, 2.5);   // (at the start: some already on their way down)
  Object.assign(f, { st: 'fall', vx: 0, vz: 0, fall: R(0.45, 0.85), ph: R(0, 6.28), phS: R(2.2, 4), spin: R(-2.5, 2.5), yaw: R(0, 6.28), tilt: 0, life: 0, sc: R(0.8, 1.25), grow: 0 });
}
export function buildLeaves4() {
  const n = Q.level >= 2 ? 240 : Q.level === 1 ? 150 : 70;
  const geo = new THREE.BoxGeometry(0.17, 0.01, 0.12), mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const mesh = new THREE.InstancedMesh(geo, mat, n); mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true;
  for (let i = 0; i < n; i++) {
    mesh.setColorAt(i, _c.setHex(COLS[i % COLS.length]).offsetHSL(0, 0, R(-0.06, 0.06)));
    const f = {}; spawn(f, true); f.grow = 1;
    if (i % 2) { const [h, wet] = surface(f.x, f.z); f.y = h; land(f, wet); f.life = R(0, 10); }   // (half of them already down)
    LEAVES.list.push(f);
  }
  scene.add(mesh); LEAVES.mesh = mesh;
}
function land(f, wet) { f.st = wet ? 'water' : 'ground'; f.life = wet ? R(10, 20) : R(8, 18); f.vx *= 0.2; f.vz *= 0.2; f.tilt = R(-0.15, 0.15); }

// the wind: its direction wanders slowly; every 8–20 s a gust (2–4 s) – the trees rustle, the leaves fly
function windTick(dt) {
  const W = WIND; W.t += dt;
  W.dir += Math.sin(W.t * 0.05) * 0.04 * dt; W.k = 0.9 + Math.sin(W.t * 0.13) * 0.35;
  if (W.gustOn > 0) { W.gustOn -= dt; const u = W.gustOn / W.gustLen; W.gust = W.gustMax * Math.sin(Math.min(1, Math.max(0, u)) * Math.PI); if (W.gustOn <= 0) W.gust = 0; }
  else if ((W.gustT -= dt) <= 0) {
    W.gustT = R(8, 20); W.gustLen = W.gustOn = R(2, 4); W.gustMax = R(1.8, 3.2);
    soundAt(camTarget.x, camTarget.z, () => sfx.windGust(), 0.5);
    for (const f of LEAVES.list) if (f.st === 'ground' && Math.random() < 0.35) { f.st = 'fall'; f.y += 0.05; f.fall = R(-1.4, -0.6); }   // (a few whirl up)
    for (let k = 0; k < 18; k++) { const f = LEAVES.list[Math.floor(Math.random() * LEAVES.list.length)]; if (f.st !== 'fall') { spawn(f); f.grow = 0; } }   // (a flurry off the trees)
  }
}
export function updateLeaves4(dt) {
  const mesh = LEAVES.mesh; if (!mesh) return;
  windTick(dt);
  const W = WIND, wk = W.k + W.gust, wx = Math.sin(W.dir) * wk, wz = Math.cos(W.dir) * wk;
  LEAVES.list.forEach((f, i) => {
    f.ph += f.phS * dt; f.grow = Math.min(1, f.grow + dt * 1.5);
    if (f.st === 'fall') {
      // it drifts with the wind (a lag: light, but not weightless), sways side to side, flutters down
      f.vx += (wx - f.vx) * Math.min(1, dt * 1.6); f.vz += (wz - f.vz) * Math.min(1, dt * 1.6);
      const sway = Math.sin(f.ph) * 0.55;
      f.x += (f.vx + Math.cos(W.dir) * sway) * dt; f.z += (f.vz - Math.sin(W.dir) * sway) * dt;
      f.fall = Math.min(f.fall + dt * 0.8, 0.7 + Math.abs(Math.cos(f.ph)) * 0.25); f.y -= (f.fall - W.gust * 0.12) * dt;
      f.yaw += f.spin * dt;
      const [h, wet] = surface(f.x, f.z); if (f.y <= h + 0.01) { f.y = h + 0.006; land(f, wet); }
    } else if (f.st === 'ground') {
      // on the ground: a strong wind rolls it along, tumbling; then it lies still
      const push = Math.max(0, wk - 1.6);
      if (push > 0) { f.x += wx * 0.35 * push * dt; f.z += wz * 0.35 * push * dt; f.yaw += push * 2 * dt; f.tilt = Math.sin(f.ph * 3) * 0.4 * Math.min(1, push); }
      else f.tilt *= 1 - Math.min(1, dt * 3);
      const [h, wet] = surface(f.x, f.z); f.y = h + 0.006; if (wet) land(f, true);
      f.life -= dt;
    } else {   // on the water: it floats down the river, bobbing, turning slowly
      f.x += (FLOW + wx * 0.12) * dt; f.z += wz * 0.08 * dt; f.yaw += 0.2 * dt;
      const [h, wet] = surface(f.x, f.z); f.y = h + 0.01 + Math.sin(f.ph * 0.7) * 0.01; if (!wet) land(f, false);
      f.life -= dt;
    }
    // old or far away: it shrinks, then comes off a tree again
    let s = f.sc * Math.min(1, f.grow);
    if (f.st !== 'fall' && f.life < 1) s *= Math.max(0, f.life);
    if ((f.st !== 'fall' && f.life <= 0) || Math.hypot(f.x - camTarget.x, f.z - camTarget.z) > AREA + 6) { spawn(f); f.grow = 0; s = 0; }
    const air = f.st === 'fall';
    _e.set(air ? Math.sin(f.ph) * 0.9 : f.tilt, f.yaw, air ? Math.cos(f.ph * 0.7) * 0.8 : 0, 'YXZ');
    _q.setFromEuler(_e); _p.set(f.x, f.y, f.z); _s.set(s, s, s);
    mesh.setMatrixAt(i, _m.compose(_p, _q, _s));
  });
  mesh.instanceMatrix.needsUpdate = true;
}
