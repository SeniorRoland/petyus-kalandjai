// Petyus kalandjai – 4. rész, csibészség: „Tócsafröccs”. Az erdei ösvény tócsáin (L.PUDDLES) biciklivel gyorsan áthajtva
// sárfröccs csap oldalra és hátra: akit 3,2 m-en belül ér (apa, anya, egy túrázó az ösvényen), sáros lesz – a nadrágja
// (setMuddy) és foltok a kabátján (splatter). Egy áthajtás = a tócsába érkezéstől a kijutásig; a végén pontoz:
// ★ apa sáros · ★★ apa és anya is (bármikor) · ★★★ apa, anya és egy túrázó egyetlen áthajtással.
import { spawnFx } from '../actors.js';
import { G } from '../state.js';
import { say } from '../ui.js';
import { V3, pick, R } from '../util.js';
import { soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { award } from '../mischief.js';
import { setMuddy, splatter } from '../ep3/outfit.js';
import { LIFE } from './life4.js';
import * as L from './layout.js';

const SPEED = 3;        // (m/s – slower than this: only a squelch, no spray)
const REACH = 3.2;      // (the spray's reach, m; more than 1.5 m ahead of him: dry)
export const PD = { pass: null, sprayT: 0, best: 0, dad: false, mom: false, hikers: 0, quiet: 0 };   // (quiet: the parents' small talk waits – ep4.js)

const LINES = {
  dad: ['PETYUS!! Csupa sár lettem!', 'Na ne… a dzsekim!', 'Hát ez gyönyörű…'],
  dadAgain: ['Már úgyis mindegy…', 'Ezt még megbeszéljük, fiam!', 'Köszönöm, ennyi elég lesz!'],
  mom: ['A NEGYVENEZRES KABÁTOM!!', 'PETYUS!! Ezt ki fogja kimosni?!', 'Jaj, ne! Most vettem!'],
  momAgain: ['Petyus, elég legyen!!', 'Még egyszer, és gyalog mész haza!'],
  hiker: ['Köszönöm szépen…', 'Nagyon kedves, kisfiam, köszönöm…', 'Pont erre vágytam ma…'],
  kid: ['Hoppá!', 'Bocsi!', 'Nem direkt volt!'],
};

function sprayAt(a, big) {
  const h = a.heading, fx = Math.sin(h), fz = Math.cos(h), sx = fz, sz = -fx;   // (sideways: perpendicular to his way)
  const N = big ? 26 : 8;
  for (let i = 0; i < N; i++) {
    const side = i % 2 ? 1 : -1, out = R(1.5, 4.2), back = R(0.5, 2.6);
    const vel = new V3(sx * side * out - fx * back, R(1.8, 4), sz * side * out - fz * back);
    spawnFx(new V3(a.pos.x + R(-0.2, 0.2), a.pos.y + 0.15, a.pos.z + R(-0.2, 0.2)), vel, pick([0x4a3520, 0x5a4128, 0x6b5233, 0x7d8a8a]), R(0.06, 0.13), R(0.6, 1.1), 9, true);
  }
  soundAt(a.pos.x, a.pos.z, () => (big ? sfx.splash(0.8) : sfx.mud()), 1);
}
function hitBy(a, who) {   // in reach of the spray: near, not ahead
  const kid = G.petike, dx = who.pos.x - kid.pos.x, dz = who.pos.z - kid.pos.z, d = Math.hypot(dx, dz);
  if (d > REACH) return false;
  return dx * Math.sin(kid.heading) + dz * Math.cos(kid.heading) < 1.5;
}
function soil(who, k) { setMuddy(who.rig, k); splatter(who.rig, 5); }

function endPass() {
  const p = PD.pass; PD.pass = null; if (!p || !p.any) return;
  const v = p.dad && p.mom && p.hiker ? 3 : PD.dad && PD.mom ? 2 : PD.dad ? 1 : 0;
  if (v > PD.best) { PD.best = v; setTimeout(() => award('r4-tocsa', v, { hiker: !!p.hiker }), 900); }
}

export function puddleTick(dt) {
  const a = G.petike;
  PD.quiet = Math.max(0, PD.quiet - dt);
  const pud = a.onBike ? L.PUDDLES.find(([x, z, r]) => Math.hypot(a.pos.x - x, a.pos.z - z) < r + 0.1) : null;
  if (!pud) { if (PD.pass) endPass(); return; }
  const sp = a.rideSp || 0;
  if (!PD.pass) {   // in: a pass begins – fast enough, a spray
    PD.pass = { fast: sp > SPEED, any: false, dad: false, mom: false, hiker: false };
    PD.sprayT = 0;
    if (!PD.pass.fast) { soundAt(a.pos.x, a.pos.z, () => sfx.mud(), 0.8); return; }
  }
  const p = PD.pass; if (!p.fast || sp < 1.5) return;
  if ((PD.sprayT -= dt) > 0) return;
  PD.sprayT = 0.14; sprayAt(a, true);
  // whoever is in reach: mud on their legs and blots on their clothes
  const d = G.petya, m = G.angi;
  if (!p.dad && hitBy(a, d)) {
    p.dad = p.any = true; soil(d, 1); PD.quiet = 6;
    const line = pick(PD.dad ? LINES.dadAgain : LINES.dad); setTimeout(() => say(d, line, 2.2), 350);
    PD.dad = true;
  }
  if (!p.mom && hitBy(a, m)) {
    p.mom = p.any = true; soil(m, 1); PD.quiet = 6;
    const line = pick(PD.mom ? LINES.momAgain : LINES.mom); setTimeout(() => say(m, line, 2.4), 550);
    if (PD.dad && !PD.mom && !p.dad) setTimeout(() => say(d, 'Most már ketten vagyunk, drágám…', 2.2), 2800);
    PD.mom = true;
  }
  if (!p.hiker) for (const h of LIFE.hikers) if (hitBy(a, h.a)) {
    p.hiker = p.any = true; soil(h.a, 1); PD.hikers++;
    setTimeout(() => say(h.a, pick(LINES.hiker), 2.2), 450);
    break;
  }
  if (p.any && !p.kidSaid) { p.kidSaid = true; setMuddy(a.rig, 0.45); setTimeout(() => say(a, pick(LINES.kid), 1.2), 1300); }
}
