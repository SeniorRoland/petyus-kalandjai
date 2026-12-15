// Petyus kalandjai – 4. rész: „Lapos gumi”. Ha Petyus letámasztja a biciklijét, a szülők is a magukét (park4.js); a büfé udvarán
// pár másodperc múlva elmennek teát kérni a pulthoz (FL.tea) – rendelés közben nem figyelnek. Petyus gyalog apa vagy anya
// letámasztott biciklijénél E – kitekeri a szelepet: sziszeg, a hátsó kerék ellaposodik. Ha a gazdája épp felé néz (14 m-en
// belül, nem rendel), meglátja és rászól – lapos marad. Amikor később felülnek és elindulnak, a lapos kerekű döccen, leszáll,
// megnézi, pumpál (a kézipumpa a kerék mellett), aztán megy tovább. Ha apáé és anyáé is lapos, és egyikük sem látta: egymást
// gyanúsítják. ★ apa kereke lapos · ★★ és nem látta · ★★★ anyáé is (észrevétlenül), egymást gyanúsítják.
import * as THREE from 'three';
import { G } from '../state.js';
import { scene } from '../scene.js';
import { say } from '../ui.js';
import { R, pick } from '../util.js';
import { soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { award } from '../mischief.js';
import { heightAt } from '../ep3/terrain.js';
import * as L from './layout.js';
import { BIKE } from './world4.js';
import { pushPose } from './intro4.js';
import { dismountBike, mountBike } from './ride4.js';

export const FL = { tea: null, teaCool: 20, hiss: null, quiet: 0 };
const NAME = { petya: 'apa', angi: 'anya' };
const K = L.KIOSK, COUNTER_Z = -18.35;   // (the customers' place in front of the counter – its north side, the river's)
const TEA_SPOT = { petya: [K.x - 0.6, COUNTER_Z], angi: [K.x + 0.6, COUNTER_Z] };
const inYard = (x, z) => { const Y = L.KIOSK_YARD; return x > Y.x0 - 3 && x < Y.x1 + 3 && z > Y.z0 - 2 && z < Y.z1 + 3; };

// ---------- the flat rear wheel: the wheel squashed from the ground up (a holder group: the wheel itself keeps turning)
function flatten(b, k) {
  const u = b.userData;
  if (!u.wrHold) { const g = new THREE.Group(); g.position.copy(u.wr.position); u.wr.parent.add(g); g.add(u.wr); u.wr.position.set(0, 0, 0); u.wrHold = g; u.wrY = g.position.y; }
  const s = 1 - 0.32 * k; u.wrHold.scale.set(1 + 0.1 * k, s, 1 + 0.05 * k); u.wrHold.position.y = u.wrY * s;   // (the bottom stays on the ground)
}
// does a parent see Petyus now: near, looking his way, not busy ordering at the counter
function sees(a) {
  const K2 = G.petike.pos, dx = K2.x - a.pos.x, dz = K2.z - a.pos.z, d = Math.hypot(dx, dz);
  if (FL.tea && FL.tea.st === 'order') return false;
  if (d > 14) return false;
  const ang = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - a.heading), Math.cos(Math.atan2(dx, dz) - a.heading)));
  return ang < 1.3;
}

// ---------- Petyus at a parent's parked bike (park4.js footActions asks first): the prompt, and E
export function valveAction(a) {
  if (a.bike || a.onBike || a.seat || FL.hiss) return '';
  let who = null, bd = 1.3;
  for (const w of ['petya', 'angi']) { const b = G[w].parkedBike; if (!b || b.userData.flat) continue; const d = Math.hypot(a.pos.x - b.position.x, a.pos.z - b.position.z); if (d < bd) { bd = d; who = w; } }
  if (!who) return '';
  const own = a.parkedBike; if (own && Math.hypot(a.pos.x - own.position.x, a.pos.z - own.position.z) < bd) return '';   // (his own is nearer: E takes that)
  if (G.usePressed) { G.usePressed = false; deflate(who); return ''; }
  return `E – a szelep kitekerése (${NAME[who]} biciklije)`;
}
function deflate(who) {
  const P = G[who], b = P.parkedBike, seen = sees(P);
  b.userData.flat = { seen, found: false, who };
  FL.hiss = { b, t: 0 };
  soundAt(b.position.x, b.position.z, () => sfx.tyreHiss(), 0.9);
  G.petike.targetHeading = Math.atan2(b.position.x - G.petike.pos.x, b.position.z - G.petike.pos.z);
  if (seen) setTimeout(() => say(P, pick(['PETYUS!! Hagyd a szelepet!', 'Hé! Mit csinálsz a biciklimmel?!', 'Láttam ám! Tekerd vissza!']), 2.2), 700);
  else setTimeout(() => say(G.petike, pick(['Hihihi…', 'Psszt…', 'Ssssss…']), 1.4), 500);
}

// ---------- the tea: at the kiosk, with all the bikes leant, the parents go and order (backs to the yard)
function teaTick(dt) {
  const Kd = G.petike, all = Kd.parkedBike && !Kd.bike && !Kd.onBike && G.petya.parkedBike && G.angi.parkedBike;
  FL.teaCool -= dt;
  if (!FL.tea) {
    if (all && FL.teaCool <= 0 && inYard(Kd.pos.x, Kd.pos.z) && !Kd.seat) {
      FL.tea = { st: 'go', t: 0 };
      say(G.angi, pick(['Iszunk egy forró teát, Petya?', 'Hideg van… kérünk egy teát?']), 2.2);
      setTimeout(() => say(G.petya, pick(['Jó ötlet! Petyus, itt várj!', 'Menjünk! Petyus, maradj a bicikliknél!']), 2.2), 1600);
      for (const w of ['petya', 'angi']) { const a = G[w], [tx, tz] = TEA_SPOT[w], side = a.pos.x < K.x ? -3.6 : 3.6; a.path = null; a.walkTo(a.pos.z > COUNTER_Z + 1.2 ? [[K.x + side, a.pos.z], [K.x + side, COUNTER_Z - 0.4], [tx, tz]] : [[tx, tz]], 2.4); }
    }
    return;
  }
  const T = FL.tea; T.t += dt;
  if (!all) { FL.tea = null; FL.teaCool = 30; return; }   // (he took his bike: they come along)
  if (T.st === 'go' && !G.petya.path && !G.angi.path) { T.st = 'order'; T.t = 0; for (const w of ['petya', 'angi']) G[w].targetHeading = 0; say(G.petya, 'Két forró teát kérünk, legyen szíves!', 2.4); }
  if (T.st === 'order') {
    if (Math.abs(T.t - 6) < dt) say(G.angi, pick(['Citrommal, ha lehet!', 'És egy kis mézet is kérnénk.']), 2);
    if (Math.abs(T.t - 11) < dt) say(G.petya, pick(['Köszönjük! Mennyi lesz?', 'Hű, de forró!']), 2);
    if (T.t > 15) { FL.tea = null; FL.teaCool = 120; }
  }
}

// ---------- every frame for each parent (ep4.js followParents asks first): true – busy with it (the tea, the flat tyre)
export function flatParent(a, dt) {
  const st = a.fl || (a.fl = { st: null, t: 0, ride: 0 });
  const b = a.bike, f = b && b.userData.flat;
  if (st.st) {   // stopped by the flat tyre: off, a look, pumping, a word
    st.t += dt; a.path = null; if (a.onBike) return false;   // (the second one: still rolling to a stop)
    a.update(dt); pushPose(a, 0); a.rig.root.position.y = heightAt(BIKE.T, a.pos.x, a.pos.z);
    if (st.st === 'bump' && st.t > 1.4) { st.st = 'pump'; st.t = 0; st.pump = makePump(); scene.add(st.pump); }
    if (st.st === 'pump') {
      const h = a.heading, px = a.pos.x - Math.cos(h) * 0.38 + Math.sin(h) * 0.15, pz = a.pos.z + Math.sin(h) * 0.38 + Math.cos(h) * 0.15, y = heightAt(BIKE.T, px, pz);
      const k = (Math.sin(st.t * 9) + 1) / 2;   // (the stroke)
      st.pump.position.set(px, y, pz); st.pump.userData.handle.position.y = 0.42 + k * 0.28;
      a.rig.sh[0].rotation.set(-0.5 - k * 0.5, 0, 0); a.rig.inner.rotation.x = 0.35 - k * 0.1; a.sync();   // (bent over the pump)
      if (Math.floor(st.t * 9 / (Math.PI * 2)) !== st.n) { st.n = Math.floor(st.t * 9 / (Math.PI * 2)); soundAt(px, pz, () => sfx.tyrePump(), 0.6); }
      flatten(b, Math.max(0, 1 - st.t / 6));
      if (st.t > 6) { st.st = 'talk'; st.t = 0; scene.remove(st.pump); st.pump = null; a.rig.inner.rotation.x = 0; flatten(b, 0); talk(a, f); }
    }
    if (st.st === 'talk' && st.t > 3.2) { st.st = null; b.userData.flat = null; if (G.petike.onBike) mountBike(a); }
    return true;
  }
  // riding on a flat: after a few metres, a bump – off, a look
  if (a.onBike && f && !f.found) {
    const mv = Math.hypot(a.pos.x - (st.lx ?? a.pos.x), a.pos.z - (st.lz ?? a.pos.z)); st.ride += mv;
    if (st.ride > 4) {
      f.found = true; st.ride = 0; st.st = 'bump'; st.t = 0;
      soundAt(a.pos.x, a.pos.z, () => sfx.thud(1.2), 0.9); a.path = null; dismountBike(a);
      say(a, pick(['Hoppá! Mi ez a döccenés?', 'Hé… valami nem stimmel…']), 1.4);
      setTimeout(() => say(a, a === G.petya ? 'LAPOS A KEREKEM!' : 'Jaj, lapos a kerekem!', 1.8), 1300);
      // the other one's is flat too: they stop as well, look – „Az enyém is!”
      const o = a === G.petya ? G.angi : G.petya, ob = o.bike || o.parkedBike, of = ob && ob.userData.flat;
      if (of && !of.found) {
        of.found = true; of.second = true; const os = o.fl || (o.fl = { st: null, t: 0, ride: 0 }); os.st = 'bump'; os.t = -0.8;
        setTimeout(() => { if (o.onBike) dismountBike(o); say(o, o === G.angi ? 'Várj… az enyém is lapos!' : 'Az enyém is lapos!', 1.8); }, 800);
      }
      score(a, f);
      return true;
    }
  }
  st.lx = a.pos.x; st.lz = a.pos.z;
  // the tea trip: walking to the counter, ordering
  if (FL.tea) { a.update(dt); pushPose(a, 0); a.rig.root.position.y = heightAt(BIKE.T, a.pos.x, a.pos.z); return true; }
  return false;
}
function makePump() {
  const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: 0x2b2b2b }), red = new THREE.MeshLambertMaterial({ color: 0xc0392b });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.08), m); base.position.y = 0.015; g.add(base);
  const tube = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.06), red); tube.position.y = 0.27; g.add(tube);
  const handle = new THREE.Group(), bar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.035), m), rod = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.3, 0.02), m);
  rod.position.y = -0.15; handle.add(bar, rod); handle.position.y = 0.6; g.add(handle); g.userData.handle = handle;
  return g;
}
// the stars: dad's tyre (seen or not); both, and nobody saw: they suspect each other
function score(a, f) {
  const P = G.petya, A = G.angi, pf = (P.bike || P.parkedBike)?.userData.flat, af = (A.bike || A.parkedBike)?.userData.flat;
  if (a === P) award('r4-gumi', f.seen ? 1 : 2);
  if (pf && af && !pf.seen && !af.seen) setTimeout(() => award('r4-gumi', 3), 2500);
}
function talk(a, f) {
  if (f.second) return;   // (the first one to find it does the talking)
  const P = G.petya, A = G.angi, other = a === P ? A : P, of = (other.bike || other.parkedBike)?.userData.flat;
  FL.quiet = 8;
  if (f.seen) { say(a, pick(['Petyus! Legközelebb te pumpálod!', 'Na, ezt megjegyeztem, fiam.']), 2.4); return; }
  if (of && !of.seen) {   // both flat, nobody saw a thing: they suspect each other
    say(a, a === P ? 'Angi! Te engedted ki a kerekemet?' : 'Petya! Te engedted le a kerekemet?', 2.4);
    setTimeout(() => say(other, other === A ? 'Én?! Te engedted ki az enyémet, hogy ne előzzelek meg!' : 'Én?! Inkább te az enyémet!', 2.6), 2000);
    setTimeout(() => say(G.petike, 'Hihihi…', 1.4), 4300);
    return;
  }
  say(a, a === P ? pick(['Ki engedte ki a kerekemet?! …Biztos azok a horgászok.', 'Ez a szelep magától nem jön ki…']) : pick(['Ki engedte le a kerekemet? Petya?', 'Ez a szelep magától nem jön ki…']), 2.6);
  setTimeout(() => say(G.petike, pick(['Nem tudom!', 'Én nem láttam semmit!']), 1.6), 2400);
}

// ---------- every frame (stepEp4, while playing): the hiss, the tea
export function flatTick(dt) {
  FL.quiet = Math.max(0, FL.quiet - dt);
  if (FL.hiss) { const H = FL.hiss; H.t += dt; flatten(H.b, Math.min(1, H.t / 1.2)); if (H.t > 1.2) FL.hiss = null; }
  teaTick(dt);
}
