// Petyus kalandjai – 4. rész: „Gesztenye a zsebben”. A büfé pultjánál gyalog E – egy zacskó forró sült gesztenye (5 szem,
// 90 mp-ig forró). Ha apa ül (a padon, a rönkpadon – Petyus mellé ült, és Petyus felállás után még egy kicsit ott marad), F
// mellette – egy gesztenye a kabátzsebébe. Pár másodperc múlva: „Hmm… valami meleg…”, aztán „AÚÚ! MI ÉG?!” – felpattan,
// ugrál, forog, csapkodja a zsebét, a gesztenye kirepül; a halsütő bácsi röhög. Ha anya közel van (6 m), előveszi a telefonját
// és lefilmezi. ★ a gesztenye apa zsebében · ★★ apa ugrál (még forró volt) · ★★★ anya lefilmezi.
import * as THREE from 'three';
import { G } from '../state.js';
import { say, toast } from '../ui.js';
import { V3, R, pick } from '../util.js';
import { soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { spawnFx } from '../actors.js';
import { award } from '../mischief.js';
import { heightAt } from '../ep3/terrain.js';
import { handEnd } from '../ik.js';
import * as L from './layout.js';
import { BIKE } from './world4.js';
import { FRY } from './fryer4.js';
import { standUp } from './park4.js';

export const CN = { n: 0, hotT: 0, cone: null, dad: null, film: null, phone: null };
const K = L.KIOSK, COUNTER = [K.x, -18.35], HOT_T = 90;

function showCone(on) {
  const a = G.petike, hand = handEnd(a.rig, 0);
  if (on && !CN.cone) {
    const g = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.015, 0.16, 6), new THREE.MeshLambertMaterial({ color: 0xe8dcc0 }));
    const nuts = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.08), new THREE.MeshLambertMaterial({ color: 0x6a3a1e }));
    nuts.position.y = 0.08; g.add(cone, nuts); CN.cone = g;
    (hand || a.rig.root).add(g); g.position.set(0, hand ? -0.06 : 0.8, hand ? 0.04 : 0.3);
  }
  if (CN.cone) CN.cone.visible = on;
}

// ---------- Petyus on foot (park4.js footActions asks first): E at the counter – chestnuts; F by dad sitting – into his pocket
export function chestnutAction(a) {
  if (a.onBike || a.seat) return '';
  const P = G.petya;
  if (CN.n > 0 && P.seat && !CN.dad && Math.hypot(a.pos.x - P.pos.x, a.pos.z - P.pos.z) < 1.4) {
    if (G.invPressed) { G.invPressed = false; pocket(); return ''; }
    return 'F – egy forró gesztenye apa zsebébe';
  }
  if (Math.hypot(a.pos.x - COUNTER[0], a.pos.z - COUNTER[1]) < 1.8 && CN.n < 2) {
    if (G.usePressed) {
      G.usePressed = false; CN.n = 5; CN.hotT = HOT_T; showCone(true);
      say(a, 'Kérek szépen egy zacskó sült gesztenyét!', 1.8);
      setTimeout(() => { say(FRY.man || a, pick(['Tessék, fiam! Vigyázz, forró!', 'Itt van, frissen sült! Meg ne égesd a kezed!']), 2); soundAt(COUNTER[0], COUNTER[1], () => sfx.pickup(), 0.6); }, 1300);
      toast('🌰 Sült gesztenye – forró! (ha apa ül: <b>F</b> mellette)', 4);
      return '';
    }
    return 'E – sült gesztenyét kérek';
  }
  return '';
}
function pocket() {
  const a = G.petike, P = G.petya;
  CN.n--; if (CN.n <= 0) showCone(false);
  CN.dad = { st: 'warm', t: 0, hot: CN.hotT > 0 };
  soundAt(P.pos.x, P.pos.z, () => sfx.pickup(), 0.3);
  say(a, pick(['Hihihi…', 'Psszt…']), 1.2);
  award('r4-gesztenye', 1);
}

// ---------- every frame for each parent (ep4.js followParents asks first): true – busy with it
export function chestnutParent(a, dt) {
  if (a === G.angi) return filmTick(a, dt);
  const D = CN.dad; if (!D || a !== G.petya) return false;
  D.t += dt;
  if (D.st === 'warm') {
    if (!D.hot) { if (D.t > 3) { say(a, pick(['Mi van a zsebemben? …Egy gesztenye?', 'Hát ez meg? Gesztenye? Köszi, Petyus!']), 2.2); CN.dad = null; } return false; }
    if (D.t > 2.5 && !D.said) { D.said = true; say(a, pick(['Hmm… valami meleg…', 'Furcsa… melegszik a zsebem…']), 1.8); }
    if (D.t > 5.5) {
      D.st = 'dance'; D.t = 0; if (a.seat) standUp(a); a.path = null;
      say(a, pick(['AÚÚ!! MI ÉG?!', 'JAJ-JAJ-JAJ!! ÉG A ZSEBEM!!']), 2);
      soundAt(a.pos.x, a.pos.z, () => sfx.thud(0.8), 0.8);
      award('r4-gesztenye', 2);
      const A = G.angi;
      if (Math.hypot(A.pos.x - a.pos.x, A.pos.z - a.pos.z) < 6) CN.film = { t: 0 };
      setTimeout(() => { if (FRY.man) say(FRY.man, pick(['HAHAHAHA!', 'Hahaha! Ilyet még nem láttam!']), 2); }, 1800);
    }
    return false;
  }
  if (D.st === 'dance') {   // hopping, spinning, slapping the pocket
    const r = a.rig, k = Math.sin(D.t * 14);
    a.heading += dt * 5; a.targetHeading = a.heading;
    a.animate(dt, true, 2.5); a.sync();
    r.root.position.y = heightAt(BIKE.T, a.pos.x, a.pos.z) + Math.abs(Math.sin(D.t * 9)) * 0.28;
    r.sh[0].rotation.set(-0.4 + k * 0.6, 0, 0.3); r.sh[1].rotation.set(-1.8 + k * 0.9, 0, -0.6); r.apply && r.apply();
    if (D.t > 2.2 && !D.out) {   // the chestnut flies out
      D.out = true;
      for (let i = 0; i < 4; i++) spawnFx(new V3(a.pos.x, r.root.position.y + 0.9, a.pos.z), new V3(R(-1.5, 1.5), R(2.5, 4), R(-1.5, 1.5)), 0x6a3a1e, 0.06, 1.1, 9);
      soundAt(a.pos.x, a.pos.z, () => sfx.plop(), 0.6);
    }
    if (D.t > 4) {
      D.st = 'after'; D.t = 0; r.root.position.y = heightAt(BIKE.T, a.pos.x, a.pos.z);
      say(a, pick(['Egy gesztenye?! PETYUS!!', 'Forró gesztenye a zsebemben?! Na megállj!']), 2.2);
      setTimeout(() => say(G.petike, pick(['Nem én voltam!', 'Hihihi… finom volt?']), 1.6), 2300);
    }
    return true;
  }
  if (D.st === 'after') { a.update(dt); if (D.t > 3) CN.dad = null; return true; }
  return false;
}
// mum films it on her phone: the right arm up in front of her, the phone in the hand, facing dad
function filmTick(a, dt) {
  const F = CN.film; if (!F) { if (CN.phone) CN.phone.visible = false; return false; }
  F.t += dt;
  const P = G.petya, hand = handEnd(a.rig, 0);
  if (!CN.phone && hand) { CN.phone = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.13, 0.015), new THREE.MeshLambertMaterial({ color: 0xc0392b })); hand.add(CN.phone); CN.phone.position.set(0, -0.06, 0.05); }
  if (CN.phone) CN.phone.visible = true;
  if (a.seat) { /* (filming from the bench) */ } else a.path = null;
  a.targetHeading = Math.atan2(P.pos.x - a.pos.x, P.pos.z - a.pos.z); a.update(dt);
  a.rig.sh[0].rotation.set(-1.45, 0, 0.25); a.sync();
  if (a.seat) a.rig.root.position.y = a.seatBase;
  if (F.t > 0.8 && !F.said) { F.said = true; say(a, pick(['Ezt lefilmezem! Hahaha!', 'Ez megy a családi csoportba!']), 2.2); award('r4-gesztenye', 3); }
  if (F.t > 7) { CN.film = null; CN.phone.visible = false; say(a, 'Megvan! Ezt még a mamának is megmutatom.', 2); }
  return true;
}

// ---------- every frame (stepEp4, while playing): the chestnuts cool
export function chestnutTick(dt) {
  CN.hotT = Math.max(0, CN.hotT - dt);
  if (CN.n > 0 && CN.hotT <= 0 && !CN.cool) { CN.cool = true; say(G.petike, 'Kihűlt a gesztenye…', 1.4); }
  if (CN.hotT > 0) CN.cool = false;
}
