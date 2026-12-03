// Petyus kalandjai – 3. rész: apa két csibészsége. Amíg egy jelenet tart, apa követése szünetel (move3.js followDad).
//
// „Apa a sárban” (3.): apa Petyus nyomain jár; ha a nyomok a sáron át vezetnek (Petyus átugrotta a sár szélét), apa belelép.
//   Ha közben siet (Petyus messze előreszaladt: apa fut), beragad a bakancsa – fél lábon ugrál, rángatja; ha ilyenkor Petyus a
//   közelében kiált (Szóköz – „Apa, nézd, egy mókus!”), apa odafordul, elveszti az egyensúlyát, és beleül a sárba.
//   ★ sárba lép · ★★ beragad · ★★★ beleül. A sár a nadrágján marad.
// „Mókus a hátizsákban” (2.): a büféből pogácsa (E a pultnál); apa háta mögött F – morzsa a hátizsákjába. Egy közeli mókus
//   odaszalad, felmászik apára, bebújik a zsákba. Apa pörögni kezd („Mi mozog a hátamon?!”); Petyus a közelben Szóközzel
//   bekiabál („Ott van a hátadon, apa!”) – minden kiáltás még egy pörgés. 3 pörgésnél apa kirázza (★★), 5-nél elszédül, leül,
//   leveszi a zsákot, és a mókus a szendvicsével együtt szalad fel a fára (★★★). Kevesebbnél a mókus magától kiugrik (★).
import * as THREE from 'three';
import { spawnFx } from '../actors.js';
import { G } from '../state.js';
import { say } from '../ui.js';
import { partMesh } from '../world.js';
import { V3, pick } from '../util.js';
import { soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { award } from '../mischief.js';
import { MAT, matAt } from './terrain.js';
import { HIKE } from './world3.js';
import { floorAt, me } from './move3.js';
import { setMuddy, packOff, packOn } from './outfit.js';
import { freeSquirrel, squirrelNear, squirrelPos, takeSquirrel } from './fauna3.js';

const DS = { mud: null, sq: null, bait: false, mudCool: 0, muddy: 0, sandwich: null };
export const dadSceneOn = () => !!(DS.mud || (DS.sq && DS.sq.st !== 'come'));
export function resetDadScenes() { Object.assign(DS, { mud: null, sq: null, bait: false, mudCool: 0, muddy: 0 }); }

// ---------- the hooks in followDad
// after his walk step: did he just step into the mud? (fast: he was hurrying after Petyus)
export function dadStepped(d) {
  if (DS.mud || DS.sq || (DS.mudCool > 0) || !d.path || G.mode !== 'play') return;
  if (matAt(HIKE.T, d.pos.x, d.pos.z) !== MAT.MUD) return;
  const fast = d.speed >= 3;
  DS.mud = { st: fast ? 'stuck' : 'step', t: 0, fast, cry: false, sq: 0 };
  d.path = null; soundAt(d.pos.x, d.pos.z, () => sfx.mud(), 1.2);
  DS.muddy = Math.max(DS.muddy, 0.3); setMuddy(d.rig, DS.muddy);
  say(d, fast ? pick(['Hű! Mi ez?!', 'Jaj, a sár!!']) : pick(['Hoppá… pont a sárba.', 'Na tessék. Sár.']), 1.8);
  for (let i = 0; i < 12; i++) spawnFx(new V3(d.pos.x, floorAt(d.pos.x, d.pos.z) + 0.05, d.pos.z), new V3((Math.random() - 0.5) * 2, 1 + Math.random() * 1.5, (Math.random() - 0.5) * 2), 0x4a3222, 0.05, 0.7, 9);
}
// true while a scene moves dad (followDad then does nothing else)
export function dadSceneTick(dt) {
  DS.mudCool -= dt;
  if (DS.mud) { mudTick(dt); return true; }
  if (DS.sq) { squirrelTick(dt); return DS.sq ? DS.sq.st !== 'come' : false; }
  if (DS.bait && Math.random() < dt * 2) lookForSquirrel();
  return false;
}
// what Space / F do near dad (move3.js action3 asks)
export function dadSceneAction(p) {
  const d = G.petya, dist = Math.hypot(p.x - d.pos.x, p.z - d.pos.z);
  if (DS.mud && DS.mud.st === 'stuck' && dist < 6 && !DS.mud.cry) return { txt: 'Szóköz – „Apa, nézd, egy mókus!”', kick: () => { DS.mud.cry = true; say(G.petike, 'APA, NÉZD, EGY MÓKUS!', 1.6); }, kickLabel: 'KIÁLTÁS' };
  if (DS.sq && DS.sq.st === 'spin' && dist < 4.5) return { txt: 'Szóköz – „Ott van a hátadon, apa!”', kick: () => { DS.sq.extra = Math.min(4, DS.sq.extra + 1); say(G.petike, pick(['Ott van, a hátadon!', 'Még mindig ott van!', 'Jobbra, apa! Nem, balra!', 'Pörögj gyorsabban!']), 1.4); }, kickLabel: 'KIÁLTÁS' };
  // the pogácsa: crumbs into dad's backpack, from behind him (he stands or sits)
  const c = me.carry;
  if (c && c.kind === 'pogacsa' && !DS.bait && !DS.sq && dist < 1.3) {
    const fx = Math.sin(d.heading), fz = Math.cos(d.heading), behind = ((p.x - d.pos.x) * fx + (p.z - d.pos.z) * fz) / Math.max(0.01, dist) < -0.2;
    if (behind && !d.path) return { txt: 'F – morzsa apa hátizsákjába', drop: () => { me.carry = null; DS.bait = true; soundAt(d.pos.x, d.pos.z, () => sfx.crumb(), 1); say(G.petike, pick(['Hihi… psszt.', 'Egy kis morzsa… ide.']), 1.4); } };
    return null;   // (not behind him: F eats it – move3.js)
  }
  return null;
}

// ---------- „Apa a sárban”
function mudTick(dt) {
  const M = DS.mud, d = G.petya; M.t += dt;
  const gy = floorAt(d.pos.x, d.pos.z);
  if (M.st === 'step') {   // he stops, shakes the boot, walks on
    d.animate(dt, false, 0); d.rig.hip[1].rotation.x = -0.4 * Math.abs(Math.sin(M.t * 8)); d.sync(); d.rig.root.position.y = gy - 0.05;
    if (M.t > 1.6) { award('r3-sar', 1); finishMud(); }
    return;
  }
  if (M.st === 'stuck') {   // one boot stuck: hopping on the other leg, pulling, arms going round
    d.animate(dt, false, 0);
    const r = d.rig, t = G.clockT;
    r.hip[1].rotation.x = -0.9 + Math.sin(t * 9) * 0.25; r.knee[1].rotation.x = 1.0; r.hip[0].rotation.x = 0.15;
    r.sh[0].rotation.set(-1.4 + Math.sin(t * 11) * 0.8, 0, -1.0); r.sh[1].rotation.set(-1.4 + Math.sin(t * 11 + 2) * 0.8, 0, 1.0);
    d.sync(); d.rig.root.position.y = gy - 0.12 + Math.abs(Math.sin(t * 6)) * 0.06;
    if ((M.sq -= dt) <= 0) { M.sq = 0.45; soundAt(d.pos.x, d.pos.z, () => sfx.squelch(), 1); }
    if (M.t > 0.8 && !M.said) { M.said = true; M.callT = 4; say(d, 'Petyus! Beragadt a bakancsom!', 2.4); }
    if (M.said && (M.callT -= dt) <= 0) { M.callT = 4; say(d, pick(['Hú… nem jön ki!', 'Ne nevess, segíts inkább!', 'Petyus! Gyere vissza!', 'Ez a sár elnyel…']), 2.2); }   // (calling him back: there is time to run)
    if (M.cry && M.t > 0.5) {   // he looks round – and goes down
      M.st = 'fall'; M.t = 0; d.targetHeading = d.heading + 1.4;
      say(d, 'Hol? Hol a mó… JAJ!', 1.4);
    } else if (M.t > 13) {   // free: plopp (time enough to run back and shout)
      soundAt(d.pos.x, d.pos.z, () => { sfx.mud(); sfx.pop && sfx.pop(); }, 1.2); say(d, pick(['Na végre! Plopp.', 'Kijött. A zokni majdnem bent maradt.']), 2);
      DS.muddy = Math.max(DS.muddy, 0.55); setMuddy(d.rig, DS.muddy);
      award('r3-sar', 2); finishMud();
    }
    return;
  }
  if (M.st === 'fall') {   // turning, wobbling – then down on his bottom, into the mud
    d.heading += (d.targetHeading - d.heading) * Math.min(1, dt * 5);
    if (M.t < 0.6) { d.animate(dt, false, 0); d.rig.inner.rotation.z = Math.sin(M.t * 20) * 0.25 * (M.t / 0.6); d.sync(); d.rig.root.position.y = gy - 0.12; return; }
    if (!M.down) {
      M.down = true; d.rig.inner.rotation.z = 0; d.seatH = 0.04; d.seatBase = gy - 0.08; d.sitTarget = 1;
      soundAt(d.pos.x, d.pos.z, () => { sfx.mud(); sfx.splash(0.6); sfx.thud(0.8); }, 1.4);
      for (let i = 0; i < 26; i++) spawnFx(new V3(d.pos.x, gy + 0.1, d.pos.z), new V3((Math.random() - 0.5) * 3, 1.2 + Math.random() * 2, (Math.random() - 0.5) * 3), Math.random() < 0.7 ? 0x4a3222 : 0x5a4030, 0.06, 0.9, 9);
      DS.muddy = 1; setMuddy(d.rig, 1);
      say(d, 'PETYUS!!', 1.6); setTimeout(() => say(G.petike, pick(['Bocs, apa… elszaladt a mókus.', 'Hihi… csak egy kicsit lett sáros.']), 2.2), 1700);
    }
    d.animate(dt, false, 0); d.sync(); d.rig.root.position.y = d.seatBase;
    if (M.t > 4.2) { d.sitTarget = 0; }
    if (M.t > 5.2) { say(d, pick(['Na, most már mindegy…', 'Ezt anyádnak nem meséled el. Megértetted?']), 2.6); award('r3-sar', 3); finishMud(); }
  }
}
function finishMud() { const d = G.petya; d.sitTarget = 0; d.sit = 0; d.rig.inner.rotation.set(0, 0, 0); DS.mud = null; DS.mudCool = 25; }

// ---------- „Mókus a hátizsákban”
function packPos(out) { const d = G.petya, P = d.rig.pack; if (P) { P.mesh.updateMatrixWorld(true); P.mesh.getWorldPosition(out); } else out.set(d.pos.x, d.rig.root.position.y + 1.2, d.pos.z); return out; }
function lookForSquirrel() {
  const d = G.petya, s = squirrelNear(d.pos.x, d.pos.z, 30); if (!s) return;
  takeSquirrel(s); DS.bait = false; DS.sq = { st: 'come', t: 0, s, extra: 0, spins: 0, turned: 0 };
  soundAt(s.x, s.z, () => sfx.squirrel(), 0.8);
}
function squirrelTick(dt) {
  const Q = DS.sq, d = G.petya, s = Q.s, m = s.m; Q.t += dt;
  const gy = floorAt(d.pos.x, d.pos.z), pk = packPos(new V3());
  if (Q.st === 'come') {   // across the grass to dad (he may be walking)
    const dx = d.pos.x - s.x, dz = d.pos.z - s.z, dist = Math.hypot(dx, dz), st = Math.min(dist, 3.4 * dt);
    if (dist > 0.01) squirrelPos(s, s.x + dx / dist * st, floorAt(s.x, s.z) + Math.abs(Math.sin(G.clockT * 16)) * 0.05, s.z + dz / dist * st, Math.atan2(dx, dz));
    if (dist < 0.45 || Q.t > 25) { Q.st = 'climb'; Q.t = 0; d.path = null; Q.from = [s.x, s.y, s.z]; soundAt(s.x, s.z, () => sfx.scamper(), 1); }
    return;
  }
  if (Q.st === 'climb') {   // up his leg and his back, into the backpack
    d.animate(dt, false, 0); d.sync(); d.rig.root.position.y = gy;
    const u = Math.min(1, Q.t / 0.8);
    squirrelPos(s, Q.from[0] + (pk.x - Q.from[0]) * u, Q.from[1] + (pk.y - Q.from[1]) * u + Math.sin(u * Math.PI) * 0.2, Q.from[2] + (pk.z - Q.from[2]) * u, d.heading + Math.PI);
    m.root.rotation.x = -1.2 * Math.sin(u * Math.PI);
    if (u >= 1) { Q.st = 'inside'; Q.t = 0; m.root.visible = false; award('r3-mokus', 1); }
    return;
  }
  const P = d.rig.pack, wig = P ? P.mesh : null;
  if (Q.st === 'inside') {   // the pack wriggles; dad stops, feels it
    d.animate(dt, false, 0); d.sync(); d.rig.root.position.y = gy;
    if (wig) wig.scale.set(P.scale.x * (1 + Math.sin(Q.t * 30) * 0.05), P.scale.y, P.scale.z * (1 + Math.cos(Q.t * 26) * 0.05));
    if (Q.t > 0.9) { Q.st = 'spin'; Q.t = 0; say(d, 'Mi mozog a hátamon?!', 2); soundAt(d.pos.x, d.pos.z, () => sfx.squirrel(), 1); }
    return;
  }
  if (Q.st === 'spin') {   // round and round, trying to see his own back – 2 turns, +1 for every shout of Petyus
    const want = 2 + Q.extra, w = 7.5;
    d.heading += w * dt; Q.turned += w * dt; Q.spins = Math.floor(Q.turned / (Math.PI * 2));
    d.animate(dt, true, 2.2); const r = d.rig; r.sh[0].rotation.set(-0.6, 0, -0.9); r.sh[1].rotation.set(-0.6, 0, 0.9); d.sync(); d.rig.root.position.y = gy;
    if (wig) wig.scale.set(P.scale.x * (1 + Math.sin(Q.t * 30) * 0.06), P.scale.y, P.scale.z);
    if (Q.t > 1.2 && Math.random() < dt * 0.8) say(d, pick(['Hol vagy?!', 'Látom! Nem látom!', 'Gyere elő, te dög!', 'Petyus, mi az?!']), 1.2);
    if (Q.spins >= want) {
      if (wig) wig.scale.copy(P.scale);
      if (Q.spins >= 5) { Q.st = 'dizzy'; Q.t = 0; say(d, 'Úúú… forog velem a világ…', 2); }
      else if (Q.spins >= 3) { Q.st = 'shake'; Q.t = 0; }
      else { popOut(false); award('r3-mokus', 1); }
    }
    return;
  }
  if (Q.st === 'shake') {   // bent over, shaking the pack – the squirrel flies out and runs
    d.animate(dt, false, 0); d.rig.inner.rotation.x = 0.5 + Math.sin(Q.t * 22) * 0.12; d.sync(); d.rig.root.position.y = gy;
    if (Q.t > 1.2) { d.rig.inner.rotation.x = 0; popOut(false); award('r3-mokus', 2); say(d, 'Kifelé! Hess!', 1.6); }
    return;
  }
  if (Q.st === 'dizzy') {   // he sits down, takes the pack off – out with the sandwich, up a tree
    if (!Q.down) { Q.down = true; d.seatH = 0.04; d.seatBase = gy; d.sitTarget = 1; }
    d.animate(dt, false, 0); d.rig.inner.rotation.z = Math.sin(Q.t * 3) * 0.12 * Math.max(0, 1 - Q.t / 2); d.sync(); d.rig.root.position.y = d.seatBase;
    if (Q.t > 1.4 && !Q.off) {
      Q.off = true; packOff(d.rig, d.pos.x + Math.cos(d.heading) * 0.6, gy, d.pos.z - Math.sin(d.heading) * 0.6, d.heading);
      say(d, 'Na jó… nézzük, mi van itt.', 1.8);
    }
    if (Q.t > 2.6 && !Q.stole) {
      Q.stole = true; popOut(true); award('r3-mokus', 3);
      setTimeout(() => say(d, 'A SZENDVICSEM!!', 1.8), 600);
      setTimeout(() => say(G.petike, pick(['Most már neki is van uzsonnája.', 'Hihi… jó étvágyat, mókus!']), 2.2), 2600);
    }
    if (Q.t > 6) { d.sitTarget = 0; d.rig.inner.rotation.z = 0; packOn(d.rig); DS.sq = null; }
  }
}
// the squirrel out of the pack, onto the ground beside dad, and up the nearest tree (with dad's sandwich, maybe)
function popOut(withSandwich) {
  const Q = DS.sq, d = G.petya, s = Q.s;
  s.m.root.visible = true;
  const x = d.pos.x + Math.cos(d.heading) * 0.7, z = d.pos.z - Math.sin(d.heading) * 0.7;
  soundAt(x, z, () => { sfx.squirrel(); sfx.scamper(); }, 1);
  if (withSandwich) {
    if (!DS.sandwich) DS.sandwich = partMesh((b) => { b.box(0, 0.02, 0, 0.12, 0.02, 0.09, 0xe8d6a8, 0, 0.05); b.box(0, 0.035, 0, 0.12, 0.012, 0.09, 0x6fae3c, 0, 0.05); b.box(0, 0.05, 0, 0.12, 0.02, 0.09, 0xe8d6a8, 0, 0.05); });
    DS.sandwich.position.set(0, 0.12, 0.16); DS.sandwich.rotation.set(0, 0, 0); s.m.root.add(DS.sandwich);
    setTimeout(() => { if (DS.sandwich && DS.sandwich.parent) DS.sandwich.parent.remove(DS.sandwich); }, 40000);   // (eaten, up in the tree)
  }
  freeSquirrel(s, x, z);
  if (!withSandwich) DS.sq = null; else Q.st = 'dizzy';
}
