// Petyus kalandjai – 4. rész: kukoricatörés a szántóföldön. A szántó keleti felén száraz, novemberi kukorica áll (sorokban,
// példányosított szárak – bugával, csővel); a közepén egy már letört sáv, abban egy piros traktor pótkocsival lassan halad
// végig, mellette négy ember kézzel töri a csöveket és bedobja a pótkocsiba (a kupac nő). A sor végén a traktor kifordul, a
// kukorica szélén visszamegy, a kupacot leborítja, és kezdi elölről; addig az emberek a sor elején várnak, beszélgetnek.
import * as THREE from 'three';
import { Actor } from '../actors.js';
import { makePerson } from '../rigs.js';
import { G } from '../state.js';
import { camTarget, scene } from '../scene.js';
import { say } from '../ui.js';
import { V3, damp, dampAngle, pick } from '../util.js';
import { Batch, partMesh } from '../world.js';
import { sHorn, soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { Q } from '../quality.js';
import { heightAt } from '../ep3/terrain.js';
import { BIKE } from './world4.js';

// the corn: x0…x1, z0…z1; the harvested lane through it (the tractor's way) lane0…lane1
export const CORN = { x0: 0, x1: 50, z0: 10, z1: 29.8, lane0: 26.6, lane1: 29.8 };   // (the lane on the corn's south side: nothing tall between it and the camera)
export const inCorn = (x, z) => x > CORN.x0 - 0.5 && x < CORN.x1 + 0.5 && z > CORN.z0 - 0.5 && z < CORN.z1 + 0.5 && (z < CORN.lane0 || z > CORN.lane1);
export const FARM = { tractor: null, trailer: null, workers: [], cobs: [] };
let seed = 4711; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), R = (a, b) => a + rnd() * (b - a);

// ---------------------------------------------------------------- the corn
function stalkGeo(v) {   // one dry November stalk: the stem, the leaves hanging out, the tassel, a cob or two (in husks)
  const b = new Batch(), h = v ? 1.75 : 2.05, stem = 0xc8b47a, leaf = [0xb8a060, 0xa89050, 0xc4ae6a];
  b.bx(0, 0, 0, 0.06, h, 0.06, stem, 0, 0.06);
  for (let k = 0; k < 5; k++) {   // the leaves: alternating to the two sides (in one plane, as on maize), out and drooping
    const y = 0.45 + k * (h - 0.75) / 5, sd = k % 2 ? 1 : -1, c = leaf[k % 3];
    b.box(sd * 0.14, y, 0, 0.26, 0.02, 0.09, c, 0, 0.08); b.box(sd * 0.3, y - 0.06, 0, 0.1, 0.1, 0.08, c, 0, 0.08); b.box(sd * 0.35, y - 0.2, 0, 0.05, 0.2, 0.06, c, 0, 0.08);
  }
  b.bx(0, h, 0, 0.04, 0.22, 0.04, 0xd8c890, 0, 0.05); b.bx(0.06, h + 0.05, 0, 0.12, 0.02, 0.02, 0xd8c890, 0, 0.05); b.bx(-0.05, h + 0.08, 0.03, 0.1, 0.02, 0.02, 0xd8c890, 0, 0.05);   // the tassel
  b.bx(0.06, h * 0.5, 0, 0.07, 0.24, 0.07, 0xd8c48a, 0, 0.05); b.bx(0.06, h * 0.5 + 0.24, 0, 0.03, 0.05, 0.03, 0x8a6a3a, 0, 0);   // the cob, its silk
  if (!v) b.bx(-0.06, h * 0.38, 0.02, 0.06, 0.2, 0.06, 0xd0bc82, 0, 0.05);
  return b.geometry();
}
function buildCorn() {
  const C = CORN, step = Q.level >= 2 ? 0.34 : Q.level === 1 ? 0.46 : 0.62, rows = [];
  for (let z = C.z0; z <= C.z1; z += 0.75) if (z < C.lane0 || z > C.lane1) rows.push(z);
  const pts = [[], []];
  for (const z of rows) for (let x = C.x0; x <= C.x1; x += step) pts[rnd() < 0.35 ? 1 : 0].push([x + R(-0.08, 0.08), z + R(-0.08, 0.08)]);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  const mat = partMesh(() => {}).material;
  for (let v = 0; v < 2; v++) {
    const im = new THREE.InstancedMesh(stalkGeo(v), mat, pts[v].length);
    pts[v].forEach(([x, z], i) => { e.set(R(-0.06, 0.06), R(0, 6.28), R(-0.06, 0.06)); q.setFromEuler(e); const s = R(0.88, 1.08); sc.set(s, s, s); p.set(x, heightAt(BIKE.T, x, z), z); m4.compose(p, q, sc); im.setMatrixAt(i, m4); });
    im.castShadow = false; im.receiveShadow = true; scene.add(im);
  }
  // the harvested lane: broken stalks, stubble
  scene.add(partMesh((b) => { for (let x = C.x0; x <= C.x1; x += 0.5) for (let z = C.lane0 + 0.2; z < C.lane1; z += 0.75) if (rnd() < 0.7) b.bx(x + R(-0.1, 0.1), heightAt(BIKE.T, x, z), z, 0.05, R(0.15, 0.4), 0.05, 0xb8a46a, R(0, 3), 0.1); }));
}

// ---------------------------------------------------------------- the tractor, its trailer
function makeTractor() {
  const g = new THREE.Group();
  g.add(partMesh((b) => {
    b.bx(0, 0.45, 0.55, 0.8, 0.55, 1.5, 0xc0302a, 0, 0.02);                 // the bonnet
    b.bx(0, 0.62, 1.32, 0.7, 0.35, 0.06, 0x2a2a2a, 0, 0);                   // the grille
    b.bx(0, 0.4, -0.45, 1.0, 0.5, 0.9, 0xc0302a, 0, 0.02);                  // the body, under the cab
    for (const s of [-1, 1]) b.bx(s * 0.5, 0.9, -0.45, 0.06, 1.1, 0.06, 0x2a2a2a, 0, 0), b.bx(s * 0.5, 0.9, 0.1, 0.06, 1.1, 0.06, 0x2a2a2a, 0, 0);   // the cab's posts
    b.bx(0, 2.0, -0.17, 1.1, 0.08, 0.9, 0xc0302a, 0, 0.02);                 // its roof
    b.bx(0, 0.9, -0.45, 0.98, 0.9, 0.02, 0x8ab0c8, 0, 0);                   // the back window
    b.bx(0, 0.9, 0.12, 0.98, 0.9, 0.02, 0x8ab0c8, 0, 0);                    // the windscreen
    b.bx(0, 0.75, -0.25, 0.4, 0.12, 0.35, 0x2a2a2a, 0, 0);                  // the seat
    b.bx(0.28, 1.0, 0.95, 0.07, 0.7, 0.07, 0x3a3a3a, 0, 0);                 // the exhaust
    for (const s of [-1, 1]) b.bx(s * 0.62, 1.12, -0.55, 0.3, 0.06, 0.9, 0xc0302a, 0, 0.02);   // the mudguards
    b.bx(0, 0.35, -1.0, 0.2, 0.12, 0.35, 0x3a3a3a, 0, 0);                   // the hitch
  }));
  const wheels = [];
  for (const [s, z, r, w] of [[-1, -0.55, 0.58, 0.32], [1, -0.55, 0.58, 0.32], [-1, 0.95, 0.34, 0.2], [1, 0.95, 0.34, 0.2]]) {
    const wg = new THREE.Group(); wg.position.set(s * 0.62, r, z); g.add(wg);
    wg.add(partMesh((b) => { b.box(0, 0, 0, w, r * 2, r * 1.3, 0x1e1e1e, 0, 0.02); b.box(0, 0, 0, w, r * 1.3, r * 2, 0x1e1e1e, 0, 0.02); b.box(s * 0.01, 0, 0, w + 0.02, r * 0.8, r * 0.8, 0xc8a02a, 0, 0); }));
    wheels.push({ g: wg, r });
  }
  // the driver
  const drv = new Actor(makePerson({ dress: false, shirt: 0x3a5a8a, pants: 0x2a3a5a, hair: 0x5a3825, hat: true, hatColor: 0x2b4a2b }), 'Traktoros');
  drv.seatH = 0.45; drv.sit = drv.sitTarget = 1; drv.seatBase = 0.42; g.add(drv.rig.root); drv.rig.root.position.set(0, 0.42, -0.25);
  return { g, wheels, drv };
}
function makeTrailer() {
  const g = new THREE.Group();
  g.add(partMesh((b) => {
    b.bx(0, 0.55, 0, 1.6, 0.12, 3.0, 0x4a6a3a, 0, 0.02);                    // the bed
    for (const s of [-1, 1]) b.bx(s * 0.78, 0.67, 0, 0.06, 0.5, 3.0, 0x5a7a4a, 0, 0.03);   // the sides
    b.bx(0, 0.67, 1.47, 1.6, 0.5, 0.06, 0x5a7a4a, 0, 0.03); b.bx(0, 0.67, -1.47, 1.6, 0.5, 0.06, 0x5a7a4a, 0, 0.03);
    b.bx(0, 0.45, 1.9, 0.1, 0.08, 0.9, 0x3a3a3a, 0, 0);                     // the drawbar
  }));
  for (const s of [-1, 1]) for (const z of [-0.8, 0.8]) g.add(partMesh((b) => { b.box(s * 0.82, 0.32, z, 0.2, 0.64, 0.42, 0x1e1e1e, 0, 0.02); b.box(s * 0.82, 0.32, z, 0.2, 0.42, 0.64, 0x1e1e1e, 0, 0.02); }));
  const pile = partMesh((b) => { for (let k = 0; k < 140; k++) { const x = R(-0.65, 0.65), z = R(-1.35, 1.35); b.box(x, R(0, 0.5) * (1 - Math.abs(x) * 0.6), z, 0.08, 0.08, 0.22, k % 5 ? 0xe8c040 : 0xd8b060, R(0, 3), 0.1); } });
  pile.position.y = 0.62; pile.scale.y = 0.05; g.add(pile);
  return { g, pile };
}

// the tractor's round: in the lane eastwards (the pickers beside it), out round the corn's south edge back west, in again
const LANE_Z = (CORN.lane0 + CORN.lane1) / 2;
const ROUTE = [[CORN.x0 - 3, LANE_Z], [CORN.x1 + 3, LANE_Z], [CORN.x1 + 5, LANE_Z - 6], [CORN.x1 + 3, CORN.z0 - 2.2], [CORN.x0 - 3, CORN.z0 - 2.2], [CORN.x0 - 5, LANE_Z - 6]];   // (back west along the corn's north edge)
const fieldY = (x, z) => heightAt(BIKE.T, x, z);

export function buildFarm4() {
  FARM.workers.length = 0; FARM.cobs.length = 0;
  buildCorn();
  const T = makeTractor(), Tr = makeTrailer(); scene.add(T.g, Tr.g);
  const [x, z] = ROUTE[0];
  FARM.tractor = { ...T, x: x + 8, z, h: Math.PI / 2, i: 1, sp: 0, engT: 0 };
  FARM.trailer = { ...Tr, x: x + 8 - 3.3, z, h: Math.PI / 2, n: 0 };
  // the pickers: two on each side of the lane, along the trailer
  const who = [[{ shirt: 0x8a5a3a, pants: 0x3a3a3a, hair: 0x3a2a1a, hat: true, hatColor: 0x6a5a3a }, 'Kukoricatörő bácsi', -1, -0.8], [{ shirt: 0x5a6a8a, pants: 0x3c3c48, hair: 0xb0b0b0, longHair: true, scale: 0.92, hat: true, hatColor: 0xc04040 }, 'Kukoricatörő néni', -1, 0.9], [{ shirt: 0x3a6a3a, pants: 0x2b2f38, hair: 0x2b1d14 }, 'Fiatal munkás', 1, -0.4], [{ shirt: 0xb08040, pants: 0x4a4a3a, hair: 0x9a9a9a, glasses: true }, 'Öreg gazda', 1, 1.2]];
  for (const [o, name, side, off] of who) {
    const a = new Actor(makePerson({ dress: false, ...o }), name); scene.add(a.rig.root);
    a.place(FARM.trailer.x + off * 1.6, CORN.lane0 + 0.2, Math.PI); a.speed = 1.1;
    FARM.workers.push({ a, side, off, st: 'pick', t: R(0.5, 2.5), arm: 0 });
  }
}

const _v = new V3(), _w = new V3();
function vehicleTick(dt) {
  const t = FARM.tractor, tr = FARM.trailer, inLane = t.i === 1;
  // in the lane: the pickers' pace (and waiting for them); outside it: faster
  const lag = FARM.workers.some((w) => w.st === 'walk' && Math.abs(w.a.pos.x - (tr.x + w.off)) > 2.5);
  // Petyus (or his bike) in front of it: it stops, the driver shouts
  const K = G.petike.pos, ahead = (K.x - t.x) * Math.sin(t.h) + (K.z - t.z) * Math.cos(t.h), side = Math.abs((K.x - t.x) * Math.cos(t.h) - (K.z - t.z) * Math.sin(t.h));
  const blocked = ahead > 0 && ahead < 3.6 && side < 1.3;
  if (blocked && (t.shoutT = (t.shoutT || 0) - dt) < 0) { t.shoutT = 5; soundAt(t.x, t.z, () => sHorn(true), 0.6); say({ headWorld: (v) => v.set(t.x, fieldY(t.x, t.z) + 2.4, t.z) }, pick(['Hé, kisfiam! Félre az útból!', 'Vigyázz, jön a traktor!', 'Ne a traktor elé!']), 2.2, 'Traktoros'); }
  const want = blocked ? 0 : inLane ? (lag ? 0 : 0.32) : 1.6;
  t.sp = damp(t.sp, want, 1.5, dt);
  const [tx, tz] = ROUTE[t.i], dx = tx - t.x, dz = tz - t.z, d = Math.hypot(dx, dz);
  t.h = dampAngle(t.h, Math.atan2(dx, dz), inLane ? 4 : 1.1, dt);
  t.x += Math.sin(t.h) * t.sp * dt; t.z += Math.cos(t.h) * t.sp * dt;
  if (d < 1.2) {
    t.i = (t.i + 1) % ROUTE.length;
    if (t.i === 2) { say({ headWorld: (v) => v.set(t.x, fieldY(t.x, t.z) + 2.4, t.z) }, pick(['Megvan ez a sor is!', 'Na, ez is kész!']), 2, 'Traktoros'); }
    if (t.i === 0) tr.n = 0;   // (back at the start: the load tipped off on the way – an empty trailer)
  }
  const gy = fieldY(t.x, t.z);
  t.g.position.set(t.x, gy, t.z); t.g.rotation.y = t.h;
  for (const w of t.wheels) w.g.rotation.x += t.sp * dt / w.r;
  // the trailer: its drawbar on the hitch, swinging after it
  const hx = t.x - Math.sin(t.h) * 1.05, hz = t.z - Math.cos(t.h) * 1.05, ex = hx - tr.x, ez = hz - tr.z, el = Math.hypot(ex, ez) || 1;
  tr.x = hx - ex / el * 2.35; tr.z = hz - ez / el * 2.35; tr.h = Math.atan2(ex, ez);
  tr.g.position.set(tr.x, fieldY(tr.x, tr.z), tr.z); tr.g.rotation.y = tr.h;
  tr.pile.scale.y = damp(tr.pile.scale.y, 0.05 + Math.min(1, tr.n / 60) * 0.95, 2, dt);
  t.drv.animate(dt, false, 0); t.drv.rig.sh[0].rotation.x = t.drv.rig.sh[1].rotation.x = -1.1; t.drv.sync(); t.drv.rig.root.position.set(0, 0.42, -0.25); t.drv.rig.root.rotation.y = 0;
  // the engine's putter, the exhaust's puffs
  if ((t.engT -= dt) < 0) { t.engT = 0.55; const far = Math.hypot(t.x - camTarget.x, t.z - camTarget.z); if (far < 40) soundAt(t.x, t.z, () => sfx.tractor(), 0.6); }
}
function workerTick(w, dt) {
  const a = w.a, tr = FARM.trailer, inLane = FARM.tractor.i === 1, r = a.rig;
  const tx = inLane ? tr.x + w.off * 1.6 : CORN.x0 - 1.5 + w.off * 0.8, tz = CORN.lane0 + 0.2;   // (all along the standing corn's edge)
  const d = Math.hypot(tx - a.pos.x, tz - a.pos.z);
  if (d > 0.7 && w.arm <= 0) { if (!a.path || Math.hypot(a.path.at(-1).x - tx, a.path.at(-1).z - tz) > 0.5) a.walkTo([[tx, tz]], inLane ? 1.1 : 1.4); w.st = 'walk'; a.update(dt); return; }
  a.path = null; w.st = inLane ? 'pick' : 'wait';
  a.targetHeading = Math.PI;   // (facing the corn, north)
  a.update(dt);
  if (w.st === 'wait') { if ((w.t -= dt) < 0) { w.t = R(8, 18); if (Math.hypot(a.pos.x - G.petike.pos.x, a.pos.z - G.petike.pos.z) < 10) say(a, pick(['Jó termés lett idén.', 'Fáj a derekam…', 'Mindjárt jön a traktor.']), 2); } return; }
  // picking: reach into the corn, snap a cob off, turn and toss it over the side into the trailer
  w.t -= dt;
  if (w.t < 0 && w.arm <= 0) { w.arm = 1.1; w.t = R(1.2, 2.6); }
  if (w.arm > 0) {
    w.arm -= dt; const k = 1 - w.arm / 1.1;
    if (k < 0.5) { r.sh[0].rotation.x = -1.6 * Math.sin(k * 2 * Math.PI / 2); r.inner.rotation.x = 0.25 * Math.sin(k * 2 * Math.PI / 2); }   // (into the corn)
    else { a.heading = dampAngle(a.heading, 0, 10, dt); r.sh[0].rotation.x = -2.6 + (k - 0.5) * 2 * 1.2; }   // (round, the arm up: the toss)
    if (w.arm <= 0) {
      a.sync(); a.rig.root.updateMatrixWorld(true); _v.set(-0.2, 1.6 * (a.rig.root.scale.y || 1), 0.2).applyMatrix4(a.rig.root.matrixWorld);
      _w.set(tr.x + (Math.random() - 0.5) * 0.8, fieldY(tr.x, tr.z) + 1.2, tr.z + (Math.random() - 0.5) * 1.6);
      const T = 0.75, v = new V3((_w.x - _v.x) / T, (_w.y - _v.y) / T + 4.9 * T, (_w.z - _v.z) / T);
      FARM.cobs.push({ p: _v.clone(), v, m: cob(), t: T });
    }
    a.sync();
  }
}
const cobGeo = new THREE.BoxGeometry(0.07, 0.07, 0.2), cobMat = new THREE.MeshLambertMaterial({ color: 0xe8c040 });
function cob() { const m = new THREE.Mesh(cobGeo, cobMat); scene.add(m); return m; }
export function updateFarm4(dt) {
  if (!FARM.tractor) return;
  vehicleTick(dt);
  for (const w of FARM.workers) workerTick(w, dt);
  for (let i = FARM.cobs.length - 1; i >= 0; i--) {
    const c = FARM.cobs[i]; c.t -= dt; c.v.y -= 9.8 * dt; c.p.addScaledVector(c.v, dt); c.m.position.copy(c.p); c.m.rotation.x += dt * 9; c.m.rotation.y += dt * 5;
    if (c.t <= 0) { scene.remove(c.m); FARM.cobs.splice(i, 1); FARM.trailer.n++; if (Math.hypot(c.p.x - camTarget.x, c.p.z - camTarget.z) < 20) soundAt(c.p.x, c.p.z, () => sfx.thud(), 0.25); }
  }
}
export const farmBodies = () => FARM.workers.map((w) => w.a);
