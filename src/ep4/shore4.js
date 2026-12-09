// Petyus kalandjai – 4. rész: emberek a Duna-parton. A part mentén (a víz és az erdő közti sávban) sétálók járnak fel-alá – egy
// néni a kutyájával is –, egy pár plédon ül és a vizet nézi, a nagypapa az unokájával kavicsot dob a vízbe (csobbanás, gyűrűk),
// egy néni a telefonjával fotózza a Dunát. Köszönnek, ha Petyus elhalad mellettük.
import * as THREE from 'three';
import { Actor, makeDog } from '../actors.js';
import { makePerson } from '../rigs.js';
import { G } from '../state.js';
import { camTarget, scene } from '../scene.js';
import { say } from '../ui.js';
import { V3, dampAngle, pick } from '../util.js';
import { partMesh } from '../world.js';
import { sBark, soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { spawnFx } from '../actors.js';
import { heightAt } from '../ep3/terrain.js';
import { ripple } from './river4.js';
import { BIKE } from './world4.js';
import * as L from './layout.js';

export const SHORE = { walkers: [], still: [], dog: null, stones: [] };
let seed = 777; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), R = (a, b) => a + rnd() * (b - a);
const WALK_Z = L.RIVER.bankZ + 1.15, X0 = -94, X1 = 62;   // (the open strip between the water and the trees)

function person(o, name) { const a = new Actor(makePerson({ dress: false, ...o }), name); scene.add(a.rig.root); return a; }

export function buildShore4() {
  SHORE.walkers.length = SHORE.still.length = SHORE.stones.length = 0;
  // the walkers: singles and pairs, there and back along the water
  const W = [
    [{ shirt: 0x7a3a5a, pants: 0x2b2f38, hair: 0xd0d0d0, longHair: true, scale: 0.92 }, 'Sétáló néni', -70, true],   // (with her dog)
    [{ shirt: 0x3a5a7a, pants: 0x3a3a40, hair: 0x5a3825, hat: true, hatColor: 0x2b2b2b }, 'Sétáló bácsi', -20],
    [{ shirt: 0xc8a040, pants: 0x2b2f38, hair: 0x2b1d14 }, 'Fiatalember', 20],
    [{ shirt: 0x9a4a3a, pants: 0x3c3c48, hair: 0xd8b45c, longHair: true, scale: 0.93 }, 'Fiatal nő', 21.2],
    [{ shirt: 0x4a6a4a, pants: 0x4a4a3a, hair: 0xa0a0a0, glasses: true }, 'Nyugdíjas', 45],
  ];
  for (const [o, name, x, dog] of W) {
    const a = person(o, name), dir = rnd() < 0.5 ? 1 : -1; a.place(x, WALK_Z + R(-0.3, 0.3), dir > 0 ? Math.PI / 2 : -Math.PI / 2); a.speed = R(0.9, 1.25);
    SHORE.walkers.push({ a, dir, wait: R(0, 4), greeted: false });
    if (dog) { const d = makeDog(0x8a5a2a, 0xf2e6d0, 0.8); scene.add(d.root); SHORE.dog = { m: d, owner: a, x: x - 1, z: WALK_Z + 0.6, h: 0, ph: 0, sniff: 0, barkT: R(8, 20) }; }
  }
  // the couple on a blanket, looking at the river
  const bx = -38, bz = L.RIVER.bankZ + 1.6, by = heightAt(BIKE.T, bx, bz);
  scene.add(partMesh((b) => { b.bx(bx, by, bz, 1.6, 0.02, 1.2, 0xb03a3a, 0, 0); for (let k = 0; k < 4; k++) b.bx(bx - 0.6 + k * 0.4, by + 0.02, bz, 0.06, 0.005, 1.2, 0xf2e6d0, 0, 0); b.bx(bx + 0.55, by, bz + 0.4, 0.3, 0.25, 0.2, 0x6a4a2a, 0, 0.02); b.bx(bx + 0.45, by + 0.02, bz - 0.2, 0.08, 0.2, 0.08, 0xd8d8d0, 0, 0); }));   // (a basket, a thermos)
  for (const [o, name, dx] of [[{ shirt: 0x2e86c1, pants: 0x2b2f38, hair: 0x2b1d14 }, 'Kiránduló', -0.35], [{ shirt: 0xe0a030, pants: 0x3c3c48, hair: 0x5a3825, longHair: true, scale: 0.93 }, 'Kiránduló', 0.3]]) {
    const a = person(o, name); a.seatH = 0.04; a.sit = a.sitTarget = 1; a.seatBase = by + 0.02; a.place(bx + dx, bz + 0.1, Math.PI);
    SHORE.still.push({ a, kind: 'sit', t: R(5, 15) });
  }
  // grandpa and his grandson throwing pebbles into the water
  const gx = -4, gz = L.RIVER.bankZ + 0.5;
  const gp = person({ shirt: 0x5a4a3a, pants: 0x3a3a3a, hair: 0xe0e0e0, hat: true, hatColor: 0x4a3a2a }, 'Nagypapa'); gp.place(gx, gz + 0.4, Math.PI);
  const gk = person({ shirt: 0xe04a3a, pants: 0x2b3f6a, hair: 0xd8b45c, scale: 0.62 }, 'Kisfiú'); gk.place(gx + 0.9, gz, Math.PI);
  SHORE.still.push({ a: gp, kind: 'throw', t: R(2, 5), arm: 0 }, { a: gk, kind: 'throw', t: R(1, 3), arm: 0, kid: true });
  // a woman taking photos of the river with her phone
  const ph = person({ shirt: 0x6a8a5a, pants: 0x2b2f38, hair: 0x3a2a1a, longHair: true, scale: 0.94 }, 'Fotózó néni'); ph.place(40, L.RIVER.bankZ + 0.8, Math.PI + 0.3);
  const phone = partMesh((b) => b.bx(0, 0, 0, 0.08, 0.13, 0.015, 0x1a1a1a, 0, 0)); scene.add(phone);
  SHORE.still.push({ a: ph, kind: 'photo', t: R(3, 8), phone });
}

const near = (a, r) => Math.hypot(G.petike.pos.x - a.pos.x, G.petike.pos.z - a.pos.z) < r;
const _v = new V3();
export function updateShore4(dt) {
  for (const w of SHORE.walkers) {
    const a = w.a;
    if (!a.path) { if (w.wait > 0) { w.wait -= dt; a.update(dt); continue; } w.dir = a.pos.x > X1 - 2 ? -1 : a.pos.x < X0 + 2 ? 1 : w.dir; a.walkTo([[Math.max(X0, Math.min(X1, a.pos.x + w.dir * R(8, 20))), WALK_Z + R(-0.4, 0.4)]], a.speed); if (rnd() < 0.35) w.wait = R(2, 6); }
    if (near(a, 1.2)) { const keep = a.path; a.path = null; a.update(dt); a.path = keep; }   // (Petyus in the way: they wait)
    else a.update(dt);
    if (near(a, 3.5) && !w.greeted) { w.greeted = true; say(a, pick(['Szia!', 'Jó napot!', 'Szép idő ez a sétához, ugye?', 'Vigyázz, közel a víz!']), 1.8); }
    if (!near(a, 12)) w.greeted = false;
  }
  // the dog: trotting round its owner, sniffing, now and then a bark
  const D = SHORE.dog;
  if (D) {
    const o = D.owner, tx = o.pos.x - Math.sin(o.heading) * 1.1 + Math.sin(G.clockT * 0.7) * 0.8, tz = o.pos.z - Math.cos(o.heading) * 1.1 + 0.5;
    const dx = tx - D.x, dz = tz - D.z, d = Math.hypot(dx, dz), mv = d > 0.3;
    if (mv) { const sp = Math.min(d * 1.8, 3); D.x += dx / d * sp * dt; D.z += dz / d * sp * dt; D.h = dampAngle(D.h, Math.atan2(dx, dz), 6, dt); D.ph += dt * sp * 6; }
    D.m.legs.forEach((l, i) => { l.rotation.x = mv ? Math.sin(D.ph + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.5 : 0; });
    D.m.tail.rotation.z = Math.sin(G.clockT * 9) * 0.4;
    D.m.root.position.set(D.x, heightAt(BIKE.T, D.x, D.z), D.z); D.m.root.rotation.y = D.h;
    if ((D.barkT -= dt) < 0) { D.barkT = near(o, 6) ? 4 : 14 + rnd() * 14; if (Math.hypot(D.x - camTarget.x, D.z - camTarget.z) < 30) { soundAt(D.x, D.z, sBark, 1); say({ headWorld: (v) => v.set(D.x, heightAt(BIKE.T, D.x, D.z) + 0.8, D.z) }, pick(['Vaú!', 'Vau-vau!']), 1.1, ''); } }
  }
  for (const s of SHORE.still) {
    const a = s.a; s.t -= dt;
    a.animate(dt, false, 0);
    if (s.kind === 'sit') { a.rig.inner.rotation.x = -0.1; if (s.t < 0) { s.t = R(10, 25); if (near(a, 6)) say(a, pick(['Szia! Hideg a víz, ne menj közel!', 'Nézd, ott megy a hajó!']), 2); } }
    else if (s.kind === 'photo') {   // the phone up before her eyes; now and then a click
      const r = a.rig; r.sh[0].rotation.x = r.sh[1].rotation.x = -1.5; r.sh[0].rotation.z = 0.35; r.sh[1].rotation.z = -0.35;
      a.sync(); a.rig.root.updateMatrixWorld(true);
      _v.set(0, 1.42 * 0.94, 0.42).applyMatrix4(a.rig.root.matrixWorld); s.phone.position.copy(_v); s.phone.rotation.y = a.heading;
      if (s.t < 0) { s.t = R(3, 8); a.heading = Math.PI + R(-0.5, 0.5); if (Math.hypot(a.pos.x - camTarget.x, a.pos.z - camTarget.z) < 25) soundAt(a.pos.x, a.pos.z, () => sfx.shutter(), 0.5); }
      continue;
    } else if (s.kind === 'throw') {   // a swing of the arm, a pebble in an arc, a plop and rings on the water
      const r = a.rig;
      if (s.t < 0 && s.arm <= 0) { s.arm = 0.7; s.t = s.kid ? R(2, 4) : R(4, 8); }
      if (s.arm > 0) {
        s.arm -= dt; const k = 1 - s.arm / 0.7;
        r.sh[0].rotation.x = k < 0.5 ? k * 2 * 1.4 : 1.4 - (k - 0.5) * 2 * 3.4;   // (back, then over and forward)
        if (s.arm <= 0) { a.sync(); const p = new V3(); a.rig.root.updateMatrixWorld(true); p.set(-0.25, 1.3 * (s.kid ? 0.62 : 1), 0.3).applyMatrix4(a.rig.root.matrixWorld); SHORE.stones.push({ p, v: new V3(Math.sin(a.heading) * (s.kid ? 3.5 : 5.5) + R(-0.6, 0.6), 3.2, Math.cos(a.heading) * (s.kid ? 3.5 : 5.5)), m: stone() }); }
      }
      if (s.kid && s.cheer > 0) { s.cheer -= dt; r.sh[0].rotation.x = r.sh[1].rotation.x = -2.6; a.rig.inner.position.y = Math.abs(Math.sin(s.cheer * 9)) * 0.06; }
    }
    a.sync();
  }
  // the pebbles in flight
  for (let i = SHORE.stones.length - 1; i >= 0; i--) {
    const s = SHORE.stones[i]; s.v.y -= 9.8 * dt; s.p.addScaledVector(s.v, dt); s.m.position.copy(s.p);
    if (s.p.y < L.RIVER.level) {
      scene.remove(s.m); SHORE.stones.splice(i, 1); ripple(s.p.x, s.p.z, 0.7);
      for (let k = 0; k < 5; k++) spawnFx(new V3(s.p.x, L.RIVER.level + 0.05, s.p.z), new V3(R(-0.6, 0.6), R(1, 2), R(-0.6, 0.6)), 0xd8ebf2, 0.03, 0.5, 9);
      if (Math.hypot(s.p.x - camTarget.x, s.p.z - camTarget.z) < 25) soundAt(s.p.x, s.p.z, () => sfx.plop(), 0.6);
      const kid = SHORE.still.find((q) => q.kid); if (kid && rnd() < 0.4) { kid.cheer = 1; say(kid.a, pick(['Csobb!', 'Nagyot csobbant!', 'Most én!', 'Nézd, papa!']), 1.2); }
    }
  }
}
const stoneGeo = new THREE.BoxGeometry(0.05, 0.035, 0.05), stoneMat = new THREE.MeshLambertMaterial({ color: 0x8a8580 });
function stone() { const m = new THREE.Mesh(stoneGeo, stoneMat); scene.add(m); return m; }
export const shoreBodies = () => SHORE.walkers.map((w) => w.a);
