// Petyus kalandjai – 3. rész: az erdő állatai. Madarak mindenhol, de főleg a tisztáson és a kilátónál (vörösbegy, széncinege,
// szajkó: csipegetnek, ugrálnak, felrebbennek, ha valaki közel jön, és máshol szállnak le; időnként egy kis csapat átrepül);
// békák a patak partján (ülnek, brekegnek, ugranak egyet – ha valaki közel jön, a vízbe csobbannak, úsznak, aztán visszamásznak);
// mókusok a tisztáson és a kilátónál (szaladgálnak, felülnek, farkukat rázzák; ha valaki közel jön, felszaladnak a legközelebbi
// fa törzsén, onnan cserregnek, aztán lejönnek).
import * as THREE from 'three';
import { camTarget, scene } from '../scene.js';
import { G } from '../state.js';
import { keys, touch } from '../input.js';
import { partMesh, INSTANCES } from '../world.js';
import { soundAt, sBird } from '../audio.js';
import * as sfx from '../sfx.js';
import { Q } from '../quality.js';
import * as L from './layout.js';
import { heightAt, waterAt } from './terrain.js';
import { HIKE, streamDist } from './world3.js';

const R = (a, b) => a + Math.random() * (b - a);
const ground = (x, z) => heightAt(HIKE.T, x, z);
// who scares them: Petyus, dad, the hikers
const watchers = () => [G.petike, G.petya, ...(HIKE.people || [])].filter(Boolean);
const nearest = (x, z) => { let d = 1e9; for (const a of watchers()) d = Math.min(d, Math.hypot(a.pos.x - x, a.pos.z - z)); return d; };
const nearestOther = (x, z) => { let d = 1e9; for (const a of watchers()) if (a !== G.petike) d = Math.min(d, Math.hypot(a.pos.x - x, a.pos.z - z)); return d; };

// ---------------------------------------------------------------- the models
function smallBird(body, belly, head, wing, beak = 0x333333, s = 1) {
  const root = new THREE.Group(), b = new THREE.Group(); root.add(b);
  b.add(partMesh((m) => { m.bx(0, 0.03 * s, 0, 0.07 * s, 0.06 * s, 0.11 * s, body, 0, 0.04); m.bx(0, 0.035 * s, -0.075 * s, 0.04 * s, 0.02 * s, 0.07 * s, wing, 0, 0); m.bx(0, 0.022 * s, 0.015 * s, 0.072 * s, 0.035 * s, 0.07 * s, belly, 0, 0.03); }));
  const h = new THREE.Group(); h.position.set(0, 0.08 * s, 0.05 * s); b.add(h);
  h.add(partMesh((m) => { m.bx(0, -0.025 * s, 0, 0.05 * s, 0.05 * s, 0.05 * s, head, 0, 0); m.bx(0, -0.012 * s, 0.032 * s, 0.018 * s, 0.014 * s, 0.025 * s, beak, 0, 0); m.bx(-0.026 * s, 0, 0.012 * s, 0.004, 0.012 * s, 0.012 * s, 0x111111, 0, 0); m.bx(0.026 * s, 0, 0.012 * s, 0.004, 0.012 * s, 0.012 * s, 0x111111, 0, 0); }));
  const wings = [];
  for (const sd of [-1, 1]) { const w = new THREE.Group(); w.position.set(sd * 0.035 * s, 0.06 * s, 0); b.add(w); w.add(partMesh((m) => m.box(sd * 0.045 * s, 0, 0, 0.09 * s, 0.012 * s, 0.08 * s, wing, 0, 0))); wings.push(w); }
  return { root, body: b, head: h, wings };
}
const BIRDS = [
  () => smallBird(0x7a6a52, 0xe0703a, 0x7a6a52, 0x6a5a44),                    // a robin (an orange breast)
  () => smallBird(0x6f8f4a, 0xf2d43a, 0x1d1d1d, 0x5a6f7f),                    // a great tit (yellow belly, black head)
  () => smallBird(0xc79a7e, 0xd9b9a0, 0xd2b8a6, 0x3a6fb5, 0x222222, 1.6),     // a jay (pinkish brown, a blue wing patch)
  () => smallBird(0x8b6a4a, 0xd9c4a3, 0x6b4f37, 0x7a5c40),                    // a sparrow
];
function makeFrog() {
  const g = new THREE.Group();
  g.add(partMesh((m) => {
    m.bx(0, 0.01, 0, 0.12, 0.06, 0.14, 0x5a9a3a, 0, 0.05); m.bx(0, 0.01, 0.01, 0.1, 0.03, 0.1, 0xc9d98a, 0, 0);   // the body, a pale belly
    for (const sx of [-0.035, 0.035]) { m.bx(sx, 0.06, 0.045, 0.035, 0.03, 0.035, 0x5a9a3a, 0, 0); m.bx(sx, 0.07, 0.06, 0.02, 0.018, 0.012, 0x111111, 0, 0); }
    for (const sx of [-0.075, 0.075]) { m.bx(sx, 0, -0.04, 0.04, 0.035, 0.1, 0x3f7a2a, 0, 0); m.bx(sx * 0.8, 0, 0.06, 0.025, 0.03, 0.04, 0x3f7a2a, 0, 0); }
  }));
  return g;
}
function makeSquirrel() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.rotation.order = 'YXZ';   // (yaw, then pitched along a trunk)
  body.add(partMesh((m) => {
    m.bx(0, 0.04, 0, 0.09, 0.09, 0.17, 0xb4502a, 0, 0.05); m.bx(0, 0.04, 0.02, 0.07, 0.05, 0.1, 0xf0dcc0, 0, 0);   // red-brown, a white belly
    m.bx(0, 0.09, 0.1, 0.08, 0.08, 0.08, 0xb4502a, 0, 0.04); m.bx(0, 0.1, 0.145, 0.03, 0.03, 0.02, 0x2a1a10, 0, 0);    // the head, the nose
    for (const sx of [-0.03, 0.03]) { m.bx(sx, 0.17, 0.09, 0.02, 0.04, 0.02, 0xa0441f, 0, 0); m.bx(sx * 1.35, 0.12, 0.125, 0.012, 0.015, 0.015, 0x111111, 0, 0); }   // the ears (tufts), the eyes
    for (const sx of [-0.035, 0.035]) { m.bx(sx, 0, 0.06, 0.025, 0.04, 0.03, 0x9a3f1c, 0, 0); m.bx(sx, 0, -0.06, 0.03, 0.05, 0.05, 0x9a3f1c, 0, 0); }
  }));
  const tail = new THREE.Group(); tail.position.set(0, 0.06, -0.08); body.add(tail);
  tail.add(partMesh((m) => { m.bx(0, 0, -0.04, 0.07, 0.07, 0.08, 0xc05a2e, 0, 0.06); m.bx(0, 0.06, -0.07, 0.09, 0.14, 0.08, 0xc05a2e, 0, 0.06); m.bx(0, 0.19, -0.05, 0.08, 0.08, 0.07, 0xd06a3a, 0, 0.06); }));
  return { root, body, tail };
}

// ---------------------------------------------------------------- the places
// bird spots [x, z, r, n]: the clearing and the lookout have the most, a few along the trail
function birdSpots() {
  const C = L.CLEARING, K = L.LOOKOUT, S = [[C.x, C.z, C.r - 1, 9], [K.x, K.z + 2, 5, 8]];
  for (const i of [2, 5, 12, 14, 17]) { const [x, z] = L.TRAIL[i] || []; if (x !== undefined) S.push([x + 2, z + 1.5, 3, 2]); }
  return S;
}
const birds = [], frogs = [], squirrels = [];
export const FAUNA = { birds, frogs, squirrels };
const fauna = { shadowOff: false, cullT: 0 };   // (debugging)
const flyover = { t: 12, on: false, list: [] };
let chirpT = 1, trees = [];

export function buildFauna() {
  fauna.shadowOff = false; fauna.cullT = 0;
  birds.length = frogs.length = squirrels.length = 0; flyover.list.length = 0; flyover.on = false;
  const k = Q.level >= 1 ? 1 : 0.6;
  // birds
  birdSpots().forEach(([cx, cz, r, n], si) => {
    for (let i = 0; i < Math.round(n * k); i++) {
      const kind = Math.floor(Math.random() * BIRDS.length), m = BIRDS[kind](); m.root.scale.setScalar(1.4); scene.add(m.root);   // (a little bigger than life: seen from the game's height)
      const a = Math.random() * 6.28, d = Math.random() * r, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      birds.push({ m, spot: [cx, cz, r], pos: new THREE.Vector3(x, ground(x, z), z), heading: R(0, 6.28), st: 'idle', t: R(0.5, 3), from: new THREE.Vector3(), to: new THREE.Vector3(), u: 0, dur: 1, peck: 0, checkT: Math.random() * 0.2 });
    }
  });
  for (let i = 0; i < 6; i++) { const m = BIRDS[i % 2 ? 1 : 3](); m.root.visible = false; scene.add(m.root); flyover.list.push({ m, off: new THREE.Vector3(R(-1.5, 1.5), R(-0.5, 0.5), R(-1.5, 1.5)), ph: R(0, 6) }); }
  // frogs: on the stream's edge (the bed's border), spread along it
  const P = L.STREAM.pts;
  for (let i = 0; i < Math.round(10 * k); i++) {
    const t = (i + 0.5) / Math.round(10 * k) * (P.length - 1), j = Math.min(P.length - 2, Math.floor(t)), u = t - j;
    const x0 = P[j][0] + (P[j + 1][0] - P[j][0]) * u, z0 = P[j][1] + (P[j + 1][1] - P[j][1]) * u;
    const dx = P[j + 1][0] - P[j][0], dz = P[j + 1][1] - P[j][1], dl = Math.hypot(dx, dz), side = i % 2 ? 1 : -1;
    const nx = -dz / dl * side, nz = dx / dl * side;   // across the stream, to one bank
    let x = x0 + nx * 1.4, z = z0 + nz * 1.4;
    if (Math.abs(z) > L.BOUNDS.z1 - 2) continue;
    const m = makeFrog(); m.scale.setScalar(1.3); scene.add(m);
    frogs.push({ m, home: [x, z], water: [x0 + nx * 0.3, z0 + nz * 0.3], x, z, y: ground(x, z), heading: Math.atan2(-nx, -nz), st: 'sit', t: R(2, 8), croakT: R(2, 12), u: 0, from: [0, 0, 0], to: [0, 0, 0] });
  }
  // squirrels: the clearing and the lookout (near trees: their way up)
  // (the little animals cast no shadow: tiny, and many draw calls in the shadow pass)
  trees = INSTANCES.filter((it) => it.id === 'autumn_tree' || it.id === 'pine' || it.id === 'birch');
  for (const [cx, cz, n] of [[L.CLEARING.x, L.CLEARING.z, 3], [L.LOOKOUT.x, L.LOOKOUT.z + 2, 2]]) {
    for (let i = 0; i < n; i++) {
      const m = makeSquirrel(); m.root.scale.setScalar(1.3); scene.add(m.root);
      const a = R(0, 6.28), d = R(2, 7), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      squirrels.push({ m, home: [cx, cz], x, z, y: ground(x, z), heading: R(0, 6.28), st: 'idle', t: R(1, 4), tree: null, climbY: 0, sp: 0, chatT: 0 });
    }
  }
}

// ---------------------------------------------------------------- every frame
export function updateFauna(dt) {
  const P = G.petike.pos;
  if (!fauna.shadowOff) { fauna.shadowOff = true; for (const o of [...birds.map((b) => b.m.root), ...flyover.list.map((f) => f.m.root), ...frogs.map((f) => f.m), ...squirrels.map((q) => q.m.root)]) o.traverse((c) => { if (c.isMesh) c.castShadow = false; }); }
  // far from the view: hidden (not drawn; they still live)
  if ((fauna.cullT -= dt) <= 0) {
    fauna.cullT = 0.3; const C = camTarget, far = 30 * Math.max(1, G.zoom || 1);
    for (const b of birds) b.m.root.visible = Math.abs(b.pos.x - C.x) < far && Math.abs(b.pos.z - C.z) < far;
    for (const f of frogs) f.m.visible = Math.abs(f.x - C.x) < far && Math.abs(f.z - C.z) < far;
    for (const q of squirrels) if (!q.ext) q.m.root.visible = Math.abs(q.x - C.x) < far && Math.abs(q.z - C.z) < far;
  }
  birdsTick(dt); frogsTick(dt); squirrelsTick(dt);
  // birdsong: from a bird near Petyus now and then (more of it on the clearing and at the lookout)
  if ((chirpT -= dt) <= 0) {
    chirpT = R(1.2, 3.5);
    let best = null, bd = 18; for (const b of birds) { const d = Math.hypot(b.pos.x - P.x, b.pos.z - P.z); if (d < bd && Math.random() < 0.5) { best = b; bd = d; } }
    if (best) soundAt(best.pos.x, best.pos.z, () => sBird(), 0.8);
    else soundAt(P.x + R(-12, 12), P.z + R(-12, 12), () => sBird(), 0.35);   // (somewhere in the trees)
  }
}
function birdsTick(dt) {
  for (const b of birds) {
    const m = b.m;
    if (b.st === 'fly') {
      b.u = Math.min(1, b.u + dt / b.dur); const u = b.u;
      b.pos.lerpVectors(b.from, b.to, u); b.pos.y += Math.sin(u * Math.PI) * 3;
      const fl = Math.sin(G.clockT * 46); m.wings[0].rotation.z = -0.3 + fl * 0.9; m.wings[1].rotation.z = 0.3 - fl * 0.9;
      if (u >= 1) { b.st = 'idle'; b.t = R(0.6, 2.5); m.wings[0].rotation.z = m.wings[1].rotation.z = 0; }
    } else {
      if ((b.checkT -= dt) <= 0) { b.checkT = 0.2; if (nearest(b.pos.x, b.pos.z) < 2.2) { flyAway(b); continue; } }
      b.t -= dt;
      if (b.st === 'walk') {
        b.pos.x += Math.sin(b.heading) * 0.8 * dt; b.pos.z += Math.cos(b.heading) * 0.8 * dt; b.pos.y = ground(b.pos.x, b.pos.z);
        m.body.position.y = Math.abs(Math.sin(G.clockT * 14)) * 0.035;
        if (b.t <= 0) { b.st = 'idle'; b.t = R(0.8, 2.5); m.body.position.y = 0; }
      } else {
        b.peck = Math.max(0, b.peck - dt); m.head.rotation.x = b.peck > 0 ? 0.9 : 0;
        if (Math.random() < dt * 0.8) b.peck = 0.18;
        if (b.t <= 0) {
          const [cx, cz, r] = b.spot, far = Math.hypot(b.pos.x - cx, b.pos.z - cz) > r;
          b.heading = far ? Math.atan2(cx - b.pos.x, cz - b.pos.z) : b.heading + R(-1.6, 1.6); b.st = 'walk'; b.t = R(0.3, 1.2);
        }
      }
    }
    m.root.position.copy(b.pos); m.root.rotation.y = b.heading;
  }
  // a little flock over the trees now and then
  if ((flyover.t -= dt) <= 0 && !flyover.on) {
    const P = G.petike.pos, a = R(0, 6.28), y = P.y + R(7, 10);
    flyover.on = true; flyover.u = 0;
    flyover.from = new THREE.Vector3(P.x - Math.cos(a) * 40, y, P.z - Math.sin(a) * 40); flyover.to = new THREE.Vector3(P.x + Math.cos(a) * 40, y, P.z + Math.sin(a) * 40);
    flyover.h = Math.atan2(flyover.to.x - flyover.from.x, flyover.to.z - flyover.from.z);
    for (const f of flyover.list) f.m.root.visible = true;
    soundAt(P.x, P.z, () => { sBird(0.2); sBird(0.9); }, 0.5);
  }
  if (flyover.on) {
    flyover.u += dt / 8; const p = new THREE.Vector3().lerpVectors(flyover.from, flyover.to, flyover.u);
    for (const f of flyover.list) {
      f.m.root.position.set(p.x + f.off.x + Math.sin(G.clockT * 1.3 + f.ph) * 0.6, p.y + f.off.y + Math.sin(G.clockT * 2 + f.ph) * 0.3, p.z + f.off.z); f.m.root.rotation.y = flyover.h;
      const fl = Math.sin(G.clockT * 40 + f.ph); f.m.wings[0].rotation.z = -0.3 + fl; f.m.wings[1].rotation.z = 0.3 - fl;
    }
    if (flyover.u >= 1) { flyover.on = false; flyover.t = R(18, 35); for (const f of flyover.list) f.m.root.visible = false; }
  }
}
// a loud noise (echo3.js: a shout from the lookout): every bird on the ground within r flies up – how many
export function scareBirds(x, z, r) { let n = 0; for (const b of birds) if (b.st !== 'fly' && Math.hypot(b.pos.x - x, b.pos.z - z) < r) { flyAway(b); n++; } return n; }
function flyAway(b) {
  const [cx, cz, r] = b.spot, a = R(0, 6.28), d = R(0.3, 1) * r, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
  b.st = 'fly'; b.u = 0; b.from.copy(b.pos); b.to.set(x, ground(x, z), z); b.dur = Math.max(0.8, Math.hypot(x - b.pos.x, z - b.pos.z) / 5);
  b.heading = Math.atan2(x - b.pos.x, z - b.pos.z);
  soundAt(b.pos.x, b.pos.z, () => { sfx.flock(); }, 0.25);
}
// frogs: sit and croak; hop a little; someone close: into the water (swim, then climb back out)
function frogsTick(dt) {
  const P = G.petike.pos;
  for (const f of frogs) {
    if (f.held) continue;   // (in Petyus's hand, or in the outhouse: frogwc.js)
    f.t -= dt;
    if (f.st === 'hop') {
      f.u = Math.min(1, f.u + dt / 0.35); const u = f.u;
      f.x = f.from[0] + (f.to[0] - f.from[0]) * u; f.z = f.from[2] + (f.to[2] - f.from[2]) * u; f.y = f.from[1] + (f.to[1] - f.from[1]) * u + Math.sin(u * Math.PI) * 0.25;
      f.m.scale.set(1.3, 1.3 * (1 + Math.sin(u * Math.PI) * 0.25), 1.3);
      if (u >= 1) {
        f.st = f.next; f.t = f.st === 'swim' ? R(4, 8) : R(2, 6); f.m.scale.setScalar(1.3); if (f.st === 'swim') soundAt(f.x, f.z, () => sfx.plop(), 0.9);
        if (f.travel) {   // (on its way home: hop after hop)
          const dx = f.home[0] - f.x, dz = f.home[1] - f.z, d = Math.hypot(dx, dz);
          if (d > 0.75) { const k = Math.min(1, 0.7 / d); hop(f, f.x + dx * k, f.z + dz * k, 'sit'); } else f.travel = false;
        }
      }
    } else if (f.st === 'swim') {   // only the eyes over the water, drifting a little
      f.y = waterAt(HIKE.T, f.x, f.z) - 0.06 + Math.sin(G.clockT * 3 + f.home[0]) * 0.01;
      if (f.t <= 0 && nearest(f.home[0], f.home[1]) > 3) hop(f, f.home[0], f.home[1], 'sit');
    } else {
      // someone close: into the water – Petyus can creep up slowly (running, he scares it from further)
      const dP = Math.hypot(f.x - P.x, f.z - P.z), others = nearestOther(f.x, f.z), run = keys.ShiftLeft || keys.ShiftRight || touch.run;
      if (others < 1.8 || dP < (run ? 2.6 : 0.95)) { hop(f, f.water[0], f.water[1], 'swim'); continue; }
      if ((f.croakT -= dt) <= 0) { f.croakT = R(4, 14); if (Math.hypot(f.x - P.x, f.z - P.z) < 16) soundAt(f.x, f.z, () => sfx.frogCroak(), 0.7); f.m.scale.set(1.4, 1.2, 1.4); setTimeout(() => f.m.scale.setScalar(1.3), 300); }
      if (f.t <= 0) { f.t = R(3, 9); const a = f.heading + R(-1.2, 1.2), x = f.home[0] + Math.sin(a) * 0.3, z = f.home[1] + Math.cos(a) * 0.3; if (streamDist(x, z) > 1.15) hop(f, x, z, 'sit'); }
    }
    f.m.position.set(f.x, f.y, f.z); f.m.rotation.y = f.heading;
  }
}
function hop(f, x, z, next) {
  const y = next === 'swim' ? waterAt(HIKE.T, x, z) - 0.06 : ground(x, z);
  f.st = 'hop'; f.next = next; f.u = 0; f.from = [f.x, f.y, f.z]; f.to = [x, y, z]; f.heading = Math.atan2(x - f.x, z - f.z);
}
// squirrels: about on the ground (in quick bounds), sit up, flick the tail; someone close: up the nearest tree, chatter, come down later
function squirrelsTick(dt) {
  for (const s of squirrels) {
    if (s.ext) continue;   // (in a prank: dadscenes.js moves it)
    const m = s.m; s.t -= dt;
    m.tail.rotation.x = Math.sin(G.clockT * (s.st === 'idle' ? 9 : 4) + s.home[0]) * (s.st === 'idle' ? 0.25 : 0.1);
    if (s.st === 'up') {   // on the trunk, head down, watching
      m.body.rotation.x = 0;
      if ((s.chatT -= dt) <= 0) { s.chatT = R(3, 7); if (Math.hypot(s.x - G.petike.pos.x, s.z - G.petike.pos.z) < 15) soundAt(s.x, s.z, () => sfx.squirrel(), 0.8); }
      if (s.t <= 0 && nearest(s.x, s.z) > 5) { s.st = 'down'; }
    } else if (s.st === 'climb' || s.st === 'down') {
      const top = s.climbY, dir = s.st === 'climb' ? 1 : -1;
      s.y += dir * 2.6 * dt; m.root.rotation.x = -Math.PI / 2 * dir;   // (pitched along the trunk)
      if (dir > 0 && s.y >= top) { s.y = top; s.st = 'up'; s.t = R(6, 12); s.chatT = 0.3; m.root.rotation.x = Math.PI / 2; }
      const g = ground(s.x, s.z); if (dir < 0 && s.y <= g) { s.y = g; s.st = 'idle'; s.t = R(1, 3); m.root.rotation.x = 0; s.tree = null; }
    } else {
      // someone close: to the nearest tree and up
      if (nearest(s.x, s.z) < 3) {
        let best = null, bd = 12; for (const t of trees) { const d = Math.hypot(t.x - s.x, t.z - s.z); if (d < bd) { best = t; bd = d; } }
        if (best) { s.tree = best; s.st = 'run'; const dd = Math.max(0.01, bd); s.goal = [best.x + (s.x - best.x) / dd * 0.24, best.z + (s.z - best.z) / dd * 0.24]; s.sp = 5; soundAt(s.x, s.z, () => sfx.scamper(), 0.7); }
      }
      if (s.st === 'idle') {
        m.body.rotation.x = s.t % 3 < 1 ? -0.7 : 0;   // sitting up now and then (nibbling)
        if (s.t <= 0) {
          const far = Math.hypot(s.x - s.home[0], s.z - s.home[1]) > 8, a = far ? Math.atan2(s.home[0] - s.x, s.home[1] - s.z) : s.heading + R(-1.8, 1.8), d = R(1, 3);
          s.goal = [s.x + Math.sin(a) * d, s.z + Math.cos(a) * d]; s.st = 'run'; s.sp = 2.2;
        }
      }
      if (s.st === 'run') {
        m.body.rotation.x = 0;
        const dx = s.goal[0] - s.x, dz = s.goal[1] - s.z, d = Math.hypot(dx, dz);
        s.heading = Math.atan2(dx, dz);
        if (d < 0.08) {
          if (s.tree) { s.st = 'climb'; s.climbY = s.tree.y + Math.min(3.5, s.tree.h * 0.45); s.heading = Math.atan2(s.tree.x - s.x, s.tree.z - s.z); }
          else { s.st = 'idle'; s.t = R(1.5, 4); }
        } else { const st = Math.min(d, s.sp * dt); s.x += dx / d * st; s.z += dz / d * st; s.y = ground(s.x, s.z) + Math.abs(Math.sin(G.clockT * 16)) * 0.05; }
      }
    }
    m.root.position.set(s.x, s.y, s.z); m.root.rotation.y = s.heading;
  }
}

// ---------------------------------------------------------------- catching a frog (the outhouse prank: frogwc.js)
// a frog sitting on the bank within reach of (x, z) – null if none
export function frogNear(x, z, r = 1.4) { let best = null, bd = r; for (const f of frogs) { if (f.held || f.st !== 'sit') continue; const d = Math.hypot(f.x - x, f.z - z); if (d < bd) { bd = d; best = f; } } return best; }
export function takeFrog(f) { f.held = true; f.m.visible = false; soundAt(f.x, f.z, () => sfx.frogCroak(), 0.5); }
// let it go at (x, z): it hops back to its bank (and lives on as before)
export function freeFrog(f, x, z) { f.held = false; f.m.visible = true; f.x = x; f.z = z; f.y = ground(x, z); f.travel = true; const dx = f.home[0] - x, dz = f.home[1] - z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, 0.7 / d); hop(f, x + dx * k, z + dz * k, 'sit'); }
export { makeFrog, smallBird };

// ---------------------------------------------------------------- a squirrel for the backpack prank (dadscenes.js)
// one on the ground within r of (x, z) – it is then moved from outside (ext) until it is let go
export function squirrelNear(x, z, r = 30) { let best = null, bd = r; for (const s of squirrels) { if (s.ext || s.st === 'up' || s.st === 'climb' || s.st === 'down') continue; const d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; best = s; } } return best; }
export function takeSquirrel(s) { s.ext = true; s.m.root.rotation.x = 0; s.m.body.rotation.x = 0; return s; }
// let it go at (x, z): straight up the nearest tree (scared)
export function freeSquirrel(s, x, z) {
  s.ext = false; s.x = x; s.z = z; s.y = ground(x, z); s.m.root.visible = true; s.m.root.rotation.x = 0;
  let best = null, bd = 30; for (const t of trees) { const d = Math.hypot(t.x - x, t.z - z); if (d < bd) { bd = d; best = t; } }
  if (best) { const dd = Math.max(0.01, bd); s.tree = best; s.st = 'run'; s.sp = 5; s.goal = [best.x + (x - best.x) / dd * 0.24, best.z + (z - best.z) / dd * 0.24]; } else { s.st = 'idle'; s.t = 2; }
}
export const squirrelPos = (s, x, y, z, h) => { s.x = x; s.y = y; s.z = z; s.heading = h; s.m.root.position.set(x, y, z); s.m.root.rotation.y = h; };
