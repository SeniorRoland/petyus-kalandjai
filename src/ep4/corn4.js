// Petyus kalandjai – 4. rész: „Búú a kukoricásban”. Véletlen időnként egy bácsi guggol a kukoricás szélén, letolt nadrággal,
// arccal a kukorica felé, háttal a tarlósávnak (bent a szárak eltakarnák). Petyusnak gyalog (bicikli nélkül), lassan (nem futva)
// mögé kell osonnia: ha elölről jön, futva vagy biciklivel / bicikli tolva közelít, a bácsi észreveszi és kiabál („FOGLALT!!”).
// Hátulról, 1,8 m-en belül Szóköz – „BÚÚÚ!!”: a bácsi felpattan, sikoltozik, és letolt nadrággal pörög (mint apa a mókussal
// a 3. részben). Amíg pörög, újabb BÚÚ-val tovább pörgethető – de csak, amikor éppen háttal van Petyusnak (ha szembe, meglátja).
// A végén elrohan – kakis fenékkel, a gáton át, a büfé mellett a horgászcsapáson – egyenesen bele a Dunába.
// ★ egy BÚÚ · ★★ 3 BÚÚ egymás után · ★★★ 5 BÚÚ.
import { G } from '../state.js';
import { say } from '../ui.js';
import { partMesh } from '../world.js';
import { scene } from '../scene.js';
import { V3, R, dampAngle, pick } from '../util.js';
import { sFart, soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { spawnFx } from '../actors.js';
import { award } from '../mischief.js';
import { setPrompt } from '../activities/drinking.js';
import { heightAt } from '../ep3/terrain.js';
import { person } from '../ep3/hikers3.js';
import * as L from './layout.js';
import { BIKE } from './world4.js';
import { CORN, FARM } from './farm4.js';

const LOOK = { shirt: 0x7a8a9a, pants: 0x4a3a2a, shoe: 0x2a2018, hair: 0x6a5a4a, skin: 0xeab896, hat: true, hatColor: 0x3a5a2a };
const SEE = 6, HEAR = 7, BOO = 1.8, SPIN_T = 2.6, W = 5.2;
// the way to the river: out of the corn, along the dirt road to the kiosk's path, over the dike, down the anglers' path, in
const RUN = (x) => [[x, CORN.z0 - 1.5], [L.KIOSK.pathX, L.TRACK.z0 + 0.8], [L.KIOSK.pathX, (L.DIKE.path0 + L.DIKE.path1) / 2], [L.KIOSK.pathX, -13], [10.2, -19.2], [9, -21.5], [9, L.RIVER.bankZ + 0.2], [9, L.RIVER.bankZ - 1.9]];
export const KK = { man: null, st: 'gone', t: 0, back: R(30, 60), n: 0, spot: null, seen: 0, said: {}, way: null, wi: 0, pile: null, smear: null, pants: [], last: null };

// trousers down (as the bush men's of the 3rd part): skin over the thighs and the seat, the trousers round the ankles
function trousers(rig, o) {
  const list = [];
  const seat = partMesh((b) => b.bx(0, 0.735, 0, 0.43, 0.135, 0.25, o.skin, 0, 0)); rig.S.add(seat); list.push(seat);
  for (let i = 0; i < 2; i++) {
    const th = partMesh((b) => b.bx(0, -0.405, 0, 0.18, 0.41, 0.21, o.skin, 0, 0)); rig.hip[i].add(th); list.push(th);
    const roll = partMesh((b) => b.bx(0, -0.33, 0, 0.23, 0.12, 0.25, o.pants, 0, 0.03)); rig.knee[i].add(roll); list.push(roll);
  }
  return list;
}
function squatPose(a, k = 1) {   // down on his heels, the thighs up, the arms on the knees
  const r = a.rig;
  for (let i = 0; i < 2; i++) { r.hip[i].rotation.x = -1.75 * k; r.knee[i].rotation.x = 2.3 * k; r.sh[i].rotation.x = -1.0 * k; r.sh[i].rotation.z = (i ? 0.15 : -0.15) * k; }
  r.inner.position.y = -0.53 * k; r.inner.position.z = -0.12 * k;
}
const floor = (x, z) => heightAt(BIKE.T, x, z);
function make() {
  const a = person({ ...LOOK, pack: false }, 'Bácsi');
  a.stride = 11; a.swing = 0.28; scene.add(a.rig.root);
  KK.pants = trousers(a.rig, LOOK);
  KK.smear = partMesh((b) => { b.bx(0, 0.7, -0.135, 0.2, 0.09, 0.03, 0x5a3a1a, 0, 0.05); b.bx(0.05, 0.66, -0.13, 0.1, 0.05, 0.03, 0x4a2e14, 0, 0.05); });
  a.rig.S.add(KK.smear); KK.smear.visible = false;
  a.rig.root.visible = false; KK.man = a;
}
// a spot at the standing corn's edge, in the stubble lane (the tractor passes 1 m off), facing the corn – his back to the lane
// (and to the camera: inside, the stalks would hide him); away from Petyus, the tractor
function spawn() {
  const k = G.petike.pos;
  for (let i = 0; i < 20; i++) {
    const x = R(CORN.x0 + 4, CORN.x1 - 4), z = CORN.lane0 + 0.35;
    if (Math.hypot(x - k.x, z - k.z) < 25) continue;
    const t = FARM.tractor; if (t && Math.hypot(x - t.x, z - t.z) < 14) continue;
    if ((BIKE.trees || []).some(([tx, tz]) => tx - x > -2.5 && tx - x < 9 && tz - z > -1 && tz - z < 9)) continue;   // (no tree between him and the camera, SE)
    const a = KK.man; a.place(x, z, Math.PI); a.rig.root.visible = true; a.rig.root.rotation.set(0, Math.PI, 0);
    KK.smear.visible = false; for (const m of KK.pants) m.visible = true;
    Object.assign(KK, { st: 'squat', t: 0, n: 0, spot: [x, z], seen: 0, said: {}, strainT: R(2, 5), stay: R(90, 130) });
    return true;
  }
  return false;
}
function hide() { KK.man.rig.inner.rotation.z = 0; KK.man.rig.root.visible = false; KK.st = 'gone'; KK.t = 0; KK.back = R(60, 120); }
function leavePile(x, z) {
  if (KK.pile) scene.remove(KK.pile);
  KK.pile = partMesh((b) => { const y = floor(x, z); b.bx(x, y, z, 0.18, 0.06, 0.16, 0x5a3a1a, 0, 0.06); b.bx(x + 0.01, y + 0.06, z, 0.12, 0.05, 0.1, 0x5a3a1a, 0, 0.06); b.bx(x, y + 0.11, z + 0.01, 0.06, 0.04, 0.05, 0x4a2e14, 0, 0.06); });
  scene.add(KK.pile);
}

// ---------- every frame (stepEp4, while playing, before ducksTick: the Space here wins)
export function cornTick(dt) {
  if (!KK.man) make();
  const a = KK.man, k = G.petike;
  KK.t += dt;
  const kv = KK.last ? Math.hypot(k.pos.x - KK.last[0], k.pos.z - KK.last[1]) / Math.max(dt, 1e-3) : 0; KK.last = [k.pos.x, k.pos.z];
  if (KK.st === 'gone') { if (KK.t > KK.back && !spawn()) KK.t = KK.back - 5; return; }
  const dx = k.pos.x - a.pos.x, dz = k.pos.z - a.pos.z, d = Math.hypot(dx, dz) || 1e-3;
  const facing = (Math.sin(a.heading) * dx + Math.cos(a.heading) * dz) / d;   // (1: he looks at Petyus, −1: his back to him)
  const D = G.petya, dd = Math.hypot(D.pos.x - a.pos.x, D.pos.z - a.pos.z);
  if (KK.st === 'squat' || KK.st === 'shout') {
    // noticed: in front of him, or loud (running, the bike)
    const loud = (k.onBike || k.bike) ? HEAR : kv > 3 ? SEE : 0;
    const noticed = d < loud || (d < SEE && facing > 0.2);
    if (KK.st === 'squat') {
      if ((KK.strainT -= dt) <= 0) { KK.strainT = R(4, 8); if (d < 18) soundAt(a.pos.x, a.pos.z, () => { sfx.strain(); if (Math.random() < 0.35) setTimeout(() => sFart(0.5, 0.9, 0.6), 500); }, 0.7); }
      if (d > 20 && KK.t > KK.stay) { hide(); return; }   // (done – off, unseen)
      if (noticed) { KK.st = 'shout'; KK.t = 0; KK.lineT = 0; KK.calm = 0; }
      else if (d < BOO && facing < -0.4 && !k.onBike && !k.bike) {
        setPrompt('Szóköz – BÚÚÚ!!');
        if (G.kickPressed) { G.kickPressed = false; boo(); }
      } else if (d < 4 && !k.onBike) setPrompt('Pszt… lassan, mögé!');
      a.targetHeading = Math.PI;
    } else {
      a.targetHeading = Math.atan2(dx, dz);
      if (d < SEE + 2) KK.calm = 0; else KK.calm += dt;
      if ((KK.lineT -= dt) <= 0 && d < SEE + 2) { KK.lineT = 2.6; say(a, pick(['HÉ! FOGLALT!!', 'Mit bámulsz, kölyök?! Tovább!', 'Nincs itt semmi látnivaló!!', 'Hát hol lehet itt nyugodtan…?!']), 2.2); }
      if (KK.t > 1.2 && !KK.said.kid && d < SEE + 2) { KK.said.kid = true; say(k, pick(['Bocsánat, bácsi!', 'Hupsz… bocsi!']), 1.6); }
      if (KK.t > 2.4 && !KK.said.dad && dd < 15) { KK.said.dad = true; say(D, pick(['Elnézést! Petyus, gyere onnan!', 'Bocsánat! Már megyünk is!']), 2.2); }
      if (KK.calm > 3) { KK.st = 'squat'; KK.t = 0; KK.said = {}; say(a, pick(['Na végre…', 'Hol is tartottam…']), 1.8); }
    }
    a.heading = dampAngle(a.heading, a.targetHeading, 6, dt);
    a.animate(dt, false, 0); squatPose(a); a.sync(); a.rig.root.position.y = floor(a.pos.x, a.pos.z);
    return;
  }
  if (KK.st === 'spin') {   // up, screaming, round and round – BÚÚ again while his back is to Petyus
    const up = Math.min(1, KK.t / 0.35);
    a.heading += W * up * dt;
    a.animate(dt, false, 0); squatPose(a, 1 - up);
    const r = a.rig, f = Math.sin(G.clockT * 16);
    r.sh[0].rotation.set(-2.6 + f * 0.5, 0, -0.4); r.sh[1].rotation.set(-2.6 - f * 0.5, 0, 0.4);
    r.hip[0].rotation.x = -0.4 * Math.max(0, f); r.hip[1].rotation.x = -0.4 * Math.max(0, -f);
    a.sync(); r.root.position.y = floor(a.pos.x, a.pos.z) + Math.abs(Math.sin(G.clockT * 8)) * 0.12;
    if ((KK.scrT -= dt) <= 0) { KK.scrT = 0.9; soundAt(a.pos.x, a.pos.z, () => sfx.scream(), 0.8); }
    if (d < 3.5 && !k.onBike && !k.bike && KK.t > 0.5) {
      if (facing < -0.4) setPrompt('Szóköz – még egy BÚÚÚ!!'); else setPrompt('Várj, amíg háttal lesz…');
      if (G.kickPressed) { G.kickPressed = false; if (facing < -0.4) boo(); else { say(a, 'TE VOLTÁL?! TE KIS…!!', 1.8); flee(); return; } }
    }
    if (KK.t > SPIN_T) flee();
    return;
  }
  if (KK.st === 'run') { runTick(a, dt, d); return; }
  if (KK.st === 'river') {   // in the river, washing – then off (the fog)
    a.animate(dt, false, 0); squatPose(a); a.sync(); a.rig.root.position.y = floor(a.pos.x, a.pos.z);
    if (KK.t > 1 && !KK.said.cold) { KK.said.cold = true; say(a, 'Áááh… HIDEG!! De legalább tiszta…', 2.4); }
    if (KK.t > 9) hide();
  }
}
function boo() {
  const a = KK.man, k = G.petike, first = KK.st !== 'spin';
  say(k, pick(['BÚÚÚÚ!!', 'BÚÚÚ!!', 'BÚÚÚÚÚ!!']), 1.3); soundAt(k.pos.x, k.pos.z, () => sfx.boo(), 1);
  KK.n++; KK.st = 'spin'; KK.t = first ? 0 : 0.35; KK.scrT = 0;
  if (first) {
    leavePile(a.pos.x, a.pos.z - 0.05);
    soundAt(a.pos.x, a.pos.z, () => { sfx.gasp(); sFart(0.35, 1.3, 0.8); }, 1);
    say(a, 'ÁÁÁÁÁÁ!!', 1.4);
  } else say(a, pick(['ÁÁÁÁ!!', 'MEGINT?!', 'SEGÍTSÉG!!', 'NEEE!!', 'ÁÁÁ!! KI AZ?!']), 1.2);
  award('r4-kukorica', KK.n >= 5 ? 3 : KK.n >= 3 ? 2 : 1);
  if (first) {
    const D = G.petya, A = G.angi;
    if (Math.hypot(D.pos.x - a.pos.x, D.pos.z - a.pos.z) < 22) setTimeout(() => say(D, pick(['PETYUS!! Ezt nem szabad!', 'Jaj, ne… Petyus!!']), 2), 1500);
    if (Math.hypot(A.pos.x - a.pos.x, A.pos.z - a.pos.z) < 22) setTimeout(() => say(A, pick(['Hihihihi!', 'Jaj, szegény bácsi… hihi!']), 1.8), 3200);
  }
}
function flee() {
  const a = KK.man;
  KK.st = 'run'; KK.t = 0; KK.way = RUN(a.pos.x); KK.wi = 0; KK.smear.visible = true; KK.said = {};
  say(a, pick(['ELÉG!! ÉN EBBŐL KISZÁLLOK!!', 'ÁÁÁ!! A DUNÁBA!! MOST AZONNAL!!', 'Huligánok!! Megyek mosakodni!!']), 2.4);
  soundAt(a.pos.x, a.pos.z, () => sFart(0.3, 1.4, 0.6), 0.8);
}
function runTick(a, dt, dk) {
  const [tx, tz] = KK.way[KK.wi], dx = tx - a.pos.x, dz = tz - a.pos.z, d = Math.hypot(dx, dz), sp = 4.2, st = Math.min(d, sp * dt);
  if (d < 0.25) {
    KK.wi++;
    if (KK.wi === KK.way.length - 1) { soundAt(a.pos.x, a.pos.z, () => sfx.bigSplash(), 1); for (let i = 0; i < 18; i++) spawnFx(new V3(a.pos.x + R(-0.4, 0.4), L.RIVER.level + 0.1, a.pos.z + R(-0.4, 0.4)), new V3(R(-1.5, 1.5), R(2, 4), R(-1.5, 1.5)), 0xd8eef8, 0.08, 0.9, 9); say(a, 'CSOBBB!!', 1); }
    if (KK.wi >= KK.way.length) { KK.st = 'river'; KK.t = 0; a.heading = Math.PI; a.rig.inner.rotation.z = 0; KK.smear.visible = false; return; }
    return;
  }
  a.pos.x += dx / d * st; a.pos.z += dz / d * st;
  a.heading = dampAngle(a.heading, Math.atan2(dx, dz), 10, dt);
  a.animate(dt, true, sp);
  const r = a.rig; r.sh[0].rotation.set(-0.25, 0, -0.25); r.sh[1].rotation.set(-0.25, 0, 0.25); r.inner.rotation.z = Math.sin(a.phase) * 0.14;   // (holding the trousers, waddling)
  a.sync(); r.root.position.y = floor(a.pos.x, a.pos.z);
  if (KK.t > 1.5 && !KK.said.kid && dk < 20) { KK.said.kid = true; say(G.petike, pick(['Hahaha! Kakis fenékkel fut!', 'Apa, nézd! A Dunába rohan! Hihihi!']), 2.2); }
  if ((KK.yellT = (KK.yellT || 0) - dt) <= 0) { KK.yellT = 2.2; say(a, pick(['ÁÁÁÁ!!', 'UTAT!! UTAT!!', 'Félre!! Ne nézzetek!!', 'A DUNÁBA!!']), 1.4); }
}
