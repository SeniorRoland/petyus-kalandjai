// Petyus kalandjai – 3. rész: két erdei geg (nem csibészség, nincs érte csillag).
//
// „Bokor mögött”: az erdőben, az ösvény mellett véletlen bokrok mögött egy-egy túrázó guggol letolt nadrággal. Ha Petyus
//   vagy apa a közelébe ér (~7 m), kiabálni kezd: menjenek innen, hadd végezze a dolgát nyugodtan; Petyus és apa
//   bocsánatot kér. Ha nem mennek el (vagy Petyus egészen odamegy), felpattan, és letolt nadrággal, totyogva elszalad
//   (a fák és a kövek közt, az ösvénytől el). Később egy másik bokor mögött bukkan fel – messze Petyustól.
// „A madár”: véletlen időközönként egy varjú repül át, és lekakálja apát vagy Petyust (a jobb vállát, a gallérja mellett). Apa megáll,
//   öklendezik, a madarat szidja, és öklendezve törölgeti a kabátját; Petyus „Fúj!”-ozik. Ha Petyust találja el: ő
//   bosszankodik és a madárnak kiabál, apa öklendezve szidja a madarat (a piszok kb. fél percig marad rajta).
import * as THREE from 'three';
import { spawnFx } from '../actors.js';
import { scene } from '../scene.js';
import { G } from '../state.js';
import { say } from '../ui.js';
import { colliders, partMesh } from '../world.js';
import { V3, dampAngle, pick } from '../util.js';
import { sFart, soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import * as L from './layout.js';
import { heightAt, moveStep } from './terrain.js';
import { HIKE, keepOut, streamDist, trailDist } from './world3.js';
import { floorAt, me } from './move3.js';
import { person } from './hikers3.js';
import { smallBird } from './fauna3.js';
import { onShoulder } from './outfit.js';
import { OUT } from './outhouse3.js';
import { dadSceneOn } from './dadscenes.js';
import { ferrataOn } from './ferrata3.js';
import { phoneOn } from './phone3.js';

const R = (a, b) => a + Math.random() * (b - a);
const NEAR = 7;   // (closer than this: he shouts)
const PP = [];    // the men behind the bushes
const B = { t: R(50, 90), st: null, bird: null, drop: null, who: null, dad: null, kid: null, splats: new Map(), runs: [] };
// the telescope (telescope3.js): the man behind the outhouse squats there now (→ him), and leaves a while after
export function wcManOn() { const p = PP.find((q) => q.wc); if (!p) return null; if (p.st === 'gone') placeAt(p, p.wcSpot); p.byeT = undefined; return p.st === 'squat' || p.st === 'shout' ? p.a : null; }
export function wcManTurn(h) { const p = PP.find((q) => q.wc); if (p) p.look = h; }
export function wcManOff(t = 30) { const p = PP.find((q) => q.wc); if (p && p.st !== 'gone') p.byeT = t; }
export const GAGS = { PP, B, bird: (who) => { B.t = 0; B.force = who; }, poop: () => PP };   // (debugging, tests)

// ---------------------------------------------------------------- the men behind the bushes
const LOOKS = [
  [{ shirt: 0x6a7a4a, pants: 0x3c3c48, shoe: 0x3a2a1a, hair: 0x5a3825, skin: 0xe8b894, hat: true, hatColor: 0x3d5a3d }, 'Túrázó bácsi'],
  [{ shirt: 0xc8553a, pants: 0x2b2f38, shoe: 0x222222, hair: 0x1a1a1a, skin: 0xf0c8a8 }, 'Túrázó'],
  [{ shirt: 0x3a6a9a, pants: 0x4a4f57, shoe: 0x5a3a22, hair: 0xb0b0b0, skin: 0xe0a880, glasses: true }, 'Túrázó bácsi'],
];
const WC_LOOK = { shirt: 0xd8c040, pants: 0x3a4a6a, shoe: 0x3a2a1a, hair: 0x8a8a8a, skin: 0xeab896, hat: true, hatColor: 0x8a2a2a };   // (the one behind the outhouse)
const SHOUT = ['HÉ! FOGLALT!!', 'Menjetek innen! Hadd végezzem a dolgom nyugodtan!', 'Ne nézz ide, kölyök! Tovább, tovább!', 'Mit bámultok?! Nincs itt semmi látnivaló!!', 'MENJETEK MÁR!!'];

// the nearest point of the trail (for which side of the bush is "behind")
function trailPoint(x, z) {
  let best = [x, z], bd = 1e9; const T = L.TRAIL;
  for (let i = 1; i < T.length; i++) { const [ax, az] = T[i - 1], [bx, bz] = T[i], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0, px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz); if (d < bd) { bd = d; best = [px, pz]; } }
  return best;
}
const blocked = (x, z, r = 0.35) => { for (const c of colliders) { if (c.box ? x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r : Math.hypot(x - c.x, z - c.z) < c.r + r) return true; } return false; };
// a bush that will do: by the trail (2–6.5 m), on flat ground, room behind it; [spot x, z, facing] or null
function spotAt(b) {
  const [x, z, s] = b, td = trailDist(x, z);
  if (td < 2.2 || td > 6.5 || streamDist(x, z) < 2.5 || Math.hypot(x - L.CLEARING.x, z - L.CLEARING.z) < L.CLEARING.r + 5 || Math.hypot(x - L.TRAILHEAD.x, z - L.TRAILHEAD.z) < 10) return null;   // (during the opening film they only squat: nobody shouts)
  if (Math.hypot(x - L.OUTHOUSE.x, z - L.OUTHOUSE.z) < 8 || Math.hypot(x - L.KIOSK.x, z - L.KIOSK.z) < 8 || Math.hypot(x - L.LOOKOUT.x, z - L.LOOKOUT.z) < 10) return null;
  const [tx, tz] = trailPoint(x, z), d = Math.hypot(x - tx, z - tz) || 1, ux = (x - tx) / d, uz = (z - tz) / d;
  const sx = x + ux * (0.5 * s + 0.5), sz = z + uz * (0.5 * s + 0.5), T = HIKE.T;
  if (Math.abs(heightAt(T, sx, sz) - heightAt(T, x, z)) > 0.3 || blocked(sx, sz)) return null;
  return [sx, sz, Math.atan2(-ux, -uz)];
}
// trousers down: skin over the thighs and the seat, the trousers rolled round the ankles
function trousers(rig, o) {
  const skin = o.skin, list = [];
  const seat = partMesh((b) => b.bx(0, 0.735, 0, 0.43, 0.135, 0.25, skin, 0, 0)); rig.S.add(seat); list.push(seat);
  for (let i = 0; i < 2; i++) {
    const th = partMesh((b) => b.bx(0, -0.405, 0, 0.18, 0.41, 0.21, skin, 0, 0)); rig.hip[i].add(th); list.push(th);
    const roll = partMesh((b) => b.bx(0, -0.33, 0, 0.23, 0.12, 0.25, o.pants, 0, 0.03)); rig.knee[i].add(roll); list.push(roll);
  }
  return list;
}
function squatPose(p, k = 1) {   // down on his heels, the thighs up, the arms on the knees
  const r = p.a.rig, sc = p.sc;
  for (let i = 0; i < 2; i++) { r.hip[i].rotation.x = -1.75 * k; r.knee[i].rotation.x = 2.3 * k; r.sh[i].rotation.x = -1.0 * k; r.sh[i].rotation.z = (i ? 0.15 : -0.15) * k; }
  r.inner.position.y = -0.53 * sc * k; r.inner.position.z = -0.12 * sc * k;
}
function hide(p) { p.a.rig.root.visible = false; p.st = 'gone'; const i = HIKE.people.indexOf(p.a); if (i >= 0) HIKE.people.splice(i, 1); }
function placeAt(p, sp) {
  p.a.place(sp[0], sp[1], sp[2]); p.home = sp; p.st = 'squat'; p.t = 0; p.annoy = 0; p.calm = 0; p.line = 0; p.lineT = 0; p.said = {}; p.strainT = R(3, 6);
  p.a.rig.root.visible = true; if (!HIKE.people.includes(p.a)) HIKE.people.push(p.a);
  for (const m of p.pants) m.visible = true;
  pose(p, 0);
}
export function buildGags() {
  for (const p of PP) { p.a.rig.root.parent && p.a.rig.root.parent.remove(p.a.rig.root); }
  PP.length = 0;
  const spots = []; const bush = HIKE.bushes.slice().sort(() => Math.random() - 0.5);
  for (const b of bush) { if (spots.length >= LOOKS.length) break; const sp = spotAt(b); if (sp && spots.every((o) => Math.hypot(o[0] - sp[0], o[1] - sp[1]) > 20)) spots.push(sp); }
  spots.forEach((sp, i) => {
    const [o, name] = LOOKS[i], a = person({ ...o, pack: false, dress: false, longHair: false }, name);
    a.stride = 11; a.swing = 0.28;   // (running with the trousers down: tiny, quick steps)
    const p = { a, sc: o.scale || 1, pants: trousers(a.rig, o) };
    PP.push(p); placeAt(p, sp);
  });
  // the one behind the outhouse (telescope3.js): only while Petyus looks through the lookout's telescope (and a while after)
  { const o = WC_LOOK, a = person({ ...o, pack: false, dress: false, longHair: false }, 'Túrázó bácsi');
    a.stride = 11; a.swing = 0.28;
    const p = { a, sc: 1, pants: trousers(a.rig, o), wc: true, wcSpot: L.WC_SPOT };   // (beside the bush, his back to the lookout: the telescope sees all)
    PP.push(p); placeAt(p, p.wcSpot); hide(p); }
  Object.assign(B, { t: R(50, 90), st: null, dad: null, kid: null, force: null });
  if (B.bird) B.bird.root.visible = false;
  if (B.drop) { scene.remove(B.drop); B.drop = null; }
  for (const [rig, m] of B.splats) { m.parent && m.parent.remove(m); B.splats.delete(rig); }
}
const intruders = () => [G.petike, G.petya];
function pose(p, dt) {
  const a = p.a, r = a.rig;
  if (p.st === 'flee') return;
  a.animate(dt, false, 0); squatPose(p);
  if (p.st === 'shout') { const w = Math.sin(G.clockT * 12) * 0.35; r.sh[1].rotation.x = -2.6 + w; r.sh[1].rotation.z = 0.3; }   // (waving them away)
  a.heading = dampAngle(a.heading, a.targetHeading, 6, dt || 1); a.sync(); r.root.position.y = floorAt(a.pos.x, a.pos.z);
}
function poopTick(p, dt) {
  const a = p.a, play = G.mode === 'play';
  let dmin = 1e9, who = null; for (const o of intruders()) { const d = Math.hypot(o.pos.x - a.pos.x, o.pos.z - a.pos.z); if (d < dmin) { dmin = d; who = o; } }
  const dk = Math.hypot(G.petike.pos.x - a.pos.x, G.petike.pos.z - a.pos.z), dd = Math.hypot(G.petya.pos.x - a.pos.x, G.petya.pos.z - a.pos.z);
  p.t += dt;
  if (p.wc && p.byeT !== undefined && p.st === 'squat' && (p.byeT -= dt) <= 0 && dk > 25) { p.byeT = undefined; hide(p); return; }   // (done: off, while nobody is near)
  if (p.st === 'gone') {   // back behind another bush – far from them, when nobody looks
    if (p.wc) return;   // (the one behind the outhouse: only the telescope brings him back)
    if (p.t > p.back) { const sp = HIKE.bushes.map(spotAt).filter((s) => s && Math.hypot(s[0] - G.petike.pos.x, s[1] - G.petike.pos.z) > 35 && PP.every((o) => o === p || o.st === 'gone' || Math.hypot(o.home[0] - s[0], o.home[1] - s[1]) > 25)); if (sp.length) placeAt(p, pick(sp)); else p.t = p.back - 10; }
    return;
  }
  if (p.st === 'squat') {
    a.targetHeading = p.look ?? p.home[2];   // (the one behind the outhouse may look round: wcManTurn)
    if ((p.strainT -= dt) <= 0) { p.strainT = R(4, 8); if (dk < 16) soundAt(a.pos.x, a.pos.z, () => { sfx.strain(); if (Math.random() < 0.3) setTimeout(() => sFart(0.5, 0.9, 0.6), 500); }, 0.7); }
    if (play && dmin < NEAR) { p.st = 'shout'; p.t = 0; p.lineT = 0; p.line = 0; p.annoy = 0; p.calm = 0; }
    pose(p, dt); return;
  }
  if (p.st === 'shout') {
    a.targetHeading = Math.atan2(who.pos.x - a.pos.x, who.pos.z - a.pos.z);
    if (dmin < NEAR + 1.5) { p.annoy += dt; p.calm = 0; } else { p.annoy = Math.max(0, p.annoy - dt * 0.5); p.calm += dt; }
    if ((p.lineT -= dt) <= 0 && dmin < NEAR + 1.5) { p.lineT = 2.7; say(a, SHOUT[Math.min(p.line, SHOUT.length - 1)], 2.3); p.line++; }
    // they answer (once each)
    if (p.t > 1.3 && !p.said.kid && dk < NEAR + 2) { p.said.kid = true; say(G.petike, pick(['Bocsánat!', 'Fúj… ez kakil!', 'Hihi… bocsi, bácsi!']), 1.8); }
    if (p.t > 2.6 && !p.said.dad && dd < 15) { p.said.dad = true; say(G.petya, pick(['Elnézést! Már megyünk is!', 'Bocsánat! Petyus, gyere, hagyd a bácsit!']), 2.4); }
    if (p.t > 5.5 && !p.said.dad2 && dd < 15 && dk < NEAR) { p.said.dad2 = true; say(G.petya, 'Petyus! Nem illik odanézni! Gyere már!', 2.4); }
    if (p.calm > 3) { p.st = 'squat'; p.strainT = 2; say(a, pick(['Na végre… nyugalom…', 'Hol is tartottam…', 'Fiatalok…']), 2); pose(p, dt); return; }
    if (play && (p.annoy > 7.5 || (dk < 2.1 && p.t > 1.6))) { startFlee(p); return; }   // (too close: still a shout first)
    pose(p, dt); return;
  }
  if (p.st === 'flee') fleeTick(p, dt, dk, dd);
}
// up and away: off the trail, away from Petyus – a way with no cliff in it
function startFlee(p) {
  const a = p.a, T = HIKE.T, k = G.petike.pos, h0 = heightAt(T, a.pos.x, a.pos.z);
  const base = Math.atan2(a.pos.x - k.x, a.pos.z - k.z);
  let tgt = null;
  for (const len of [20, 13, 8]) {
    for (const da of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
      const h = base + da, dx = Math.sin(h), dz = Math.cos(h); let ok = true;
      for (let s = 1; s <= len && ok; s += 1) { const x = a.pos.x + dx * s, z = a.pos.z + dz * s; if (x < L.BOUNDS.x0 + 3 || x > L.BOUNDS.x1 - 3 || z < L.BOUNDS.z0 + 3 || z > L.BOUNDS.z1 - 3 || Math.abs(heightAt(T, x, z) - h0) > 1.5 || streamDist(x, z) < 1.4 || (s > 4 && trailDist(x, z) < 1.5)) ok = false; }
      if (ok) { tgt = [a.pos.x + dx * len, a.pos.z + dz * len]; break; }
    }
    if (tgt) break;
  }
  p.tgt = tgt || [a.pos.x + Math.sin(base) * 6, a.pos.z + Math.cos(base) * 6];
  p.st = 'flee'; p.t = 0; p.said.flee = false;
  say(a, pick(['Ezt nem hiszem el!! Még az erdőben sincs nyugtom!!', 'ÁÁÁ! ELÉG! Megyek máshova!!', 'Na ne!! Hát hol lehet itt nyugodtan…?!']), 2.6);
  soundAt(a.pos.x, a.pos.z, () => { sfx.gasp(); sFart(0.35, 1.2, 0.7); }, 1);
}
function fleeTick(p, dt, dk, dd) {
  const a = p.a, r = a.rig;
  if (p.t < 0.45) {   // up off his heels
    a.animate(dt, false, 0); squatPose(p, 1 - p.t / 0.45); a.sync(); r.root.position.y = floorAt(a.pos.x, a.pos.z); return;
  }
  const [tx, tz] = p.tgt, dx = tx - a.pos.x, dz = tz - a.pos.z, d = Math.hypot(dx, dz), sp = 2.7, st = Math.min(d, sp * dt);
  const x0 = a.pos.x, z0 = a.pos.z;
  if (d > 1e-3) { const n = moveStep(HIKE.T, a.pos, dx / d * st, dz / d * st); a.pos.x = n.x; a.pos.z = n.z; a.targetHeading = Math.atan2(dx, dz); }
  keepOut(a.pos, 0.3, null, 99);   // (round the trees, the rocks, the bushes)
  if (Math.abs(heightAt(HIKE.T, a.pos.x, a.pos.z) - heightAt(HIKE.T, x0, z0)) > 0.5) { a.pos.x = x0; a.pos.z = z0; }
  a.heading = dampAngle(a.heading, a.targetHeading, 10, dt);
  a.animate(dt, true, sp);
  // holding the trousers (the hands down at the hips), waddling
  r.sh[0].rotation.set(-0.25, 0, -0.25); r.sh[1].rotation.set(-0.25, 0, 0.25); r.inner.rotation.z = Math.sin(a.phase) * 0.12;
  a.sync(); r.root.position.y = floorAt(a.pos.x, a.pos.z);
  if (p.t > 1.6 && !p.said.flee) {
    p.said.flee = true;
    if (dk < 20) say(G.petike, pick(['Hahaha! Letolt gatyával szalad!', 'Apa, nézd! Hihihi!', 'Hihi… bocsi, bácsi!']), 2.2);
    if (dd < 22) setTimeout(() => say(G.petya, pick(['Na tessék. Elüldözted szegény embert.', 'Petyus! Ezt nem kellett volna…', 'Szegény… pedig csak egy kis nyugalmat akart.']), 2.6), 1500);
  }
  if (p.t > 2 && p.t < 2.1) say(a, pick(['Ne nézzetek!!', 'Huligánok!!', 'Majd adok én nektek!!']), 1.8);
  if (d < 0.3 || p.t > 11 || (Math.hypot(a.pos.x - x0, a.pos.z - z0) < st * 0.1 && p.t > 3)) { r.inner.rotation.z = 0; hide(p); p.t = 0; p.back = R(60, 110); }
}

// ---------------------------------------------------------------- the bird
function crow() {
  const m = smallBird(0x24262b, 0x2e3036, 0x1b1c20, 0x18191c, 0x3a3a3a, 2.4);
  m.root.scale.setScalar(1.4); scene.add(m.root); return m;
}
const shoulderY = (a) => (a === G.petya ? 1.46 : 1.08);
const targetPt = (a) => new V3(a.pos.x, (a === G.petike ? me.y : floorAt(a.pos.x, a.pos.z)) + (a.sit > 0.5 ? shoulderY(a) - 0.45 : shoulderY(a)), a.pos.z);
function dadFree() { const d = G.petya; return !dadSceneOn() && !ferrataOn() && !phoneOn() && !B.dad && (d.sit || 0) < 0.05 && Math.hypot(d.pos.x - G.petike.pos.x, d.pos.z - G.petike.pos.z) < 14; }
function startBird() {
  if (me.rail || OUT.inside || me.sit) { B.t = 8; return; }
  const c = [];
  if (!B.splats.has(G.petike.rig)) c.push(G.petike);
  if (dadFree() && !B.splats.has(G.petya.rig)) c.push(G.petya);
  let who = B.force === 'dad' ? G.petya : B.force === 'kid' ? G.petike : pick(c); B.force = null;
  if (!who) { B.t = 15; return; }
  if (!B.bird) B.bird = crow();
  const h = Math.random() * Math.PI * 2, dx = Math.sin(h), dz = Math.cos(h), t = targetPt(who);
  B.st = 'fly'; B.who = who; B.ft = 0; B.dur = 3.4; B.dropped = false;
  B.a = new V3(t.x - dx * 22, t.y + 6.5, t.z - dz * 22); B.b = new V3(t.x + dx * 22, t.y + 7.5, t.z + dz * 22);
  B.bird.root.visible = true; B.bird.root.rotation.y = h;
  soundAt(t.x, t.z, () => sfx.caw(), 0.9);
}
// the falling dropping: a white blob with a dark core
function dropMesh() { return partMesh((b) => { b.bx(0, 0, 0, 0.09, 0.08, 0.09, 0xf4f4ec, 0, 0.02); b.bx(0, 0.02, 0, 0.04, 0.04, 0.04, 0x4a4a32, 0, 0); }); }
// on the shoulder: a big splat – white with grey-green streaks, dark specks, splashes round it – and runs down the jacket front
// and back (a separate mesh: they grow longer for a while – B.runs), each ending in a fat drop
function splatMesh(span = { front: 0.12, back: -0.12 }) {
  const g = new THREE.Group();
  g.add(partMesh((b) => {
    b.bx(0, 0, 0, 0.3, 0.045, 0.27, 0xf2f2ea, 0, 0.03); b.bx(0.02, 0.04, -0.01, 0.2, 0.04, 0.18, 0xffffff, 0, 0.02); b.bx(-0.01, 0.075, 0.02, 0.1, 0.035, 0.09, 0xfafaf4, 0, 0.02);   // the heap
    b.bx(-0.06, 0.045, 0.06, 0.12, 0.014, 0.04, 0x9aa088, 0, 0.02); b.bx(0.07, 0.045, -0.05, 0.08, 0.014, 0.05, 0x8a9478, 0, 0.02); b.bx(0.0, 0.08, -0.05, 0.05, 0.012, 0.03, 0x8a9478, 0, 0);   // greenish-grey streaks
    for (const [x, z] of [[0.03, 0.02], [-0.05, -0.04], [0.08, 0.06], [-0.02, 0.08], [0.01, 0.1]]) b.bx(x, 0.06, z, 0.03, 0.025, 0.03, 0x3a3a2a, 0, 0);   // dark specks
    for (const [x, z, w] of [[0.2, 0.07, 0.06], [-0.19, -0.06, 0.05], [0.12, -0.16, 0.045], [-0.13, 0.15, 0.05], [0.21, -0.1, 0.04], [-0.2, 0.1, 0.035]]) b.bx(x, 0, z, w, 0.025, w, 0xf2f2ea, 0, 0.02);   // the splashes round it
  }));
  const runs = partMesh((b) => {
    for (const [x, len, side] of [[-0.09, 0.34, 1], [-0.02, 0.22, 1], [0.05, 0.42, 1], [0.11, 0.18, 1], [-0.05, 0.28, -1], [0.06, 0.2, -1]]) {
      const z = (side > 0 ? span.front : span.back) + side * 0.008;
      b.bx(x, -len, z, 0.05, len, 0.02, 0xeeeee4, 0, 0.02);                 // the run down the cloth
      b.bx(x, -len - 0.045, z + side * 0.005, 0.07, 0.06, 0.03, 0xf6f6ee, 0, 0.02);   // its drop
    }
  });
  runs.scale.y = 0.15; g.add(runs); g.userData.runs = runs;
  return g;
}
function birdTick(dt) {
  const bd = B.bird;
  if (B.st === 'fly') {
    B.ft += dt; const u = Math.min(1, B.ft / B.dur);
    bd.root.position.lerpVectors(B.a, B.b, u);
    for (const [i, w] of bd.wings.entries()) w.rotation.z = Math.sin(G.clockT * 18) * 0.8 * (i ? 1 : -1);
    if (!B.dropped && u > 0.44) { B.dropped = true; B.drop = dropMesh(); B.drop.position.copy(bd.root.position); B.dv = 0; scene.add(B.drop); }
    if (B.drop) {   // falling onto him (it finds him: he can't dodge)
      const t = targetPt(B.who); B.dv += 14 * dt; const p = B.drop.position;
      p.y -= B.dv * dt; p.x += (t.x - p.x) * Math.min(1, dt * 9); p.z += (t.z - p.z) * Math.min(1, dt * 9);
      if (p.y <= t.y) { scene.remove(B.drop); B.drop = null; hit(B.who); }
    }
    if (u >= 1) { bd.root.visible = false; B.st = null; B.t = R(80, 150); }
  }
}
function hit(a) {
  const t = targetPt(a), m = onShoulder(a.rig, splatMesh);
  if (m) { B.splats.set(a.rig, m); B.runs.push({ m: m.userData.runs, t: 0 }); }
  soundAt(t.x, t.z, () => sfx.splat(), 1.4);
  for (let i = 0; i < 18; i++) spawnFx(new V3(t.x, t.y + 0.05, t.z), new V3((Math.random() - 0.5) * 2.2, 0.8 + Math.random() * 1.4, (Math.random() - 0.5) * 2.2), i % 4 ? 0xf4f4ec : 0x9aa088, 0.03 + Math.random() * 0.03, 0.7, 9);
  say({ headWorld: (v) => v.set(t.x, t.y + 0.45, t.z) }, 'PACCS!', 1.2, '');   // (a sound-effect word)
  if (a === G.petya) {
    B.dad = { st: 'look', t: 0, wipe: 0, lineT: 0, gagT: 0 };
    say(a, pick(['Mi a…?! Ez most komoly?!', 'Mi volt ez?! Jaj, ne…!']), 1.6);
    setTimeout(() => say(G.petike, pick(['Fúúj, apa! Ne gyere a közelembe!', 'Bleee! Apa, ez undi!', 'Hihi… vagyis… fúj!']), 2), 1800);
  } else {
    B.kid = { t: 0, off: 35 };
    say(a, pick(['FÚÚJ!! Lekakilt egy madár!!', 'NEEE! Pont rám?!', 'Bleee! A kabátom!!']), 2);
    setTimeout(() => say(G.petike, pick(['Te buta madár! Gyere vissza, ha mersz!', 'Hé, varjú! Ezt nem úszod meg!']), 2), 2200);
    if (dadFree()) B.dad = { st: 'see', t: 0, lineT: 0, gagT: 0 };
  }
}
// dad: while the bird scene moves him – true (followDad does nothing else then)
const DAD_SCOLD = ['Repülő patkány! ŐKH!', 'Hogy hullana ki minden tollad…! ŐŐKH!', 'Az egész erdő a tiéd, és pont rám?!', 'Ezt a kabátot most mostam! ŐKH!', 'Te büdös dög! Hess!'];
const KID_SCOLD = ['Jaj, Petyus… ŐKH… ne mutasd!', 'Te tollas kis gazember! Hess innen!', 'ŐKH… ezt majd töröld le… valahogy.'];
export function gagDadTick(dt) {
  const D = B.dad; if (!D) return false;
  const d = G.petya, r = d.rig; D.t += dt;
  d.path = null; d.animate(dt, false, 0);
  if (D.st === 'look') {   // he looks down at his shoulder
    r.inner.rotation.x = 0.12; d.sync(); d.rig.root.position.y = floorAt(d.pos.x, d.pos.z);
    if (D.t > 1) { D.st = 'gag'; D.t = 0; soundAt(d.pos.x, d.pos.z, () => sfx.gag(), 1.2); say(d, pick(['ŐŐKH!! Te büdös dög!!', 'Pont a vállamra?! ŐKH!!', 'BLEHH!! Hogy az a…!']), 1.8); }
    return true;
  }
  if (D.st === 'gag') { gagPose(d); if (D.t > 1.4) { D.st = 'wipe'; D.t = 0; D.lineT = 1.2; D.gagT = 1.6; } return true; }
  if (D.st === 'wipe') {   // a leaf from the ground, and wiping: gagging in between, cursing the bird
    if ((D.gagT -= dt) <= 0) { D.gagT = R(1.6, 2.4); D.gagging = 0.6; soundAt(d.pos.x, d.pos.z, () => sfx.gagSmall(), 1); }
    if ((D.gagging = (D.gagging || 0) - dt) > 0) gagPose(d);
    else { r.sh[0].rotation.set(-2.2 + Math.sin(D.t * 13) * 0.12, 0.4 + Math.sin(D.t * 13 + 1) * 0.18, 1.0); if (r.elbow) r.elbow[0] = 1.2; r.inner.rotation.x = 0.06; d.sync(); }   // (the right hand on the right shoulder, by the collar: rubbing)
    if ((D.lineT -= dt) <= 0) { D.lineT = 2.4; say(d, pick(DAD_SCOLD), 2); }
    const m = B.splats.get(d.rig); if (m) m.scale.setScalar(Math.max(0.05, 1 - D.t / 6));
    d.rig.root.position.y = floorAt(d.pos.x, d.pos.z);
    if (D.t > 6.5) { if (m) { m.parent && m.parent.remove(m); B.splats.delete(d.rig); } B.dad = null; say(d, pick(['Na. Menjünk innen, mielőtt visszajön.', 'Ha még egyszer meglátom azt a varjút…']), 2.4); }
    return true;
  }
  if (D.st === 'see') {   // Petyus got it: dad turns to him, gags, shakes his fist at the bird
    d.targetHeading = Math.atan2(G.petike.pos.x - d.pos.x, G.petike.pos.z - d.pos.z); d.heading = dampAngle(d.heading, d.targetHeading, 6, dt);
    if (D.t > 0.8 && !D.g1) { D.g1 = true; soundAt(d.pos.x, d.pos.z, () => sfx.gagSmall(), 1); }
    if (D.t > 0.8 && D.t < 1.6) gagPose(d);
    else if (D.t >= 1.6) { r.sh[1].rotation.set(-2.8 + Math.sin(D.t * 10) * 0.25, 0, 0.2); d.sync(); }
    else d.sync();
    if ((D.lineT -= dt) <= 0) { D.lineT = 2.2; say(d, KID_SCOLD[Math.min(D.n = (D.n || 0) + 1, KID_SCOLD.length) - 1], 2); }
    d.rig.root.position.y = floorAt(d.pos.x, d.pos.z);
    if (D.t > 5.6) B.dad = null;
    return true;
  }
  return false;
}
function gagPose(a) {   // a hand at the mouth, the other on the belly, bent
  const r = a.rig; r.sh[0].rotation.x = -1.5; r.sh[0].rotation.z = 0.45; if (r.elbow) r.elbow[0] = 2.1; r.sh[1].rotation.x = -0.6; if (r.elbow) r.elbow[1] = 1.3; r.inner.rotation.x = 0.25; a.sync();
  a.rig.root.position.y = floorAt(a.pos.x, a.pos.z);
}

// ---------------------------------------------------------------- every frame
export function gagsTick(dt) {
  for (const p of PP) poopTick(p, dt);
  if (G.mode !== 'play') return;
  for (let i = B.runs.length - 1; i >= 0; i--) { const r = B.runs[i]; r.t += dt; r.m.scale.y = 0.15 + 0.85 * Math.min(1, Math.pow(r.t / 2.5, 0.6)); if (r.t > 2.5) B.runs.splice(i, 1); }   // (the runs creep down the jacket)
  if (B.st) birdTick(dt);
  else if ((B.t -= dt) <= 0) startBird();
  if (B.kid && (B.kid.t += dt) > B.kid.off) { const m = B.splats.get(G.petike.rig); if (m) { m.parent && m.parent.remove(m); B.splats.delete(G.petike.rig); } B.kid = null; }
}
