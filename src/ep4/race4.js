// Petyus kalandjai – 4. rész: „Verseny a gáton”. Biciklin a gát aszfaltján egy biciklis mögé állva (0,6–3,2 m-re, a nyomában)
// szélárnyékba kerülsz: könnyebben gurulsz (G.rideBoost), és ha 1,2 mp-ig ott maradsz – vagy mellé érsz –, a biciklis versenyre
// kel: gyorsít („Versenyezünk, kölyök?”). Az országúti bringás versenyben gyorsabb Petyus legnagyobb tempójánál: csak
// szélárnyékból lehet megelőzni – a szélárnyékból kihúzódva a lendület még pár másodpercig kitart. Ha 2,5 m-rel elé kerülsz,
// nyertél; ha 15 m-nél jobban lemaradsz, vagy 30 mp alatt nem sikerül, vége. Ha az országútit győzöd le, és apa biciklin a
// közelben van, ő is versenyre kel: elhúz, a gát végénél nem kanyarodik, lerobog a rézsűn – egyenesen a szántásba (★★★).
// ★ lehagysz egy biciklist · ★★ az országúti bringást, szélárnyékból · ★★★ apa is versenyre kel, és a szántásban köt ki.
import { G } from '../state.js';
import { say, toast } from '../ui.js';
import { V3, clamp, damp, dampAngle, pick } from '../util.js';
import { sBell, soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { spawnFx } from '../actors.js';
import { award } from '../mischief.js';
import { heightAt } from '../ep3/terrain.js';
import { setMuddy, splatter } from '../ep3/outfit.js';
import * as L from './layout.js';
import { BIKE } from './world4.js';
import { LIFE } from './life4.js';
import { poseRide } from './ride4.js';

export const RC = { race: null, draft: 0, boost: 1, dad: null, cool: 0 };
const ROAD = 'Országúti bringás';
const RACE_TOP = (r) => (r.a.name === ROAD ? 8.4 : r.top < 3.5 ? 4.2 : 6.4);
const LINES = {
  start: ['Versenyezünk, kölyök?', 'Na, lássuk, mit tudsz!', 'Hohó, egy kihívó!'],
  startRoad: ['Szélárnyékban jössz, mi? Na, lássuk!', 'Engem nem előzöl meg, kis bajnok!'],
  draft: ['💨 Szélárnyék!', 'Szélárnyékban vagy – most gyorsíts (Shift)!'],
  win: ['Hű, de gyors vagy!', 'Na, ezt nem hittem volna!', 'Gratulálok, bajnok!'],
  winRoad: ['Ez… ez nem lehet! Egy kisfiú?!', 'Hát ez meg hogy?! Szélárnyékból… ügyes!'],
  lose: ['Majd legközelebb, kölyök!', 'Gyakorolj még egy kicsit!'],
  kidWin: ['Nyertem!! Nyertem!!', 'Hahá! Megelőztem!', 'Bajnok vagyok!'],
};
const onDike = (p) => p.z > L.DIKE.path0 - 0.6 && p.z < L.DIKE.path1 + 0.6;

// ---------- every frame while Petyus rides (stepEp4)
export function raceTick(dt) {
  const K = G.petike; RC.cool = Math.max(0, RC.cool - dt);
  RC.boost = damp(RC.boost, 1, 0.45, dt);   // (out of the slipstream: the momentum lasts a few seconds)
  if (!K.onBike || !onDike(K.pos)) { G.rideBoost = RC.boost; if (RC.race && !K.onBike) end(false); return; }
  const fx = Math.sin(K.heading), sp = K.rideSp || 0;
  // the slipstream: right behind a rider, going his way
  let drafting = null;
  for (const r of LIFE.riders) {
    if (fx * r.dir < 0.7 || r.sp < 2.5) continue;
    const behind = (r.x - K.pos.x) * r.dir, side = Math.abs(K.pos.z - r.z);
    if (behind > 0.6 && behind < 3.2 && side < 0.75) { drafting = r; break; }
  }
  if (drafting) { RC.boost = Math.min(1.32, RC.boost + dt * 0.8); if (RC.race) RC.race.drafted = true; }
  G.rideBoost = RC.boost;
  if (!RC.race) {
    if (RC.cool > 0) return;
    RC.draft = drafting ? RC.draft + dt : 0;
    let side = null;   // (or level with one, fast)
    for (const r of LIFE.riders) { const ah = (K.pos.x - r.x) * r.dir; if (fx * r.dir > 0.7 && ah > -1.2 && ah < 0.6 && Math.abs(K.pos.z - r.z) < 1.8 && sp > 4.5) side = r; }
    const r = RC.draft > 1.2 ? drafting : side;
    if (r) start(r, !!drafting);
    return;
  }
  // racing
  const R0 = RC.race, r = R0.r; R0.t += dt;
  if (drafting === r && !R0.saidDraft) { R0.saidDraft = true; toast(pick(LINES.draft), 2.5); }
  const ahead = (K.pos.x - r.x) * r.dir;
  if (Math.abs(ahead) > 40) { end(false); return; }   // (he rode on into the fog: back from the other end – no race)
  if (ahead > 2.5) { win(R0); return; }
  if (ahead < -15 || R0.t > 30 || Math.abs(K.pos.z - r.z) > 6) { say(r.a, pick(LINES.lose), 1.8); end(false); }
}
function start(r, drafted) {
  RC.race = { r, t: 0, drafted, top0: r.top, saidDraft: false };
  r.top = RACE_TOP(r); r.acc = 2.4; r.racing = true;
  say(r.a, pick(r.a.name === ROAD ? LINES.startRoad : LINES.start), 2);
  soundAt(r.x, r.z, () => { sBell(); setTimeout(sBell, 180); }, 0.8);   // (a double ring: on your marks)
}
function end(won) {
  const R0 = RC.race; if (!R0) return; const r = R0.r;
  r.top = R0.top0; r.acc = 0; r.racing = false; RC.race = null; RC.draft = 0; RC.cool = won ? 6 : 10;
}
function win(R0) {
  const r = R0.r, road = r.a.name === ROAD;
  say(r.a, pick(road ? LINES.winRoad : LINES.win), 2.2);
  setTimeout(() => say(G.petike, pick(LINES.kidWin), 1.6), 900);
  end(true);
  award('r4-verseny', road && R0.drafted ? 2 : 1);
  // dad was riding close behind: his turn now
  const P = G.petya;
  if (road && R0.drafted && P.onBike && !RC.dad && Math.hypot(P.pos.x - G.petike.pos.x, P.pos.z - G.petike.pos.z) < 40)
    setTimeout(() => { if (P.onBike && !RC.dad) startDad(r.dir); }, 1800);
}

// ---------- dad's race: he sprints past, misses the dike's bend, and rides down the slope into the ploughed field
function startDad(dir) {
  const P = G.petya;
  RC.dad = { st: 'sprint', t: 0, dir, sp: P.rideSp || 4, x0: P.pos.x };
  say(P, pick(['Na, most én jövök! FÉLRE!!', 'Ezt nézd meg, fiam! Apa is tud ám tekerni!!']), 2);
  setTimeout(() => say(G.angi, pick(['Petya, ne!', 'Petya, a derekad!']), 1.6), 1300);
}
// every frame for dad (ep4.js followParents asks first): true – busy with the race
export function raceDad(a, dt) {
  const D = RC.dad; if (!D || a !== G.petya) return false;
  D.t += dt; a.path = null;
  const T = BIKE.T, Dk = L.DIKE;
  if (D.st === 'sprint' || D.st === 'veer') {
    const x0 = a.pos.x, z0 = a.pos.z;
    if (D.st === 'sprint') {
      D.sp = damp(D.sp, 9.6, 1.2, dt);
      const tz = (Dk.path0 + Dk.path1) / 2 + 0.6 * D.dir;
      a.heading = dampAngle(a.heading, Math.atan2(D.dir, (tz - a.pos.z) * 0.6), 5, dt);
      const past = (a.pos.x - G.petike.pos.x) * D.dir;   // (past Petyus by a few metres – or the dike runs out)
      const edge = D.dir > 0 ? a.pos.x > L.BOUNDS.x1 - 18 : a.pos.x < L.BOUNDS.x0 + 22;
      if ((past > 7 && D.t > 2.5) || D.t > 12 || edge) { D.st = 'veer'; D.t = 0; say(a, pick(['A KANYAR!! Hol a fék?!', 'HOPPÁ!! Jaj, jaj, jaaaj!']), 1.8); }
    } else {   // straight on, down the slope (south), faster and faster
      a.heading = dampAngle(a.heading, Math.atan2(D.dir * 0.45, 1), 3, dt);
      D.sp = Math.min(11, D.sp + dt * 1.5);
      if (a.pos.z > L.TRACK.z1 + 2.2) {   // into the furrows: stuck – over the bar
        D.st = 'crash'; D.t = 0;
        soundAt(a.pos.x, a.pos.z, () => { sfx.thud(2); sfx.mud(); sfx.bikeDown(); }, 1);
        for (let i = 0; i < 18; i++) spawnFx(new V3(a.pos.x, heightAt(T, a.pos.x, a.pos.z) + 0.3, a.pos.z + 0.6), new V3((Math.random() - 0.5) * 3, 2 + Math.random() * 2.5, Math.random() * 2), pick([0x4a3520, 0x5a4128, 0x6b5233]), 0.09, 1.2, 9, true);
        setMuddy(a.rig, 0.8); splatter(a.rig, 8);
        say(a, 'ÁÁÁÁÁ!!', 1.2);
        setTimeout(() => { award('r4-verseny', 3); }, 1200);
      }
    }
    a.pos.x += Math.sin(a.heading) * D.sp * dt; a.pos.z += Math.cos(a.heading) * D.sp * dt;
    a.pos.x = clamp(a.pos.x, L.BOUNDS.x0 + 4, L.BOUNDS.x1 - 4);
    a.targetHeading = a.heading; a.rideSp = D.sp;
    a.animate(dt, false, 0);
    poseRide(a, Math.hypot(a.pos.x - x0, a.pos.z - z0), D.st === 'veer' ? Math.sin(D.t * 9) * 0.12 : 0);
    a.rig.root.position.y = heightAt(T, a.pos.x, a.pos.z);
    return true;
  }
  if (D.st === 'crash') {   // tipped over in the furrows, the bike on its side
    const k = Math.min(1, D.t / 0.35);
    a.rideSp = 0; a.animate(dt, false, 0); poseRide(a, 0, 0);
    a.rig.root.rotation.z = -1.25 * k; a.rig.root.position.y = heightAt(T, a.pos.x, a.pos.z) + 0.25 * k;
    if (D.t > 2.4 && !D.said) {
      D.said = true;
      say(G.angi, pick(['PETYA!! Jól vagy?!', 'Jaj, Petya! Megütötted magad?']), 2);
      setTimeout(() => say(a, pick(['Semmi baj… csak… megnéztem a szántást.', 'Ez… direkt volt. Edzés.']), 2.4), 2200);
      setTimeout(() => say(G.petike, pick(['Hahaha! Apa, csupa sár vagy!', 'Én nyertem, apa!']), 1.8), 4800);
    }
    if (D.t > 6.5) { D.st = 'up'; D.t = 0; a.rig.root.rotation.z = 0; }
    return true;
  }
  if (D.st === 'up') {   // back on his feet, he wipes the mud off, then follows again
    a.rideSp = 0; a.animate(dt, false, 0); poseRide(a, 0, 0); a.rig.root.position.y = heightAt(T, a.pos.x, a.pos.z);
    if (D.t > 1.5) { RC.dad = null; a.rig.root.rotation.z = 0; }
    return true;
  }
  return false;
}
