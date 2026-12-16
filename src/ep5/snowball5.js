// Petyus kalandjai – 5. rész: hógolyó – és az 1. csibészség, „Hógolyó-orvlövész”.
// Szóköz (a havon, nem a jégen, nem a büfében): Petyus lehajol, gyúr egy hógolyót, és eldobja arra, amerre néz – ha egy ember van
// előtte (±30°, 18 m-en belül), arra céloz (íves röppálya, egy kis szórással). A golyó szétporlik, ha fának, embernek vagy a
// földnek ütközik; akit eltalál, felkiált. Apa: megpördül és keresi a tettest – ha szemből jött a golyó, vagy amikor odafordul,
// Petyust látja (12 m-en belül, nem takarja fenyő vagy a büfé): lebukás („PETYUS!! Na megállj!”), és visszadob. Ha nem látja,
// Angit gyanúsítja. Fejtalálat: lerepül a sapkája. Csillagok: ★ egy találat · ★★ 3 találat lebukás nélkül · ★★★ fejtalálat.
import * as THREE from 'three';
import { G } from '../state.js';
import { scene } from '../scene.js';
import { spawnFx } from '../actors.js';
import { say } from '../ui.js';
import { pick, dampAngle } from '../util.js';
import { soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { award } from '../mischief.js';
import { MAT, matAt } from '../ep3/terrain.js';
import * as L from './layout.js';
import { HILL } from './world5.js';
import { LIFE5, lifeBodies5 } from './life5.js';
import { skateBodies } from './skate5.js';
import { snowTop } from './terrain5.js';

const GRAV = 9.8, SPEED = 10, GATHER = 0.6, THROW = 0.25;
const R = (a, b) => a + Math.random() * (b - a);
export const SB = { balls: [], throw: null, dad: null, streak: 0, best: 0, hatT: 0 };
const geo = new THREE.SphereGeometry(0.075, 8, 6), mat = new THREE.MeshLambertMaterial({ color: 0xf8fbff });

// ---------------------------------------------------------------- who is in the way: the pines, the hut
const inHut = (x, z) => Math.abs(x - L.KIOSK.x) < 2.1 && Math.abs(z - L.KIOSK.z) < 1.6;
function pineAt(x, z) { for (const [px, pz, s] of HILL.pines) { const r = 0.75 * s; if (Math.abs(x - px) < r && Math.abs(z - pz) < r && Math.hypot(x - px, z - pz) < r) return true; } return false; }
// can a see b? (no pine, no hut between them)
export function lineClear(ax, az, bx, bz) {
  const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.4);
  for (let i = 1; i < n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; if (pineAt(x, z) || inHut(x, z)) return false; }
  return true;
}
// does dad see Petyus? (12 m, in front of him – ±70° – and nothing between)
function dadSees() {
  const d = G.petya, p = G.petike.pos, dx = p.x - d.pos.x, dz = p.z - d.pos.z, dist = Math.hypot(dx, dz);
  if (dist > 12) return false;
  const front = (Math.sin(d.heading) * dx + Math.cos(d.heading) * dz) / Math.max(dist, 1e-3);
  return front > 0.35 && lineClear(d.pos.x, d.pos.z, p.x, p.z);
}

// the people a ball can hit: [actor, height]
function targets() {
  const out = [[G.petya, 1.9, 'dad'], [G.angi, 1.78, 'mom']];
  for (const a of [...lifeBodies5(), ...LIFE5.adults.filter((p) => p.role === 'sit').map((p) => p.a), ...LIFE5.extra, ...skateBodies()]) out.push([a, 1.25 + (a.rig.scale || 0.8) * 0.5, 'other']);
  return out;
}

// ---------------------------------------------------------------- throwing
function launch(from, h0, heading, aim, owner) {
  const p = new THREE.Vector3(from.x + Math.sin(heading) * 0.3, h0, from.z + Math.cos(heading) * 0.3), v = new THREE.Vector3();
  if (aim) {
    const dx = aim.x - p.x, dz = aim.z - p.z, d = Math.hypot(dx, dz), t = Math.max(0.15, d / SPEED);
    v.set(dx / t, (aim.y - p.y + 0.5 * GRAV * t * t) / t, dz / t);
  } else v.set(Math.sin(heading) * SPEED, 3.2, Math.cos(heading) * SPEED);
  const m = new THREE.Mesh(geo, mat); m.position.copy(p); m.castShadow = true; scene.add(m);
  SB.balls.push({ m, v, owner, t: 0, from: [from.x, from.z] });
  soundAt(p.x, p.z, () => sfx.whoosh(0.25, 0.08), 0.8);
}
// Petyus's aim: the person nearest his heading (±30°, 18 m); a bit of scatter – now and then the head
function petyusAim() {
  const a = G.petike, hx = Math.sin(a.heading), hz = Math.cos(a.heading);
  let best = null, bestA = 0.52;
  for (const [t, h] of targets()) {
    const dx = t.pos.x - a.pos.x, dz = t.pos.z - a.pos.z, d = Math.hypot(dx, dz); if (d < 1 || d > 18) continue;
    const ang = Math.acos(Math.max(-1, Math.min(1, (dx * hx + dz * hz) / d))); if (ang < bestA) { bestA = ang; best = [t, h]; }
  }
  if (!best) return null;
  const [t, h] = best, y0 = snowTop(HILL.T, t.pos.x, t.pos.z) - (t === G.petya || t === G.angi ? 0 : 0);
  return new THREE.Vector3(t.pos.x + R(-0.12, 0.12), (t.rig.root.position.y || y0) + h * R(0.62, 0.98), t.pos.z + R(-0.12, 0.12));
}

// Space: start a throw (returns true while Petyus is busy with it – no walking)
export function snowballInput(dt, me) {
  const a = G.petike, T = HILL.T;
  if (SB.throw) {
    const s = SB.throw; s.t += dt;
    if (!s.out && s.t >= GATHER) { s.out = true; launch(a.pos, me.y + 1.35, a.heading, petyusAim(), 'me'); }
    if (s.t >= GATHER + THROW) SB.throw = null;
    return true;
  }
  if (G.kickPressed) {
    const m = matAt(T, a.pos.x, a.pos.z);
    if ((m === MAT.SNOW || m === MAT.TRACKS) && !inHut(a.pos.x, a.pos.z) && SB.balls.filter((b) => b.owner === 'me').length < 3) {
      G.kickPressed = false; SB.throw = { t: 0, out: false };
      soundAt(a.pos.x, a.pos.z, () => sfx.crunch(), 0.7);
      return true;
    }
  }
  return false;
}
// the throw's pose (after animate): crouch and scoop, then the right arm over the top
export function throwPose(rig, t) {
  if (t < GATHER) {
    const k = Math.sin(Math.min(1, t / GATHER) * Math.PI);
    for (let i = 0; i < 2; i++) { rig.hip[i].rotation.x = -0.9 * k; rig.knee[i].rotation.x = 1.4 * k; rig.sh[i].rotation.x = -0.9 * k; }
    rig.inner.position.y = -0.28 * k;
    if (t > GATHER * 0.55) rig.sh[0].rotation.x = -0.9 * k + 1.6 * (t / GATHER - 0.55) / 0.45;   // (the arm back, ready)
  } else {
    const u = Math.min(1, (t - GATHER) / THROW);
    rig.sh[0].rotation.x = 1.0 - 3.4 * u; rig.sh[1].rotation.x = -0.6 * (1 - u); rig.hip[1].rotation.x = -0.35 * (1 - u);
  }
}

// ---------------------------------------------------------------- the flying balls
function splat(p, big = 1) {
  for (let i = 0; i < 7 * big; i++) spawnFx(p.clone(), new THREE.Vector3(R(-1.2, 1.2), R(0.4, 2), R(-1.2, 1.2)), 0xf6f9fc, R(0.03, 0.06), R(0.4, 0.8), 6);
  soundAt(p.x, p.z, () => sfx.snowThump(0.7), 0.8);
}
function hitPerson(b, a, h, who, p) {
  const y0 = a.rig.root.position.y, head = p.y > y0 + h * 0.84;
  splat(p);
  if (b.owner === 'dad') return;   // (dad's ball: only Petyus counts – see below)
  if (who === 'dad') return dadHit(b, head);
  if (who === 'mom') { say(a, pick(['Petyus!! Hideg!', 'Hé! Hihihi…', 'Na megállj csak!']), 1.8); return; }
  if (Math.random() < 0.8) say(a, pick(['Hé!', 'Ki volt ez?!', 'Aúú, hideg!', 'Na de kérem!']), 1.4);
}
export function updateSnowballs(dt) {
  for (let i = SB.balls.length - 1; i >= 0; i--) {
    const b = SB.balls[i], p = b.m.position; b.t += dt;
    b.v.y -= GRAV * dt; p.addScaledVector(b.v, dt);
    let done = false;
    // people (not the thrower)
    if (b.owner === 'dad') {
      const a = G.petike, y0 = a.rig.root.position.y;
      if (Math.hypot(p.x - a.pos.x, p.z - a.pos.z) < 0.35 && p.y > y0 && p.y < y0 + 1.5) { splat(p); say(a, pick(['Hé, apa!', 'Ááá, hideg!', 'Ez nem ér!']), 1.4); done = true; }
    } else for (const [a, h, who] of targets()) {
      const y0 = a.rig.root.position.y;
      if (Math.abs(p.x - a.pos.x) < 0.4 && Math.abs(p.z - a.pos.z) < 0.4 && Math.hypot(p.x - a.pos.x, p.z - a.pos.z) < 0.34 && p.y > y0 && p.y < y0 + h + 0.08) { hitPerson(b, a, h, who, p); done = true; break; }
    }
    // a pine, the hut, the ground
    if (!done && ((p.y < 5 && pineAt(p.x, p.z)) || (p.y < 3.2 && inHut(p.x, p.z)) || p.y < snowTop(HILL.T, p.x, p.z) || b.t > 4)) { splat(p, 0.6); done = true; }
    if (done) { scene.remove(b.m); SB.balls.splice(i, 1); }
  }
  dadTick(dt);
}

// ---------------------------------------------------------------- dad, hit
function dadHit(b, head) {
  const d = G.petya;
  if (head && d.rig.beanie && d.rig.beanie.visible) {
    d.rig.beanie.visible = false; SB.hatT = 7;
    const hp = d.rig.root.position.clone(); hp.y += 1.85;
    for (let i = 0; i < 6; i++) spawnFx(hp.clone(), new THREE.Vector3(R(-0.8, 0.8), R(1.5, 2.6), R(-0.8, 0.8)), i < 3 ? 0xa83232 : 0xf1e9dc, R(0.06, 0.1), 0.9, 7);
  }
  // in front of him (he saw it coming) and Petyus in sight: caught at once; else he spins round to look
  const seen = dadSees();
  SB.dad = { st: seen ? 'caught' : 'turn', t: 0, head, from: b.from };
  d.path = null;
  if (seen) caught(); else say(d, head ? pick(['A SAPKÁM!!', 'Hé! A fejem!']) : pick(['Hé!!', 'Aúú!', 'Ki volt ez?!']), 1.4);
}
function caught() {
  const d = G.petya; SB.streak = 0;
  say(d, pick(['PETYUS!! Na megállj!', 'Láttalak ám, Petyus!', 'Na várj csak, te kis betyár!']), 2.0);
  d.targetHeading = Math.atan2(G.petike.pos.x - d.pos.x, G.petike.pos.z - d.pos.z);
  SB.dad.st = 'payback'; SB.dad.t = 0;
}
function score(head) {
  SB.streak++;
  const v = head ? 3 : SB.streak >= 3 ? 2 : 1;
  if (v > SB.best) { SB.best = v; award('r5-hogolyo', v); }
}
function dadTick(dt) {
  const d = G.petya, s = SB.dad;
  if (SB.hatT > 0 && (SB.hatT -= dt) <= 0 && d.rig.beanie) { d.rig.beanie.visible = true; if (!s) say(d, 'Na, megvan a sapkám.', 1.6); }
  if (!s) return;
  s.t += dt;
  if (s.st === 'turn') {
    // he turns to where it came from; 1 s later: does he see Petyus?
    d.targetHeading = Math.atan2(s.from[0] - d.pos.x, s.from[1] - d.pos.z);
    if (s.t > 1.0) {
      if (dadSees()) caught();
      else {
        score(s.head); s.st = 'blame'; s.t = 0;
        d.targetHeading = Math.atan2(G.angi.pos.x - d.pos.x, G.angi.pos.z - d.pos.z);
        say(d, pick(['Angi, ez nem vicces!', 'Angi! Te voltál?!', 'Angi, láttam ám!']), 2.0);
        setTimeout(() => say(G.angi, pick(['Én?! Nem én voltam! Hihihi…', 'Ugyan, Petya, dehogy!', 'Hihihi… nem én!']), 2.0), 1300);
      }
    }
  } else if (s.st === 'payback') {
    d.targetHeading = Math.atan2(G.petike.pos.x - d.pos.x, G.petike.pos.z - d.pos.z);
    if (!s.out && s.t > 1.4) {
      s.out = true; const p = G.petike;
      launch(d.pos, d.rig.root.position.y + 1.6, d.heading, new THREE.Vector3(p.pos.x, p.rig.root.position.y + 1.0, p.pos.z), 'dad');
    }
    if (s.t > 2.6) SB.dad = null;
  } else if (s.st === 'blame' && s.t > 2.8) SB.dad = null;
  d.heading = dampAngle(d.heading, d.targetHeading, 6, dt);
  d.update(dt);
  if (s.st === 'payback' && s.t > 0.8 && s.t < 1.4 + THROW) { throwPose(d.rig, s.t < 1.4 ? GATHER * 0.6 + (s.t - 0.8) * 0.66 : GATHER + (s.t - 1.4)); d.rig.apply && d.rig.apply(); }
}
// is dad busy with the snowball? (then followParents leaves him be)
export const dadBusy = () => !!SB.dad;
export function resetSnowballs() { for (const b of SB.balls) scene.remove(b.m); SB.balls.length = 0; SB.throw = null; SB.dad = null; SB.streak = 0; SB.best = 0; SB.hatT = 0; }
