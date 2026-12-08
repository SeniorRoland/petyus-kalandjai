// Petyus kalandjai – 3. rész: „Amíg apa telefonál” (8. csibészség).
//
// Ha Petyus és apa egy ideje a tisztáson van, megcsörren apa telefonja: Angi hívja. Apa leül egy rönkpadra – háttal a
// sziklafalnak –, a füléhez tartja a telefont, a másik kezével gesztikulál, és két percig beszél (a HUD-on 📞 visszaszámlálás).
// Közben nem figyel: Petyus elszökhet – fel a via ferratán (★), a kilátó tetején Szóköz: integetés apának (★★), és vissza apa
// mellé, mielőtt leteszi (★★★). Apa közben vidáman hazudik: „Petyus? Itt van mellettem, végig itt volt.” Ha Petyus nincs ott,
// amikor apa leteszi: „Petyus?! …PETYUS!!”
import * as THREE from 'three';
import { G } from '../state.js';
import { scene, view } from '../scene.js';
import { say } from '../ui.js';
import { soundAt, sVoice } from '../audio.js';
import * as sfx from '../sfx.js';
import { $, V3, pick } from '../util.js';
import { award } from '../mischief.js';
import * as L from './layout.js';
import { HIKE } from './world3.js';
import { dadSt, findWay, floorAt, me } from './move3.js';
import { dadSceneOn } from './dadscenes.js';
import { ferrataOn } from './ferrata3.js';
import { OUT } from './outhouse3.js';
import { GAGS } from './gags3.js';
import { leafHidden } from './leaves3.js';

const FIRST = 20, AGAIN = 150, RING = 2.6, CALL = 120, WAVE = 2.2;
// what dad says (his side of it) and what comes out of the phone (Angi, small and tinny)
const TALK = [
  ['dad', 'Szia, drágám! Igen, itt vagyunk a tisztáson.'],
  ['angi', '…és vigyáztok egymásra?…'],
  ['dad', 'Persze! Minden rendben, semmi gond.'],
  ['angi', '…nem lett vizes a cipője?…'],
  ['dad', 'Nem, nem lett vizes. …Na jó, egy kicsit.'],
  ['angi', '…felvette a sapkáját?…'],
  ['dad', 'Rajta van, rajta. Mondtam neki.'],
  ['angi', '…és mit ettetek?…'],
  ['dad', 'Pogácsát. Meg… egészséges dolgokat. Almát. Majdnem.'],
  ['angi', '…anyukám azt kérdezi…'],
  ['dad', 'Mondd meg anyukádnak, hogy nem, nem fázunk.'],
  ['angi', '…bla-bla… a szomszéd… bla-bla…'],
  ['dad', 'Ühüm. Ühüm. Igen. Persze. Teljesen igazad van.'],
  ['angi', '…figyelsz te rám egyáltalán?…'],
  ['dad', 'Hát persze, hogy figyelek! Minden szavadra.'],
  ['angi', '…és a kocsi? Bezártad?…'],
  ['dad', 'Bezártam. …Szerintem bezártam.'],
  ['angi', '…bla-bla-bla… a nővére… bla-bla…'],
  ['dad', 'Igen, drágám. Nem, drágám. Igen.'],
];
const PH = { st: null, t: 0, nextT: FIRST, lineI: 0, lineT: 0, b: null, top: false, waved: false, climbSaid: false, back: false, waveT: 0, phone: null, el: null };
export const PHONE3 = { PH, NAG: null, ring: () => ring(), nag: () => nag() };   // (debugging, tests)
export const phoneOn = () => !!PH.st;
export function resetPhone3() { NAG.st = null; NAG.nextT = NAG_FIRST + Math.random() * 40; PH.st = null; PH.nextT = FIRST; PH.waveT = 0; if (PH.phone) PH.phone.visible = false; showHud(false); }

const dadNear = (r) => Math.hypot(G.petya.pos.x - G.petike.pos.x, G.petya.pos.z - G.petike.pos.z) < r;
const inClearing = (a) => Math.hypot(a.pos.x - L.CLEARING.x, a.pos.z - L.CLEARING.z) < L.CLEARING.r;
const kidUp = () => me.y > L.FERRATA.pts[0][1] + 3 || (me.rail && me.rail.kind === 'ferrata');

// ---------------------------------------------------------------- the phone in dad's hand (a little black slab)
function phoneMesh() {
  if (PH.phone) return PH.phone;
  const g = new THREE.Group();
  // a bit larger than life (it has to show from up here): a red case, a lit screen on the front, a camera on the back
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.25, 0.04), new THREE.MeshLambertMaterial({ color: 0xd8342c }));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.21), new THREE.MeshBasicMaterial({ color: 0xbfe8ff }));
  scr.position.z = 0.021;
  const cam = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.01), new THREE.MeshBasicMaterial({ color: 0x15161a }));
  cam.position.set(0.03, 0.08, -0.024); g.add(body, scr, cam);
  g.visible = false; scene.add(g); PH.phone = g; return g;
}
const _v = new V3();
// look: held in front of him, its screen to his face (the nagging gag); else at his ear, sticking out of the fist forward and up
function holdPhone(d, look = false) {
  const i = look ? 0 : PH.side || 0, ph = phoneMesh(), hb = d.rig.handBones && d.rig.handBones[i];
  if (!hb) { ph.visible = false; return; }
  const h = d.heading, fx = Math.sin(h), fz = Math.cos(h);
  hb.getWorldPosition(_v);
  if (look) { _v.y += 0.17; ph.position.copy(_v); ph.rotation.set(-0.35, h + Math.PI, 0, 'YXZ'); }   // (over the fist, tilted to his eyes)
  else { _v.x += fx * 0.07; _v.z += fz * 0.07; _v.y += 0.1; ph.position.copy(_v); ph.rotation.set(0, h + (i ? 1 : -1) * Math.PI / 2, (i ? 1 : -1) * 0.3, 'YXZ'); }   // (the pose is fitted so: posePhone)
  ph.visible = true;
}
// the phone's place, for Angi's tinny little voice (a sound-effect bubble: not an Actor)
const phoneSpot = { headWorld: (v) => { if (PH.phone && PH.phone.visible) v.copy(PH.phone.position); else G.petya.headWorld(v); v.y += 0.15; return v; } };

// ---------------------------------------------------------------- the HUD: 📞 the call's time left
function showHud(on) {
  if (!PH.el) { const hud = $('hud'); if (!hud || !on) return; PH.el = document.createElement('span'); PH.el.className = 'chip'; PH.el.id = 'e3Phone'; hud.appendChild(PH.el); }
  if (!PH.el.isConnected) { const hud = $('hud'); if (hud) hud.appendChild(PH.el); }
  PH.el.style.display = on ? '' : 'none';
}
function hudText() {
  const left = Math.max(0, CALL - PH.t), m = Math.floor(left / 60), s = Math.floor(left % 60);
  const stars = PH.waved ? '★★' : PH.top ? '★' : '';
  PH.el.innerHTML = `📞 Apa telefonál <b>${m}:${String(s).padStart(2, '0')}</b>` + (stars ? ` <small style="color:#ffd166">${stars}</small>` : '');
}

// ---------------------------------------------------------------- the ring: dad looks for his phone, picks a bench
function ring() {
  const d = G.petya;
  PH.st = 'ring'; PH.t = 0; PH.lineI = 0; PH.lineT = 1.5; PH.top = PH.waved = PH.climbSaid = PH.back = false;
  d.path = null;
  soundAt(d.pos.x, d.pos.z, () => sfx.phoneRing(), 1);
  say(d, pick(['Hoppá, csörög a telefonom!', 'Ki hív ilyenkor? …Ó, anyád!', 'Várj, Petyus, cseng a telefon!']), 2);
}
// a free log bench on the clearing, the one facing most away from the via ferrata (he sits with his back to the wall)
function pickBench() {
  const d = G.petya, C = L.CLEARING, F = L.FERRATA.pts[0];
  if (dadSt.bench) return dadSt.bench;
  let best = null, bs = 1e9;
  for (const b of HIKE.benches) {
    if (b.taken || Math.hypot(b.x - C.x, b.z - C.z) > C.r) continue;
    const fx = F[0] - b.x, fz = F[2] - b.z, fl = Math.hypot(fx, fz), face = (Math.sin(b.h) * fx + Math.cos(b.h) * fz) / fl;
    const s = face * 4 + Math.hypot(b.x - d.pos.x, b.z - d.pos.z) * 0.15;
    if (s < bs) { bs = s; best = b; }
  }
  return best;
}
const behind = (b, k = 0.7) => [b.x - Math.sin(b.h) * k, b.z - Math.cos(b.h) * k];   // (he steps over the log from behind)

// ---------------------------------------------------------------- dad (followDad asks first: true – the scene moves him)
export function phoneDadTick(dt) {
  const d = G.petya;
  if (nagTick(dt)) return true;   // (Angi calling again – he doesn't pick it up: the gag below)
  if (!PH.st) {   // waiting for the call: both of them on the clearing a while, nothing else going on
    if (G.mode === 'play' && inClearing(d) && inClearing(G.petike) && !dadSceneOn() && !ferrataOn() && !OUT.inside && !me.rail && !d.path && !NAG.st) {
      if ((PH.nextT -= dt) <= 0) ring();
    }
    if (!PH.st) return false;
  }
  PH.t += dt;
  if (PH.st === 'ring') {   // patting his pockets, out with the phone
    d.update(dt); ground(d);
    if (PH.t > 1.2) { earSide(d); posePhone(d, Math.min(1, (PH.t - 1.2) / 0.6), 0); holdPhone(d); }
    if (PH.t > RING) {
      PH.b = pickBench(); PH.t = 0; PH.st = 'go'; PH.lineT = 0;
      if (PH.b && dadSt.bench !== PH.b) { PH.b.taken = true; const w = findWay(d.pos.x, d.pos.z, ...behind(PH.b)); d.walkTo(w, 1.6); }
      else if (!PH.b) PH.st = 'talk';   // (no free bench: he talks standing)
      showHud(true);
    }
    return true;
  }
  // the call itself: talking from the moment he answered (walking to the bench, then sitting)
  if (PH.st === 'go') {
    d.update(dt);
    if (!d.path || Math.hypot(d.pos.x - behind(PH.b)[0], d.pos.z - behind(PH.b)[1]) < 0.15) {
      const b = PH.b; d.path = null; d.place(b.x, b.z, b.h); d.seatH = b.seatH; d.seatBase = b.base; d.sitTarget = 1; b.taken = true; dadSt.bench = b; dadSt.front = null;
      PH.st = 'talk';
    }
  } else if (PH.st === 'talk') d.update(dt);
  else if (PH.st === 'bye') { d.update(dt); posePhone(d, Math.max(0, 1 - PH.byeT / 0.5), 0); }
  ground(d);
  if (PH.st !== 'bye') { earSide(d); posePhone(d, 1, 1); holdPhone(d); hudText(); }
  talkTick(dt);
  if (PH.st !== 'bye') kidProgress();
  if (PH.st === 'bye') {
    PH.byeT = (PH.byeT || 0) + dt;
    if (PH.byeT > 0.5 && PH.phone) PH.phone.visible = false;
    if (PH.byeT > 1.0) { endCall(); return false; }
  } else if (PH.t >= CALL) hangUp();
  return true;
}
const ground = (d) => { d.rig.root.position.y = d.sit > 0 ? d.seatBase : floorAt(d.pos.x, d.pos.z); };
// the right hand at his ear (k: 0…1 up), the left one talking (g: how much)
// (the ear the camera sees: from behind, the phone at the far ear would hide behind his head – PH.side 0: right hand, 1: left)
function earSide(d) {
  const c = view.cam.position, h = d.heading, rx = -Math.cos(h), rz = Math.sin(h);   // (his right, in the world)
  const dot = ((c.x - d.pos.x) * rx + (c.z - d.pos.z) * rz) / Math.max(0.01, Math.hypot(c.x - d.pos.x, c.z - d.pos.z));
  if (dot > 0.25) PH.side = 0; else if (dot < -0.25) PH.side = 1; else if (PH.side == null) PH.side = 0;
  return PH.side;
}
function posePhone(d, k, g) {
  const r = d.rig, t = G.clockT, i = PH.side || 0, o = 1 - i, sg = i ? -1 : 1;
  // (fitted: the hand at his ear, the elbow out in front of the shoulder and below the hand – it bends the natural way;
  // his upper arm is short, so the elbow is up at about shoulder height)
  r.sh[i].rotation.x = -2.3 * k; r.sh[i].rotation.y = sg * 1.0 * k; r.sh[i].rotation.z = sg * -0.2 * k;
  if (r.elbow) r.elbow[i] = 1.4 * k;
  if (g) {   // the free hand: explaining, waving it about
    const w = Math.sin(t * 2.3) * 0.5 + Math.sin(t * 5.1) * 0.2;
    r.sh[o].rotation.x = -0.7 + w * 0.4 * g; r.sh[o].rotation.z = -sg * (0.15 + Math.max(0, w) * 0.3 * g);
    if (r.elbow) r.elbow[o] = 1.0 + w * 0.5 * g;
  }
  d.sync();
}
// the conversation: his line, then hers from the phone; and what Petyus is up to makes him say his best lines
function talkTick(dt) {
  if (PH.st === 'bye' || (PH.lineT -= dt) > 0) return;
  const d = G.petya;
  if (!PH.climbSaid && me.rail && me.rail.kind === 'ferrata') {   // Petyus on the wall right now
    PH.climbSaid = true; PH.lineT = 3.5;
    say(phoneSpot, '…és Petyus? Mit csinál?…', 2, '');
    setTimeout(() => { if (PH.st) say(d, 'Petyus? Itt van mellettem. Végig itt volt!', 2.8); }, 1300);
    return;
  }
  const [who, txt] = TALK[PH.lineI++ % TALK.length];
  if (who === 'dad') { say(d, txt, 2.6); PH.lineT = 3.0; }
  else { say(phoneSpot, txt, 2.2, ''); soundAt(d.pos.x, d.pos.z, () => sVoice('Angi', txt, 'mutter', 1.6), 0.35); PH.lineT = 2.5; }
}
// Petyus: up the via ferrata (★), waving from the lookout (★★), back beside dad (★★★)
function kidProgress() {
  const F = L.FERRATA.pts, top = F.at(-1);
  if (!PH.top && !me.rail && me.y > top[1] - 0.6) { PH.top = true; say(G.petike, pick(['Fent vagyok! És apa még mindig beszél…', 'Hihi, apa észre se vette!']), 2); }
  if (PH.top && !kidUp() && dadNear(2.6)) {   // back – before he hangs up
    PH.back = true; PH.lineT = 9;
    say(G.petya, 'Na, puszi, szia, drágám! …Igen, Petyus is puszil.', 2.4);
    hangUp(true);
  }
}
function hangUp(early) {
  const d = G.petya, back = early || (PH.top && !kidUp() && dadNear(3));
  PH.st = 'bye'; PH.byeT = 0; showHud(false);
  if (!early) say(d, pick(['Jó, akkor majd otthon. Puszi, szia!', 'Na, le kell tennem. Szia, drágám!']), 2);
  const v = PH.waved ? (back ? 3 : 2) : PH.top ? 1 : 0;
  if (back && PH.top) {
    setTimeout(() => say(d, pick(['Mit lihegsz így, Petyus?', 'Miért vagy ilyen piros? És miért vagy… sáros?']), 2.2), 2300);
    setTimeout(() => say(G.petike, pick(['Semmit! Végig itt ültem!', 'Csak… a levegő. Friss.']), 2), 4500);
  } else if (!dadNear(6)) {
    setTimeout(() => say(d, 'Petyus?! …PETYUS!!', 2), 2300);
    if (kidUp()) setTimeout(() => say(d, 'Hogy kerültél te oda fel?! Azonnal gyere le!', 2.6), 4600);
  }
  if (v) award('r3-telefon', v);
}
function endCall() {
  PH.st = null; PH.nextT = AGAIN; PH.b = null;
  const r = G.petya.rig; if (r.elbow) r.elbow[0] = r.elbow[1] = 0; r.sh[0].rotation.y = r.sh[1].rotation.y = 0;   // (the phone pose twists the upper arm)
  if (PH.phone) PH.phone.visible = false;
}

// ---------------------------------------------------------------- the gag: Angi rings again (and again) – he won't pick it up
// Every minute or two, wherever they are (not in the middle of something else): the ringtone, he fishes the phone out, looks at
// the screen, sighs and grumbles, lets it ring out and puts it away. No stars – just dad.
const NAG_FIRST = 70, NAG_MIN = 70, NAG_MAX = 160;
const NAG = { st: null, t: 0, nextT: NAG_FIRST, n: 0 };
PHONE3.NAG = NAG;
const GRUMBLES = [
  ['Már megint anyád…', 'Most nem veszem fel. Úgyis csak azt kérdezi, rajtad van-e a sapka.'],
  ['Anyád. Harmadszor fél órán belül.', 'Majd visszahívom. …Holnap.'],
  ['Na, tessék. Angi.', 'Ha most felveszem, egy óra. Nem veszem fel.'],
  ['Ki az? …Persze, hogy anyád.', 'Biztos megint a zokni miatt. Hallgass, Petyus, nem vagyunk itt!'],
  ['Angi hív. Nem, nem, nem.', 'Pont most, amikor végre jó a túra!'],
  ['Már megint?!', 'Mondtam neki, hogy itt nincs térerő. …Most már tényleg nincs.'],
];
function nag() {
  const d = G.petya;
  NAG.st = 'ring'; NAG.t = 0; NAG.line = GRUMBLES[NAG.n++ % GRUMBLES.length]; d.path = null;
  soundAt(d.pos.x, d.pos.z, () => sfx.phoneRing(), 1);
  setTimeout(() => { if (NAG.st) soundAt(G.petya.pos.x, G.petya.pos.z, () => sfx.phoneRing(), 0.9); }, 2500);
  say(d, pick(['Hoppá, csörög.', 'Csörög a telefonom…', 'Ki az már megint?']), 1.4);
}
const nagFree = (d) => G.mode === 'play' && !PH.st && !dadSceneOn() && !ferrataOn() && !(d.sit > 0.05) && !(GAGS.B && GAGS.B.dad) && !leafHidden();
function nagTick(dt) {
  const d = G.petya;
  if (!NAG.st) {
    if (PH.st) return false;
    if ((NAG.nextT -= dt) > 0 || !nagFree(d)) return false;
    nag();
  }
  NAG.t += dt; const t = NAG.t;
  d.update(dt); ground(d);
  const k = t < 0.8 ? 0 : t < 1.3 ? (t - 0.8) / 0.5 : t < 5.4 ? 1 : Math.max(0, 1 - (t - 5.4) / 0.5);
  if (k > 0) { posePeek(d, k); holdPhone(d, true); } else if (PH.phone) PH.phone.visible = false;
  if (t > 1.6 && !NAG.s1) { NAG.s1 = true; say(d, NAG.line[0], 2); }
  if (t > 3.6 && !NAG.s2) { NAG.s2 = true; say(d, NAG.line[1], 2.6); if (Math.random() < 0.35 && dadNear(8)) setTimeout(() => say(G.petike, pick(['Apa, nem veszed fel?', 'Anya az? Hadd beszéljek vele!', 'Szólok anyának, hogy nem vetted fel!']), 1.8), 2700); }
  if (t > 6) {
    NAG.st = null; NAG.s1 = NAG.s2 = false; NAG.nextT = NAG_MIN + Math.random() * (NAG_MAX - NAG_MIN);
    if (PH.phone) PH.phone.visible = false;
    const r = d.rig; if (r.elbow) r.elbow[0] = 0;
    PH.nextT = Math.max(PH.nextT, 12);   // (the real call not right after this)
    return false;
  }
  return true;
}
// the phone held up before his eyes (k: 0…1), the other hand on his hip
function posePeek(d, k) {
  const r = d.rig;
  r.sh[0].rotation.x = PEEK[0] * k; r.sh[0].rotation.z = PEEK[1] * k; r.sh[0].rotation.y = 0;
  if (r.elbow) r.elbow[0] = PEEK[2] * k;
  r.sh[1].rotation.x = 0.2 * k; r.sh[1].rotation.z = -0.5 * k; if (r.elbow) r.elbow[1] = 1.4 * k;
  d.sync();
}
const PEEK = [-1.5, 0.9, 0];   // (fitted: the arm reaches forward, the wrist before his chest – the phone held up to his eyes)

// ---------------------------------------------------------------- Petyus on the lookout's top: Space – waving (move3.js action3 asks first)
export function phoneAction(onTop) {
  if (!onTop || PH.st !== 'talk' && PH.st !== 'go' || PH.waveT > 0) return null;
  return { txt: 'Szóköz – integetés apának', kick: wave, kickLabel: 'INTEGETÉS' };
}
function wave() {
  PH.waveT = WAVE;
  say(G.petike, pick(['Szia, apaaa! …Nem lát.', 'Apa! Itt vagyok fent! …Semmi.', 'Hahó, apa! …Telefonál.']), 1.8);
  if (!PH.waved) {
    PH.waved = true;
    setTimeout(() => { if (PH.st && PH.st !== 'bye') { PH.lineT = 4; say(G.petya, 'Képzeld, valami gyerek integet a kilátóból. Aranyos. Nem, nem Petyus – ő itt van mellettem.', 3.4); } }, 1200);
  }
}
// waving: both arms up, swinging (true: the move is his – move3.js skips walking)
export function phoneKidTick(dt) {
  if (PH.waveT <= 0) return false;
  PH.waveT -= dt;
  const a = G.petike, r = a.rig, w = Math.sin(G.clockT * 12);
  a.animate(dt, false, 0);
  for (let i = 0; i < 2; i++) { r.sh[i].rotation.x = -2.9; r.sh[i].rotation.z = (i ? -1 : 1) * (0.35 + w * 0.3); }
  a.sync(); a.rig.root.position.y = me.y + Math.abs(Math.sin(G.clockT * 6)) * 0.05;
  return true;
}
