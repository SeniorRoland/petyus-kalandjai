// Petyus kalandjai – 5. rész: élet a szánkódombon.
// Gyerekek szánkóznak mindkét pályán: a pálya mellett, a szánkót maguk után húzva felsétálnak, fent beállnak a pályára, ráülnek,
// és ha szabad előttük az út, lecsúsznak (a lejtő szerint gyorsulnak, a buckán elrugaszkodnak, lent kifutnak, megállnak), aztán
// újra fel. Ha Petyus a pályán áll, kikerülik, kiabálnak. A felnőttek a büfé körül pihennek: a padokon, a tábortűz körüli
// rönkpadokon ülnek bögrével, kürtőskaláccsal; a tűzkosaraknál a kezüket melengetik; az állóasztaloknál beszélgetnek; néhányan
// időnként a pulthoz mennek egy újabb forralt borért (stall5.js: requestServe).
import * as THREE from 'three';
import { Actor } from '../actors.js';
import { makePerson } from '../rigs.js';
import { G } from '../state.js';
import { camTarget, scene } from '../scene.js';
import { say } from '../ui.js';
import { collide, partMesh } from '../world.js';
import { clamp, damp, dampAngle, lerp, pick } from '../util.js';
import { soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { MAT, heightAt, matAt } from '../ep3/terrain.js';
import * as L from './layout.js';
import { HILL, makeSled } from './world5.js';
import { hillH } from './terrain5.js';
import { counterSpot, requestServe, stallBodies } from './stall5.js';
import { nearestFire } from './fire5.js';

const R = (a, b) => a + Math.random() * (b - a);
export const LIFE5 = { kids: [], adults: [], extra: [] };   // (extra: Lili – ep5.js puts her in)
const TOP_Z = L.HILL.topZ + 0.5;

// ---------------------------------------------------------------- the children and their sleds
const COATS = [0x2f7fd6, 0xe0a82e, 0x3aa35a, 0xd94f70, 0x7c3f6e, 0xe0782a, 0x1f8a8a, 0xc0392b];
const KIDS = [{ run: 0, side: -1 }, { run: 0, side: 1 }, { run: 0, side: 1 }, { run: 1, side: -1 }, { run: 1, side: -1 }, { run: 1, side: -1 }];
const SLEDS = [0xd63a3a, 0x2f7fd6, 0xf2c14e, 0x3aa35a, 0xe0782a, 0x7c3f6e];
const KID_NAMES = ['Bence', 'Zsófi', 'Marci', 'Dóri', 'Ádám', 'Panni'];
function buildKids() {
  KIDS.forEach((o, i) => {
    const run = L.RUNS[o.run], girl = i % 2 === 1;
    const rig = makePerson({ scale: R(0.62, 0.74), dress: false, shirt: COATS[(i * 3) % COATS.length], pants: pick([0x2b2f38, 0x3c4a5e, 0x4a3a5a]), shoe: pick([0x222222, 0x6b4226, 0xe63946]), longHair: girl, hat: true, hatColor: COATS[(i * 5 + 2) % COATS.length] });
    const a = new Actor(rig, KID_NAMES[i]); a.stride = 7.5; a.swing = 0.8;
    const sled = makeSled(SLEDS[i]); scene.add(sled); scene.add(rig.root);
    const rope = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0x3a3a3a })); rope.frustumCulled = false; scene.add(rope);
    const lane = run.x + o.side * (run.w + 1.7);   // (outside the finish flags' poles)
    const k = { a, sled, rope, run, lane, st: 'up', t: 0, v: 0, y: 0, vy: 0, air: false, off: 0, runT: 0, said: 0, yell: 0, sy: 0 };
    // spread over the cycle: some on their way up, one ready at the top, one at the bottom
    const z0 = [8, -12, -28, 6, -20, -34][i];
    a.place(lane, z0, Math.PI); k.sy = heightAt(HILL.T, lane, z0); k.yaw = Math.PI; sled.position.set(lane, k.sy, z0 + ROPE + NOSE); a.walkTo([[lane, TOP_Z]], R(1.0, 1.25));
    LIFE5.kids.push(k);
  });
}
// the sled on its rope, tied at its nose (0.5 m ahead of its middle): only a taut rope pulls the nose towards the child's hand,
// and the sled trails after its nose like a towed trailer – so it turns round by itself as the child walks off, it never
// jumps or spins on the spot. The rope itself: a thin line from the nose to the hand (while it is held).
const ROPE = 1.0, NOSE = 0.5, V = new THREE.Vector3();
function sledFollow(k, dt) {
  const a = k.a, s = k.sled.position;
  let nx = s.x + Math.sin(k.yaw) * NOSE, nz = s.z + Math.cos(k.yaw) * NOSE;
  const dx = a.pos.x - nx, dz = a.pos.z - nz, d = Math.hypot(dx, dz);
  if (d > ROPE) {
    nx = a.pos.x - dx / d * ROPE; nz = a.pos.z - dz / d * ROPE;   // (the nose pulled along)
    const bx = nx - s.x, bz = nz - s.z, bl = Math.hypot(bx, bz) || 1;
    s.x = nx - bx / bl * NOSE; s.z = nz - bz / bl * NOSE; k.yaw = Math.atan2(bx, bz);   // (the tail follows the nose)
  }
  keepSledClear(k);
  s.y = damp(s.y, heightAt(HILL.T, s.x, s.z) + 0.01, 10, dt); k.sled.rotation.set(damp(k.sled.rotation.x, 0, 8, dt), k.yaw, 0);
  ropeTo(k, true);
}
// everyone who stands or walks about: Petyus, mum and dad, Lili (ep5.js: LIFE5.extra), the vendor, the other children, the grown-ups
function others(k) {
  const L5 = [G.petike, G.petya, G.angi, ...LIFE5.extra, ...stallBodies()];
  for (const o of LIFE5.kids) if (o !== k && o.st !== 'slide') L5.push(o.a);
  for (const p of LIFE5.adults) L5.push(p.a);
  return L5.filter(Boolean);
}
// a walking child: steps aside for whoever is ahead on his way (before reaching them), never walks into anyone, slides along
// the fixed things (poles, benches, trees: the colliders)
function walkAround(k, dt) {
  const a = k.a, hx = Math.sin(a.heading), hz = Math.cos(a.heading); let side = 0;
  for (const o of others(k)) {
    const dx = o.pos.x - a.pos.x, dz = o.pos.z - a.pos.z, d = Math.hypot(dx, dz);
    if (d > 2.4) continue;
    const ahead = dx * hx + dz * hz, lat = dx * hz - dz * hx;   // (lat > 0: on his left)
    if (ahead > 0 && Math.abs(lat) < 0.9) side += (lat >= 0 ? -1 : 1) * (1 - ahead / 2.4);
    if (d < 0.6 && d > 1e-4) { a.pos.x = o.pos.x - dx / d * 0.6; a.pos.z = o.pos.z - dz / d * 0.6; }
  }
  if (side) { const m = clamp(side, -1, 1) * 1.3 * dt; a.pos.x += hz * m; a.pos.z -= hx * m; }
  collide(a.pos, 0.25, 0, null);
}
// the towed sled is pushed off people and fixed things (it slides round them, it is never dragged through them)
function keepSledClear(k) {
  const s = k.sled.position;
  for (const p of [s, { x: s.x + Math.sin(k.yaw) * NOSE * 0.8, z: s.z + Math.cos(k.yaw) * NOSE * 0.8 }]) {   // (the middle and the front)
    for (const o of others(k)) {
      const dx = p.x - o.pos.x, dz = p.z - o.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.55 && d > 1e-4) { s.x += dx / d * (0.55 - d); s.z += dz / d * (0.55 - d); }
    }
  }
  const c = { x: s.x, z: s.z }; collide(c, 0.3, 0, null); s.x = c.x; s.z = c.z;
}
function ropeTo(k, on) {
  const r = k.rope; r.visible = on; if (!on) return;
  const s = k.sled.position, p = r.geometry.attributes.position;
  p.setXYZ(0, s.x + Math.sin(k.yaw) * (NOSE + 0.04), s.y + 0.19, s.z + Math.cos(k.yaw) * (NOSE + 0.04));
  k.a.rig.sh[0].updateWorldMatrix(true, false); k.a.rig.sh[0].localToWorld(V.set(0, -0.56, 0.04));
  p.setXYZ(1, V.x, V.y, V.z); p.needsUpdate = true; r.geometry.computeBoundingSphere();
}
// may this child start? nobody sliding just below on the same run, Petyus not right in front
function clearBelow(k) {
  for (const o of LIFE5.kids) if (o !== k && o.run === k.run && (o.st === 'slide' || o.st === 'stop' || o.st === 'getup') && o.a.pos.z > k.a.pos.z && o.a.pos.z - k.a.pos.z < 14 && Math.abs(o.a.pos.x - k.a.pos.x) < 1.6) return false;
  const P = G.petike.pos; return !(Math.abs(P.x - k.a.pos.x) < 1.2 && P.z > k.a.pos.z && P.z - k.a.pos.z < 6);
}
function kidTick(k, dt) {
  const a = k.a, T = HILL.T, P = G.petike.pos;
  k.t -= dt; k.yell = Math.max(0, k.yell - dt);
  if (k.st === 'up') {   // up beside the run, pulling the sled
    a.update(dt); walkAround(k, dt); a.rig.sh[0].rotation.x = 0.45; a.rig.sh[0].rotation.z = -0.1; a.sync();
    sledFollow(k, dt);
    if (!a.path) { k.off = clamp(R(-1.1, 1.1), -k.run.w + 0.6, k.run.w - 0.6); k.st = 'cross'; a.walkTo([[k.run.x + k.off, TOP_Z + 0.3]], 1.0); }
    return;
  }
  if (k.st === 'cross') {   // onto the run, the sled set down facing downhill, sit on it
    a.update(dt); walkAround(k, dt); a.sync(); sledFollow(k, dt);
    if (!a.path) { k.st = 'place'; k.pu = 0; a.targetHeading = 0; k.y = hillH(L, a.pos.x, a.pos.z); k.from = [k.sled.position.x, k.sled.position.y, k.sled.position.z, k.yaw]; ropeTo(k, false); }
    return;
  }
  if (k.st === 'place') {   // he turns downhill, lifts the sled round by its rim and sets it down under him (0.7 s), then sits
    k.pu += dt; const u = Math.min(1, k.pu / 0.7), e = u * u * (3 - 2 * u), [fx, fy, fz, fyaw] = k.from, sl = k.sled.position;
    a.heading = dampAngle(a.heading, 0, 8, dt);
    sl.set(lerp(fx, a.pos.x, e), lerp(fy, k.y, e) + Math.sin(u * Math.PI) * 0.45, lerp(fz, a.pos.z, e)); k.yaw = fyaw + Math.atan2(Math.sin(-fyaw), Math.cos(-fyaw)) * e; k.sled.rotation.set(0, k.yaw, 0);
    a.animate(dt, false, 0); a.rig.sh[0].rotation.x = a.rig.sh[1].rotation.x = -0.7 - Math.sin(u * Math.PI) * 0.5; a.rig.inner.rotation.x = Math.sin(u * Math.PI) * 0.3; a.sync();
    if (u >= 1) { k.yaw = 0; k.st = 'sit'; k.t = R(1.2, 2.6); a.seatH = 0.14; a.sitTarget = 1; }
    return;
  }
  if (k.st === 'sit') {   // sitting on the sled, waiting for a clear run
    a.heading = dampAngle(a.heading, 0, 6, dt); a.seatBase = k.y + 0.04;
    const sl = k.sled.position; sl.set(a.pos.x, k.y, a.pos.z); k.sled.rotation.set(0, 0, 0);
    a.animate(dt, false, 0); a.rig.sh[0].rotation.x = a.rig.sh[1].rotation.x = -0.8; a.sync();
    if (k.t <= 0 && a.sit > 0.95 && clearBelow(k)) {
      k.st = 'slide'; k.v = 0.6; k.vy = 0; k.air = false; k.runT = 0;
      if (Math.random() < 0.4 && Math.hypot(P.x - a.pos.x, P.z - a.pos.z) < 25) say(a, pick(['Juhúúú!', 'Indulááás!', 'Jöviiik!', 'Wiiii!']), 1.4);
    } else if (k.t <= -6 && !k.yell && Math.abs(P.x - a.pos.x) < 1.4 && P.z > a.pos.z && P.z - a.pos.z < 6) { k.yell = 8; say(a, pick(['Állj már arrébb!', 'Hé, a pályán állsz!', 'Menj már le a pályáról!']), 2); }
    return;
  }
  if (k.st === 'slide' || k.st === 'sit' || k.st === 'stop' || k.st === 'getup') ropeTo(k, false);
  if (k.st === 'slide') {
    const x = a.pos.x, z = a.pos.z, g0 = hillH(L, x, z), s = (g0 - hillH(L, x, z + 0.3)) / 0.3;   // (the slope downhill)
    const onRun = matAt(T, x, z) === MAT.TRACKS, mu = onRun ? 0.05 : 0.2, flat = z > L.HILL.footZ;
    if (!k.air) k.v = Math.max(0, k.v + (9.8 * s / Math.hypot(1, s) - mu * 9.8 * (flat ? 2.2 : 1) - 0.012 * k.v * k.v) * dt);
    if (!k.air && z < L.HILL.topZ + 8 && k.v < 3) k.v += 2.4 * dt;   // (the flat top: pushing off with the hands)
    k.v = Math.min(k.v, k.run.name === 'meredek' ? 9.5 : 7);
    // steering: back to the line, round Petyus if he stands in the way
    let tx = k.run.x + k.off;
    const dzP = P.z - z, dxP = P.x - x;
    if (dzP > 0 && dzP < 5 && Math.abs(dxP) < 1.1) { tx = x - Math.sign(dxP || 1) * 1.4; if (!k.yell) { k.yell = 6; say(a, pick(['VIGYÁÁÁZZ!!', 'Állj félre!!', 'Nem tudok megállni!!']), 1.6); } }
    const nx = x + clamp(tx - x, -1, 1) * Math.min(1.5, k.v * 0.25) * dt, nz = z + k.v * dt;
    a.pos.x = nx; a.pos.z = nz;
    if (Math.hypot(P.x - nx, P.z - nz) < 0.6 && k.v > 1) { const d = Math.hypot(dxP, dzP) || 1; P.x = nx + dxP / d * 0.65; P.z = nz + dzP / d * 0.65; k.v *= 0.6; soundAt(nx, nz, () => sfx.thud(0.6), 0.8); }   // (pushed aside)
    // the height: on the snow – or flying, off the bump
    const g1 = hillH(L, nx, nz);
    if (!k.air) {
      const vyG = (g1 - g0) / Math.max(dt, 1e-3);
      if (k.v > 3 && g1 < k.y + k.vy * dt - 4.9 * dt * dt - 0.002) k.air = true;   // (the ground falls away faster than he would: airborne – over the bump's crest)
      else { k.vy = vyG; k.y = g1; }
    }
    if (k.air) { k.vy -= 9.8 * dt; k.y += k.vy * dt; if (k.y <= g1) { k.y = g1; k.air = false; k.vy = 0; soundAt(nx, nz, () => sfx.snowThump(0.7), 0.9); if (Math.random() < 0.5) say(a, pick(['Hopp!', 'Juhú!', 'Ugrattam!']), 1.2); } }
    const pitch = k.air ? -k.vy * 0.04 : Math.atan(s) * 0.9;
    k.sled.position.set(nx, k.y, nz); k.sled.rotation.set(pitch, 0, 0); k.yaw = 0;
    a.seatBase = k.y + 0.04; a.heading = 0;
    a.animate(dt, false, 0); a.rig.sh[0].rotation.x = a.rig.sh[1].rotation.x = -0.9; a.sync();
    a.rig.root.rotation.x = pitch; a.rig.root.position.y = k.y + 0.04;
    if ((k.runT -= dt) <= 0 && k.v > 2) { k.runT = 0.42; soundAt(nx, nz, () => sfx.sledRun(Math.min(1.5, k.v / 6)), 0.7); }
    if ((nz > L.HILL.footZ + 2 && k.v < 0.25) || nz > L.HILL.footZ + 13) { k.st = 'stop'; k.t = R(0.5, 1.1); k.v = 0; k.side = Math.sign(k.lane - nx) || 1; k.sled.rotation.x = 0; }
    return;
  }
  if (k.st === 'stop') {   // still on the sled for a moment, then up – stepping out to the side of it
    a.seatBase = k.y + 0.04; a.animate(dt, false, 0); a.rig.sh[0].rotation.x = a.rig.sh[1].rotation.x = -0.5; a.sync();
    a.rig.root.rotation.x = 0; a.rig.root.position.y = k.y + 0.04;
    if (k.t <= 0) { k.st = 'getup'; a.sitTarget = 0; k.gx = a.pos.x + k.side * 0.75; k.gz = a.pos.z + 0.25; }
    return;
  }
  if (k.st === 'getup') {
    const g = heightAt(T, a.pos.x, a.pos.z), s = a.sit;
    if (s < 0.6) { a.pos.x = damp(a.pos.x, k.gx, 5, dt); a.pos.z = damp(a.pos.z, k.gz, 5, dt); }   // (up first, then the step out)
    a.seatBase = lerp(g, k.y + 0.04, s);   // (from the sled's height to the snow, as he rises)
    a.heading = dampAngle(a.heading, k.side * 0.6, 5, dt);
    a.animate(dt, false, 0); a.sync();
    if (s > 0) a.rig.root.position.y = a.seatBase;
    if (s <= 0 && Math.abs(a.pos.x - k.gx) < 0.06) { k.st = 'grab'; k.t = 0.55; const sl = k.sled.position; a.targetHeading = Math.atan2(sl.x + Math.sin(k.yaw) * NOSE - a.pos.x, sl.z + Math.cos(k.yaw) * NOSE - a.pos.z); }
    return;
  }
  if (k.st === 'grab') {   // bends to the rope at the sled's nose, then off uphill, the sled in tow
    a.heading = dampAngle(a.heading, a.targetHeading, 8, dt);
    a.animate(dt, false, 0); const u = Math.min(1, (0.55 - k.t) / 0.55); a.rig.sh[0].rotation.x = -0.4 - 0.6 * Math.sin(u * Math.PI); a.rig.inner.rotation.x = 0.35 * Math.sin(u * Math.PI); a.sync();
    if (u > 0.5) ropeTo(k, true);   // (the rope picked up)
    if (k.t <= 0) { a.rig.inner.rotation.x = 0; k.st = 'up'; a.walkTo([[k.lane, a.pos.z + 0.6], [k.lane, Math.min(a.pos.z - 1.5, L.HILL.footZ + 6)], [k.lane, TOP_Z]], R(1.0, 1.25)); }
  }
}

// ---------------------------------------------------------------- the grown-ups round the hut
const ADULT_LOOKS = [
  { shirt: 0x3d5a80, pants: 0x2b2f38, hair: 0x3a2a1a, hat: true, hatColor: 0xc0392b }, { shirt: 0x8a3a5a, pants: 0x3a3a44, hair: 0x6a4a2a, longHair: true, scale: 0.93 },
  { shirt: 0x4a5a3a, pants: 0x3a3f4a, hair: 0x9a9a9a, glasses: true }, { shirt: 0xd9a03a, pants: 0x2b2f38, hair: 0x1f1a16, longHair: true, scale: 0.92, hat: true, hatColor: 0xf2f0ea },
  { shirt: 0x2f4f7a, pants: 0x4a4a52, hair: 0x5a3825 }, { shirt: 0x7a2a2a, pants: 0x2b2f38, hair: 0xc8a060, longHair: true, scale: 0.94 },
  { shirt: 0x5a6a7a, pants: 0x3c3c48, hair: 0xe8e8e8, hat: true, hatColor: 0x3d405b }, { shirt: 0x3aa35a, pants: 0x2b2f38, hair: 0x2b1d14 },
];
const CHAT = ['Ilyen hidegben jólesik a forralt bor.', 'Láttad, hogy repült az a gyerek a buckán?', 'Holnap is jövünk, ha marad a hó.', 'Ez a kürtős isteni!', 'Brr, a lábam már jégcsap.', 'Még egy teát kérek, aztán megyünk.'];
const CUP = { bor: 0xc0392b, tea: 0xf2f2f2, 'kávé': 0x3a2a1a };
function holdCup(a, kind) {
  if (a.cup) { a.cup.removeFromParent(); a.cup = null; }
  if (!kind) return;
  const m = kind === 'kürtős'
    ? partMesh((b) => { b.bx(0, -0.12, 0, 0.09, 0.24, 0.09, 0xc98634, 0, 0.03); b.bx(0, -0.15, 0, 0.11, 0.04, 0.11, 0xf2ead8, 0, 0); })
    : partMesh((b) => { b.bx(0, -0.04, 0, 0.08, 0.1, 0.08, CUP[kind] || 0xf2f2f2, 0, 0); b.bx(0, 0.06, 0, 0.07, 0.01, 0.07, kind === 'bor' ? 0x7a1628 : kind === 'kávé' ? 0x2a1a10 : 0xc8963a, 0, 0); });
  a.rig.sh[0].add(m); m.position.set(0, -0.6, 0.1); a.cup = m;
}
function addAdult(look, name, place, role) {
  const rig = makePerson({ dress: false, shoe: pick([0x222222, 0x3a2a1a, 0x5a3a22]), ...look }), a = new Actor(rig, name);
  a.place(place.x, place.z, place.h); scene.add(rig.root);
  const p = { a, role, place, t: R(15, 50), st: 'stay', said: 0, chatT: R(20, 60), ph: R(0, 6) };
  if (role === 'sit') { a.seatH = place.seatH || 0.45; a.sit = a.sitTarget = 1; a.seatBase = place.base; a.sync(); }
  holdCup(a, role === 'warm' ? null : pick(['bor', 'bor', 'tea', 'kávé', 'kürtős']));
  LIFE5.adults.push(p); return p;
}
function buildAdults() {
  const seats = HILL.seats, spots = HILL.spots;
  let n = 0;
  for (const i of [0, 3, 6, 9, 12, 14, 16, 19]) if (seats[i]) addAdult(ADULT_LOOKS[n % 8], pick(['Szánkózó apuka', 'Anyuka', 'Nagypapa', 'Nagymama', 'Vendég']), seats[i], 'sit'), n++;
  const fire = spots.filter((s) => s.fire), table = spots.filter((s) => s.table);
  for (const i of [0, 1, 3, 5, 7]) if (fire[i]) addAdult(ADULT_LOOKS[(n++ + 3) % 8], 'Vendég', fire[i], 'warm');
  for (const i of [0, 1, 3, 4]) if (table[i]) addAdult(ADULT_LOOKS[(n++ + 5) % 8], 'Vendég', table[i], i % 2 ? 'buy' : 'table');   // (two of them go to the counter for another cup now and then)
  if (fire[6]) addAdult(ADULT_LOOKS[(n++ + 1) % 8], 'Vendég', fire[6], 'buy');
}
function adultTick(p, dt) {
  const a = p.a, P = G.petike.pos, r = a.rig, k = G.clockT + p.ph;
  p.t -= dt;
  if (p.st === 'toCounter' || p.st === 'back') {
    a.update(dt);
    if (!a.path) {
      if (p.st === 'toCounter') { p.st = 'queue'; a.targetHeading = Math.PI; requestServe(p, (item) => { holdCup(a, item); p.st = 'back'; a.walkTo([[p.place.x, p.place.z]], 1.1); say(a, pick(['Köszönöm szépen!', 'Isten áldja!', 'Hű, de forró!']), 1.6); }); }
      else { p.st = 'stay'; p.t = R(30, 70); a.targetHeading = p.place.h; }
    }
    return;
  }
  if (p.st === 'queue') { a.heading = dampAngle(a.heading, Math.PI, 6, dt); a.animate(dt, false, 0); a.sync(); return; }
  a.heading = dampAngle(a.heading, p.place.h, 4, dt);
  a.animate(dt, false, 0);
  if (p.role === 'warm') {   // the hands held out to the fire, rubbed now and then
    const rub = Math.sin(k * 7) * (Math.sin(k * 0.6) > 0.3 ? 0.12 : 0);
    r.sh[0].rotation.x = r.sh[1].rotation.x = -1.15; r.sh[0].rotation.z = 0.32 + rub; r.sh[1].rotation.z = -0.32 + rub;
  } else if (a.cup) {   // a sip now and then: the right hand to the mouth
    const sip = Math.max(0, Math.sin(k * 0.45) - 0.6) / 0.4;
    r.sh[0].rotation.x = -0.55 - sip * 1.35; r.sh[0].rotation.z = -sip * 0.25; if (p.role !== 'sit') r.sh[1].rotation.x = -0.15;
  }
  a.sync();
  if (p.role === 'sit') a.rig.root.position.y = p.place.base;
  const d = Math.hypot(P.x - a.pos.x, P.z - a.pos.z);
  if (d < 2.6 && !p.said) { p.said = 1; say(a, pick(['Szia! Jó a szánkózás?', 'Vigyázz, forró a tűz!', 'Nem fázol, kisfiam?', 'Hű, de piros az orrod!']), 2.2); }
  if (d > 9) p.said = 0;
  if ((p.chatT -= dt) <= 0) { p.chatT = R(30, 70); if (d < 12) say(a, pick(CHAT), 2.4); }
  if (p.role === 'buy' && p.t <= 0) {   // to the counter for another cup
    const i = LIFE5.adults.filter((o) => o.st === 'toCounter' || o.st === 'queue').length;
    p.st = 'toCounter'; holdCup(a, null); const [cx, cz] = counterSpot(i); a.walkTo([[cx, cz]], 1.1);
  }
}

// ---------------------------------------------------------------- build, tick
export function buildLife5() {
  LIFE5.kids.length = LIFE5.adults.length = 0;
  buildKids(); buildAdults();
}
let cullT = 0;
export function updateLife5(dt) {
  for (const k of LIFE5.kids) kidTick(k, dt);
  for (const p of LIFE5.adults) adultTick(p, dt);
  if ((cullT -= dt) <= 0) {   // the far ones are not drawn
    cullT = 0.3; const far = (G.fps ? 70 : 40) * Math.max(1, G.zoom || 1), c = G.fps ? G.petike.pos : camTarget;
    for (const o of [...LIFE5.kids, ...LIFE5.adults]) { const v = Math.abs(o.a.pos.x - c.x) < far && Math.abs(o.a.pos.z - c.z) < far; o.a.rig.root.visible = v; if (o.sled) o.sled.visible = v; if (o.rope && !v) o.rope.visible = false; }
  }
}
// who stands in Petyus's way (he is pushed out of them – ep5.js): the grown-ups, the children walking (not the sliding ones)
export const lifeBodies5 = () => [...LIFE5.adults.filter((p) => p.role !== 'sit').map((p) => p.a), ...LIFE5.kids.filter((k) => k.st !== 'slide').map((k) => k.a)];
