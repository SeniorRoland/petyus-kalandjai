// Petyus kalandjai – egyszerű inverz kinematika (IK): egy végtag vége (kéz, boka) egy adott pontra kerül (a kormányra, a pedálra,
// az evezőre). Numerikus: a végtag 2–3 szögét (váll előre / oldalra, könyök; csípő, térd) csillapított Gauss–Newton lépésekkel
// igazítja, a végpont valódi világhelyzetéből mérve – így bármilyen rigen működik (a skinnelt modellek csontjain és a
// dobozokból álló járókelőkön is), a csontok tengelyeinek ismerete nélkül. Az előző képkocka megoldásából indul (`state`),
// ezért 2–3 lépés elég.
import * as THREE from 'three';

const _p = new THREE.Vector3(), _q = new THREE.Vector3();
const endPos = (end, out) => { end.updateWorldMatrix(true, false); return end.getWorldPosition(out); };

// x: the parameters (changed in place), set(x): puts them on the bones, end: the Object3D whose world position should reach
// target, lo / hi: the limits. Returns the remaining distance.
export function solveIK(x, set, end, target, lo, hi, iters = 3) {
  const n = x.length, J = [], h = 0.02;
  let err = 0;
  for (let it = 0; it < iters; it++) {
    set(x); endPos(end, _p);
    const e = [target.x - _p.x, target.y - _p.y, target.z - _p.z]; err = Math.hypot(e[0], e[1], e[2]);
    if (err < 0.004) break;
    for (let j = 0; j < n; j++) {   // the Jacobian, numerically (how the end moves for each angle)
      const v = x[j]; x[j] = v + h; set(x); endPos(end, _q); x[j] = v;
      J[j] = [(_q.x - _p.x) / h, (_q.y - _p.y) / h, (_q.z - _p.z) / h];
    }
    // (JᵀJ + λI) Δ = Jᵀe
    const A = [], b = [];
    for (let i = 0; i < n; i++) {
      A.push([]); b.push(J[i][0] * e[0] + J[i][1] * e[1] + J[i][2] * e[2]);
      for (let j = 0; j < n; j++) A[i].push(J[i][0] * J[j][0] + J[i][1] * J[j][1] + J[i][2] * J[j][2] + (i === j ? 0.004 : 0));
    }
    const d = gauss(A, b);
    for (let j = 0; j < n; j++) x[j] = Math.min(hi[j], Math.max(lo[j], x[j] + Math.max(-0.6, Math.min(0.6, d[j]))));
  }
  set(x);
  return err;
}
function gauss(A, b) {
  const n = b.length;
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
    const v = A[c][c] || 1e-9;
    for (let r = c + 1; r < n; r++) { const f = A[r][c] / v; for (let k = c; k < n; k++) A[r][k] -= f * A[c][k]; b[r] -= f * b[c]; }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = b[r]; for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k]; x[r] = s / (A[r][r] || 1e-9); }
  return x;
}

// the hand / the ankle of a rig: the skinned models' bones, or a marker at the end of a boxy NPC's limb (rigs.js makePerson)
export function handEnd(r, i) {
  if (r.handBones) return r.handBones[i];
  r._hand = r._hand || [];
  if (!r._hand[i]) { const m = new THREE.Object3D(); m.position.set(0, -0.6, 0.02); r.sh[i].add(m); r._hand[i] = m; }
  return r._hand[i];
}
export function footEnd(r, i) {
  if (r.foot && r.foot[i]) return r.foot[i];
  r._foot = r._foot || [];
  if (!r._foot[i]) { const m = new THREE.Object3D(); m.position.set(0, -0.34, 0.03); r.knee[i].add(m); r._foot[i] = m; }
  return r._foot[i];
}

// an arm onto a point: the shoulder forward / sideways (the rig's sh proxies) and the elbow (if the rig has one)
const ARM_LO = [-2.6, -1.2, 0], ARM_HI = [0.8, 1.2, 2.2];
export function reachArm(r, i, target, st) {
  const el = !!r.elbow && !!r.handBones, x = st || [r.sh[i].rotation.x, r.sh[i].rotation.z, el ? 0.4 : 0];
  const set = (v) => { r.sh[i].rotation.x = v[0]; r.sh[i].rotation.z = v[1]; if (el) r.elbow[i] = v[2]; if (r.apply) r.apply(); };
  const xs = el ? x : x.slice(0, 2);
  solveIK(xs, el ? set : (v) => set([v[0], v[1], 0]), handEnd(r, i), target, ARM_LO, ARM_HI);
  if (!el) { x[0] = xs[0]; x[1] = xs[1]; }
  return x;
}
// a leg onto a point: the hip forward and the knee (they bend only forwards / backwards)
const LEG_LO = [-2.3, 0], LEG_HI = [0.7, 2.5];
export function reachLeg(r, i, target, st) {
  const x = st || [r.hip[i].rotation.x || -0.9, Math.max(0.3, r.knee[i].rotation.x || 0.9)];
  solveIK(x, (v) => { r.hip[i].rotation.x = v[0]; r.knee[i].rotation.x = v[1]; }, footEnd(r, i), target, LEG_LO, LEG_HI);
  return x;
}
