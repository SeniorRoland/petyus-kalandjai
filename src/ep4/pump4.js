// Petyus kalandjai – 4. rész: „Pumpapálya-bajnok”. A faluszéli pumpapályán (ellipszis, 8 földhalommal – terrain4.js pumpAt)
// biciklivel nem lehet tekerni (G.noPedal → ride4.js), csak lendületet venni: lejtőn lefelé Shift – pumpálás – gyorsít,
// felfelé a lendület fogy; ha túl lassú egy emelkedőn, elesik (leszáll). Halom tetején Szóköz – ugrás (G.pumpHop: ilyenkor a
// csengő nem szól). Egy kör = a pálya körbejárása egy irányba, esés nélkül. Ha Petyus megcsinálta a 3 ugrást egy körben, és
// apa biciklin a közelben van, ő is kipróbálja: körbemegy, a keleti nagy halmon túl nagyot ugrik, és a bokorban köt ki.
// ★ 1 kör esés nélkül · ★★ 3 ugrás egy körben · ★★★ apa a bokorban.
import { G } from '../state.js';
import { say } from '../ui.js';
import { V3, R, clamp, damp, dampAngle, pick } from '../util.js';
import { soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { spawnFx } from '../actors.js';
import { award } from '../mischief.js';
import { heightAt } from '../ep3/terrain.js';
import * as L from './layout.js';
import { pumpAt } from './terrain4.js';
import { BIKE } from './world4.js';
import { dismountBike, mountBike, poseRide } from './ride4.js';

const P = L.PUMP;
export const BUSH = [P.x + P.rx + 3.2, P.z + 0.6];   // (the bush past the east end – world4.js puts it there)
export const PU = { on: false, th0: 0, lastTh: 0, run: 0, jumps: 0, air: 0, vy: 0, laps: 0, dad: null, fallT: 0 };
const onTrack = (x, z) => pumpAt(P, x, z).d < P.w + 0.35;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const crest = (th) => Math.sin(th * 8) > 0.75 || Math.abs(wrap(th)) < 0.28;   // (a mound's top – or the big one, east)

// ---------- every frame (stepEp4, while playing, after Petyus moved); me: ep4's movement state (me.y)
export function pumpTick(dt, me) {
  const a = G.petike, T = BIKE.T;
  const on = a.onBike && onTrack(a.pos.x, a.pos.z);
  G.noPedal = on; G.pumpHop = on && crest(pumpAt(P, a.pos.x, a.pos.z).th) && PU.air <= 0;
  if (on && !PU.on) { PU.on = true; const th = pumpAt(P, a.pos.x, a.pos.z).th; PU.lastTh = th; PU.run = 0; PU.jumps = 0; a.rideSp = Math.max(a.rideSp || 0, 2.5); say(a, pick(['Pumpapálya!', 'Na, lássuk!']), 1.2); }
  if (!on && PU.on && PU.air <= 0) { PU.on = false; }
  if (PU.on) {
    const th = pumpAt(P, a.pos.x, a.pos.z).th, d = wrap(th - PU.lastTh); PU.lastTh = th; PU.run += d;
    // the slope ahead: down – Shift pumps, speeding up; up – slowing (gravity)
    const fx = Math.sin(a.heading), fz = Math.cos(a.heading), h0 = heightAt(T, a.pos.x, a.pos.z), s = (heightAt(T, a.pos.x + fx * 0.4, a.pos.z + fz * 0.4) - h0) / 0.4;
    let sp = a.rideSp || 0;
    sp += sp * 0.9 * dt;   // (ride4.js coasts it down without pedalling: give it back – the track is smooth)
    if (PU.air <= 0) {
      sp -= s * 7 * dt;
      const pump = G.pumpKey && s < -0.05;
      if (pump) { sp += 5 * dt; if ((PU.pumpFx = (PU.pumpFx || 0) - dt) <= 0) { PU.pumpFx = 0.25; soundAt(a.pos.x, a.pos.z, () => sfx.squelch && sfx.squelch(), 0.2); } }
      sp -= 0.25 * dt;
    }
    sp = clamp(sp, 0, 9); a.rideSp = sp;
    // a stall on the way up: over he goes
    if (sp < 0.7 && s > 0.1 && PU.air <= 0) { fall(a); return; }
    // the lap: round once, one way
    if (Math.abs(PU.run) >= Math.PI * 2) {
      PU.laps++; PU.run = 0;
      say(a, pick(['Egy kör! Meg se álltam!', 'Kör megvan!']), 1.4); award('r4-pumpa', PU.jumps >= 3 ? 2 : 1);
      if (PU.jumps >= 3) setTimeout(() => dadWants(), 1500);
      PU.jumps = 0;
    }
    // the jump: Space on a crest
    if (G.kickPressed && G.pumpHop && sp > 3) { G.kickPressed = false; PU.air = 0.01; PU.vy = 2.4 + sp * 0.15; PU.y = 0; soundAt(a.pos.x, a.pos.z, () => sfx.jump(), 0.8); }
  }
  if (PU.air > 0) {   // in the air: up and down over the ground
    PU.air += dt; PU.vy -= 9.8 * dt; PU.y = Math.max(0, (PU.y || 0) + PU.vy * dt);
    a.rig.root.position.y += PU.y; if (me) me.airY = PU.y;
    if (PU.y <= 0 && PU.vy < 0) { PU.air = 0; PU.jumps++; soundAt(a.pos.x, a.pos.z, () => sfx.thud(0.7), 0.7); if (PU.jumps >= 1) say(a, PU.jumps >= 3 ? 'Három ugrás!!' : PU.jumps === 2 ? 'Kettő!' : 'Hopp!', 1); }
  }
  PU.fallT = Math.max(0, PU.fallT - dt);
}
function fall(a) {
  PU.on = false; PU.run = 0; PU.jumps = 0; PU.air = 0; G.noPedal = false;
  soundAt(a.pos.x, a.pos.z, () => sfx.thud(1), 0.8);
  dismountBike(a); say(a, pick(['Hoppá! Elfogyott a lendület…', 'Ajjaj… lecsúsztam.', 'Lendület kell! Lefelé pumpálni!']), 1.8);
}

// ---------- dad's go: round the track, a huge jump off the big mound – into the bush
function dadWants() {
  const D = G.petya;
  if (PU.dad || !D.onBike || Math.hypot(D.pos.x - P.x, D.pos.z - P.z) > 22) return;
  PU.dad = { st: 'go', t: 0, th: Math.PI, sp: 4 };
  say(D, pick(['Félre, fiam! Most megmutatom, hogy kell!', 'Na, ezt apa is tudja! Nézd és tanulj!']), 2.2);
  setTimeout(() => say(G.angi, 'Petya, vigyázz a derekadra!', 1.8), 1800);
}
// every frame for dad (ep4.js followParents asks first): true – busy with it
export function pumpDad(a, dt) {
  const S = PU.dad; if (!S || a !== G.petya) return false;
  S.t += dt; a.path = null;
  const T = BIKE.T;
  if (S.st === 'go') {   // over to the track's west end, then round it (clockwise in the top view: th decreasing → the east end last)
    const tx = P.x + P.rx * Math.cos(S.th), tz = P.z + P.rz * Math.sin(S.th);
    const dx = tx - a.pos.x, dz = tz - a.pos.z, d = Math.hypot(dx, dz);
    if (d > 0.6 && !S.onIt) { a.heading = dampAngle(a.heading, Math.atan2(dx, dz), 5, dt); const st = Math.min(d, 4 * dt); a.pos.x += dx / d * st; a.pos.z += dz / d * st; poseRide(a, st); a.rig.root.position.y = heightAt(T, a.pos.x, a.pos.z); return true; }
    S.onIt = true; S.sp = Math.min(8.5, S.sp + dt * 1.2);
    const r = Math.hypot(P.rx * Math.sin(S.th), P.rz * Math.cos(S.th)) || 1, x0 = a.pos.x, z0 = a.pos.z;
    S.th -= S.sp / r * dt;
    a.pos.x = P.x + P.rx * Math.cos(S.th); a.pos.z = P.z + P.rz * Math.sin(S.th);
    a.heading = Math.atan2(a.pos.x - x0, a.pos.z - z0); a.targetHeading = a.heading;
    poseRide(a, Math.hypot(a.pos.x - x0, a.pos.z - z0)); a.rig.root.position.y = heightAt(T, a.pos.x, a.pos.z);
    if (S.th < -Math.PI * 2 + 0.25 && S.th > -Math.PI * 2 - 0.1) {   // the big mound, east: up he goes – far too far
      S.st = 'fly'; S.t = 0; S.from = [a.pos.x, a.pos.z]; S.y0 = a.rig.root.position.y;
      say(a, 'JIHÁÁÁÁ!!', 1.2); soundAt(a.pos.x, a.pos.z, () => sfx.jump(), 1);
    }
    return true;
  }
  if (S.st === 'fly') {   // an arc out east, into the bush
    const k = Math.min(1, S.t / 1.3), [fx, fz] = S.from;
    a.pos.x = fx + (BUSH[0] - fx) * k; a.pos.z = fz + (BUSH[1] - fz) * k;
    a.rig.root.position.y = S.y0 + Math.sin(k * Math.PI) * 2.6 - k * 0.5;
    a.rig.root.rotation.x = -k * 0.6;
    poseRide(a, 0.1);
    a.rig.root.position.y = S.y0 + Math.sin(k * Math.PI) * 2.6 - k * 0.5;
    if (k >= 1) {
      S.st = 'bush'; S.t = 0;
      soundAt(a.pos.x, a.pos.z, () => { sfx.leafBurst ? sfx.leafBurst() : sfx.thud(1.5); sfx.thud(1.2); }, 1);
      for (let i = 0; i < 24; i++) spawnFx(new V3(BUSH[0] + R(-0.6, 0.6), heightAt(T, BUSH[0], BUSH[1]) + R(0.6, 1.4), BUSH[1] + R(-0.6, 0.6)), new V3(R(-2, 2), R(1.5, 3.5), R(-2, 2)), pick([0xc0602a, 0xd89a3a, 0x8a5a2a, 0x6a8a3a]), 0.07, 1.4, 6);
      award('r4-pumpa', 3);
      if (a.onBike) dismountBike(a);
    }
    return true;
  }
  if (S.st === 'bush') {   // upside down in the bush, legs kicking
    const r = a.rig, t = S.t;
    a.pos.x = BUSH[0]; a.pos.z = BUSH[1]; a.animate(dt, false, 0);
    r.hip[0].rotation.x = -0.6 + Math.sin(t * 10) * 0.6; r.hip[1].rotation.x = -0.6 - Math.sin(t * 10) * 0.6;
    a.sync(); r.root.rotation.x = Math.PI * 0.85; r.root.position.y = heightAt(T, BUSH[0], BUSH[1]) + 1.75;
    if (t > 0.6 && !S.s1) { S.s1 = true; say(a, 'JÓL VAGYOK!! …Azt hiszem.', 2); setTimeout(() => say(G.angi, pick(['Hahaha! Petya, a bokor-bajnok!', 'Jaj, Petya… hihihi!']), 2), 2000); setTimeout(() => say(G.petike, 'Apa, így nem kell!', 1.6), 4200); }
    if (t > 6.5) { S.st = 'out'; S.t = 0; r.root.rotation.x = 0; r.root.position.y = heightAt(T, BUSH[0], BUSH[1]); a.place(BUSH[0] - 1.4, BUSH[1]); say(a, 'Ez… szándékos volt. Bokorpróba.', 2.2); }
    return true;
  }
  if (S.st === 'out') { a.update(dt); if (S.t > 2.5) { PU.dad = null; if (G.petike.onBike && a.bike) mountBike(a); } return true; }
  return false;
}
