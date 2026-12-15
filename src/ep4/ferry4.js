// Petyus kalandjai – 4. rész: „Komp a túlpartra”. A kis kompot egy kifeszített kötélen kézzel kell húzni. A kompkikötő végén
// gyalog (bicikli nélkül) E – fel a kompra (ha apa 4 m-en belül van, ő is felszáll); a kötél húzása ütemre (← → felváltva,
// a dekázás felületén – G.jugAlt): találatonként ~1,2 m a folyó közepe felé (a túlpart a ködben). A közepén: ★, és ha apa a
// parton maradt, kiabál (★★); aztán Petyus visszahúzza. Ha apa a parton maradt, utána ő is kipróbálja: felszáll és húzza magát
// – ha közben Petyus a kikötő kötélbakjánál E-vel kiakasztja a kötelet, a komp megáll, apa a vízen ragad (★★★, ha már 4 m-nél
// kijjebb volt); a csónakos bácsi vontatja vissza (river4.js boatGoTo).
import { G } from '../state.js';
import { isTouch } from '../input.js';
import { JUG } from '../activities/juggle.js';
import { say } from '../ui.js';
import { $, clamp, damp, lerp, pick } from '../util.js';
import { soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { award } from '../mischief.js';
import * as L from './layout.js';
import { BIKE } from './world4.js';
import { RIVER4, boatGoTo, boatRelease } from './river4.js';

const F = L.FERRY, DOCK = F.raft.z, MID = DOCK - 12, LV = L.RIVER.level, DECK = LV + 0.15;
const BOARD = [F.raft.x, F.z0 + 0.4], POST = [F.raft.x + 0.9, F.z1 - 0.5], SHORE = [[F.raft.x - 0.9, F.z0 + 1.6], [F.raft.x + 0.4, F.z0 + 2.4]];
const NEED = 10, BEAT = 0.75, WIN = 0.24, STEP = (DOCK - MID) / NEED;
export const FY = { st: null, z: DOCK, goal: DOCK, q: null, dadOn: false, t: 0, got: 0, dadTry: false };

const raftZ = (z) => { FY.z = z; if (BIKE.raft) BIKE.raft.position.z = z; };
const onRaft = (a, dx, dz) => { a.pos.x = F.raft.x + dx; a.pos.z = FY.z + dz; a.rig.root.position.y = DECK; };

// ---------- the beats: hand over hand, ← → in turn (the juggling UI)
function showUI(on) { const el = $('juggle'); if (!el) return; el.style.display = on ? 'block' : 'none'; const t = $('jTouch'); if (t) t.style.display = on && isTouch ? 'flex' : 'none'; }
function startQte() { FY.q = { n: 0, next: 'L', t: 0, hit: false, msgT: 0 }; G.jugAlt = press; $('jLabel').textContent = 'kötélhúzás'; showUI(true); newBeat(); }
function endQte() { FY.q = null; G.jugAlt = null; setTimeout(() => { if (!FY.q) showUI(false); }, 1200); }
function newBeat() { const q = FY.q; q.next = q.next === 'L' ? 'R' : 'L'; q.t = 0; q.hit = false; $('jKey').textContent = JUG[q.next].sym; $('jPart').textContent = q.next === 'L' ? 'bal kéz' : 'jobb kéz'; $('jCount').textContent = q.n + '/' + NEED; }
function msg(t, c) { const el = $('jMsg'); el.textContent = t; el.style.color = c; FY.q.msgT = 0.7; }
function press(k) {
  const q = FY.q; if (!q || q.hit) return;
  const d = q.t - BEAT;
  if (d < -WIN) return miss('Korai!');
  if (k !== q.next) return miss('Rossz kéz!');
  q.hit = true; q.n++; FY.goal = DOCK - q.n * STEP; FY.pull = 0.4;
  msg(Math.abs(d) < WIN * 0.35 ? 'Tökéletes!' : 'Jó!', Math.abs(d) < WIN * 0.35 ? '#7ddc5a' : '#ffd166');
  soundAt(F.raft.x, FY.z, () => sfx.creak(), 0.5);
  $('jCount').textContent = q.n + '/' + NEED;
  if (q.n >= NEED) endQte();
}
function miss(t) { const q = FY.q; msg(t, '#ff6b5b'); q.hit = true; FY.goal = Math.min(DOCK, FY.goal + STEP * 0.5); }

// ---------- Petyus (ep4.js movePetyus4 asks first): true – he is on the raft (or the prompt is set here)
export function ferryKid(dt, me, setPrompt) {
  const a = G.petike;
  if (FY.st === 'kid' || FY.st === 'back') { kidTick(a, dt, me); return true; }
  return false;
}
// the prompts on the landing (park4.js footActions asks): E – aboard, E at the post – unhooking the rope
export function ferryAction(a) {
  if (a.onBike || a.seat) return '';
  if (!FY.st && Math.hypot(a.pos.x - BOARD[0], a.pos.z - BOARD[1]) < 1.5) {
    if (a.bike) return 'A biciklit hagyd a parton (F), úgy szállj fel a kompra!';
    if (G.usePressed) { G.usePressed = false; board(a); return ''; }
    return 'E – fel a kompra';
  }
  if (FY.st === 'dadOut' && !FY.unhooked && Math.hypot(a.pos.x - POST[0], a.pos.z - POST[1]) < 1.4) {
    if (G.usePressed) { G.usePressed = false; unhook(); return ''; }
    return 'E – a kötél kiakasztása';
  }
  return '';
}
function board(a) {
  const P = G.petya;
  FY.st = 'kid'; FY.goal = DOCK; FY.t = 0; FY.dadOn = Math.hypot(P.pos.x - a.pos.x, P.pos.z - a.pos.z) < 4 && !P.bike && !P.onBike;
  soundAt(a.pos.x, a.pos.z, () => sfx.climbStep(), 0.7);
  say(a, pick(['Átmegyek a túlpartra!', 'Kapitány Petyus fedélzetre lép!']), 1.8);
  if (FY.dadOn) setTimeout(() => say(P, 'Várj, én is jövök! Egyedül nem mész!', 2), 1200);
  else setTimeout(() => say(P, 'Petyus! Hova mész?!', 1.6), 1500);
  startQte();
}
function kidTick(a, dt, me) {
  FY.t += dt; FY.pull = Math.max(0, (FY.pull || 0) - dt);
  const q = FY.q;
  if (q) {   // the ring closing, late beats
    q.t += dt;
    const ring = $('jRing'); ring.style.transform = 'scale(' + lerp(2.4, 1, clamp(q.t / BEAT, 0, 1)).toFixed(3) + ')';
    ring.classList.toggle('hot', Math.abs(q.t - BEAT) <= WIN);
    if (q.msgT > 0 && (q.msgT -= dt) <= 0) $('jMsg').textContent = '';
    if (!q.hit && q.t > BEAT + WIN) miss('Késő!');
    if (FY.q && q.hit && q.t >= BEAT + 0.12) newBeat();
  }
  if (FY.st === 'kid') {
    raftZ(damp(FY.z, FY.goal, 2.2, dt));
    if (!q && FY.z < MID + 0.3) reachMid();
  } else {   // back: hand over hand to the landing
    FY.pull = 0.4 * (Math.sin(FY.t * 6) > 0 ? 1 : 0.5);
    raftZ(Math.min(DOCK, FY.z + 1.6 * dt));
    if (FY.z >= DOCK - 0.01) { land(a); return; }
  }
  // he stands at the pulley, facing the rope's way (north), hands up on the rope in turn
  onRaft(a, 0.35, 0.3); a.heading = a.targetHeading = Math.PI; a.animate(dt, false, 0);
  const k = Math.sin(FY.t * 7) * (FY.pull > 0 ? 1 : 0.2);
  a.rig.sh[0].rotation.set(-2.1 + k * 0.4, 0, 0.2); a.rig.sh[1].rotation.set(-2.1 - k * 0.4, 0, -0.2); a.sync();
  a.rig.root.position.y = DECK; if (me) me.y = DECK;
}
function reachMid() {
  FY.st = 'back'; FY.t = 0;
  const a = G.petike, P = G.petya;
  say(a, pick(['A Duna közepén vagyok!', 'Itt a köd… a túlpartot nem is látom!']), 2);
  award('r4-komp', 1);
  if (!FY.dadOn) {
    setTimeout(() => say(P, 'PETYUS!! GYERE VISSZA AZONNAL!!', 2.2), 1400);
    setTimeout(() => say(G.angi, 'Petya, nyugi… látod, ügyesen húzza!', 2), 3600);
    award('r4-komp', 2); FY.dadTry = true;
  } else setTimeout(() => say(P, 'Hű… szép innen a Duna. De most már vissza!', 2.2), 1400);
}
function land(a) {
  FY.st = null; FY.dadOn = false; raftZ(DOCK);
  a.place(BOARD[0], BOARD[1] + 0.6); a.rig.root.position.y = LV + 0.25;
  say(a, 'Megérkeztünk!', 1.4);
  if (FY.dadTry) {   // dad's turn: he wants to try it too
    FY.dadTry = false;
    setTimeout(() => { if (FY.st) return; say(G.petya, 'Na, ezt én is kipróbálom! Te maradj a parton, Petyus!', 2.4); FY.st = 'dadGo'; FY.t = 0; }, 2500);
  }
}
function unhook() {
  FY.unhooked = true; const a = G.petike;
  soundAt(POST[0], POST[1], () => sfx.creak(), 0.9);
  say(a, pick(['Hupsz… kiakadt a kötél!', 'Hihihi…']), 1.4);
  FY.st = 'stuck'; FY.t = 0; FY.back = false;   // (the raft stops where it is)
  if (FY.z < DOCK - 4) award('r4-komp', 3);
  else FY.near = true;   // (still by the landing: dad grumbles, Petyus hooks it back)
}

// ---------- the parents (ep4.js followParents asks first): true – busy with the ferry
export function ferryParent(a, dt) {
  const P = G.petya, aboard = a === P && (FY.dadOn && (FY.st === 'kid' || FY.st === 'back') || ['dadOut', 'stuck', 'tow'].includes(FY.st));
  if (aboard) { dadAboard(a, dt); return true; }
  if (a === P && FY.st === 'dadGo') {   // dad walks out to the raft, then steps on
    a.path = null; const d = Math.hypot(a.pos.x - BOARD[0], a.pos.z - BOARD[1]);
    if (d > 0.4) { a.targetHeading = Math.atan2(BOARD[0] - a.pos.x, BOARD[1] - a.pos.z); a.pos.x += (BOARD[0] - a.pos.x) / d * Math.min(d, 1.8 * dt); a.pos.z += (BOARD[1] - a.pos.z) / d * Math.min(d, 1.8 * dt); a.heading = a.targetHeading; a.animate(dt, true, 1.8); a.sync(); }
    else { FY.st = 'dadOut'; FY.t = 0; FY.unhooked = false; soundAt(a.pos.x, a.pos.z, () => sfx.climbStep(), 0.7); }
    return true;
  }
  if (FY.st && FY.st !== 'dadGo') {   // the raft is out: the rest wait on the landing, watching it
    const i = a === P ? 0 : 1, [sx, sz] = SHORE[i], d = Math.hypot(a.pos.x - sx, a.pos.z - sz);
    if (d > 0.3) { if (!a.path) a.walkTo([[sx, sz]], 2.4); a.update(dt); }
    else { a.path = null; a.targetHeading = Math.atan2(F.raft.x - a.pos.x, FY.z - a.pos.z); a.update(dt); }
    return true;
  }
  return false;
}
function dadAboard(a, dt) {
  FY.t += dt;
  const pulling = FY.st === 'dadOut';
  if (pulling) {   // dad pulls himself out to the middle and back (unless the rope is unhooked)
    if (!FY.back) { raftZ(Math.max(MID, FY.z - 1.2 * dt)); if (FY.z <= MID + 0.01) { FY.back = true; say(a, 'Na ugye! Apa is tudja!', 1.8); } }
    else { raftZ(Math.min(DOCK, FY.z + 1.2 * dt)); if (FY.z >= DOCK - 0.01) { FY.st = null; FY.back = false; a.place(BOARD[0], BOARD[1] + 0.6); say(a, 'Ennyi. Semmiség.', 1.6); return; } }
  }
  if (FY.st === 'stuck' && FY.near) {   // by the landing: no need for the boatman
    if (FY.t > 0.5 && !FY.said) { FY.said = true; say(a, 'Petyus! Akaszd vissza a kötelet!', 1.8); setTimeout(() => say(G.petike, 'Jó, jó… visszaakasztom!', 1.6), 1800); }
    if (FY.t > 3.5) { FY.st = 'dadOut'; FY.near = false; FY.said = false; FY.unhooked = false; FY.back = true; }
  } else if (FY.st === 'stuck') {
    if (FY.t > 0.6 && !FY.said) { FY.said = true; say(a, 'HÉ!! Nem megy!! PETYUS!! A KÖTÉL!!', 2.2); setTimeout(() => say(G.angi, pick(['Hahaha! Petya, a Duna kapitánya!', 'Jaj, Petya… hihihi!']), 2), 2400); setTimeout(() => say(a, 'Segítség! Valaki! Itt ragadtam a víz közepén!', 2.4), 5000); }
    if (FY.t > 9) {   // the boatman comes and tows him in
      FY.st = 'tow'; FY.t = 0; FY.said = false;
      const B = RIVER4.boat;
      if (B && Math.hypot(B.x - F.raft.x, B.z - FY.z) > 24) { B.x = F.raft.x + (B.x < F.raft.x ? -22 : 22); B.z = FY.z - 3; }   // (from far off: he was rowing nearby)
      if (B) boatGoTo([[B.x, FY.z - 4], [F.raft.x - 2.2, FY.z]], Math.PI, () => { FY.towing = true; say(B.man, pick(['Kapaszkodjon, uram! Behúzom!', 'Na, megint egy kapitány…']), 2); });
      else FY.towing = true;
    }
  }
  if (FY.st === 'tow' && FY.towing) {
    raftZ(Math.min(DOCK, FY.z + 0.9 * dt));
    const B = RIVER4.boat; if (B) { B.x = F.raft.x - 2.2; B.z = FY.z; }
    if (FY.z >= DOCK - 0.01) {
      FY.st = null; FY.towing = false; FY.unhooked = false; boatRelease(); a.place(BOARD[0], BOARD[1] + 0.6);
      say(a, 'Köszönöm… Petyus, erről még beszélünk.', 2.2);
      return;
    }
  }
  // on the deck, at the pulley: hands on the rope (pulling – or tugging at it in vain)
  onRaft(a, FY.st === 'kid' || FY.st === 'back' ? -0.5 : 0.35, FY.st === 'kid' || FY.st === 'back' ? 1.2 : 0.3);
  a.path = null; a.heading = a.targetHeading = Math.PI; a.animate(dt, false, 0);
  const k = Math.sin(FY.t * (FY.st === 'stuck' ? 12 : 6));
  if (FY.st === 'kid' || FY.st === 'back') a.rig.sh[0].rotation.set(-0.2, 0, 0.1);
  else { a.rig.sh[0].rotation.set(-2.1 + k * 0.4, 0, 0.2); a.rig.sh[1].rotation.set(-2.1 - k * 0.4, 0, -0.2); }
  a.sync(); a.rig.root.position.y = DECK;
}
