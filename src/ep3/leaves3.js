// Petyus kalandjai – 3. rész: „Avarszörny” (5. csibészség).
// Az ösvény mellett avarkupacok vannak (HIKE.leafPiles). Egy kupacnál E – Petyus belebújik: csak a szeme látszik ki a levelek
// közül (pislog). Mozgás / E – kibújás. Ha valaki elhalad mellette, Szóköz – kiugrás: „BÚÚÚ!”, repül az avar; aki 3 m-en belül
// van, megijed (a túrázók felugranak, a bácsi elejti a botját, a gyerekek nevetnek). Apa is: „MEGADOM MAGAM!” – majd
// „Petyus! Majdnem szívrohamot kaptam!”. Amíg Petyus bújik, apa keresi.
//   ★ egy ijedt túrázó · ★★ három különböző ijedt túrázó · ★★★ apa is megijedt.
import * as THREE from 'three';
import { G } from '../state.js';
import { CAM_OFF, camTarget, camera, scene } from '../scene.js';
import { say } from '../ui.js';
import { partMesh } from '../world.js';
import { V3, damp, dampAngle, lerp, pick } from '../util.js';
import { soundAt } from '../audio.js';
import { spawnFx } from '../actors.js';
import * as sfx from '../sfx.js';
import { award } from '../mischief.js';
import { HIKE } from './world3.js';
import { floorAt, me } from './move3.js';
import { scareHiker } from './hikers3.js';
import { fp } from './fps3.js';

const LV = { mound: null, eyes: null, scared: new Set(), dad: null, booT: 0, searchSaid: false };
export const LEAVES = LV;   // (debugging)
const COLS = [0xc8642a, 0xd9922e, 0xa8452a, 0xe0b040, 0x8a5a2a, 0xb87333];
const SCARE_R = 3.0;

export function buildLeaves() {
  if (LV.mound) LV.mound.removeFromParent();
  Object.assign(LV, { scared: new Set(), dad: null, booT: 0, searchSaid: false });
  // the leaf mound Petyus hides in: a dome of leaves (bigger than a pile), two eyes peeking out of it towards the camera
  let seed = 77; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const g = new THREE.Group();
  g.add(partMesh((b) => {
    for (let n = 0; n < 230; n++) {
      const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 0.86, h = 0.95 * Math.sqrt(Math.max(0, 1 - (r / 0.9) ** 2));
      const s = 0.11 + rnd() * 0.09; b.bx(Math.cos(a) * r, Math.max(0, h - s - rnd() * 0.2), Math.sin(a) * r, s * 1.4, s, s * 1.2, COLS[Math.floor(rnd() * COLS.length)], 0, 0.08);
    }
  }));
  const eyes = new THREE.Group();
  for (const sx of [-0.09, 0.09]) eyes.add(partMesh((b) => { b.bx(sx, 0, 0.66, 0.1, 0.09, 0.04, 0xf4f1ea, 0, 0); b.bx(sx + 0.014, 0.014, 0.68, 0.045, 0.05, 0.03, 0x1a1a1a, 0, 0); }));   // (on the dome's camera side)
  eyes.position.y = 0.55; g.add(eyes);
  g.visible = false; scene.add(g); LV.mound = g; LV.eyes = eyes;
}

// ---------- what E / Space do (move3.js action3 asks)
export function leafAction(p) {
  if (me.hide) return { txt: 'Szóköz – kiugrás (BÚÚ!) · E / mozgás – kibújás', use: unhide, kick: burst, kickLabel: 'KIUGRÁS' };
  if (me.carry || LV.booT > 0) return null;
  for (const pl of HIKE.leafPiles || []) if (Math.hypot(pl[0] - p.x, pl[1] - p.z) < 1.3) return { txt: 'E – elbújás az avarkupacban', use: () => hide(pl) };
  return null;
}
function hide(pl) {
  const a = G.petike; a.pos.x = pl[0]; a.pos.z = pl[1]; me.y = floorAt(pl[0], pl[1]); me.vx = me.vz = 0;
  me.hide = { x: pl[0], z: pl[1], t: 0 }; a.rig.root.visible = false;
  LV.mound.position.set(pl[0], me.y - 0.05, pl[1]); LV.mound.visible = true; LV.searchSaid = false;
  soundAt(pl[0], pl[1], () => sfx.leafRustle(), 1); leafFx(pl[0], pl[1], 10, 1.2);
  say(G.petike, pick(['Psszt… most avarszörny vagyok.', 'Itt senki se lát meg…', 'Hihi… jön valaki?']), 1.8);
}
function unhide() {
  if (!me.hide) return; const h = me.hide; me.hide = null;
  G.petike.rig.root.visible = true; LV.mound.visible = false;   // (first person too: his own body seen – fps3.js body)
  soundAt(h.x, h.z, () => sfx.leafRustle(), 1); leafFx(h.x, h.z, 8, 1.2);
}
function leafFx(x, z, n, up) { const y = floorAt(x, z); for (let i = 0; i < n; i++) spawnFx(new V3(x + (Math.random() - 0.5) * 0.8, y + 0.3, z + (Math.random() - 0.5) * 0.8), new V3((Math.random() - 0.5) * 3, up * (1.5 + Math.random() * 2.5), (Math.random() - 0.5) * 3), COLS[Math.floor(Math.random() * COLS.length)], 0.06, 1.1, 4); }
// Space: out of the leaves with a roar – whoever is near gets a fright
function burst() {
  if (!me.hide) return; const h = me.hide; unhide();
  LV.booT = 1.1; leafFx(h.x, h.z, 36, 2);
  soundAt(h.x, h.z, () => { sfx.leafBurst(); sfx.boo(); }, 1.3);
  say(G.petike, pick(['BÚÚÚ! AZ AVARSZÖRNY!!', 'BÚÚÚÚÚ!!', 'ÁÁÁRGH! AVARSZÖRNY!!']), 1.8);
  let n = 0;
  for (const a of HIKE.people || []) {
    if (Math.hypot(a.pos.x - h.x, a.pos.z - h.z) > SCARE_R) continue;
    if (scareHiker(a, h.x, h.z)) { n++; LV.scared.add(a); }
  }
  if (n) award('r3-avar', LV.scared.size >= 3 ? 2 : 1);
  const d = G.petya;
  if (!LV.dad && Math.hypot(d.pos.x - h.x, d.pos.z - h.z) < SCARE_R && G.petya.sit < 0.05) {
    LV.dad = { t: 0, x: h.x, z: h.z }; d.path = null;
    say(d, 'MEGADOM MAGAM!!', 1.8); soundAt(d.pos.x, d.pos.z, () => sfx.gasp(), 1.2);
    award('r3-avar', 3);
  }
  if (!n && !LV.dad) setTimeout(() => say(G.petike, pick(['Hm. Senki se volt itt.', 'Pedig ez jó ijesztés volt…']), 1.8), 1400);
}

// ---------- every frame (ep3.js)
export function leavesTick(dt) {
  if (!LV.mound) return;
  if (me.hide) {
    const h = me.hide; h.t += dt;
    // the mound breathes a little; the eyes look towards the camera and blink now and then
    LV.mound.scale.set(1, 1 + Math.sin(G.clockT * 2.2) * 0.025, 1);
    LV.eyes.rotation.y = Math.atan2(CAM_OFF.x, CAM_OFF.z);
    LV.eyes.scale.y = (G.clockT % 3.1) < 0.14 ? 0.15 : 1; LV.eyes.visible = !fp.on;   // (first person: he looks out between them)
    // dad looks for him
    const d = G.petya, dd = Math.hypot(d.pos.x - h.x, d.pos.z - h.z);
    if (!LV.searchSaid && h.t > 2.5 && dd < 8 && G.mode === 'play') { LV.searchSaid = true; say(d, pick(['Petyus? Hová tűntél?', 'Petyus! Hol vagy?', 'Na, hova bújtál már megint?']), 2.4); }
  }
}
// Petyus right after the roar: arms up, a moment frozen (move3.js asks: true – it moved him)
export function booStep(dt) {
  if (LV.booT <= 0) return false;
  LV.booT -= dt; const a = G.petike, r = a.rig;
  a.animate(dt, false, 0);
  for (let i = 0; i < 2; i++) { r.sh[i].rotation.x = -2.7 + Math.sin(G.clockT * 16 + i * 2) * 0.25; r.sh[i].rotation.z = (i ? -1 : 1) * 0.35; }
  a.sync(); a.rig.root.position.y = me.y + (LV.booT > 0.8 ? Math.sin((1.1 - LV.booT) / 0.3 * Math.PI) * 0.3 : 0);
  return true;
}
// dad's fright (move3.js followDad: true while it moves him)
export function leafDadTick(dt) {
  const D = LV.dad; if (!D) return false;
  const d = G.petya, r = d.rig; D.t += dt; d.path = null;
  d.targetHeading = Math.atan2(D.x - d.pos.x, D.z - d.pos.z); d.heading = dampAngle(d.heading, d.targetHeading, 8, dt);
  d.animate(dt, false, 0);
  let jump = 0;
  if (D.t < 0.4) { jump = Math.sin(D.t / 0.4 * Math.PI) * 0.4; const k = Math.min(1, D.t / 0.15); d.pos.x -= Math.sin(d.heading) * dt * 1.4 * k; d.pos.z -= Math.cos(d.heading) * dt * 1.4 * k; }
  if (D.t < 2.2) for (let i = 0; i < 2; i++) { r.sh[i].rotation.x = -2.9 + Math.sin(D.t * 12 + i) * 0.1; r.sh[i].rotation.z = (i ? -1 : 1) * 0.3; }   // hands up: I give up
  else { r.sh[1].rotation.x = -0.9; r.sh[1].rotation.z = 0.5; if (r.elbow) r.elbow[1] = 1.4; }   // (a hand on his chest)
  d.sync(); d.rig.root.position.y = floorAt(d.pos.x, d.pos.z) + jump;
  if (D.t > 2.2 && !D.said) { D.said = true; say(d, pick(['Petyus! Majdnem szívrohamot kaptam!', 'Te kis… Majdnem szívrohamot kaptam!']), 2.6); }
  if (D.t > 4.4 && !D.said2) { D.said2 = true; say(G.petike, pick(['Hihihi! Megijedtél!', 'Az avarszörny győzött!']), 1.8); }
  if (D.t > 5) { LV.dad = null; return false; }
  return true;
}
export const leafHidden = () => !!me.hide;

// ---------- the camera while he hides (ep3.js, after updateCamera): from above lower and closer – down at the leaves'
// level, flatter (the elevation from ~31° to ~25°) and zoomed in a little; out again smoothly. (occlude.js: G.camDir – the
// props between the camera and him are tested along the real view direction, and farther off: the flat view passes more trees.) First person: fps3.js lowers the eyes.
const LOW_EL = 0.44, _cd = new V3();
export function leafCam(dt) {
  LV.low = damp(LV.low || 0, me.hide && !fp.on && G.mode === 'play' ? 1 : 0, 3, dt);
  if (LV.low < 0.002) { if (G.camDir) { G.camDir = null; G.viewSizeTarget = 9; } return; }
  G.viewSizeTarget = lerp(9, 6.8, LV.low);
  // (the camera also comes closer – it is orthographic: the picture stays the same, but the trees farther towards it are
  // behind it now, not drawn. Not too close: the ground at the picture's bottom edge lies viewSize·cot(elevation) towards it.)
  const hz = Math.hypot(CAM_OFF.x, CAM_OFF.z), el = lerp(Math.atan2(CAM_OFF.y, hz), LOW_EL, LV.low);
  const L0 = CAM_OFF.length(), L = lerp(L0, Math.min(L0, G.viewSize / Math.tan(el) * 1.25 + 4), LV.low);
  _cd.set(CAM_OFF.x / hz * Math.cos(el), Math.sin(el), CAM_OFF.z / hz * Math.cos(el));
  camera.position.copy(camTarget).addScaledVector(_cd, L); camera.lookAt(camTarget);
  G.camDir = _cd;
}
