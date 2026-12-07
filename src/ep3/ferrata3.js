// Petyus kalandjai – 3. rész: „Apa a via ferratán” (10. csibészség).
//
// Petyus fent van a via ferrata tetején, apa lent vár. Szóköz – „Apa, gyere fel! Csak nem félsz?” Apa sértődötten elindul
// (★), a kötélre csatolva mászik; a pihenőpárkányon megdermed, átöleli a sziklát. Petyus a tetején Szóközzel bátorítani kezdi:
// a megjelenő gombokat (← ↑ →) ütemre kell nyomni, mint a dekázásnál – minden jó ütemre apa feljebb lép, a rosszra visszacsúszik
// egy kicsit; három hibára feladja és lemászik. Ha felér (★★), és a mászás 30 mp-en belül megvolt, a közeli túrázók megtapsolják,
// a büfés néni füttyent (★★★). Apa: „Pff. Gyerekjáték.” – remegő lábbal; aztán lassan lemászik, és lent vár tovább.
import { G } from '../state.js';
import { isTouch } from '../input.js';
import { JUG } from '../activities/juggle.js';
import { say } from '../ui.js';
import { soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { $, clamp, lerp, pick } from '../util.js';
import { award } from '../mischief.js';
import * as L from './layout.js';
import { HIKE } from './world3.js';
import { climbPose, dadSt, floorAt, makeLanyards, me, railAt, railLen } from './move3.js';
import { dadSceneOn } from './dadscenes.js';
import { applaud } from './hikers3.js';

const NEED = 6, BEAT = 1.0, WIN = 0.22, FAST = 30;
const FE = { st: null, s: 0, goal: 0, t: 0, t0: 0, ph: 0, lineT: 0, q: null, ln: null, sLedge: 0, len: 0, prev: {} };
export const FERRATA3 = { FE, start: () => shout(), qte: () => startQte() };   // (debugging, tests)
export const ferrataOn = () => !!FE.st;
export function resetFerrata3() { FE.st = null; FE.q = null; G.jugAlt = null; showUI(false); if (FE.ln) FE.ln.show(false); }

const P = () => L.FERRATA.pts;
// where the ledge is on the rail (its middle): there he freezes
function measure() {
  const pts = P(), ly = L.FERRATA.ledge.y; FE.len = railLen(pts);
  let s = 0, a = -1, b = -1;
  for (let i = 0; i < pts.length; i++) {
    if (i) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]);
    if (Math.abs(pts[i][1] - ly) < 0.02) { if (a < 0) a = s; b = s; }
  }
  FE.sLedge = (a + b) / 2;
}
const topPt = () => P().at(-1);
const kidOnTop = (r = 4.5) => { const p = G.petike.pos, t = topPt(); return !me.rail && me.y > t[1] - 0.6 && Math.hypot(p.x - t[0], p.z - t[2]) < r; };

// ---------------------------------------------------------------- Space at the top (move3.js action3 asks)
export function ferrataAction() {
  if (G.mode !== 'play') return null;
  if (!FE.st && kidOnTop() && dadSt.waiting && !dadSceneOn()) return { txt: 'Szóköz – „Apa, gyere fel! Csak nem félsz?”', kick: shout, kickLabel: 'KIÁLTÁS' };
  if (FE.st === 'freeze' && !FE.q && kidOnTop(6)) return { txt: 'Szóköz – apa bátorítása', kick: startQte, kickLabel: 'BÁTORÍTÁS' };
  return null;
}
function shout() {
  const d = G.petya; if (!FE.ln) FE.ln = makeLanyards(0.9);
  measure(); FE.st = 'wait'; FE.t = 0;
  say(G.petike, pick(['APA, GYERE FEL! CSAK NEM FÉLSZ?', 'Apa! Gyere fel! Vagy félsz?', 'Apa, gyáva nyúl vagy? Gyere fel!']), 2);
  d.path = null;
}

// ---------------------------------------------------------------- dad (followDad asks first: true – the scene moves him)
export function ferrataDadTick(dt) {
  if (!FE.st) return false;
  const d = G.petya, F = P(); FE.t += dt;
  if (FE.st === 'wait') {   // he looks up, offended
    d.targetHeading = Math.atan2(G.petike.pos.x - d.pos.x, G.petike.pos.z - d.pos.z); d.update(dt); ground(d);
    if (FE.t > 1.3) { say(d, pick(['Én? Félni? Na, figyelj csak!', 'Hogy én félek?! Na, majd meglátod!', 'Gyerekjáték. Nézd és tanulj!']), 2.2); FE.st = 'go'; FE.t = 0; d.walkTo([[F[0][0], F[0][2]]], 1.6); }
    return true;
  }
  if (FE.st === 'go') {   // to the foot of the ladder, clip in
    d.update(dt); ground(d);
    if (!d.path || Math.hypot(d.pos.x - F[0][0], d.pos.z - F[0][2]) < 0.12) {
      FE.st = 'up'; FE.s = 0; FE.t0 = G.clockT; FE.t = 0; d.path = null; sfx.climbStep();
      award('r3-ferrata', 1);
      say(d, pick(['Két kézzel fogni… a kantár bekattintva… Semmiség.', 'Na. Csak nem nézek le, és kész.']), 2.4);
    }
    return true;
  }
  if (FE.st === 'up') {   // up to the ledge, slower than Petyus
    climb(d, dt, 0.55);
    if (FE.s >= FE.sLedge) { FE.s = FE.sLedge; FE.st = 'freeze'; FE.t = 0; FE.lineT = 3.5; say(d, 'NEM NÉZEK LE! NEM NÉZEK LE!', 2.4); soundAt(d.pos.x, d.pos.z, () => sfx.shiver(), 1); }
    return true;
  }
  if (FE.st === 'freeze') {   // hugging the rock; Petyus may cheer him on (the beats: kidTick) – or he gives it up
    if (FE.s < FE.goal - 1e-3) climb(d, dt, 0.9, FE.goal); else hug(d, dt);
    if (!FE.q) {
      if ((FE.lineT -= dt) <= 0) { FE.lineT = 4.5; say(d, pick(['Ki tette ezt ilyen magasra?!', 'Petyus… szólj a hegyimentőknek…', 'Én innen nem megyek sehova.', 'Ez a vas mozog! Biztos, hogy mozog!', 'Jól vagyok. Csak… pihenek.']), 2.4); soundAt(d.pos.x, d.pos.z, () => sfx.shiver(), 1); }
      if (FE.t > 25) giveUp();
    }
    return true;
  }
  if (FE.st === 'climb') {   // the last stretch, all in one go
    climb(d, dt, 0.8);
    if (FE.s >= FE.len) atTop(d);
    return true;
  }
  if (FE.st === 'top') {   // made it: panting, knees shaking – „Pff. Gyerekjáték.”
    const t = FE.t, tp = topPt();
    d.pos.x = tp[0]; d.pos.z = tp[2]; d.targetHeading = d.heading = L.FERRATA.wallHeading + Math.PI;
    d.animate(dt, false, 0);
    const r = d.rig, sh = Math.max(0, 1 - t / 7) * Math.sin(t * 38);
    for (let i = 0; i < 2; i++) { r.knee[i].rotation.x = 0.28 + sh * 0.12; r.hip[i].rotation.x = -0.2; r.sh[i].rotation.x = -0.5; r.sh[i].rotation.z = (i ? -1 : 1) * 0.35; }
    d.sync(); d.rig.root.position.y = tp[1];
    if (t > 7.5) { say(d, pick(['Na jó. Most lemegyek – lassan. Nem mintha félnék.', 'Lemegyek, mielőtt… mármint mert éhes vagyok.']), 2.6); FE.st = 'down'; FE.t = 0; FE.ln.show(true, tp[0], tp[1], tp[2], false); sfx.climbStep(); }
    return true;
  }
  if (FE.st === 'down') {   // down the rail, then he waits at the foot again
    climb(d, dt, -0.7);
    if (FE.s <= 0) { FE.st = null; FE.ln.show(false); sfx.climbStep(); d.pos.x = F[0][0]; d.pos.z = F[0][2]; dadSt.waiting = false; ground(d); return false; }
    return true;
  }
  return false;
}
const ground = (d) => { d.rig.root.position.y = floorAt(d.pos.x, d.pos.z); };
// on the rail: s towards a goal (sp < 0: down), the climbing pose, the lanyards
function climb(d, dt, sp, goal) {
  const target = goal ?? (sp > 0 ? FE.len : 0), old = FE.s;
  FE.s = sp > 0 ? Math.min(target, FE.s + sp * dt) : Math.max(0, FE.s + sp * dt);
  const [x, y, z, vert] = railAt(P(), FE.s), moved = FE.s !== old;
  d.path = null; d.pos.x = x; d.pos.z = z; d.heading = d.targetHeading = L.FERRATA.wallHeading;
  if (moved) FE.ph += dt * 5;
  d.animate(dt, false, 0);
  climbPose(d.rig, FE.ph, L.FERRATA.ledge && Math.abs(y - L.FERRATA.ledge.y) < 0.02, vert);
  if (moved && Math.floor(FE.ph / Math.PI) !== Math.floor((FE.ph - dt * 5) / Math.PI)) soundAt(x, z, () => sfx.climbStep(), 0.9);
  d.sync(); d.rig.root.position.y = y;
  FE.ln.show(true, x, y, z, vert);
}
// frozen on the ledge: arms round the rock, knees shaking
function hug(d, dt) {
  const [x, y, z] = railAt(P(), FE.s), t = G.clockT;
  d.pos.x = x; d.pos.z = z; d.heading = d.targetHeading = L.FERRATA.wallHeading;
  d.animate(dt, false, 0);
  const r = d.rig, sh = Math.sin(t * 40) * 0.04;
  for (let i = 0; i < 2; i++) { r.sh[i].rotation.x = -1.55 + sh; r.sh[i].rotation.z = (i ? 1 : -1) * 0.75; r.hip[i].rotation.x = -0.15; r.knee[i].rotation.x = 0.3 + Math.sin(t * 34 + i) * 0.1; }
  d.sync(); d.rig.root.position.y = y + Math.sin(t * 30) * 0.008;
  FE.ln.show(true, x, y, z, false);
}
function atTop(d) {
  FE.st = 'top'; FE.t = 0; FE.ln.show(false); sfx.climbStep();
  const secs = G.clockT - FE.t0, fast = secs <= FAST, F = P(), foot = F[0];
  say(d, 'Pff. Gyerekjáték.', 2.4);
  setTimeout(() => say(G.petike, pick(['De remeg a lábad, apa!', 'Apa, te remegsz!', 'Hű, apa! Nagyon ügyes voltál!']), 2.2), 2600);
  setTimeout(() => { if (FE.st === 'top') say(d, pick(['Csak hideg van.', 'Ez nem remegés. Ez… izomláz.', 'Nem remeg. Táncol.']), 2.2); }, 4800);
  if (fast) {
    const n = applaud(foot[0], foot[2], 28);
    soundAt(foot[0], foot[2], () => sfx.applause(n ? 26 + n * 4 : 0), 1);
    const v = HIKE.vendor;
    if (v) setTimeout(() => { soundAt(v.pos.x, v.pos.z, () => sfx.wolfWhistle(), 1.2); say(v, pick(['Brávó, apuka!', 'Fiúúú! Ügyes, apuka!']), 2); }, 900);
    if (!n) setTimeout(() => say(G.petike, 'Bravó, apa! Taps neked!', 1.8), 1200);
    award('r3-ferrata', 3);
  } else award('r3-ferrata', 2);
}
function giveUp() {
  const d = G.petya; endQte();
  FE.st = 'down'; FE.t = 0;
  say(d, pick(['Jó, ennyi elég volt. Lemegyek.', 'Majd legközelebb. Ma… fáj a térdem.', 'Inkább lentről nézlek. Az is szép.']), 2.6);
  setTimeout(() => say(G.petike, pick(['Ne már, apa!', 'Gyáva nyúl!', 'Pedig majdnem fent voltál!']), 1.8), 1800);
}

// ---------------------------------------------------------------- Petyus at the top: the beats (move3.js asks first: true – he only cheers)
function startQte() {
  FE.q = { n: 0, miss: 0, next: 'L', t: 0, hit: false, msgT: 0, cheer: 0 };
  FE.goal = FE.s; G.jugAlt = press;
  say(G.petike, pick(['Apa, ne félj! Én is megcsináltam!', 'Gyerünk, apa! Csak a következő vasat fogd meg!']), 2.2);
  $('jLabel').textContent = 'bátorítás'; showUI(true); newBeat();
}
function endQte() { FE.q = null; G.jugAlt = null; setTimeout(() => { if (!FE.q) showUI(false); }, 1400); }
function showUI(on) { const el = $('juggle'); if (!el) return; el.style.display = on ? 'block' : 'none'; const t = $('jTouch'); if (t) t.style.display = on && isTouch ? 'flex' : 'none'; }
function newBeat() {
  const q = FE.q, keys = ['L', 'U', 'R']; let k = pick(keys); if (k === q.next && Math.random() < 0.6) k = pick(keys);
  q.next = k; q.t = 0; q.hit = false;
  $('jKey').textContent = JUG[k].sym; $('jPart').textContent = 'apa lép'; $('jCount').textContent = q.n + '/' + NEED;
}
function msg(t, c) { const el = $('jMsg'); el.textContent = t; el.style.color = c; FE.q.msgT = 0.8; }
function press(k) {
  const q = FE.q; if (!q || q.hit) return;
  const dtc = q.t - BEAT;
  if (dtc < -WIN) return miss('Korai!');
  if (k !== q.next) return miss('Rossz gomb!');
  q.hit = true; q.n++; q.cheer = 0.5;
  msg(Math.abs(dtc) < WIN * 0.35 ? 'Tökéletes!' : 'Jó!', Math.abs(dtc) < WIN * 0.35 ? '#7ddc5a' : '#ffd166');
  $('jCount').textContent = q.n + '/' + NEED;
  FE.goal = lerp(FE.sLedge, FE.len, q.n / (NEED + 1));
  if (q.n === 2 || q.n === 4 || Math.random() < 0.35) say(G.petike, pick(['Ügyes vagy, apa!', 'Még egy lépés!', 'Ne nézz le!', 'Fogd a vasat!', 'Mindjárt fent vagy!', 'Nagyon bátor vagy!']), 1.2);
  if (q.n >= NEED) { endQte(); FE.st = 'climb'; say(G.petya, pick(['Jövök… jövök… JÖVÖK!', 'Na jó. Megyek. Ne nézz így rám!']), 2); }
}
function miss(t) {
  const q = FE.q; msg(t, '#ff6b5b'); q.miss++; q.hit = true;
  FE.goal = Math.max(FE.sLedge, FE.goal - 0.35); FE.s = Math.min(FE.s, FE.goal);
  say(G.petya, pick(['JAAAJ!', 'Megcsúszott a lábam!!', 'Ne kiabálj, mert leesek!']), 1.4);
  soundAt(G.petya.pos.x, G.petya.pos.z, () => sfx.shiver(), 1);
  if (q.miss >= 3) { msg('Apa feladta…', '#ff6b5b'); giveUp(); }
}
export function ferrataKidTick(dt) {
  const q = FE.q; if (!q) return false;
  const a = G.petike, r = a.rig;
  q.t += dt;
  const ring = $('jRing'); ring.style.transform = 'scale(' + lerp(2.4, 1, clamp(q.t / BEAT, 0, 1)).toFixed(3) + ')';
  ring.classList.toggle('hot', Math.abs(q.t - BEAT) <= WIN);
  if (q.msgT > 0 && (q.msgT -= dt) <= 0) $('jMsg').textContent = '';
  if (!q.hit && q.t > BEAT + WIN) miss('Késő!');
  if (FE.q && q.hit && q.t >= BEAT + 0.15) newBeat();
  // he leans over the edge: one arm waving, the other on the cable – a jump of joy on each good beat
  a.heading = dampHeading(a.heading, L.FERRATA.wallHeading + Math.PI, dt); a.targetHeading = a.heading;
  a.animate(dt, false, 0);
  q.cheer = Math.max(0, q.cheer - dt);
  const w = Math.sin(G.clockT * 9);
  r.sh[0].rotation.x = -2.7 + w * 0.3; r.sh[0].rotation.z = 0.2;
  r.sh[1].rotation.x = q.cheer > 0 ? -2.8 : -0.8; r.sh[1].rotation.z = q.cheer > 0 ? -0.2 : 0;
  a.sync(); a.rig.root.position.y = me.y + Math.sin(Math.PI * clamp(q.cheer / 0.5, 0, 1)) * 0.12;
  return true;
}
function dampHeading(h, t, dt) { let d = t - h; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return h + d * Math.min(1, dt * 8); }
