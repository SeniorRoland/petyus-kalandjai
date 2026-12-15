// Petyus kalandjai – 4. rész: élet a pályán. Biciklisták a gát tetején (sisakban, a saját sávjukban, mindkét irányba – a pálya
// szélén a ködben fordulnak / tűnnek el), és ha valaki az útjukban áll, csengetnek, lassítanak, kikerülik; túrázók az erdei
// ösvényen oda-vissza (köszönnek); horgászok a két stég végén és a parton – úszó a vízen, néha kapás, kiránt egy halat, és
// pisszegnek, ha Petyus szaladgál mellettük; a büfé rönkasztalainál falatozók. A bicikli (makeBicycle) a család biciklijeinek
// is alapja lesz.
import * as THREE from 'three';
import { reachArm, reachLeg } from '../ik.js';
import { Actor } from '../actors.js';
import { makePerson } from '../rigs.js';
import { G } from '../state.js';
import { camTarget, scene } from '../scene.js';
import { say } from '../ui.js';
import { addCircleCol, partMesh } from '../world.js';
import { clamp, damp, dampAngle, pick } from '../util.js';
import { sBell, soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import * as L from './layout.js';
import { BIKE } from './world4.js';
import { requestDelivery } from './fryer4.js';
import { fishModel } from './river4.js';
import { heightAt } from '../ep3/terrain.js';

const R = (a, b) => a + Math.random() * (b - a);
export const LIFE = { riders: [], hikers: [], anglers: [], eaters: [] };

// ---------------------------------------------------------------- the bicycle: facing +z, the wheels turn (spin(d))
const mats = new Map();
const mat = (c) => { if (!mats.has(c)) mats.set(c, new THREE.MeshLambertMaterial({ color: c })); return mats.get(c); };
// a tube between two points of the bike's side plane (y, z), x: its side offset
function tube(g, x, [y0, z0], [y1, z1], t, c) {
  const l = Math.hypot(y1 - y0, z1 - z0), m = new THREE.Mesh(new THREE.BoxGeometry(t, l, t), mat(c));
  m.position.set(x, (y0 + y1) / 2, (z0 + z1) / 2); m.rotation.x = Math.atan2(z1 - z0, y1 - y0); m.castShadow = true; g.add(m); return m;
}
const tyreGeo = new THREE.TorusGeometry(0.3, 0.035, 5, 16); tyreGeo.rotateY(Math.PI / 2);
function wheel(r) {
  const w = new THREE.Group();
  const t = new THREE.Mesh(tyreGeo, mat(0x1c1c1c)); t.scale.setScalar(r / 0.3); t.castShadow = true; w.add(t);
  for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.012, r * 2 - 0.06, 0.012), mat(0xb8bcc2)); s.rotation.x = k * Math.PI / 4; w.add(s); }
  const hub = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.05), mat(0x8a8f96)); w.add(hub);
  return w;
}
// k: the size (1 grown-up, ~0.8 a child's bike); color: the frame; opts.basket: a basket on the front, opts.rack: on the back
export function makeBicycle(color, k = 1, opts = {}) {
  const g = new THREE.Group(), r = 0.33 * k, wb = 0.52 * k, saddle = [0.9 * k, -0.18 * k], head = [0.86 * k, 0.36 * k], crank = [r + 0.02, 0];
  const wf = wheel(r), wr = wheel(r); wf.position.set(0, r, wb); wr.position.set(0, r, -wb); g.add(wf, wr);
  const T = 0.045 * k;
  tube(g, 0, crank, saddle, T, color);                       // the seat tube
  tube(g, 0, saddle, head, T, color);                        // the top tube
  tube(g, 0, crank, [head[0] - 0.12 * k, head[1]], T, color);   // the down tube
  for (const s of [-1, 1]) { tube(g, s * 0.05, crank, [r, -wb], T * 0.7, color); tube(g, s * 0.05, [saddle[0] - 0.05, saddle[1]], [r, -wb], T * 0.7, color); tube(g, s * 0.05, head, [r, wb], T * 0.7, color); }   // the stays, the fork
  const barY = head[0] + 0.25 * k, barZ = head[1] - 0.06 * k;   // (a tall, wide bar: the riders' hands reach it – ik.js)
  tube(g, 0, head, [barY, barZ], T, 0x2b2b2b);   // the stem
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.64 * k, 0.035, 0.035), mat(0x2b2b2b)); bar.position.set(0, barY, barZ); g.add(bar);
  const grips = [];
  for (const s of [-1, 1]) { const grip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.045), mat(0x1a1a1a)); grip.position.set(s * 0.29 * k, barY, barZ); g.add(grip); grips.push(grip); }
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.13 * k, 0.05, 0.24 * k), mat(0x1a1a1a)); seat.position.set(0, saddle[0] + 0.03, saddle[1] - 0.02); seat.castShadow = true; g.add(seat);
  const crankArm = new THREE.Group(); crankArm.position.set(0, crank[0], crank[1]); g.add(crankArm);
  const pedals = [];   // ([0]: the right one, −x – as the rigs' limbs)
  for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.16 * k, 0.03), mat(0x8a8f96)); a.position.set(s * 0.08, s * 0.08 * k, 0); crankArm.add(a); const p = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.02, 0.05), mat(0x1a1a1a)); p.position.set(s * 0.11, s * 0.16 * k, 0); crankArm.add(p); pedals.push(p); }
  for (const z of [wb, -wb]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, r * 1.2), mat(0x2b2b2b)); f.position.set(0, r * 2 + 0.04, z); g.add(f); }   // the mudguards
  if (opts.basket) { const b = partMesh((q) => { q.bx(0, 0, 0, 0.36, 0.22, 0.28, 0xb08850, 0, 0.04); }); b.position.set(0, head[0] + 0.05, head[1] + 0.2 * k); g.add(b); }
  if (opts.rack) { const b = partMesh((q) => { q.bx(0, 0, 0, 0.16, 0.03, 0.4, 0x2b2b2b, 0, 0); q.bx(0, 0.03, 0, 0.3, 0.22, 0.34, opts.rack, 0, 0.03); }); b.position.set(0, r * 2 + 0.1, -wb + 0.05); g.add(b); }
  g.userData = { wf, wr, crankArm, r, pedals, grips, saddleY: saddle[0] + 0.06, saddleZ: saddle[1], barY, barZ };
  return g;
}
// d metres rolled: the wheels and the cranks turn
export function spinBike(bike, d) { const u = bike.userData; u.wf.rotation.x += d / u.r; u.wr.rotation.x += d / u.r; u.crankArm.rotation.x += d / u.r / 2.2; }

// a helmet on an NPC's head (makePerson: the head on the inner group, ~1.45–1.75 m up)
function npcHelmet(rig, c, s = 1) {
  const m = partMesh((b) => { b.bx(0, 0, 0, 0.34, 0.14, 0.38, c, 0, 0.05); b.bx(0, 0.14, 0, 0.26, 0.04, 0.3, c, 0, 0.04); for (const dx of [-0.08, 0.08]) b.bx(dx, 0.15, 0, 0.03, 0.04, 0.26, 0x1d1d1d, 0, 0); b.bx(0, 0.02, 0.2, 0.28, 0.03, 0.06, 0x1d1d1d, 0, 0); });
  m.position.set(0, 1.66, 0); rig.S.add(m); m.castShadow = true; return m;
}

// ---------------------------------------------------------------- cyclists on the dike
const RIDERS = [
  [{ shirt: 0x2a9d8f, pants: 0x2b2f38, shoe: 0x222222, hair: 0x3a2a1a }, 0xc0392b, 0xf2f2f2, 'Biciklis', {}],
  [{ shirt: 0xf2c14e, pants: 0x2b2f38, shoe: 0x222222, hair: 0x8a5a2b, longHair: true, scale: 0.94 }, 0x3a86c8, 0x3a86c8, 'Biciklis néni', { basket: true }],
  [{ shirt: 0xe63946, pants: 0x1d1d1d, shoe: 0xffffff, hair: 0x1a1a1a }, 0x1d1d1d, 0xe63946, 'Országúti bringás', {}],
  [{ shirt: 0x6a7a4a, pants: 0x4a4f57, shoe: 0x3a2a1a, hair: 0xd8d8d8, glasses: true }, 0x5a7a3a, 0x2b2b2b, 'Biciklis bácsi', { rack: 0x8a5a2b }],
  [{ shirt: 0x7a4a9a, pants: 0x3c4a5e, shoe: 0xe63946, hair: 0x5a3825, scale: 0.7 }, 0xf2c14e, 0xf2c14e, 'Biciklis kisfiú', {}],
];
const GREET_R = ['Jó napot!', 'Szép napot!', 'Csókolom!', 'Sziasztok!'];
function buildRiders() {
  const D = L.DIKE, B = L.BOUNDS;
  RIDERS.forEach(([o, frame, helm, name, opts], i) => {
    const rig = makePerson({ dress: false, ...o }), a = new Actor(rig, name), s = o.scale || 1;
    npcHelmet(rig, helm, s);
    const bike = makeBicycle(frame, s < 0.8 ? 0.78 : 1, opts); rig.root.add(bike);
    a.seatH = bike.userData.saddleY; a.sit = a.sitTarget = 1; a.seatBase = D.h;
    const dir = i % 2 ? -1 : 1, lane = dir > 0 ? D.path1 - 0.8 : D.path0 + 0.8;   // (keep right: eastbound on the south side)
    const r = { a, bike, dir, lane, z: lane, x: R(B.x0 + 10, B.x1 - 10), sp: 0, top: s < 0.8 ? 3.2 : name === 'Országúti bringás' ? 7 : R(4, 5.2), wait: 0, rang: 0, greeted: false, side: 0 };
    a.place(r.x, r.z, dir > 0 ? Math.PI / 2 : -Math.PI / 2); scene.add(rig.root);
    LIFE.riders.push(r);
  });
}
function riderTick(r, dt) {
  const a = r.a, D = L.DIKE, B = L.BOUNDS;
  // who is in the way: the family, the hikers on the dike – ahead of him, near his line
  let block = null, bd = 1e9;
  for (const o of [G.petike, G.petya, G.angi, ...LIFE.hikers.map((h) => h.a)]) {
    if (r.racing && o === G.petike) continue;   // (racing: he is the rival, not in the way)
    const ahead = (o.pos.x - r.x) * r.dir, side = o.pos.z - r.z;
    if (ahead > 0.3 && ahead < 7 && Math.abs(side) < 1.1 && Math.abs(o.pos.z - (D.z0 + D.z1) / 2) < 3) { if (ahead < bd) { bd = ahead; block = o; } }
  }
  let want = r.top;
  if (block) {
    if (!r.rang && bd < 6) { r.rang = 4; soundAt(r.x, r.z, () => sBell(), 1); if (block === G.petike || Math.random() < 0.5) say(a, pick(['Csiling-csiling! Bocsánat!', 'Vigyázat, jövök!', 'Jobbra tarts!']), 1.6); }
    // round them: on the side with more room (the path's edges, or the grass verge on the river side)
    if (!r.side) { const up = block.pos.z - (D.z0 + 0.3), down = (D.z1 - 0.2) - block.pos.z; r.side = up > down ? -1 : 1; }
    want = bd < 2.2 ? 0.6 : r.top * 0.45;
  } else if (r.side && Math.abs(r.z - r.lane) < 0.1) r.side = 0;
  r.rang = Math.max(0, r.rang - dt);
  const tz = r.side && block ? clamp(block.pos.z + r.side * 1.35, D.z0 + 0.35, D.z1 - 0.25) : r.lane;
  r.z = damp(r.z, tz, 1.6, dt);
  r.sp = damp(r.sp, want, want < r.sp ? 3 : r.acc || 0.8, dt);   // (r.acc: racing Petyus – race4.js)
  const d = r.sp * r.dir * dt; r.x += d; spinBike(r.bike, Math.abs(d));
  // past the map's edge, in the fog: back from the other end (another day, another rider)
  if (r.x > B.x1 + 8) r.x = B.x0 - 6; else if (r.x < B.x0 - 8) r.x = B.x1 + 6;
  a.pos.x = r.x; a.pos.z = r.z;
  a.heading = dampAngle(a.heading, Math.atan2(r.dir * Math.max(0.5, r.sp), (tz - r.z) * 1.6), 6, dt);
  // greet the family as they pass
  const dk = Math.hypot(G.petike.pos.x - r.x, G.petike.pos.z - r.z);
  if (dk < 4 && !r.greeted && !block) { r.greeted = true; if (Math.random() < 0.6) say(a, pick(GREET_R), 1.4); }
  if (dk > 12) r.greeted = false;
  poseRider(a, r.sp, dt);
}
// sitting on the saddle, the hands on the bar, the legs pedalling (the crank's angle)
function poseRider(a, sp, dt) {
  a.animate(dt, false, 0);
  const rg = a.rig, s = rg.S.scale.y || 1, bike = a.rig.root.children.find((c) => c.userData && c.userData.crankArm);
  rg.inner.rotation.x = 0.18;   // (leaning over the bar)
  rg.inner.position.z = -0.16 * s;   // (back over the saddle)
  a.sync();
  if (bike) onTheBike(a, bike);   // the hands on the grips, the feet on the pedals (ik.js)
}
// the hands on the bar's grips, the feet on the pedals – the limbs reach them (ik.js); after the pose is set and synced
const _t = new THREE.Vector3(), _f = new THREE.Vector3();
export function onTheBike(a, bike) {
  const r = a.rig, u = bike.userData; if (!u.pedals) return;
  r.root.updateMatrixWorld(true);
  const st = a.ik || (a.ik = { leg: [null, null], arm: [null, null] });
  bike.getWorldDirection(_f);   // (its forward)
  for (let i = 0; i < 2; i++) {
    u.pedals[i].getWorldPosition(_t); _t.y += r.handBones ? 0.07 : 0.05; _t.addScaledVector(_f, -0.02);
    st.leg[i] = reachLeg(r, i, _t, st.leg[i]);
    u.grips[i].getWorldPosition(_t); _t.y += 0.03; _t.addScaledVector(_f, -0.05);
    st.arm[i] = reachArm(r, i, _t, st.arm[i]);
  }
  if (r.apply) r.apply();
}

// ---------------------------------------------------------------- hikers on the forest trail (there and back)
const HIKERS = [
  [[{ shirt: 0x3a6a9a, pants: 0x4a4f57, shoe: 0x5a3a22, hair: 0xb0b0b0, glasses: true, hat: true, hatColor: 0x3d5a3d }, 'Túrázó bácsi'], [{ shirt: 0xb5544a, pants: 0x4a4f57, shoe: 0x3a2a1a, hair: 0xd8d8d8, longHair: true, scale: 0.92 }, 'Túrázó néni']],
  [[{ shirt: 0x26272b, pants: 0x3a5a3a, shoe: 0x222222, hair: 0x1a1a1a, hat: true, hatColor: 0xe07a2a }, 'Túrázó srác'], [{ shirt: 0x2a9d8f, pants: 0x2b2f38, shoe: 0x3a2a1a, hair: 0xd8b45c, longHair: true, scale: 0.94 }, 'Túrázó lány']],
];
function trailPts(dir) { const P = L.TRAIL.map(([x, z]) => [x, z]); return dir > 0 ? P : P.reverse(); }
function buildHikers() {
  HIKERS.forEach((grp, g) => {
    grp.forEach(([o, name], i) => {
      const rig = makePerson({ dress: false, ...o }), a = new Actor(rig, name); a.stride = 4.4;
      const pack = partMesh((b) => { b.bx(0, 0, 0, 0.3, 0.42, 0.18, [0x2f4f7a, 0x7a2f2f, 0x3f6f3f, 0xc07a2a][(g * 2 + i) % 4], 0, 0.03); }); pack.position.set(0, 0.95, -0.22); rig.S.add(pack);
      scene.add(rig.root);
      LIFE.hikers.push({ a, g, i, dir: g ? -1 : 1, k: 0, greeted: false, wait: 0 });
    });
  });
  // start them along the trail: group 0 from the west, group 1 from the east, the second one a step behind
  for (const h of LIFE.hikers) {
    const P = trailPts(h.dir), k = h.g ? 3 : 2; const [x, z] = P[k];
    h.a.place(x - h.i * 0.9 * h.dir, z + h.i * 0.5, 0); h.k = k; h.a.walkTo(P.slice(k + 1), 1.05 - h.g * 0.1);
  }
}
function hikerTick(h, dt) {
  const a = h.a, dk = Math.hypot(G.petike.pos.x - a.pos.x, G.petike.pos.z - a.pos.z);
  if (!a.path) { h.dir = -h.dir; h.wait = R(2, 6); a.walkTo(trailPts(h.dir).slice(1), a.speed); }   // (at the end: rest, then back)
  if (h.wait > 0) { h.wait -= dt; const keep = a.path; a.path = null; a.update(dt); a.path = keep; return; }
  // Petyus right in front: they stop and wait
  if (a.path && dk < 1.1) { const t = a.path[0], ahead = (G.petike.pos.x - a.pos.x) * (t.x - a.pos.x) + (G.petike.pos.z - a.pos.z) * (t.z - a.pos.z); if (ahead > 0) { const keep = a.path; a.path = null; a.update(dt); a.path = keep; return; } }
  if (dk < 3.5 && !h.greeted && h.i === 0) { h.greeted = true; say(a, pick(['Jó napot! Merre, merre?', 'Szép napot! Vigyázzatok, csúszik!', 'Szia, kisfiam!']), 2); }
  if (dk > 14) h.greeted = false;
  a.update(dt);
}

// ---------------------------------------------------------------- anglers: on the piers' ends, one on the bank
function buildAnglers() {
  const lv = L.RIVER.level, spots = [
    { x: (L.PIERS[0][0] + L.PIERS[0][1]) / 2, z: L.PIERS[0][2] + 0.8, y: -0.25, name: 'Horgász bácsi', o: { shirt: 0x4a5a3a, pants: 0x3a3f4a, shoe: 0x2a2a2a, hair: 0x9a9a9a, hat: true, hatColor: 0x5a6a3a } },
    { x: (L.PIERS[1][0] + L.PIERS[1][1]) / 2, z: L.PIERS[1][2] + 0.8, y: -0.25, name: 'Horgász', o: { shirt: 0x8a3a2a, pants: 0x2b2f38, shoe: 0x2a2a2a, hair: 0x3a2a1a, hat: true, hatColor: 0x2b2b2b } },
    { x: L.BANK_ANGLER[0], z: L.RIVER.bankZ - L.BANK_ANGLER[1], y: null, name: 'Horgász néni', o: { shirt: 0x3a6a8a, pants: 0x3c4a5e, shoe: 0x5a3a22, hair: 0xb0b0b0, longHair: true, scale: 0.92 } },
  ];
  for (const s of spots) {
    const rig = makePerson({ dress: false, ...s.o }), a = new Actor(rig, s.name), base = s.y ?? heightAt(BIKE.T, s.x, s.z);
    a.seatH = 0.42; a.sit = a.sitTarget = 1; a.seatBase = base; a.place(s.x, s.z, Math.PI);   // (facing north: the river)
    scene.add(rig.root);
    // the stool, the bucket, the rod (from his hands out over the water), the line, the float
    scene.add(partMesh((b) => { b.bx(s.x, base, s.z + 0.05, 0.34, 0.4, 0.3, 0x5a6a4a, 0, 0.02); b.bx(s.x + 0.55, base, s.z + 0.2, 0.26, 0.28, 0.26, 0x3a6aa0, 0, 0.02); }));
    addCircleCol(s.x, s.z, 0.38, 1.2);
    const tip = new THREE.Vector3(s.x + 0.3, lv + 2.2, s.z - 3.4), hand = new THREE.Vector3(s.x + 0.12, base + 0.95, s.z - 0.35);
    const rod = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 1), mat(0x3a2a1a)); rod.position.copy(hand).lerp(tip, 0.5); rod.lookAt(tip); rod.scale.z = hand.distanceTo(tip); scene.add(rod);
    const float = partMesh((b) => { b.bx(0, 0, 0, 0.07, 0.06, 0.07, 0xf2f2f2, 0, 0); b.bx(0, 0.06, 0, 0.06, 0.06, 0.06, 0xe63946, 0, 0); });
    const fz = s.z - 4.6; float.position.set(tip.x, lv - 0.03, fz); scene.add(float);
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.008, 1, 0.008), mat(0xe8e8e8)); scene.add(line);
    const fish = fishModel(pick(['carp', 'bream', 'pike']), 0.3); fish.visible = false; scene.add(fish);
    LIFE.anglers.push({ a, s, tip, rod, float, line, fish, fz, base, t: R(25, 60), st: 'wait', u: 0, hush: 0, said: 0 });
  }
}
function anglerTick(h, dt) {
  if (h.deliver || h.scare) return;   // (taking his catch to the kiosk: fryer4.js moves him; scared into the river: anglers4.js)
  const lv = L.RIVER.level, P = G.petike.pos, dk = Math.hypot(P.x - h.s.x, P.z - h.s.z);
  h.t -= dt; h.hush = Math.max(0, h.hush - dt);
  let fy = lv - 0.03 + Math.sin(G.clockT * 1.7 + h.fz) * 0.015;
  if (h.st === 'wait' && h.t <= 0) { h.st = 'bite'; h.t = 2.2; }
  if (h.st === 'bite') { fy -= (Math.sin(G.clockT * 14) > 0.2 ? 0.09 : 0.02); if (h.t <= 0) { h.st = 'pull'; h.u = 0; soundAt(h.s.x, h.fz, () => sfx.plop(), 0.9); say(h.a, pick(['Megvan!', 'Na, gyere csak, gyere!', 'Ez egy szép keszeg!', 'Csak egy kis törpeharcsa…']), 1.8); } }
  if (h.st === 'pull') {   // the fish flies in a short arc to his bucket
    h.u += dt / 1.1; h.fish.visible = true;
    const u = Math.min(1, h.u), x = h.tip.x + (h.s.x + 0.55 - h.tip.x) * u, z = h.fz + (h.s.z + 0.2 - h.fz) * u, y = lv + (h.base + 0.3 - lv) * u + Math.sin(u * Math.PI) * 1.6;
    h.fish.position.set(x, y, z); h.fish.rotation.x += dt * 14; fy = y;
    if (u >= 1) { h.fish.visible = false; h.st = 'wait'; h.t = R(35, 80); h.catchN = (h.catchN || 0) + 1; if (h.catchN >= 2 && requestDelivery(h)) h.catchN = 0;   // (every second fish goes to the kiosk's tub)
      if (dk < 9 && Math.random() < 0.7) setTimeout(() => say(G.petike, pick(['Hű, egy hal!', 'Kifogta! Láttad, apa?']), 1.8), 600); }
  }
  h.float.position.y = fy;
  // the line: from the rod's tip to the float
  const fp = h.float.position, mid = h.tip.clone().add(fp).multiplyScalar(0.5); h.line.position.copy(mid); h.line.scale.y = h.tip.distanceTo(fp); h.line.lookAt(fp); h.line.rotateX(Math.PI / 2);
  // running about next to him: hush
  if (dk < 4 && kidSpeed > 3 && !h.hush) { h.hush = 12; say(h.a, pick(['Psszt! Elriasztod a halakat!', 'Csak csendben, fiam, a halak hallják!']), 2); }
  if (dk < 3 && !h.said) { h.said = 1; setTimeout(() => say(h.a, pick(['Ma még csak egy kapásom volt…', 'A köd jó, ilyenkor harap a süllő.']), 2.2), 300); }
  if (dk > 10) h.said = 0;
  h.a.animate(dt, false, 0);
  h.a.rig.sh[0].rotation.x = h.a.rig.sh[1].rotation.x = h.st === 'pull' ? -1.9 : -1.05;   // (holding the rod; pulling: up)
  h.a.sync();
}

// ---------------------------------------------------------------- at the kiosk's log tables: a couple having fried fish
function buildEaters() {
  const S = BIKE.seats; if (!S || S.length < 6) return;
  const who = [[{ shirt: 0xc8553a, pants: 0x2b2f38, shoe: 0x222222, hair: 0x5a3825 }, 'Vendég', S[4]], [{ shirt: 0x5a7a9a, pants: 0x3c3c48, shoe: 0x3a2a1a, hair: 0x2b1d14, longHair: true, scale: 0.93 }, 'Vendég', S[6]], [{ shirt: 0x8a6a4a, pants: 0x5a5a4a, shoe: 0x3a2a1a, hair: 0xe8e8e8, glasses: true }, 'Nyugdíjas bácsi', S[9]]];
  for (const [o, name, seat] of who) {
    if (!seat) continue;
    const rig = makePerson({ dress: false, ...o }), a = new Actor(rig, name);
    a.seatH = 0.45; a.sit = a.sitTarget = 1; a.seatBase = seat.base; a.place(seat.x, seat.z, seat.h); scene.add(rig.root);
    // a paper tray with fried fish, a cup of tea in front of each
    const dz = Math.cos(seat.h) * 0.42, dx = Math.sin(seat.h) * 0.42;
    scene.add(partMesh((b) => { b.bx(seat.x + dx, seat.base + 0.8, seat.z + dz, 0.26, 0.03, 0.18, 0xf2ead8, 0, 0); b.bx(seat.x + dx - 0.04, seat.base + 0.83, seat.z + dz, 0.16, 0.04, 0.07, 0xd9a45a, 0, 0.02); b.bx(seat.x + dx + 0.18, seat.base + 0.8, seat.z + dz, 0.07, 0.1, 0.07, 0xf2f2f2, 0, 0); }));
    LIFE.eaters.push({ a, t: R(0, 3), said: 0 });
  }
}
function eaterTick(e, dt) {
  const a = e.a; e.t += dt;
  a.animate(dt, false, 0);
  const bite = (Math.sin(e.t * 1.3) + 1) / 2;   // (a bite now and then: the right hand up to the mouth)
  a.rig.sh[0].rotation.x = -0.6 - bite * 1.4; a.rig.sh[1].rotation.x = -0.55;
  a.sync();
  const dk = Math.hypot(G.petike.pos.x - a.pos.x, G.petike.pos.z - a.pos.z);
  if (dk < 2.5 && !e.said) { e.said = 1; say(a, pick(['Finom ez a hekk!', 'Kérsz egy falatot? …Na jó, inkább nem.', 'Ilyen ködben a forró tea a legjobb.']), 2.2); }
  if (dk > 8) e.said = 0;
}

// ---------------------------------------------------------------- build, tick
export function buildLife4() {
  for (const k of Object.keys(LIFE)) LIFE[k].length = 0;
  buildRiders(); buildHikers(); buildAnglers(); buildEaters();
  if (window.__game && window.__game.ep4) window.__game.ep4.LIFE = LIFE;
}
let cullT = 0, kidSpeed = 0;
export function updateLife4(dt, kidSp = 0) {
  kidSpeed = kidSp;
  for (const r of LIFE.riders) riderTick(r, dt);
  for (const h of LIFE.hikers) hikerTick(h, dt);
  for (const h of LIFE.anglers) anglerTick(h, dt);
  for (const e of LIFE.eaters) eaterTick(e, dt);
  // the far ones are not drawn (in the first-person view: farther)
  if ((cullT -= dt) <= 0) {
    cullT = 0.3; const far = (G.fps ? 70 : 34) * Math.max(1, G.zoom || 1), c = G.fps ? G.petike.pos : camTarget;
    for (const o of [...LIFE.riders, ...LIFE.hikers, ...LIFE.anglers, ...LIFE.eaters]) o.a.rig.root.visible = Math.abs(o.a.pos.x - c.x) < far && Math.abs(o.a.pos.z - c.z) < far;
  }
}
// who stands in Petyus's way (he is pushed out of them – ep4.js)
export const lifeBodies = () => [...LIFE.hikers.map((h) => h.a), ...LIFE.riders.map((r) => r.a)];
