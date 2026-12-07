// Petyus kalandjai – 3. rész, 1. csibészség: „Béka a budiban”.
// A patakparton E – béka elkapása (Petyus a kezében viszi); a budiban F – elengedés (a pad elé ül). Ha egy túrázó bemegy
// (hikers3.js), ~10 mp múlva a béka brekegni kezd → sikítás. Ha az ajtó kívülről nincs rázárva: kirohan (★). Ha Petyus
// rázárta (az ajtónál Szóköz – forgóretesz): jelenet – a budi rázkódik, recseg, nagy porfelhőben kidőlnek a falai, csak a
// pad marad a rajta ülő túrázóval, aki felugrik és elrohan (★★; ★★★ ha apa nem látta, ki zárta be). Utána a büfés néni a
// büfé oldalajtaján kijön, kalapáccsal falról falra összeszögeli a budit, és visszamegy.
import * as THREE from 'three';
import { spawnFx } from '../actors.js';
import { cineEnd, cineStart, shake, atHeight } from '../cine.js';
import { G } from '../state.js';
import { say } from '../ui.js';
import { partMesh } from '../world.js';
import { V3, pick } from '../util.js';
import { soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { award } from '../mischief.js';
import * as L from './layout.js';
import { HIKE } from './world3.js';
import { me } from './move3.js';
import { OUT, setDoor, setOutLock } from './outhouse3.js';
import { freeFrog, makeFrog, takeFrog } from './fauna3.js';
import { wcEvent } from './hikers3.js';
import { carriedRock } from './dam3.js';

const FW = { carry: null, wcFrog: null, wcMesh: null, scene: null, croaked: false, hammer: null, timers: [] };
// in game time (stops when the game waits – the journal, the guide)
const later = (t, fn) => FW.timers.push({ t, fn });
export const vendorBusy = () => !!(FW.scene && FW.scene.vendor);

export function initFrogWc() {
  Object.assign(FW, { scene: null, wcFrog: null, croaked: false, timers: [] });
  // what Petyus carries in his left hand: a frog (wriggling) or a pogácsa from the kiosk
  const sc = G.petike.rig.root.parent;
  FW.carry = { frog: makeFrog(), pogacsa: partMesh((b) => { b.box(0, 0.035, 0, 0.1, 0.07, 0.1, 0xd8a04a, 0, 0.12); b.box(0, 0.075, 0, 0.06, 0.02, 0.06, 0xe8b860, 0, 0.1); }), rock: carriedRock() };
  FW.carry.frog.scale.setScalar(1.3); for (const m of Object.values(FW.carry)) { m.visible = false; sc.add(m); }
  FW.wcMesh = makeFrog(); FW.wcMesh.scale.setScalar(1.3); FW.wcMesh.visible = false; OUT.root.parent.add(FW.wcMesh);
  OUT.onFrogDrop = releaseInWc; OUT.FW = FW;   // (debugging)
  // the vendor's hammer: in her right hand (hidden until the repair)
  const v = HIKE.vendor;
  FW.hammer = partMesh((b) => { b.bx(0, -0.56, 0.12, 0.03, 0.03, 0.26, 0x8a6440, 0, 0); b.bx(0, -0.6, 0.25, 0.05, 0.1, 0.05, 0x4a4f55, 0, 0); });
  FW.hammer.visible = false; v.rig.sh[0].add(FW.hammer);
}
// ---------- the frog in Petyus's hand
export function catchFrog(f) { takeFrog(f); me.carry = { kind: 'frog', f }; soundAt(f.x, f.z, () => sfx.pickup(), 1); say(G.petike, pick(['Megvagy, béka!', 'Hehe… gyere csak!', 'Brekk-brekk!']), 1.6); }
export function dropFrogHere() {
  const c = me.carry; if (!c) return; me.carry = null;
  if (c.kind === 'pogacsa') { say(G.petike, pick(['Nyam!', 'Mmm, de finom!', 'Ezt megeszem inkább.']), 1.4); soundAt(G.petike.pos.x, G.petike.pos.z, () => sfx.crumb ? sfx.crumb() : sfx.pickup(), 1); return; }   // (F: he eats it)
  const p = G.petike.pos, h = G.petike.heading; freeFrog(c.f, p.x + Math.sin(h) * 0.5, p.z + Math.cos(h) * 0.5);
}
function releaseInWc() {
  const c = me.carry; if (!c) return; me.carry = null;
  FW.wcFrog = c.f; OUT.frogIn = true; FW.croaked = false;
  FW.wcMesh.position.set(OUT.x + 0.5, OUT.y + 0.045, OUT.z - 0.12); FW.wcMesh.rotation.y = -Math.PI / 2;   // (on the floor, in the corner by the bench) FW.wcMesh.visible = true;
  soundAt(OUT.x, OUT.z, () => sfx.frogCroak(), 0.5);
  say(G.petike, pick(['Itt jó helyed lesz, béka…', 'Várj itt csendben… egy darabig.', 'Hihi. Ezt senki se fogja észrevenni.']), 2.2);
}
// the frog leaves the outhouse: hopping back to its bank (fauna3.js again)
function frogOut() {
  if (!FW.wcFrog) return; FW.wcMesh.visible = false; OUT.frogIn = false;
  freeFrog(FW.wcFrog, OUT.x + 0.3, OUT.z + OUT.W + 0.5); FW.wcFrog = null;
}

// ---------- every frame
const croakBubble = () => say({ headWorld: (v) => v.set(OUT.x + 0.5, OUT.y + 0.7, OUT.z - 0.12) }, 'BREKK!', 1.2, '');
export function updateFrogWc(dt) {
  if (!OUT.root) return;
  for (let i = FW.timers.length - 1; i >= 0; i--) if ((FW.timers[i].t -= dt) <= 0) { const t = FW.timers.splice(i, 1)[0]; t.fn(); }
  // the carried frog: in his left hand, the arm forward
  const c = me.carry, a = G.petike;
  for (const [k, m] of Object.entries(FW.carry)) m.visible = !!c && c.kind === k && a.rig.root.visible;
  if (c) {
    const cm = FW.carry[c.kind];
    const r = a.rig, rock = c.kind === 'rock'; r.sh[1].rotation.x = -1.0; r.sh[1].rotation.z = -0.15; if (rock) { r.sh[0].rotation.x = -1.0; r.sh[0].rotation.z = 0.15; r.sh[1].rotation.z = -0.15; } if (r.apply) r.apply(); r.root.updateMatrixWorld(true);   // (a rock: in both hands)
    const hb = r.handBones && r.handBones[1], p = new V3(); if (hb) hb.getWorldPosition(p); else p.set(a.pos.x, a.rig.root.position.y + 0.9, a.pos.z);
    if (rock) { const hx = a.pos.x + Math.sin(a.heading) * 0.32, hz = a.pos.z + Math.cos(a.heading) * 0.32; cm.position.set(hx, p.y - 0.16, hz); }   // (between his hands, before his tummy)
    else cm.position.set(p.x + Math.sin(a.heading) * 0.06, p.y - 0.05, p.z + Math.cos(a.heading) * 0.06);
    cm.rotation.y = a.heading;
    if (c.kind === 'frog') cm.scale.y = 1.3 * (1 + Math.sin(G.clockT * 9) * 0.06);   // (wriggling)
  }
  // the frog in the outhouse: now and then a little croak of its own (quietly) – and the prank's clock
  if (OUT.frogIn && !FW.scene) {
    FW.wcMesh.scale.set(1.3, 1.3 * (1 + Math.max(0, Math.sin(G.clockT * 2.1)) * 0.04), 1.3);
    if (OUT.occupant && OUT.occupantT > 10 && !FW.croaked) startPanic();
  }
  if (FW.scene) sceneTick(dt);
  // the kiosk's side door swings
  const kd = HIKE.kioskDoor; if (kd) { kd.open += (kd.want - kd.open) * Math.min(1, dt * 5); kd.pivot.rotation.y = 1.4 * kd.open; }
}
function startPanic() {
  FW.croaked = true; const occ = OUT.occupant;
  soundAt(OUT.x, OUT.z, () => sfx.frogCroak(), 1.3); croakBubble(); FW.wcMesh.scale.set(1.5, 1.1, 1.5);
  later(0.5, () => { if (!occ) return; soundAt(OUT.x, OUT.z, () => sfx.scream(), 1.2); say(occ, pick(['BÉKAAA!!', 'JAJ, EGY BÉKA!!', 'SEGÍTSÉÉÉG!!']), 2.2); });
  if (!OUT.outLock) {   // not shut in: out of the door, screaming, away (★)
    later(0.9, () => { wcEvent('panic'); award('r3-budi', 1, {}); });
    later(2.6, frogOut);
    return;
  }
  // shut in: the scene
  FW.scene = { st: 'shake', t: 0, occ, seen: !!OUT.lockSeen, screamT: 1.2 };
  later(0.6, () => wcEvent('panic'));
  cineStart(() => atHeight(OUT.x, 1.0, OUT.z), 4.6);
}
// ---------- the scene: shake → the walls fall → the seat and its sitter → he runs → the vendor with her hammer
const WALL_FALL = [(g, k) => { g.rotation.x = -k * Math.PI / 2; }, (g, k) => { g.rotation.z = k * Math.PI / 2; }, (g, k) => { g.rotation.z = -k * Math.PI / 2; }, (g, k) => { g.rotation.x = k * Math.PI / 2; }];
function setWalls(k, i = -1) {   // k: 0 standing … 1 flat on the ground (i: one wall only)
  OUT.walls.forEach((g, n) => { if (i < 0 || n === i) WALL_FALL[n](g, k); });
}
function setRoof(k) { const r = OUT.roof, R0 = OUT.roofRest; r.position.y = R0.y - (R0.y - 0.12) * k; r.position.x = 1.25 * k; r.rotation.x = R0.rx * (1 - k); r.rotation.z = -0.45 * k; }
function dust(n, spread = 1.4) {
  for (let i = 0; i < n; i++) {
    const p = new V3(OUT.x + (Math.random() - 0.5) * spread, OUT.y + Math.random() * 0.5, OUT.z + (Math.random() - 0.5) * spread);
    spawnFx(p, new V3((Math.random() - 0.5) * 3, 0.6 + Math.random() * 1.8, (Math.random() - 0.5) * 3), pick([0x9c8a6a, 0xb8a888, 0x8a7a5e, 0xc9bda6]), 0.09 + Math.random() * 0.12, 1.2 + Math.random() * 0.8, 0.6);
  }
}
const K = () => L.KIOSK;
function sceneTick(dt) {
  const S = FW.scene; S.t += dt;
  switch (S.st) {
    case 'shake':   // the hut trembles more and more, creaks, screams from inside
      OUT.shake = 0.02 + S.t * 0.035;
      if ((S.screamT -= dt) <= 0) { S.screamT = 0.9; soundAt(OUT.x, OUT.z, () => (Math.random() < 0.5 ? sfx.creak() : sfx.knock()), 1); if (S.occ && Math.random() < 0.6) say(S.occ, pick(['ENGEDJENEK KI!!', 'Ááááá!', 'Ez rám néz!!', 'Kifelé, béka!!']), 1.2); }
      if (S.t > 3.4) { S.st = 'fall'; S.t = 0; OUT.shake = 0; }
      break;
    case 'fall': {   // the four walls and the roof go down (faster and faster)
      const u = Math.min(1, S.t / 0.75), k = u * u;
      setWalls(k); setRoof(k);
      if (u >= 1) {
        S.st = 'reveal'; S.t = 0; OUT.broken = true; OUT.wantOpen = false;
        for (const c of OUT.wallCols) c.h = -1;
        soundAt(OUT.x, OUT.z, () => sfx.crash(), 1.6); shake(0.35); dust(46, 2.6);
        setWalls(1.04); later(0.09, () => setWalls(1));   // (a little bounce)
      }
      break;
    }
    case 'reveal':   // just the seat – and him on it
      if (S.t > 0.5 && !S.said) { S.said = true; if (S.occ) say(S.occ, pick(['…', 'Ö… jó napot?', 'Ez… nem az, aminek látszik.']), 1.4); }
      if (S.t > 1.5) {
        S.st = 'run'; S.t = 0; wcEvent('flee'); frogOut();
        award('r3-budi', 2, { seen: S.seen });
        const d = G.petya;
        later(0.9, () => say(d, S.seen ? 'PETYUS!! Te zártad rá az ajtót?!' : 'Te jó ég… mi történt itt?!', 2.6));
        if (S.seen) later(3.2, () => say(G.petike, 'Én csak… a béka volt, apa!', 2));
      }
      break;
    case 'run':
      if (S.t > 1.6 && !S.cineOff) { S.cineOff = true; cineEnd(9); }
      if (S.t > 3.0) { S.st = 'vendorOut'; S.t = 0; startVendor(); }
      break;
    case 'vendorOut': case 'toWc': case 'hammer': case 'back':
      vendorTick(dt);
      break;
  }
}
// ---------- the vendor: out of the side door, to the outhouse, hammering it back up wall by wall, back behind the counter
function startVendor() {
  const S = FW.scene, v = HIKE.vendor, k = K(), kd = HIKE.kioskDoor;
  S.vendor = true; S.st = 'vendorOut';
  say(v, pick(['Már megint ezek a békák…', 'Na tessék. Megint.', 'Hol a kalapácsom…']), 2.4);
  kd.want = 1; soundAt(kd.x, kd.z, () => sfx.doorOpen(0.9), 1);
  v.walkTo([[k.x - 1.0, k.z + 0.4], [k.x - 1.55, k.z - 0.5], [k.x - 2.8, k.z - 0.5], [OUT.x + OUT.W + 0.75, OUT.z + 0.25]], 1.3);
  FW.hammer.visible = true;
}
function vendorTick(dt) {
  const S = FW.scene, v = HIKE.vendor, k = K(), kd = HIKE.kioskDoor;
  if (S.st === 'vendorOut') {
    v.update(dt);
    if (kd.want && Math.hypot(v.pos.x - (k.x - 2.8), v.pos.z - (k.z - 0.5)) < 0.3) { kd.want = 0; soundAt(kd.x, kd.z, () => sfx.doorClose(0.9), 1); }
    if (!v.path) { S.st = 'hammer'; S.t = 0; S.piece = 0; S.hitT = 0; v.targetHeading = Math.atan2(OUT.x - v.pos.x, OUT.z - v.pos.z); }
    return;
  }
  if (S.st === 'hammer') {   // one piece every 1.5 s: the roof last; hammering, a little dust
    v.heading += (v.targetHeading - v.heading) * Math.min(1, dt * 6);
    v.animate(dt, false, 0); v.rig.sh[0].rotation.x = -1.1 - Math.abs(Math.sin(S.t * 10)) * 0.9; v.sync();
    if ((S.hitT -= dt) <= 0) { S.hitT = 0.3; soundAt(OUT.x, OUT.z, () => sfx.hammer(), 1); if (Math.random() < 0.4) dust(2, 1.2); }
    const per = 1.5, i = S.piece, u = Math.min(1, (S.t - i * per) / per);
    if (i < 4) setWalls(1 - u * u * (3 - 2 * u), i); else setRoof(1 - u);
    if (u >= 1) S.piece++;
    if (S.piece === 2 && !S.said2) { S.said2 = true; say(v, pick(['Ezek a mai gyerekek…', 'Kopp-kopp… minden héten ugyanez.']), 2.2); }
    if (S.piece > 4) {
      for (const c of OUT.wallCols) c.h = 2.2;
      OUT.broken = false; OUT.wantOpen = false; setDoor(false); if (OUT.outLock) setOutLock(false, true); OUT.locked = false; OUT.lidWant = 0;
      say(v, pick(['Na. Mint az új.', 'Kész is! Ha valaki még egyszer békát hoz ide…']), 2.4);
      FW.hammer.visible = false;
      S.st = 'back'; S.t = 0; kd.want = 1; soundAt(kd.x, kd.z, () => sfx.doorOpen(0.9), 1);
      v.walkTo([[k.x - 2.8, k.z - 0.5], [k.x - 1.55, k.z - 0.5], [k.x - 1.0, k.z + 0.4], [k.x, k.z + 1.15]], 1.3);
    }
    return;
  }
  if (S.st === 'back') {
    v.update(dt);
    if (kd.want && Math.hypot(v.pos.x - (k.x - 1.55), v.pos.z - (k.z - 0.5)) < 0.3) { kd.want = 0; soundAt(kd.x, kd.z, () => sfx.doorClose(0.9), 1); }
    if (!v.path) { v.place(k.x, k.z + 1.15, 0); FW.scene = null; }
  }
}
