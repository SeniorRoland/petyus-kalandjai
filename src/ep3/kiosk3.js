// Petyus kalandjai – 3. rész: „Pogácsatolvaj” (6. csibészség).
// A büfés néni időnként hátat fordít: hátralép a teafőzőhöz, teát tölt (5–7 mp). Ilyenkor a pultnál Szóköz – egy pogácsa
// elcsenése (a zsebbe). A visszafordulás előtt a válla fölött hátrapillant – ha ekkor nyúlsz, vagy amikor szemben áll, lebuksz:
// „Na de kisfiam!” – és apát szólítja meg: apa fizet, morog, végül vesz egy zacskó pogácsát Petyusnak. Lebukáskor a számolás
// elölről kezdődik. ★ 1 pogácsa lebukás nélkül · ★★ 3 · ★★★ 5.
import * as THREE from 'three';
import { G } from '../state.js';
import { scene } from '../scene.js';
import { say } from '../ui.js';
import { partMesh } from '../world.js';
import { V3, dampAngle, pick } from '../util.js';
import { soundAt } from '../audio.js';
import { spawnFx } from '../actors.js';
import * as sfx from '../sfx.js';
import { award } from '../mischief.js';
import * as L from './layout.js';
import { HIKE } from './world3.js';

const KS = { st: 'front', t: 12, run: 0, best: 0, caught: null, urn: null, home: null, timers: [] };
export const KIOSK = KS;   // (debugging)
const later = (t, fn) => KS.timers.push({ t, fn });

export function buildKiosk3() {
  const K = L.KIOSK, v = HIKE.vendor; if (!v) return;
  Object.assign(KS, { st: 'front', t: 10 + Math.random() * 6, run: 0, best: 0, caught: null, timers: [] });
  KS.home = [v.pos.x, v.pos.z];
  // the tea urn on a little table behind her (seen through the counter window)
  const y = v.rig.root.position.y;
  if (KS.urn) KS.urn.removeFromParent();
  KS.urn = partMesh((b) => {
    b.bx(0, 0, 0, 0.7, 0.8, 0.4, 0x8a6440, 0, 0.04);                         // the table
    b.bx(0.1, 0.8, 0, 0.26, 0.42, 0.26, 0xb8bec4, 0, 0.03);                  // the urn
    b.bx(0.1, 1.22, 0, 0.16, 0.05, 0.16, 0x5a5f66, 0, 0);                    // its lid
    b.bx(0.1, 0.86, 0.15, 0.05, 0.05, 0.06, 0xc0392b, 0, 0);                  // the red tap
    b.bx(-0.2, 0.8, 0.02, 0.09, 0.1, 0.09, 0xf3f1ec, 0, 0);                  // a cup
  });
  KS.urn.position.set(K.x + 0.55, y, K.z + 0.05); scene.add(KS.urn);
}
// what Space does at the counter (move3.js action3 adds it to the kiosk's E)
export function kioskKick() {
  if (KS.caught || !HIKE.vendor) return null;
  const sneaky = (KS.st === 'back' || KS.st === 'peek') && !KS.took;
  return { kick: steal, kickLabel: 'CSENÉS', extra: sneaky ? ' · Szóköz – pogácsa elcsenése (háttal áll!)' : '' };
}
function steal() {
  const v = HIKE.vendor, a = G.petike;
  if (KS.st === 'back' && !KS.took) {   // unseen: into the pocket (one per turn – a second grab, and she hears it)
    KS.took = true; KS.run++; soundAt(a.pos.x, a.pos.z, () => sfx.crumb(), 0.6);
    say(G.petike, KS.run === 1 ? pick(['Hihi… egy.', 'Psszt…']) : KS.run === 5 ? 'Öt! Tele a zsebem!' : pick([`${KS.run}…`, 'Még egy…', 'Hihi…']), 1.2);
    award('r3-pogacsa', KS.run);
    return;
  }
  // she sees it: caught
  const heard = KS.st === 'back'; KS.caught = { t: 0 }; KS.st = 'front'; KS.t = 999;
  if (heard) say(G.petike, 'Hoppá…', 1);
  v.targetHeading = Math.atan2(a.pos.x - v.pos.x, a.pos.z - v.pos.z);
  say(v, pick(['Na de kisfiam!!', 'Hát ezt meg ki tanította?!', 'Ejnye! Azt fizetni kell!']), 2.2);
  const n = KS.run; KS.run = 0;
  const d = G.petya, near = Math.hypot(d.pos.x - v.pos.x, d.pos.z - v.pos.z) < 16;
  if (!near) { later(2.4, () => say(v, 'Majd szólok az apukádnak!', 2.2)); later(5, () => { KS.caught = null; KS.t = 8; }); return; }
  later(2.3, () => say(v, n ? `Uram! A fia elcsent ${n + 1} pogácsát!` : 'Uram! A fia pogácsát csen!', 2.6));
  later(5.0, () => say(d, pick(['Petyus!! Ezt nem hiszem el…', 'Mi?! Petyus, gyere ide!']), 2.2));
  later(7.4, () => { say(d, 'Mennyivel tartozunk?', 1.8); soundAt(d.pos.x, d.pos.z, () => sfx.coin ? sfx.coin() : sfx.pickup(), 0.8); });
  later(9.4, () => say(v, 'Nyolcszáz forint lesz. És kér egy zacskóval is?', 2.6));
  later(12.2, () => say(d, pick(['Hát… adjon egy zacskóval. Úgyis megenné.', 'Adjon. Különben az egész büfét elcseni.']), 2.6));
  later(15.0, () => say(d, 'Tessék, Petyus. Ne mondd, hogy sosem kapsz semmit.', 2.8));
  later(17.6, () => say(G.petike, pick(['Köszi, apa! Te vagy a legjobb!', 'Juhú! Egy egész zacskó!']), 2));
  later(18.5, () => { KS.caught = null; KS.t = 10 + Math.random() * 6; });
}

// every frame (ep3.js): true – it moved the vendor (the default facing-Petyus is skipped)
export function kioskTick(dt) {
  for (let i = KS.timers.length - 1; i >= 0; i--) if ((KS.timers[i].t -= dt) <= 0) { const t = KS.timers.splice(i, 1)[0]; t.fn(); }
  const v = HIKE.vendor; if (!v || !KS.home || G.mode !== 'play') return false;
  const [hx, hz] = KS.home, a = G.petike, toPetyus = Math.atan2(a.pos.x - v.pos.x, a.pos.z - v.pos.z);
  KS.t -= dt;
  let tx = hx, tz = hz, head = toPetyus;
  if (KS.caught) head = toPetyus;
  else if (KS.st === 'front') { if (KS.t <= 0) { KS.st = 'turn'; KS.t = 0.6; if (Math.random() < 0.5) say(v, pick(['Teát főzök…', 'Hol is a teásbögre…', 'Hmm-hmm-hmm…']), 1.6); } }
  else if (KS.st === 'turn') { tz = hz - 0.5; head = Math.PI; if (KS.t <= 0) { KS.st = 'back'; KS.took = false; KS.t = 5 + Math.random() * 2; } }
  else if (KS.st === 'back') {   // at the urn: pouring (steam)
    tz = hz - 0.5; head = Math.PI;
    if (Math.random() < dt * 4) spawnFx(new V3(KS.urn.position.x + 0.1, KS.urn.position.y + 1.3, KS.urn.position.z), new V3((Math.random() - 0.5) * 0.1, 0.5, 0), 0xe8e8e8, 0.05, 0.9, -0.2);
    if (KS.t <= 0) { KS.st = 'peek'; KS.t = 0.9; }
  } else if (KS.st === 'peek') { tz = hz - 0.5; head = Math.PI - 1.1; if (KS.t <= 0) { KS.st = 'front'; KS.t = 10 + Math.random() * 8; } }   // a glance over her shoulder: she turns round soon
  // her walk (a few steps behind the counter)
  const dx = tx - v.pos.x, dz = tz - v.pos.z, dd = Math.hypot(dx, dz), step = Math.min(dd, 1.2 * dt);
  if (dd > 1e-3) { v.pos.x += dx / dd * step; v.pos.z += dz / dd * step; }
  v.targetHeading = head; v.heading = dampAngle(v.heading, head, KS.st === 'peek' ? 5 : 8, dt);
  const y = v.rig.root.position.y; v.animate(dt, dd > 0.02, dd > 0.02 ? 1.2 : 0); v.sync(); v.rig.root.position.y = y;
  if (KS.st === 'back') { const r = v.rig; r.sh[0].rotation.x = -1.1; r.sh[1].rotation.x = -0.9 + Math.sin(G.clockT * 3) * 0.1; if (r.apply) r.apply(); }   // (pouring)
  return true;
}
