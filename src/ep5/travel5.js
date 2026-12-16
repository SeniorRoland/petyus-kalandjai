// Petyus kalandjai – 5. rész: utazás a szánkódomb és az adventi vásár között, a családi kombival (mindkét helyszín használja).
// A parkolóban a kombi bal oldalánál E → „Indulunk?” (#tripDlg) → a szülők odajönnek, beszállnak (az ajtók nyílnak, csukódnak),
// a kocsi kitolat és elhajt (közben a hely saját színváltása: alkonyat / hajnal) → goPlace: mentés, újraindulás, napszak-kártya
// (meta.js). Érkezéskor (arrive5) a kocsi mellett szállnak ki. Enter / Kihagyás: azonnal indul.
import { cineEnd, cineStart } from '../cine.js';
import { G } from '../state.js';
import { say } from '../ui.js';
import { $, pick } from '../util.js';
import { soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { setPrompt } from '../activities/drinking.js';
import { updateCar } from '../ep3/car3.js';
import { PLACES, leaveNote, savePlace } from './meta.js';

// car: buildCar's; to: the place it drives to; exit: the point it drives off towards; busy(): a mischief running – no leaving;
// fade(k): the place's light going (0 → 1) while it drives off; asks: the dialog's text
export const TR = { car: null, to: null, exit: null, busy: () => false, fade: null, st: null, t: 0, v: null, asked: false };
export function initTravel5(o) { Object.assign(TR, { st: null, t: 0, asked: false }, o); bindDlg(); }

// leaving: save where we go and the card's note, then the page starts again (a fresh build: only that place's code loads)
export function goPlace(p) {
  if (TR.st === 'gone') return; TR.st = 'gone';
  savePlace(p); leaveNote(p);
  G.mode = 'leaving'; setPrompt('');
  $('filmDip').classList.add('on');
  setTimeout(() => { location.href = location.pathname; }, 450);
}

let bound = false;
function bindDlg() {
  if (bound) return; bound = true;
  const dlg = $('tripDlg'), close = () => { dlg.classList.remove('open'); G.paused = false; };
  $('tripNo').onclick = close;
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  window.addEventListener('keydown', (e) => {
    if (dlg.classList.contains('open') && e.code === 'Escape') close();
    if (G.episode === 5 && TR.st && TR.st !== 'gone' && TR.st !== 'arrive' && (e.code === 'Enter' || e.code === 'NumpadEnter')) goPlace(TR.to);   // (the drive: skipped)
  });
  $('tripYes').onclick = () => { close(); start(); };
}
// where they get in: dad at the driver's door, Petyus and mum at the one behind it
const spots = () => { const c = TR.car; return { petya: c.out.driver, petike: c.out.rear, angi: [c.out.rear[0] + (c.out.rear[0] - c.x) * 0.35, c.out.rear[1] + (c.out.rear[1] - c.z) * 0.35] }; };
const doorSpot = () => TR.car.out.rear;

// E by the car (call it after the place's own prompts): true – the E was taken
export function travelPrompt() {
  if (!TR.car || TR.st || G.mode !== 'play') return false;
  const p = G.petike.pos, [dx, dz] = doorSpot(), [qx, qz] = TR.car.out.driver;
  if (Math.min(Math.hypot(p.x - dx, p.z - dz), Math.hypot(p.x - qx, p.z - qz)) > 1.8) return false;
  setPrompt(TR.to === 'vasar' ? 'E – indulunk a vásárba' : 'E – vissza a szánkódombra');
  if (!G.usePressed) return false;
  G.usePressed = false;
  if (TR.busy()) { say(G.petya, 'Előbb fejezzük be, amit elkezdtünk!', 2.2); return true; }
  $('tripTitle').textContent = TR.to === 'vasar' ? 'Indulunk a vásárba?' : 'Visszamegyünk szánkózni?';
  $('tripTxt').textContent = TR.to === 'vasar' ? `${PLACES.vasar.title} – ${PLACES.vasar.when.toLowerCase()}. A domb csillagai megmaradnak, és bármikor visszajöhetsz.` : `${PLACES.domb.title} – ${PLACES.domb.when.toLowerCase()}. A vásár csillagai megmaradnak, és bármikor visszajöhetsz.`;
  $('tripDlg').classList.add('open'); G.paused = true; $('tripYes').focus();
  return true;
}
function start() {
  TR.st = 'gather'; TR.t = 0; G.mode = 'travel'; setPrompt('');
  say(G.petike, TR.to === 'vasar' ? pick(['Apa! Anya! Menjünk a vásárba!', 'Gyertek, indulunk a vásárba!']) : 'Gyertek, menjünk vissza szánkózni!', 2.2);
  const S = spots();
  for (const who of ['petya', 'angi', 'petike']) { const a = G[who]; a.walkTo([S[who]], who === 'petike' ? 2.4 : 3.2); }
  cineStart(() => TR.car.root.position, 7.5);
}
// every frame while it runs (the place's step calls it): true – the drive has the scene (no play)
export function travelTick(dt) {
  updateCar(TR.car, dt);
  if (!TR.st || TR.st === 'gone') return false;
  const c = TR.car, r = c.root; TR.t += dt;
  if (TR.st === 'arrive') {   // (just got out: the doors shut behind them)
    if (TR.t > 1.4 && c.doors[0].target) { for (const d of c.doors) d.target = 0; soundAt(c.x, c.z, () => sfx.doorClose(), 1); }
    if (TR.t > 2) TR.st = null;
    return false;
  }
  const S = spots();
  if (TR.st === 'gather') {
    for (const who of ['petya', 'angi', 'petike']) G[who].update(dt);
    const there = ['petya', 'angi', 'petike'].every((w) => !G[w].path);
    if (there || TR.t > 8) {
      for (const who of ['petya', 'angi', 'petike']) { const a = G[who]; a.path = null; a.place(S[who][0], S[who][1]); a.targetHeading = r.rotation.y + Math.PI / 2; }
      TR.st = 'board'; TR.t = 0; for (const d of c.doors) d.target = 1; soundAt(c.x, c.z, () => sfx.doorOpen(), 1);
      say(G.petya, TR.to === 'vasar' ? 'Na, irány a vásár! De csak egy lángos, megbeszéltük!' : 'Na jó, még egy kis szánkózás!', 2.4);
    }
    return true;
  }
  if (TR.st === 'board') {   // in they get, one by one (hidden as they slip in)
    for (const [k, who] of ['angi', 'petike', 'petya'].entries()) if (TR.t > 0.6 + k * 0.5) G[who].rig.root.visible = false;
    for (const who of ['petya', 'angi', 'petike']) G[who].update(dt);
    if (TR.t > 2.3 && c.doors[0].target) { for (const d of c.doors) d.target = 0; soundAt(c.x, c.z, () => sfx.doorClose(), 1); }
    if (TR.t > 2.9) { TR.st = 'drive'; TR.t = 0; TR.v = { x: r.position.x, z: r.position.z, h: r.rotation.y }; soundAt(c.x, c.z, () => sfx.carArrive(), 1); }
    return true;
  }
  if (TR.st === 'drive') {   // backing out (1.6 s), then off towards the exit (turning as it goes)
    const v = TR.v, fx = Math.sin(v.h), fz = Math.cos(v.h);
    if (TR.t < 1.6) { const u = TR.t / 1.6, s = 3 * (u * u * (3 - 2 * u)); r.position.x = v.x - fx * s; r.position.z = v.z - fz * s; }
    else {
      if (!v.ox) { v.ox = r.position.x; v.oz = r.position.z; }
      const [ex, ez] = TR.exit, want = Math.atan2(ex - r.position.x, ez - r.position.z);
      let dh = want - r.rotation.y; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); r.rotation.y += dh * Math.min(1, dt * 2.2);
      const sp = Math.min(9, (TR.t - 1.6) * 6); r.position.x += Math.sin(r.rotation.y) * sp * dt; r.position.z += Math.cos(r.rotation.y) * sp * dt;
    }
    G.petike.pos.x = r.position.x; G.petike.pos.z = r.position.z;   // (the camera's anchor rides with the car)
    if (TR.fade) TR.fade(Math.min(1, TR.t / 4.5));
    if (TR.t > 4.8) { cineEnd(); goPlace(TR.to); }
    return true;
  }
  return true;
}
// arriving (the card came from the car): they stand by its doors, the doors open, then shut; a line
export function arrive5(line) {
  const c = TR.car, S = spots(); if (!c) return;
  for (const who of ['petya', 'angi', 'petike']) { const a = G[who]; a.path = null; a.place(S[who][0], S[who][1], c.root.rotation.y + Math.PI / 2); a.rig.root.visible = true; }
  for (const d of c.doors) { d.target = 1; d.open = 1; }
  TR.st = 'arrive'; TR.t = 0;
  if (line) setTimeout(() => say(line[0], line[1], 2.8), 900);
}
