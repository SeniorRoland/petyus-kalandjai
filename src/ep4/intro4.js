// Petyus kalandjai – 4. rész: filmes nyitány. A fekete kombi a dűlőúton begurul a parkolóba, tolatva beáll az állására – a tetején
// a csomagtartón három bicikli. Kiszállnak; apa a tetőről sorban (kívülről befelé) leszedi a bicikliket, egyenesen a gazdájuk kezébe, és mindenki a saját helyére tolja a sajátját (Angi a
// málnaszínűt kosárral, Petyus a kis sárgát, apa a kéket). Sisakot fel – indulás a gátra. Enter / Kihagyás: azonnal a végállapot
// (finish): a kocsi az állásán, mindenki a saját biciklijét tolja, sisakban. Utána indul a játék (egyelőre tolják a bicikliket).
import * as THREE from 'three';
import { reachArm } from '../ik.js';
import { atHeight, cine, cineEnd, cineFocus, cineStart } from '../cine.js';
import { camTarget } from '../scene.js';
import { G, SERIES } from '../state.js';
import { say } from '../ui.js';
import { $, V3, lerp } from '../util.js';
import { sStep, soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { setHelmet } from '../ep3/outfit.js';
import * as L from './layout.js';
import { BIKE } from './world4.js';
import { makeBicycle, spinBike } from './life4.js';

const SKIP = { skip: true };
export const it4 = { on: false, skip: false, waits: [], done: null, occ: new V3(), drive: null, flights: [], stepN: new Map() };
// the family's bikes: [whose, the frame's colour, size, extras, its place on the roof rack (local x, turned)] – in the order dad
// takes them down from the car's left side (+x): mum's the outermost, then Petyus's, his own the innermost
const FAM = [['angi', 0xb04a7a, 0.95, { basket: true }, 0.56, true], ['petike', 0xf2c14e, 0.78, {}, 0, false], ['petya', 0x2e5e8c, 1, {}, -0.56, false]];
export const BIKES = {};

// ---------- the timeline (as in part 3's intro): W(seconds), until(fn); a skip rejects every wait
const W = (t) => new Promise((res, rej) => it4.waits.push({ t, res, rej }));
const until = (fn) => new Promise((res, rej) => it4.waits.push({ fn, res, rej }));
function tickWaits(dt) {
  for (let i = it4.waits.length - 1; i >= 0; i--) {
    const w = it4.waits[i];
    if (it4.skip) { it4.waits.splice(i, 1); w.rej(SKIP); continue; }
    if (w.fn ? w.fn(dt) : (w.t -= dt) <= 0) { it4.waits.splice(i, 1); w.res(); }
  }
}
async function titleCard(big, small, dur) {
  const el = $('filmTitle'); el.querySelector('.big').textContent = big; el.querySelector('.small').textContent = small;
  el.classList.add('show'); await W(dur); el.classList.remove('show');
}
const walk = (a, pts, sp) => { a.walkTo(pts, sp); return until(() => !a.path); };
// where the game starts: Petyus at START, dad and mum just behind him (the skip puts them there too)
const startSpots = () => { const S = L.START; return { petike: [S.x, S.z], petya: [S.x - 1.4, S.z + 1.6], angi: [S.x + 0.6, S.z + 2.6] }; };
// the hand-over (world, the car in its bay, its left side to the north): dad by the car's side, the owner a step out from him,
// facing east – the bike lands on the owner's left (north); the others wait further west, out of the way; LANE_X: east of
// the car's nose (x −91), where they turn towards their places
const DAD_AT = [-94.0, 14.55], HAND = [-94.0, 13.62], LANE_X = -90.3;
const WAIT = { angi: [-95.7, 12.5], petike: [-96.8, 13.9] };
const face = (a, b) => { a.targetHeading = Math.atan2(b.pos.x - a.pos.x, b.pos.z - a.pos.z); };

// ---------- the car: where a point of it is now (it moves while it drives in)
const carNow = () => BIKE.car.root;
function carWorld(lx, lz) { const r = carNow(), c = Math.cos(r.rotation.y), s = Math.sin(r.rotation.y); return [r.position.x + lx * c + lz * s, r.position.z - lx * s + lz * c]; }
const SEATS = { petya: [0.4, 0.35], petike: [0.4, -0.85], angi: [-0.4, -0.85] };
// in the car: on the floor pan's top (CAR_FLOOR – their feet used to hang through it, below the car), the seat cushion just
// above it: so the heads stay under the roof (1.8 m) too
const CAR_FLOOR = 0.32, FLOOR_SEAT = 0.02;   // (dad – tall, in his beanie – sits 8 cm lower still)   // (the feet: inside the floor pan – 0.3…0.42 m – not below it)
// getting out: still seated, they slide sideways out of the open door (standing up inside, dad's head went through the
// roof), the seat sinking to the ground as they go – then they stand up outside
async function slideOut(a, [x, z]) {
  const x0 = a.pos.x, z0 = a.pos.z, b0 = a.seatBase || 0;
  a.targetHeading = carNow().rotation.y + Math.PI / 2;   // (facing the door: the car's left, +x)
  for (let k = 1; k <= 14; k++) { await W(0.05); const t = k / 14; a.pos.x = x0 + (x - x0) * t; a.pos.z = z0 + (z - z0) * t; a.seatBase = b0 * (1 - t) + 0.05 * t; }
  a.sitTarget = 0; await W(0.55);
}
function seatAll() { for (const [who, [lx, lz]] of Object.entries(SEATS)) { const a = G[who], [x, z] = carWorld(lx, lz); a.path = null; a.pos.set(x, 0, z); a.heading = a.targetHeading = carNow().rotation.y; a.seatH = FLOOR_SEAT; a.seatBase = CAR_FLOOR - (who === 'petya' ? 0.08 : 0); a.sit = a.sitTarget = 1; a.animate(0.016, false, 0); a.sync(); } }   // (the seated pose: while driving nothing else animates them – they stood, heads through the roof)
// the drive: the dirt lane from the east, left into the car park, up the aisle, then backing into the bay (a curve)
function bez(p0, p1, p2, p3, u) { const v = 1 - u; return [v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0], v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1]]; }
function driveLegs() {
  const C = L.CAR, ax = -85.6;
  return [
    { pts: [[-52, 2.8], [-66, 2.8], [-76, 2.8], [-79, 2.8]], dur: 4.2, rev: false },
    { pts: [[-79, 2.8], [ax, 2.8], [ax, 4.5], [ax, 9.5]], dur: 2.6, rev: false },
    { pts: [[ax, 9.5], [ax, 13], [ax, 16.5], [ax, 19.6]], dur: 2.4, rev: false },
    { pts: [[ax, 19.6], [ax, 16.6], [C.x + 4.2, C.z], [C.x, C.z]], dur: 3.6, rev: true },
  ];
}
function driveTick(dt) {
  const d = it4.drive; if (!d) return;
  const leg = d.legs[d.i]; d.t += dt / leg.dur;
  const ease = d.i === 0 ? d.t : d.i === d.legs.length - 1 ? 1 - (1 - d.t) * (1 - d.t) : d.t;   // (slowing into the bay)
  const u = Math.min(1, ease), [x, z] = bez(...leg.pts, u), [x2, z2] = bez(...leg.pts, Math.min(1, u + 0.01));
  const r = carNow(); r.position.x = x; r.position.z = z;
  if (Math.hypot(x2 - x, z2 - z) > 1e-5) r.rotation.y = leg.rev ? Math.atan2(x - x2, z - z2) : Math.atan2(x2 - x, z2 - z);
  seatAll();
  if (d.t >= 1) { d.i++; d.t = 0; if (d.i >= d.legs.length) { it4.drive = null; const C = L.CAR; r.position.set(C.x, 0, C.z); r.rotation.y = C.h; seatAll(); } }
}

// ---------- the bikes: on the roof rack (children of the car), lifted down in an arc, then held (pushed) by their rider
function buildRack() {
  const car = BIKE.car; if (car.rack) return;
  const rack = new THREE.Group(); car.root.add(rack); car.rack = rack;
  const bar = new THREE.MeshLambertMaterial({ color: 0x1c1c1c });
  for (const z of [0.35, -1.55]) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.05, 0.07), bar); m.position.set(0, 1.86, z); rack.add(m); }
  for (const [who, col, k, o, lx, turned] of FAM) {
    const b = makeBicycle(col, k, o); b.position.set(lx, 1.89, -0.6); b.rotation.y = turned ? Math.PI : 0; rack.add(b);
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 1.9), bar); tray.position.set(lx, 1.88, -0.6); rack.add(tray);
    BIKES[who] = b;
  }
}
// in his hand: beside him on his left (+x), the bar at his hand – he walks it (the wheels turn: pushBike)
export function holdBike(a, b) {
  const s = a.rig.root.scale.x || 1;
  a.rig.root.add(b); b.position.set(0.42 / s, 0, (0.3 - b.userData.barZ) / s); b.rotation.set(0, 0, 0); b.scale.setScalar(1 / s);
  a.bike = b;
}
// every frame, after the walk animation: the left hand on the bar, the wheels rolling with his steps
const _g = new THREE.Vector3();
export function pushPose(a, dist) {
  if (!a.bike) return;
  a.rig.sh[1].rotation.x = -0.55; a.rig.sh[1].rotation.z = 0.12; a.sync();
  if (dist) spinBike(a.bike, dist);
  const g = a.bike.userData.grips; if (!g) return;   // his left hand on the bar's near grip (ik.js)
  a.rig.root.updateMatrixWorld(true); g[0].getWorldPosition(_g); _g.y += 0.03;
  a.pushIk = reachArm(a.rig, 1, _g, a.pushIk); if (a.rig.apply) a.rig.apply();
}
// where a bike stands when a takes it in hand (holdBike) – so it lands right there, no jump: [x, z, yaw]
function heldSpot(a, b) {
  const h = a.heading, ox = 0.42, oz = 0.3 - b.userData.barZ;
  return [a.pos.x + ox * Math.cos(h) + oz * Math.sin(h), a.pos.z - ox * Math.sin(h) + oz * Math.cos(h), h];
}
function liftDown(who, to, dur = 1.1) {
  const b = BIKES[who], from = new V3(); b.getWorldPosition(from);
  const q = new THREE.Quaternion(); b.getWorldQuaternion(q);
  b.removeFromParent(); b.position.copy(from); b.quaternion.copy(q); b.scale.setScalar(1); G.petya.rig.root.parent.add(b);
  const yaw0 = new THREE.Euler().setFromQuaternion(q, 'YXZ').y;
  let yaw1 = to[2]; while (yaw1 - yaw0 > Math.PI) yaw1 -= 2 * Math.PI; while (yaw1 - yaw0 < -Math.PI) yaw1 += 2 * Math.PI;
  to = [to[0], to[1], yaw1];
  return new Promise((res, rej) => it4.flights.push({ b, from, to: new V3(to[0], 0, to[1]), yaw0, yaw1: to[2], t: 0, dur, res, rej }));
}
function flightTick(dt) {
  for (let i = it4.flights.length - 1; i >= 0; i--) {
    const f = it4.flights[i]; f.t = Math.min(1, f.t + dt / f.dur); const u = f.t;
    f.b.position.set(lerp(f.from.x, f.to.x, u), lerp(f.from.y, 0, u) + Math.sin(u * Math.PI) * 0.35, lerp(f.from.z, f.to.z, u));
    f.b.rotation.set(0, lerp(f.yaw0, f.yaw1, u), Math.sin(u * Math.PI) * 0.5);   // (yaw1: the nearest turn to yaw0 – liftDown)
    if (u >= 1) { it4.flights.splice(i, 1); soundAt(f.to.x, f.to.z, () => sfx.bikeDown(), 0.9); f.res(); }
  }
}

// ---------- start
export function startIntro4(done) {
  Object.assign(it4, { on: true, skip: false, done, drive: null, lateN: 0 }); it4.waits.length = 0; it4.flights.length = 0;
  G.mode = 'intro'; G.occludeAt = it4.occ;
  G.skipHook = () => { it4.skip = true; finish4(); };
  $('skipBtn').style.display = 'block'; $('prompt').style.display = 'none';
  document.body.classList.add('film');
  buildRack();
  for (const a of [G.petike, G.petya, G.angi]) { setHelmet(a.rig, false); a.bike = null; }
  it4.drive = { legs: driveLegs(), i: 0, t: 0 }; driveTick(0);
  run().catch((e) => { if (e !== SKIP) console.error(e); finish4(); });
}
const onCar = () => { const r = carNow(); it4.occ.set(r.position.x, 0, r.position.z); return atHeight(r.position.x, 1.2, r.position.z); };
const onHand = () => { it4.occ.set(-93.2, 0, 14.2); return atHeight(-93.2, 1.1, 14.2); };
const onFam = () => { const P = [G.petike, G.petya, G.angi], x = P.reduce((s, a) => s + a.pos.x, 0) / 3, z = P.reduce((s, a) => s + a.pos.z, 0) / 3; it4.occ.set(x, 0, z); return atHeight(x, 1.1, z); };

async function run() {
  const P = G.petya, A = G.angi, K = G.petike, car = BIKE.car;
  cineStart(onCar, 9); { const f = cine.focus(); camTarget.x = f.x; camTarget.z = f.z; }
  soundAt(carNow().position.x, carNow().position.z, () => sfx.carArrive(), 1);
  const hum = setInterval(() => { if (it4.drive) soundAt(carNow().position.x, carNow().position.z, () => sfx.carArrive(), 0.8); }, 2000);
  try {
    await titleCard('Biciklitúra a Duna-parton', `${SERIES} · 4. rész · November`, 3.4);
    say(K, 'Ott a gát! Ott a gát!', 1.8);
    await W(1.6); say(A, 'Petyus, ülj nyugodtan, mindjárt ott vagyunk.', 2.4);
    await until(() => !it4.drive);
  } finally { clearInterval(hum); }
  soundAt(car.x, car.z, () => sfx.engineOff(), 1);
  cineFocus(onCar, 6.5);
  say(P, 'Megérkeztünk! Mindenki ki!', 2); await W(1.4);
  // out: dad at the driver's door, Petyus and mum out of the back
  car.doors[0].target = 1; soundAt(car.x, car.z, () => sfx.doorOpen(), 1); await W(0.4);
  await slideOut(P, car.out.driver);
  car.doors[1].target = 1; soundAt(car.x, car.z, () => sfx.doorOpen(), 1); await W(0.3);
  await slideOut(K, car.out.rear); await walk(K, [WAIT.petike], 2.2);
  { const [ax, az] = carWorld(0.4, -0.85); for (let k = 1; k <= 8; k++) { await W(0.05); A.pos.x += (ax - A.pos.x) * 0.4; A.pos.z += (az - A.pos.z) * 0.4; } A.pos.x = ax; A.pos.z = az; }   // (she slides over to the left door)
  await slideOut(A, car.out.rear); await walk(A, [WAIT.angi], 1.4);
  car.doors[0].target = 0; car.doors[1].target = 0; await W(0.3); soundAt(car.x, car.z, () => { sfx.doorClose(); setTimeout(() => sfx.doorClose(), 180); }, 1);
  K.targetHeading = A.targetHeading = Math.atan2(car.x - K.pos.x, car.z - K.pos.z);
  say(K, 'Leszedjük a bicikliket? Leszedjük? Leszedjük?', 2.2); await W(2);
  // dad at the roof: one by one, from the outside in – each owner steps up beside him, the bike lands in their hand, and off
  // they push it to their place (round the car's nose, each on a lane of their own: nobody walks through a bike or the car)
  cineFocus(onHand, 5.8);
  await walk(P, [DAD_AT], 1.2); P.targetHeading = carNow().rotation.y - Math.PI / 2;   // (facing the car's side)
  say(P, 'Várjatok, sorban! Először anyáé.', 2.2);
  const lift = async (who, line, reply) => {
    const a = G[who];
    if (a !== P) { await walk(a, [HAND], 1.3); } else await walk(P, [HAND], 1);
    a.targetHeading = Math.PI / 2; await until(() => { const d = a.heading - Math.PI / 2; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < 0.03; }); a.heading = a.targetHeading = Math.PI / 2;   // (the heading may have wrapped)
    if (a !== P) face(P, a);
    P.liftT = 1.6; await W(0.5); soundAt(car.x, car.z, () => sfx.rackClack(), 1);
    await liftDown(who, heldSpot(a, BIKES[who]));
    holdBike(a, BIKES[who]); soundAt(a.pos.x, a.pos.z, () => sfx.pickup(), 0.7);
    say(P, line, 2.2); if (reply) say(a, reply, 2);
    await W(1.4);
    const [x, z] = startSpots()[who];
    if (a === P) await walk(P, [[LANE_X, HAND[1] + 0.3], [x, z]], 1.3);
    else { a.walkTo([[LANE_X, HAND[1]], [x, z]], 1.4); await W(1.2); }
  };
  await lift('angi', 'Tessék, a tiéd, a kosaras.', 'Köszönöm, drágám!');
  await lift('petike', 'Ez a kicsi sárga meg a tiéd!', 'Az enyém a sárga! Hurrá!');
  await lift('petya', 'És ez az enyém. Megvan mind a három.', null);
  await until(() => !K.path && !P.path && !A.path);
  for (const a of [K, A, P]) a.targetHeading = L.START.h;
  await W(0.5);
  // helmets on
  cineFocus(onFam, 5.2);
  say(A, 'Sisakot fel, mindenki! Te is, Petya!', 2.4); await W(1.2);
  for (const a of [K, A, P]) { setHelmet(a.rig, true); soundAt(a.pos.x, a.pos.z, () => sfx.click(), 0.5); await W(0.45); }
  say(P, 'Na, fel a gátra! A feljáró ott van, a parkoló végén.', 2.8); await W(2.6);
  say(K, 'Indulááás!', 1.6); await W(1.2);
  finish4();   // (they already stand at the start of the game: no cut, no jump)
}

// every frame while the film runs (stepEp4): the car, the scripted walks, dad's arms up at the rack, the bikes flying down
export function introTick4(dt) {
  if (!it4.on) return;
  tickWaits(dt); if (!it4.on) return;
  driveTick(dt); flightTick(dt);
  if (BIKE.car) for (const d of BIKE.car.doors) { d.open += (d.target - d.open) * Math.min(1, dt * 6); d.pivot.rotation.y = -1.15 * d.open; }
  for (const a of [G.petike, G.petya, G.angi]) {
    if (it4.drive) continue;
    const x0 = a.pos.x, z0 = a.pos.z;
    a.update(dt); a.rig.root.position.y = a.sit > 0 ? a.seatBase : 0;
    if (a === G.petya && a.liftT > 0) { a.liftT -= dt; const r = a.rig; r.sh[0].rotation.x = r.sh[1].rotation.x = -2.7; a.sync(); }   // (reaching up to the roof)
    pushPose(a, Math.hypot(a.pos.x - x0, a.pos.z - z0));
    const n = Math.floor(a.phase / Math.PI);
    if (a.path && n !== it4.stepN.get(a)) { it4.stepN.set(a, n); soundAt(a.pos.x, a.pos.z, () => sStep('stone', 0), 0.6); }
  }
}

// the end state (also when skipped): the car in its bay, its doors shut, each with his own bike, helmets on – then the game
export function finish4() {
  if (!it4.on) return; it4.on = false;
  for (const w of it4.waits) w.rej(SKIP); it4.waits.length = 0;
  for (const f of it4.flights) f.rej && f.rej(SKIP); it4.flights.length = 0;
  it4.drive = null;
  const car = BIKE.car, C = L.CAR; car.root.position.set(C.x, 0, C.z); car.root.rotation.y = C.h;
  for (const d of car.doors) { d.target = d.open = 0; d.pivot.rotation.y = 0; }
  const S = L.START, spots = startSpots(), skipped = it4.skip;   // (played to the end: they are already there – no jump)
  for (const who of ['petike', 'petya', 'angi']) {
    const a = G[who]; a.path = null; a.sit = a.sitTarget = 0; a.liftT = 0;
    if (skipped) a.place(spots[who][0], spots[who][1], S.h); else a.sync();
    a.rig.inner.rotation.set(0, 0, 0); a.rig.inner.position.set(0, 0, 0);
    if (a.bike !== BIKES[who]) holdBike(a, BIKES[who]);
    setHelmet(a.rig, true); a.rig.root.position.y = 0;
  }
  document.body.classList.remove('film'); $('filmTitle').classList.remove('show'); $('filmDip').classList.remove('on'); $('big').classList.remove('show');
  if (cine.on) cineEnd(10);
  $('skipBtn').style.display = 'none'; G.skipHook = null; G.occludeAt = null;
  if (skipped) camTarget.set(S.x, 0, S.z);
  G.mode = 'play';
  if (it4.done) it4.done();
}
