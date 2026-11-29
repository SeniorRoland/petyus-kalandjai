// Petyus kalandjai – activities/drinking: Interakciók (E) és az ivókút.
import { spawnFx } from '../actors.js';
import { tone } from '../audio.js';
import { isTouch } from '../input.js';
import { pvel } from '../player.js';
import { G, roller } from '../state.js';
import { say } from '../ui.js';
import { $, R, V3, dampAngle, pick, rand, touchText } from '../util.js';
import { FOUNTAIN } from '../world.js';
import { startFountain } from './fountain.js';
import { canChallengeDad, startDadChallenge } from './coach.js';
import { canJuggle, startJuggle } from './juggle.js';
import { mountScooter } from './scooter.js';
import { canTower, startTower } from './nap.js';
import { askCrumbs, canAskCrumbs, canDump, dumpOnDad, pig } from './pigeons.js';
import { startSquirt } from './squirt.js';
import { canFish, startFish } from './fish.js';
import { canHide, startHide } from './hide.js';
import { canBalloon, startBalloon } from './balloon.js';
import * as sfx from '../sfx.js';

// ---------------------------------------------------------------- play activities: drinking fountain, scooter, worried dad
const DRINK = { x: 28.3, z: -12.9, stand: [28.3, -12.25] };   // far enough that leaning over the basin the chest stays above it
            // free | toDrink | drinking | riding | toFountain | ftnDrink | caught | chased | atMom

export function setPrompt(txt) {
  txt = touchText(txt);   // touch screens: the on-screen button names
  const el = $('prompt'); if (el.textContent !== txt) el.textContent = txt;
  el.style.display = txt ? 'block' : 'none';
  if (isTouch) $('useBtn').style.display = txt ? 'block' : 'none';
}
// returns true when the player started an activity this frame
export function interactions() {
  const p = G.petike.pos;
  const dDrink = Math.hypot(p.x - DRINK.x, p.z - DRINK.z), dRoll = Math.hypot(p.x - roller.pos.x, p.z - roller.pos.z);
  const dFtn = Math.hypot(p.x - FOUNTAIN.x, p.z - FOUNTAIN.z);
  const canDrink = dDrink < 1.6, canRide = dRoll < 1.5 && !roller.rider, canFtn = dFtn < FOUNTAIN.r + 1.0;
  const canJug = canJuggle(), canCoach = canChallengeDad(), canDmp = canDump(), canTwr = canTower(), canCrumb = canAskCrumbs(), canHd = canHide(), canBl = canBalloon();
  // the bench mischiefs win over the scooter leaning right next to dad
  const atRim = canFtn && !canDrink && !canDmp && !canTwr && !canHd && !canBl && !canRide;
  // what the touch buttons do here: their labels (touchui.js) – the RÚGÁS button (Space) and the HASZNÁL button (E)
  const fishOk = atRim && !pig.active && canFish();
  G.touchKick = canDrink && !pig.active ? 'FRÖCSKÖL' : fishOk ? 'HALÁSZ' : pig.active && !pig.done ? 'MORZSA' : null;
  G.touchUse = canDrink ? 'IVÁS' : canDmp ? 'MORZSA' : canTwr ? 'TORONY' : canHd ? 'BÚJÓCSKA' : canBl ? 'LUFI' : canRide ? 'ROLLER' : canFtn ? 'IVÁS'
    : canCoach ? 'MUTASD!' : canCrumb ? 'MORZSA?' : canJug ? 'DEKÁZÁS' : null;
  const K = isTouch ? G.touchKick : 'Szóköz', U = isTouch ? G.touchUse : 'E';
  setPrompt(canDrink ? (pig.active ? `${U} – inni az ivókútból` : `${U} – inni · ${K} – vízipisztoly!`) : canDmp ? `${U} – Morzsa apára!` : canTwr ? `${U} – Torony apa fejére (csitt!)` : canHd ? `${U} – Apa, bújócskázzunk!` : canBl ? `${U} – Kérek egy lufit!` : canRide ? `${U} – felszállni a rollerre` : canFtn ? (fishOk ? `${U} – inni a szökőkútból · ${K} – pénzhalászat` : `${U} – inni a szökőkútból`)
    : canCoach ? `${U} – Mutasd te, apa!` : canCrumb ? `${U} – Anya, van egy kis morzsád?` : pig.active && !pig.done ? `${K} – morzsát szórni` : canJug ? (isTouch ? `${U} – dekázás` : 'Q – dekázás') : '');
  if (G.qPressed) { G.qPressed = false; if (canJug) { startJuggle(); return true; } }
  if (canDrink && G.kickPressed && !pig.active) { G.kickPressed = false; startSquirt(); return true; }   // 4. csibészség: „Vízipisztoly az ivókútból”
  if (atRim && G.kickPressed && !pig.active && canFish()) { G.kickPressed = false; startFish(); return true; }   // 7. csibészség: „Pénzhalászat a szökőkútból”
  if (!G.usePressed) return false;
  G.usePressed = false;
  if (canDrink) { startDrink(); return true; }
  if (canDmp) { dumpOnDad(); return true; }            // 3. csibészség: „Galambraj-vezénylés”
  if (canTwr) { startTower(); return true; }           // 2. csibészség: „A szundikáló apa”
  if (canHd) { startHide(); return true; }              // 9. csibészség: „Bújócska apával”
  if (canBl) { startBalloon(); return true; }          // 10. csibészség: „Lufis bácsi”
  if (canRide) { mountScooter(); return true; }
  if (canFtn) { startFountain(); return true; }
  if (canCoach) { startDadChallenge(); return true; }   // 1. csibészség: „Fordított edzés”
  if (canCrumb) { askCrumbs(); return true; }
  if (canJug && isTouch) { startJuggle(); return true; }   // touch: the use button starts juggling
  return false;
}

// ---------- drinking
function startDrink() { G.pstate = 'toDrink'; pvel.set(0, 0, 0); G.charging = false; G.petike.kickT = -1; setPrompt(''); $('charge').style.display = 'none'; }
export function updateDrinking(dt) {
  const a = G.petike;
  if (G.pstate === 'toDrink') {
    const dx = DRINK.stand[0] - a.pos.x, dz = DRINK.stand[1] - a.pos.z, d = Math.hypot(dx, dz);
    if (d > 0.04) { const st = Math.min(d, 2.4 * dt); a.pos.x += dx / d * st; a.pos.z += dz / d * st; a.targetHeading = Math.atan2(dx, dz); a.heading = dampAngle(a.heading, a.targetHeading, 12, dt); a.animate(dt, true, 2.4); }
    else { G.pstate = 'drinking'; G.drinkT = 0; G.gulpT = 0.5; }
    a.sync(); return;
  }
  G.drinkT += dt; a.heading = dampAngle(a.heading, Math.PI, 10, dt); a.animate(dt, false, 0);
  const r = a.rig, k = Math.max(0, Math.min(1, G.drinkT * 3, (3.0 - G.drinkT) * 3));
  a.bow(0.6 * k); r.sh[0].rotation.x = -0.85 * k; r.sh[1].rotation.x = -0.85 * k; r.sh[0].rotation.z = -0.3 * k; r.sh[1].rotation.z = 0.3 * k;
  if (G.drinkT > 0.35 && G.drinkT < 2.6) {
    if (rand() < 0.7) spawnFx(new V3(DRINK.x + R(-0.02, 0.02), 1.13, DRINK.z - 0.03), new V3(R(-0.05, 0.05), R(0.9, 1.2), R(0.7, 0.95)), pick([0x8fd8ff, 0xc9efff, 0x5ec2f2]), 0.04, 0.35, 6);
    G.gulpT -= dt; if (G.gulpT <= 0) { G.gulpT = 0.42; sfx.gulp(); }
  }
  if (G.drinkT >= 3.0) {
    G.pstate = 'free'; r.inner.rotation.x = 0;
    say(G.petike, pick(['Ááá, ez jólesett!', 'Glugy-glugy… mehet tovább!', 'Hű, de hideg a víz!']), 2.2);
    if (G.petyaMode === 'bench' && rand() < 0.8) setTimeout(() => { say(G.petya, pick(['Ne igyál annyit, megfájdul a hasad!', 'Csak kortyolgasd, ne vedeld!', 'Ivás után ne rohanj rögtön!', 'Megint iszol? Most ittál!']), 2.6); G.petya.point = 1.2; }, 900);
  }
  a.sync();
}

