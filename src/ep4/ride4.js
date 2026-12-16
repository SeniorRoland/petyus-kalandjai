// Petyus kalandjai – 4. rész: biciklizés. Aki a biciklijét tolja (intro4.js holdBike), E-re felül rá (és E-re le): a bicikli
// alá kerül, ő a nyeregben ül, a kormányt fogja, teker (a pedál a hajtókarral együtt jár). Petyus irányítása rolleres módra:
// a kamera felőli irány felé kanyarodik (legfeljebb ~2,4 rad/s), Shift – gyorsabban, Szóköz – csengő; a talaj lassít (sár,
// szántás, fű, víz). Belső nézetben A / D kormányoz, W teker, S fékez. Ha Petyus felül, a szülők is felülnek (és követik –
// ep4.js followParents), ha leszáll, ők is leszállnak, amint megálltak.
import { G } from '../state.js';
import { say } from '../ui.js';
import { clamp, damp, dampAngle, pick } from '../util.js';
import { sBell, soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { MAT, matAt, moveStep, waterAt, heightAt } from '../ep3/terrain.js';
import { holdBike } from './intro4.js';
import { onTheBike, spinBike } from './life4.js';

// on the saddle: the bike under him (its saddle under his hips), facing his way
export function mountBike(a) {
  const b = a.bike; if (!b || a.onBike) return false;
  const s = a.rig.root.scale.x || 1, u = b.userData;
  b.position.set(0, 0, -u.saddleZ / s); b.rotation.set(0, 0, 0);
  a.onBike = true; a.rideSp = a.rideSp || 0;
  soundAt(a.pos.x, a.pos.z, () => sfx.bikeDown(), 0.6);
  return true;
}
export function dismountBike(a) {
  if (!a.onBike) return; a.onBike = false; a.rideSp = 0;
  a.rig.inner.position.set(0, 0, 0); a.rig.inner.rotation.set(0, 0, 0);
  holdBike(a, a.bike);   // (back beside him, pushed)
}
// the riding pose (after the walk animation's reset): the hips on the saddle, leaning to the bar, the feet on the pedals
export function poseRide(a, dist, lean = 0) {
  const b = a.bike, u = b.userData, r = a.rig;
  if (dist) spinBike(b, dist);
  const ph = u.crankArm.rotation.x, s = a.rig.root.scale.x || 1;
  r.inner.position.y = (u.saddleY + 0.03) * s - r.hipH;   // (the hip joint on the saddle)
  r.inner.position.z = 0; r.inner.rotation.x = 0.22; r.inner.rotation.z = lean; b.rotation.z = lean * 0.8;
  for (let i = 0; i < 2; i++) if (r.foot) r.foot[i].rotation.x = 0.2 + Math.sin(ph + i * Math.PI) * 0.15;   // (the ankle works with the pedal)
  a.sync();
  onTheBike(a, b);   // the hands on the grips, the feet on the pedals (going round with them): ik.js
}

// ---------------------------------------------------------------- Petyus riding (ep4.js calls it in place of walking)
const ROLL = { [MAT.ASPHALT]: 1, [MAT.WOOD]: 0.9, [MAT.GRAVEL]: 0.85, [MAT.PATH]: 0.8, [MAT.GRASS]: 0.7, [MAT.LEAVES]: 0.65, [MAT.SAND]: 0.55, [MAT.MUD]: 0.45, [MAT.FIELD]: 0.4, [MAT.FIELD2]: 0.4 };
let bumpT = 0, saidT = 0;
export function ridePetyus(dt, T, inp, me) {
  const a = G.petike, sp0 = a.rideSp || 0;
  const m = matAt(T, a.pos.x, a.pos.z), wet = waterAt(T, a.pos.x, a.pos.z) > heightAt(T, a.pos.x, a.pos.z) + 0.1;
  const roll = wet ? 0.3 : ROLL[m] ?? 0.7;
  let want = 0, steer = 0;
  if (inp.fps) {   // first person: A / D steer (the view turns with him), W pedals, S brakes
    steer = inp.ix; want = inp.iy > 0 && !G.noPedal ? (inp.run ? 7.5 : 5.2) : 0;
    inp.fps.yaw -= steer * (1.2 + 1.2 / (1 + sp0)) * dt; a.targetHeading = inp.fps.yaw;
    if (inp.iy < 0) want = -1;
  } else if (inp.len > 0.1) {   // the top view: towards the camera-relative direction, turning at most ~2.4 rad/s
    const th = Math.atan2(inp.wx, inp.wz); let d = th - a.heading; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    // (the turn goes straight onto the heading – damping a capped target on top of the cap left only ~0.5 rad/s: the bike
    // hardly turned in the top view. Slow: a tight turn, fast: a wider one)
    const rate = 4.2 - Math.min(sp0, 7.5) * 0.22, step = clamp(d, -rate * dt, rate * dt);
    a.heading += step; a.targetHeading = a.heading;
    want = (inp.run ? 7.5 : 5.2) * Math.min(1, inp.len) * (Math.abs(d) > 1.8 ? 0.55 : 1);   // (turning right round: slower)
    if (G.noPedal) want = 0;   // (the pump track: no pedalling – pump4.js gives the speed)
    if (G.rideBoost > 1 && m === MAT.ASPHALT) want *= G.rideBoost;   // (in a rider's slipstream – race4.js)
  } else a.targetHeading = a.heading;
  if (inp.fps) a.heading = dampAngle(a.heading, a.targetHeading, 14, dt);
  let sp = want < 0 ? Math.max(0, sp0 - 7 * dt) : damp(sp0, want * roll, want * roll > sp0 ? 1.2 : 0.9, dt);
  // move: the terrain (a step over 0.5 m stops him), the colliders
  const fx = Math.sin(a.heading), fz = Math.cos(a.heading);
  let n = moveStep(T, a.pos, fx * sp * dt, fz * sp * dt);
  const wetN = (x, z) => waterAt(T, x, z) > heightAt(T, x, z) + 0.05 && matAt(T, x, z) !== MAT.MUD;   // (a puddle is not the river)
  if (wetN(n.x, n.z) && !wet) { n = { x: a.pos.x, z: a.pos.z }; if (sp > 2 && (saidT -= 1) < 0) { saidT = 4; say(a, pick(['Hoppá, a víz!', 'Majdnem beleestem a Dunába!']), 1.4); } sp = 0; }   // (not into the river)
  const moved = Math.hypot(n.x - a.pos.x, n.z - a.pos.z);
  if (sp * dt > 0.01 && moved < sp * dt * 0.4) { sp *= 0.3; if (sp0 > 3) { soundAt(a.pos.x, a.pos.z, () => sfx.thud(), 0.7); if ((saidT -= 1) < 0) { saidT = 3; say(a, pick(['Hoppá!', 'Áú!', 'Nem jó erre…']), 1.2); } } }
  a.pos.x = n.x; a.pos.z = n.z;
  inp.collide(a.pos);
  a.rideSp = sp; me.spd = sp;
  // bumps on rough ground, a splash in the water
  if ((bumpT -= dt * sp) < 0) { bumpT = 1.4; if (wet) soundAt(a.pos.x, a.pos.z, () => sfx.wade(), 0.8); else if (m === MAT.FIELD || m === MAT.FIELD2 || m === MAT.MUD) soundAt(a.pos.x, a.pos.z, () => sfx.mud(), 0.6); }
  saidT -= dt;
  a.animate(dt, false, 0);
  const turn = sp > 0.5 ? (a.heading - (a.lastH ?? a.heading)) / Math.max(dt, 1e-3) : 0; a.lastH = a.heading;
  a.lean = damp(a.lean || 0, clamp(-turn * sp * 0.05, -0.3, 0.3), 6, dt);   // (leaning into the turn)
  poseRide(a, moved, a.lean);
  G.pumpKey = inp.run;   // (Shift: pumping on the pump track – pump4.js)
  if (G.kickPressed && !G.pumpHop) { soundAt(a.pos.x, a.pos.z, () => sBell(), 1); G.kickPressed = false; G.bellRang = true; }   // (bellRang: the anglers hear it – anglers4.js)
  return moved;
}
