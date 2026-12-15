// Petyus kalandjai – 4. rész: „Csengőkoncert” (horgászijesztés). Petyus biciklivel lassan, hátulról a horgász mögé gurul, és csenget
// (Szóköz): ha a horgász nem hallotta jönni (nem száguldott el mellette – life4.js `hush`), összerezzen, felpattan, billeg,
// kapálózik, és beleesik a Dunába (a stégről oldalt – a végén korlát van –, a partról előre). Kiabál, a csónakos bácsi odaevez
// (river4.js `boatGoTo`), kihúzza; a csónakból hosszan, némán néz – apa bocsánatot kér, Angi nevet –, aztán visszamászik a helyére,
// és még egy percig csuromvizesen didereg (közben nem lehet újra megijeszteni). Csillag: hány horgász ázott meg egyszerre – amíg
// az előző még vizes (★ egy · ★★ kettő · ★★★ mindhárom).
import { G } from '../state.js';
import { camera } from '../scene.js';
import { say } from '../ui.js';
import { R, V3, dampAngle, lerp, pick } from '../util.js';
import { soundAt } from '../audio.js';
import { spawnFx } from '../actors.js';
import * as sfx from '../sfx.js';
import { award } from '../mischief.js';
import { heightAt } from '../ep3/terrain.js';
import * as L from './layout.js';
import { BIKE } from './world4.js';
import { LIFE } from './life4.js';
import { BOAT_LANE, RIVER4, boatGoTo, boatRelease, ripple } from './river4.js';

const REACH = 3.2, WET_T = 60;
export const AS = { best: 0, queue: [], busy: null, frontT: 0 };
const LV = () => L.RIVER.level;
const IN_WATER = -1.05;   // (standing in the river: the water at his chest)

const LINES = {
  jolt: ['HŰŰHA!!', 'JAJ, A SZÍVEM!!', 'MI A…?!'],
  wobble: ['Hoppá… hoppá…!', 'Jaj, jaj, jaj…!'],
  swim: ['SEGÍTSÉG!!', 'HIDEG A VÍZ!!', 'A BOTOM!! HOL A BOTOM?!', 'HAHÓ!! CSÓNAKOS!!'],
  kid: ['Hupsz!', 'Csak csengettem!', 'Én nem akartam!'],
  heard: ['Hallottalak ám, fiam! Száguldoztál.', 'Nem ijesztesz meg! Messziről hallottalak.'],
  front: ['Csengess csak. A halak úgyis elmentek.', 'Látlak ám, fiam!'],
  stare: ['……', '…………'],
  dad: ['Elnézést! Nagyon sajnálom!', 'Bocsánat, uram! A gyerek…', 'PETYUS!! Ezt nem lehet!'],
  mom: ['Hahaha! Bocsánat… hahaha!', 'Jaj, ne haragudjon… hihihi!'],
  wet: ['Brrr…', 'Csuromvizes vagyok…', 'Ezt még megbánod, fiam…', 'Hapci!'],
};

// the angler's stool spot and where he lands when he falls: off the pier's side (away from Petyus), or forward from the bank
function fallSpot(h) {
  const onPier = L.PIERS.some(([x0, x1, z0, z1]) => h.s.x > x0 && h.s.x < x1 && h.s.z > z0 && h.s.z < z1);
  if (onPier) { const side = camera.position.x > h.s.x ? 1 : -1;   // (off the side the camera sees)
    return { x: h.s.x + side * 1.45, z: h.s.z - 0.2, side, pier: true }; }
  return { x: h.s.x, z: h.s.z - 1.5, side: 0, pier: false };
}
const waterY = (x, z) => Math.max(heightAt(BIKE.T, x, z) - 0.05, LV() + IN_WATER);

// ---------- the bell: who heard it
function bell() {
  const P = G.petike.pos;
  let best = null, bd = 1e9;
  for (const h of LIFE.anglers) { const d = Math.hypot(P.x - h.s.x, P.z - h.s.z); if (d < bd) { bd = d; best = h; } }
  const h = best; if (!h || h.deliver || h.scare || h.wetT > 0) return;
  const behind = P.z - h.s.z > 0.25;   // (he faces north, the river: behind him is the south)
  if (bd < REACH && behind) {
    if (h.hush > 0) { say(h.a, pick(LINES.heard), 2.2); return; }   // (he heard Petyus racing up: no surprise)
    startScare(h);
  } else if (bd < 6 && AS.frontT <= 0) { AS.frontT = 6; say(h.a, pick(LINES.front), 2); }
}

function startScare(h) {
  const f = fallSpot(h);
  h.scare = { st: 'jolt', t: 0, f, x0: h.s.x, z0: h.s.z, y0: h.base, said: 0, shoutT: 1.2, dripT: 0 };
  h.rod.visible = false; h.line.visible = false; h.fish.visible = false;   // (the rod drops: he lets go of it)
  h.a.sit = h.a.sitTarget = 0; h.a.heading = h.a.targetHeading = Math.PI;
  say(h.a, pick(LINES.jolt), 1.6); soundAt(h.s.x, h.s.z, () => sfx.gasp(), 1);
  setTimeout(() => say(G.petike, pick(LINES.kid), 1.6), 900);
}

// ---------- the poses
function flail(a, k, t) {   // arms windmilling (k: how wild), the body rocking
  const r = a.rig;
  r.sh[0].rotation.set(-0.6 + Math.sin(t * 14) * 1.3 * k, 0, -1.3 - Math.sin(t * 9) * 0.5 * k); r.sh[1].rotation.set(-0.6 + Math.sin(t * 14 + Math.PI) * 1.3 * k, 0, 1.3 + Math.sin(t * 9 + 1) * 0.5 * k);
}

function scareTick(h, dt) {
  const S = h.scare, a = h.a, r = a.rig, t = G.clockT; S.t += dt;
  a.animate(dt, false, 0); r.inner.rotation.set(0, 0, 0);
  let y = S.y0;
  if (S.st === 'jolt') {   // up off the stool with a start
    y = S.y0 + Math.sin(Math.min(1, S.t / 0.35) * Math.PI) * 0.25; flail(a, 0.6, t);
    if (S.t > 0.35) { S.st = 'wobble'; S.t = 0; say(a, pick(LINES.wobble), 1.2); }
  } else if (S.st === 'wobble') {   // teetering at the edge, arms going round
    flail(a, 1, t); r.inner.rotation.z = Math.sin(t * 11) * 0.16 + (S.f.side ? -S.f.side * 0.12 : 0); r.inner.rotation.x = S.f.side ? 0 : -0.12 - Math.sin(t * 7) * 0.08;
    if (S.t > 1.2) { S.st = 'fall'; S.t = 0; }
  } else if (S.st === 'fall') {   // over he goes: an arc into the water, thrashing, tipping
    const u = Math.min(1, S.t / 0.6), wy = waterY(S.f.x, S.f.z);
    a.pos.x = lerp(S.x0, S.f.x, u); a.pos.z = lerp(S.z0, S.f.z, u);
    r.sh[0].rotation.set(-1.2 + Math.sin(t * 21) * 1.6, 0, -1.45 - Math.sin(t * 17) * 0.55); r.sh[1].rotation.set(-1.2 + Math.sin(t * 21 + Math.PI) * 1.6, 0, 1.45 + Math.sin(t * 15) * 0.55);
    for (let i = 0; i < 2; i++) { r.hip[i].rotation.x = -0.7 + Math.sin(t * 19 + i * Math.PI) * 0.7; r.knee[i].rotation.x = 0.6 + Math.sin(t * 19 + i * Math.PI + 1) * 0.5; }
    if (S.f.side) r.inner.rotation.z = -S.f.side * 0.9 * u; else r.inner.rotation.x = -0.9 * u;
    y = lerp(S.y0, wy, u) + Math.sin(u * Math.PI) * 0.45;
    if (u >= 1) {
      S.st = 'swim'; S.t = 0;
      soundAt(S.f.x, S.f.z, () => sfx.bigSplash(), 1); ripple(S.f.x, S.f.z, 1.6);
      for (let k = 0; k < 26; k++) spawnFx(new V3(S.f.x + R(-0.3, 0.3), LV() + 0.05, S.f.z + R(-0.3, 0.3)), new V3(R(-1.6, 1.6), R(2, 4.2), R(-1.6, 1.6)), 0xd8ebf2, R(0.03, 0.06), R(0.6, 1.1), 9);
      dunked(h);
    }
  } else if (S.st === 'swim') {   // in the river up to his chest: bobbing, splashing, shouting for help
    a.pos.x = S.f.x; a.pos.z = S.f.z; y = waterY(S.f.x, S.f.z) + Math.sin(t * 2.4) * 0.05; flail(a, 0.7, t * 0.8);
    if ((S.shoutT -= dt) <= 0) { S.shoutT = R(2.6, 4); say(a, pick(LINES.swim), 1.8); }
    if ((S.dripT -= dt) <= 0) { S.dripT = 0.5; ripple(a.pos.x, a.pos.z, 0.6); soundAt(a.pos.x, a.pos.z, () => sfx.wade(), 0.4); }
  } else if (S.st === 'aboard') {   // pulled into the boat: up over the side onto the back thwart
    const B = RIVER4.boat, [sx, sz, sy] = boatSeat(B), u = Math.min(1, S.t / 0.9);
    a.pos.x = lerp(S.f.x, sx, u); a.pos.z = lerp(S.f.z, sz, u); y = lerp(waterY(S.f.x, S.f.z), sy, u) + Math.sin(u * Math.PI) * 0.4;
    for (let i = 0; i < 2; i++) r.sh[i].rotation.x = -2.4;   // (arms up: the boatman hauls him in by them)
    if (u >= 1) { S.st = 'boat'; S.t = 0; a.sit = a.sitTarget = 1; a.seatH = 0.43; stareScene(h); }
  } else if (S.st === 'boat') {   // sitting in the boat, dripping, staring at Petyus (long and silent)
    const B = RIVER4.boat, [sx, sz, sy] = boatSeat(B); a.pos.x = sx; a.pos.z = sz; a.seatBase = sy;
    a.heading = dampAngle(a.heading, Math.atan2(G.petike.pos.x - a.pos.x, G.petike.pos.z - a.pos.z), 3, dt);
    for (let i = 0; i < 2; i++) { r.sh[i].rotation.x = -0.35; r.sh[i].rotation.z = (i ? 1 : -1) * 0.25; }   // (hugging himself: cold)
    drip(h, dt);
    y = sy;
    if (S.t > 5.5) { S.st = 'climb'; S.t = 0; S.cx = a.pos.x; S.cz = a.pos.z; S.cy = sy; a.sit = a.sitTarget = 0; }
  } else if (S.st === 'climb') {   // back up onto the pier / the bank, to his stool
    const u = Math.min(1, S.t / 0.8);
    a.pos.x = lerp(S.cx, S.x0, u); a.pos.z = lerp(S.cz, S.z0, u); y = lerp(S.cy, S.y0, u) + Math.sin(u * Math.PI) * 0.5;
    a.heading = dampAngle(a.heading, Math.PI, 6, dt);
    for (let i = 0; i < 2; i++) { r.sh[i].rotation.x = -1.3; r.knee[i].rotation.x = 0.8; r.hip[i].rotation.x = -0.45; }
    if (u >= 1) { backOnStool(h); return; }
  }
  a.sync(); r.root.position.y = a.sit > 0 ? a.seatBase : y;
}
// the boat's back thwart, in the world: [x, z, the seat's base y (seatH 0.43 above it: the thwart's top)]
function boatSeat(B) { const c = Math.cos(B.h), s = Math.sin(B.h), lz = -1.1; return [B.x + lz * s, B.z + lz * c, B.g.position.y - 0.32]; }
function drip(h, dt) {
  const S = h.scare || h; if ((S.dripT = (S.dripT || 0) - dt) > 0) return; S.dripT = R(0.15, 0.35);
  const p = h.a.pos; spawnFx(new V3(p.x + R(-0.2, 0.2), h.a.rig.root.position.y + R(0.4, 1.2), p.z + R(-0.2, 0.2)), new V3(0, -0.5, 0), 0x9fc4dc, 0.03, 0.5, 9);
}

// ---------- the rescue: the boat comes (one at a time: a queue), lies alongside, hauls him in
function dunked(h) {
  AS.queue.push(h);
  const n = LIFE.anglers.filter((o) => o.scare || o.wetT > 0).length;   // (all who are wet now – in the river, in the boat, or dripping on their stool)
  if (n > AS.best) { AS.best = n; setTimeout(() => award('r4-csengo', n), 1200); }
}
function rescueTick() {
  if (AS.busy || !AS.queue.length || !RIVER4.boat) return;
  const h = AS.queue.shift(), f = h.scare.f, B = RIVER4.boat; AS.busy = h;
  // alongside him: beside the pier (parallel to it, further out), or just off the bank (along it)
  // (its back thwart – 1.1 m behind the middle – just beside him: he is hauled straight in)
  const [gx, gz, gh] = f.pier ? [f.x + f.side * 1.0, f.z - 1.1, Math.PI] : [f.x + 1.1, f.z - 1.0, Math.PI / 2];
  const route = [[B.x, BOAT_LANE], [gx, BOAT_LANE], [gx, gz]];
  if (Math.abs(B.z - BOAT_LANE) < 0.5) route.shift();
  boatGoTo(route, gh, () => { const S = h.scare; if (S) { S.st = 'aboard'; S.t = 0; say(RIVER4.boat.man, pick(['Na, gyere csak, öreg!', 'Kapaszkodj!', 'Megvagy!']), 1.6); } });
}
function stareScene(h) {
  const K = G.petike, P = G.petya, A = G.angi;
  say(h.a, pick(LINES.stare), 3.2);
  setTimeout(() => { if (P && Math.hypot(P.pos.x - K.pos.x, P.pos.z - K.pos.z) < 20) say(P, pick(LINES.dad), 2.2); }, 1800);
  setTimeout(() => { if (A && Math.hypot(A.pos.x - K.pos.x, A.pos.z - K.pos.z) < 20) say(A, pick(LINES.mom), 2); }, 3000);
}
function backOnStool(h) {
  const a = h.a; h.scare = null; AS.busy = null; boatRelease();
  a.place(h.s.x, h.s.z, Math.PI); a.sit = a.sitTarget = 1; a.seatH = 0.42; a.seatBase = h.base;
  h.rod.visible = true; h.line.visible = true; h.wetT = WET_T; h.wetSay = R(4, 8); h.st = 'wait'; h.t = R(30, 60);
  a.animate(0, false, 0); a.sync(); a.rig.root.position.y = h.base;
}

// a big wave over the pier / the bank (ship4.js): soaked on his stool, without the fall – true if it got him
export function soakAngler(h) {
  if (h.scare || h.deliver || h.wetT > 0) return false;
  h.wetT = WET_T; h.wetSay = R(2.5, 4);
  say(h.a, pick(['HÉÉÉ!! Mi volt ez?!', 'A HULLÁM!! Csupa víz lettem!', 'Na tessék… a hajósok!']), 2.2);
  soundAt(h.s.x, h.s.z, () => sfx.shiver(), 0.6);
  return true;
}

// ---------- every frame (stepEp4, while playing)
export function anglersTick(dt) {
  AS.frontT -= dt;
  if (G.bellRang) { G.bellRang = false; if (G.petike.onBike) bell(); }
  for (const h of LIFE.anglers) {
    if (h.scare) scareTick(h, dt);
    else if (h.wetT > 0) {   // back on his stool, soaked: dripping, shivering, grumbling
      h.wetT -= dt; drip(h, dt);
      if ((h.wetSay -= dt) <= 0) { h.wetSay = R(7, 13); say(h.a, pick(LINES.wet), 1.8); if (Math.random() < 0.5) soundAt(h.s.x, h.s.z, () => sfx.shiver(), 0.6); }
      h.a.rig.inner.rotation.z = Math.sin(G.clockT * 40) * 0.015;   // (teeth chattering: a shiver)
    }
  }
  rescueTick();
  if (!LIFE.anglers.some((o) => o.scare || o.wetT > 0)) AS.best = 0;   // (everyone dry again: a new round)
}
