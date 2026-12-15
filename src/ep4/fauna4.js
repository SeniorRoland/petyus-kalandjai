// Petyus kalandjai – 4. rész: a Duna-part madarai. Sirályok köröznek a folyó fölött, leszállnak a vízre és a stégek cölöpjeire,
// rikoltoznak; gólyák lépkednek a szántón és csipegetnek, ha Petyus (vagy a biciklije) közel ér, nagy szárnyakkal felszállnak,
// vitorláznak egy kört, és máshol leszállnak; a faluszélen gólyafészek egy villanyoszlop tetején, kelepelő gólyapárral; vadkacsák
// a nádas szélén (úsznak, néha bukóznak – a farkuk az égnek áll); varjak a szántón ugrálnak.
import * as THREE from 'three';
import { G } from '../state.js';
import { camTarget, scene } from '../scene.js';
import { partMesh } from '../world.js';
import { clamp, damp, dampAngle } from '../util.js';
import { sFlap, soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import * as L from './layout.js';
import { BIKE } from './world4.js';
import { heightAt } from '../ep3/terrain.js';

const R = (a, b) => a + Math.random() * (b - a);
const BIRDS = [];
export const FAUNA = { birds: BIRDS };

// ---------------------------------------------------------------- the models (nose: +z; wings: children that flap about z)
function wing(side, len, w, col, tip) {   // a wing pivoting at the body's side; side +1 left (+x), −1 right
  const g = new THREE.Group();
  g.add(partMesh((b) => {
    b.bx(side * len * 0.3, 0, 0, len * 0.6, 0.02, w, col, 0, 0.02);
    b.bx(side * len * 0.78, 0, -w * 0.08, len * 0.38, 0.018, w * 0.8, tip, 0, 0.02);
  }));
  return g;
}
function makeGull() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  body.add(partMesh((b) => {
    b.bx(0, -0.05, 0, 0.1, 0.1, 0.3, 0xf4f4f0, 0, 0.02);           // the body
    b.bx(0, 0.0, 0.15, 0.08, 0.08, 0.1, 0xf8f8f4, 0, 0.02);        // the head
    b.bx(0, 0.02, 0.22, 0.02, 0.02, 0.07, 0xe8c040, 0, 0);         // the beak (yellow, a red spot)
    b.bx(0, 0.01, 0.24, 0.021, 0.012, 0.015, 0xc8302a, 0, 0);
    for (const s of [-1, 1]) b.bx(s * 0.041, 0.04, 0.18, 0.004, 0.015, 0.015, 0x111111, 0, 0);   // the eyes
    b.bx(0, -0.02, -0.2, 0.08, 0.03, 0.12, 0xd9dde0, 0, 0.02);    // the tail
    b.bx(0, 0.0, -0.08, 0.11, 0.03, 0.18, 0xaeb6bd, 0, 0.02);     // the grey back
  }));
  const legs = partMesh((b) => { for (const s of [-1, 1]) b.bx(s * 0.03, -0.14, 0.02, 0.012, 0.1, 0.012, 0xd9a080, 0, 0); });
  body.add(legs);
  const wl = wing(1, 0.5, 0.17, 0xaeb6bd, 0x1c1c1c), wr = wing(-1, 0.5, 0.17, 0xaeb6bd, 0x1c1c1c);
  wl.position.set(0.05, 0.02, -0.02); wr.position.set(-0.05, 0.02, -0.02); body.add(wl, wr);
  return { root, body, wings: [wl, wr], legs };
}
function makeStork() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  body.position.y = 0.62;   // (on its long legs)
  body.add(partMesh((b) => {
    b.bx(0, -0.1, 0, 0.2, 0.2, 0.5, 0xf6f5f0, 0, 0.02);            // the body
    b.bx(0, -0.06, -0.28, 0.16, 0.12, 0.14, 0x1a1a1a, 0, 0.02);    // the black wing ends folded over the tail
    for (const s of [-1, 1]) b.bx(s * 0.1, -0.08, -0.08, 0.02, 0.14, 0.34, 0x1e1e1e, 0, 0.02);   // the black flight feathers at its sides
  }));
  // the neck and the head: a group that bends down to peck
  const neck = new THREE.Group(); neck.position.set(0, 0.04, 0.2); body.add(neck);
  neck.add(partMesh((b) => {
    b.bx(0, 0, 0, 0.07, 0.3, 0.07, 0xf8f7f2, 0, 0.02);
    b.bx(0, 0.28, 0.03, 0.1, 0.1, 0.13, 0xf8f7f2, 0, 0.02);        // the head
    for (const s of [-1, 1]) b.bx(s * 0.051, 0.32, 0.07, 0.004, 0.02, 0.02, 0x111111, 0, 0);
    b.bx(0, 0.3, 0.2, 0.035, 0.035, 0.26, 0xd2382c, 0, 0);         // the long red beak
  }));
  const legs = []; for (const s of [-1, 1]) {
    const l = new THREE.Group(); l.position.set(s * 0.05, 0.62, 0); root.add(l);
    l.add(partMesh((b) => { b.bx(0, -0.62, 0, 0.025, 0.62, 0.025, 0xd2382c, 0, 0); b.bx(0, -0.62, 0.04, 0.05, 0.015, 0.1, 0xc0302a, 0, 0); }));
    legs.push(l);
  }
  const wl = wing(1, 0.95, 0.32, 0xf4f3ee, 0x141414), wr = wing(-1, 0.95, 0.32, 0xf4f3ee, 0x141414);
  wl.position.set(0.1, 0.02, 0); wr.position.set(-0.1, 0.02, 0); wl.visible = wr.visible = false; body.add(wl, wr);
  root.scale.setScalar(1.25);   // (a white stork: ~1.1 m tall, 2 m wingspan)
  return { root, body, neck, legs, wings: [wl, wr] };
}
function makeDuck(male) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  body.add(partMesh((b) => {
    const c = male ? 0x8c8a86 : 0x8a6a48;
    b.bx(0, -0.05, 0, 0.16, 0.12, 0.32, c, 0, 0.05);
    b.bx(0, 0.01, -0.06, 0.15, 0.04, 0.2, male ? 0x5a4a3c : 0x6f543a, 0, 0.05);      // the back, the wings
    b.bx(0, 0.02, -0.17, 0.08, 0.05, 0.06, male ? 0x1a1a1a : 0x6f543a, 0, 0);          // the tail
    b.bx(0, 0.04, 0.12, 0.06, 0.08, 0.06, male ? 0xf2f2f2 : c, 0, 0);                 // the neck (his white ring)
    b.bx(0, 0.08, 0.14, 0.08, 0.08, 0.1, male ? 0x1d6b3a : 0x7a5a3a, 0, 0.03);        // the head (his: bottle green)
    b.bx(0, 0.1, 0.22, 0.04, 0.025, 0.07, male ? 0xd8c040 : 0xc88a3a, 0, 0);          // the bill
    for (const s of [-1, 1]) { b.bx(s * 0.041, 0.12, 0.17, 0.004, 0.015, 0.015, 0x111111, 0, 0); b.bx(s * 0.076, -0.01, -0.05, 0.004, 0.03, 0.06, 0x2a4fa0, 0, 0); }   // the eyes, the blue wing patch
  }));
  return { root, body };
}
function makeCrow() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.position.y = 0.09;
  body.add(partMesh((b) => {
    b.bx(0, -0.04, 0, 0.09, 0.09, 0.2, 0x1e1f24, 0, 0.04); b.bx(0, 0.0, 0.11, 0.07, 0.07, 0.07, 0x23242a, 0, 0.03);
    b.bx(0, 0.02, 0.17, 0.025, 0.025, 0.06, 0x111111, 0, 0); b.bx(0, -0.02, -0.15, 0.06, 0.02, 0.1, 0x16171b, 0, 0);
  }));
  body.add(partMesh((b) => { for (const s of [-1, 1]) b.bx(s * 0.025, -0.09, 0, 0.01, 0.06, 0.01, 0x2a2a2a, 0, 0); }));
  const wl = wing(1, 0.28, 0.12, 0x1e1f24, 0x15161a), wr = wing(-1, 0.28, 0.12, 0x1e1f24, 0x15161a);
  wl.position.set(0.04, 0.02, 0); wr.position.set(-0.04, 0.02, 0); wl.visible = wr.visible = false; body.add(wl, wr);
  return { root, body, wings: [wl, wr] };
}

// ---------------------------------------------------------------- where they are
const WATER_Y = () => L.RIVER.level;
const riverZ = () => R(L.RIVER.bankZ - 9, L.RIVER.bankZ - 2.5);
const fieldSpot = () => { for (let i = 0; i < 30; i++) { const x = R(-70, 55), z = R(8, 34); if (Math.abs(x + 16) > 2 && Math.hypot(x - L.PUMP.x, z - L.PUMP.z) > 16 && !(x > -2 && x < 53 && z > 8 && z < 32)) return [x, z]; } return [-40, 20]; };   // (not in the corn: farm4.js)
const piersTop = () => L.PIERS.map(([a, b, c, d]) => [[a, c + 0.2], [b, c + 0.2], [a, (c + d) / 2], [b, (c + d) / 2]]).flat();
const near = (x, z, r) => { for (const a of [G.petike, G.petya, G.angi]) if (a && Math.hypot(a.pos.x - x, a.pos.z - z) < r) return a; return null; };

export function buildFauna4() {
  for (const b of BIRDS) scene.remove(b.m.root);
  BIRDS.length = 0;
  // gulls: most of them in the air over the river, some on the water, some on the piers' posts
  const posts = piersTop();
  for (let i = 0; i < 14; i++) {
    const m = makeGull(); scene.add(m.root);
    const g = { kind: 'gull', m, x: R(-90, 90), z: riverZ(), y: 0, h: R(0, 6.28), st: 'fly', t: R(3, 20), cx: 0, cz: 0, r: R(6, 14), ph: R(0, 6.28), alt: R(4, 9), vy: 0, cryT: R(2, 12) };
    if (i < 5) { g.st = 'swim'; g.y = WATER_Y(); }
    else if (i < 8) { const p = posts[i % posts.length]; g.st = 'perch'; g.x = p[0]; g.z = p[1]; g.y = 0.7; g.perch = p; }
    else { g.cx = g.x; g.cz = g.z; g.y = g.alt; }
    BIRDS.push(g);
  }
  // storks: walking the field (and one pair in the nest on a pole by the village: world4.js builds the pole – STORK_NEST)
  for (let i = 0; i < 6; i++) {
    const m = makeStork(); scene.add(m.root);
    const [x, z] = fieldSpot();
    BIRDS.push({ kind: 'stork', m, x, z, y: 0, h: R(0, 6.28), st: 'walk', t: R(2, 6), tx: x, tz: z, ph: R(0, 6), peck: 0, alt: 0, clatT: R(10, 40) });
  }
  // …and on the river's edge: wading in the shallows, fishing for frogs and little fish
  for (let i = 0; i < 4; i++) {
    const m = makeStork(); scene.add(m.root);
    const [x, z] = shoreSpot();
    BIRDS.push({ kind: 'stork', shore: true, m, x, z, y: 0, h: R(0, 6.28), st: 'walk', t: R(2, 6), tx: x, tz: z, ph: R(0, 6), peck: 0, alt: 0, clatT: R(10, 40) });
  }
  const N = L.STORK_NEST;
  for (let i = 0; i < 2; i++) {
    const m = makeStork(); scene.add(m.root);
    BIRDS.push({ kind: 'stork', m, x: N.x + (i ? 0.25 : -0.25), z: N.z + (i ? -0.15 : 0.15), y: heightAt(BIKE.T, N.x, N.z) + N.h + 0.08, h: i ? 2.2 : -0.9, st: 'nest', t: R(4, 15), ph: 0, peck: 0, clatT: R(4, 20) });
  }
  // mallards by the reeds, in pairs
  for (let i = 0; i < 10; i++) {
    const m = makeDuck(i % 2 === 0); scene.add(m.root);
    const x = i % 2 ? BIRDS.at(-1).x + R(0.4, 0.9) : R(-85, 85), z = L.RIVER.bankZ - R(2.2, 4.5);
    BIRDS.push({ kind: 'duck', m, x, z, y: WATER_Y(), h: R(0, 6.28), st: 'swim', t: R(2, 8), tx: x, tz: z, dive: 0, qT: R(5, 30) });
  }
  // crows: on the field, hopping
  for (let i = 0; i < 7; i++) {
    const m = makeCrow(); scene.add(m.root); const [x, z] = fieldSpot();
    BIRDS.push({ kind: 'crow', m, x, z, y: 0, h: R(0, 6.28), st: 'hop', t: R(0.5, 3), hop: 0, tx: x, tz: z, alt: 0, cawT: R(8, 40) });
  }
}

// ---------------------------------------------------------------- every frame
const flapWings = (m, a) => { if (!m.wings) return; m.wings[0].rotation.z = a; m.wings[1].rotation.z = -a; };
function gullTick(g, dt) {
  const m = g.m;
  g.t -= dt;
  if (g.st === 'fly') {
    // circling over the river (the centre drifts along it), gliding, a few flaps now and then
    g.ph += dt * (6 / g.r); g.cx += Math.sin(g.ph * 0.13) * dt * 1.2; g.cx = clamp(g.cx, -95, 95); g.cz = clamp(g.cz, L.RIVER.bankZ - 11, L.RIVER.bankZ - 2);
    const nx = g.cx + Math.cos(g.ph) * g.r, nz = g.cz + Math.sin(g.ph) * g.r * 0.6;
    g.h = Math.atan2(nx - g.x, nz - g.z); g.x = nx; g.z = nz; g.y = damp(g.y, g.alt + Math.sin(g.ph * 2) * 0.6, 1, dt);
    const flap = Math.sin(G.clockT * 9 + g.r) > 0.3 || g.y < g.alt - 1;
    flapWings(m, flap ? Math.sin(G.clockT * 14 + g.r) * 0.6 : 0.08);
    m.body.rotation.z = -Math.cos(g.ph) * 0.25; m.legs.visible = false;
    if (g.t < 0) {   // down: onto the water or a post
      const posts = piersTop(), free = posts.filter((p) => !BIRDS.some((o) => o.perch === p));
      if (free.length && Math.random() < 0.4) { const p = free[Math.floor(Math.random() * free.length)]; g.perch = p; g.st = 'land'; g.tx = p[0]; g.tz = p[1]; g.ty = 0.7; }
      else { g.st = 'land'; g.tx = g.x + R(-6, 6); g.tz = riverZ(); g.ty = WATER_Y(); g.perch = null; }
    }
  } else if (g.st === 'land') {
    const dx = g.tx - g.x, dz = g.tz - g.z, d = Math.hypot(dx, dz), sp = 5;
    if (d > 0.1) { g.h = Math.atan2(dx, dz); const k = Math.min(1, sp * dt / d); g.x += dx * k; g.z += dz * k; }
    g.y = damp(g.y, d < 3 ? g.ty : g.ty + d * 0.4, 3, dt); flapWings(m, Math.sin(G.clockT * 16) * 0.7); m.body.rotation.z = 0;
    if (d < 0.15 && Math.abs(g.y - g.ty) < 0.08) { g.st = g.perch ? 'perch' : 'swim'; g.t = R(8, 30); flapWings(m, 0); if (!g.perch) soundAt(g.x, g.z, () => sfx.plop(), 0.4); }
  } else {   // on the water (bobbing, drifting a little) or on a post – folded wings; up again after a while, or when someone comes near
    m.legs.visible = g.st === 'perch'; flapWings(m, 0); m.body.rotation.z = 0;
    if (g.st === 'swim') { g.y = WATER_Y() + Math.sin(G.clockT * 1.5 + g.x) * 0.02; g.x += Math.sin(G.clockT * 0.2 + g.z) * dt * 0.15; }
    else g.h += Math.sin(G.clockT * 0.5 + g.x) * dt * 0.3;
    if (g.t < 0 || near(g.x, g.z, g.st === 'perch' ? 2.5 : 4)) takeOff(g);
  }
  if ((g.cryT -= dt) < 0) { g.cryT = R(4, 16); if (Math.hypot(g.x - camTarget.x, g.z - camTarget.z) < 40) soundAt(g.x, g.z, () => sfx.gullCry(), g.st === 'fly' ? 0.7 : 0.5); }
  m.root.position.set(g.x, g.y, g.z); m.root.rotation.y = g.h;
}
function takeOff(g) {
  g.st = 'fly'; g.perch = null; g.t = R(15, 45); g.alt = R(4, 9); g.r = R(6, 14); g.ph = R(0, 6.28);
  g.cx = g.x - Math.cos(g.ph) * g.r; g.cz = clamp(g.z - Math.sin(g.ph) * g.r * 0.6, L.RIVER.bankZ - 11, L.RIVER.bankZ - 2);
  soundAt(g.x, g.z, () => { sfx.gullCry(); }, 0.6);
}
// the river's edge: from the shallows (legs in the water) up onto the bank's mud – not on the piers
const shoreZ = () => L.RIVER.bankZ + R(-1.4, 1.6);
function shoreSpot() {
  for (;;) { const x = R(-92, 62); if (L.PIERS.some(([a, b]) => x > a - 3 && x < b + 3) || Math.abs(x - L.BANK_ANGLER[0]) < 5) continue; return [x, shoreZ()]; }
}
function storkTick(s, dt) {
  const m = s.m; s.t -= dt;
  const ground = (x, z) => heightAt(BIKE.T, x, z);
  if (s.st === 'walk') {
    // slow, long strides; stop and peck at the ground; a new spot nearby
    const dx = s.tx - s.x, dz = s.tz - s.z, d = Math.hypot(dx, dz), moving = d > 0.1 && s.peck <= 0;
    if (moving) { s.h = dampAngle(s.h, Math.atan2(dx, dz), 3, dt); const k = Math.min(1, 0.45 * dt / d); s.x += dx * k; s.z += dz * k; s.ph += dt * 5; }
    for (let i = 0; i < 2; i++) m.legs[i].rotation.x = moving ? Math.sin(s.ph + i * Math.PI) * 0.45 : 0;
    m.body.position.y = 0.62 + (moving ? Math.abs(Math.sin(s.ph)) * 0.02 : 0);
    s.peck -= dt; m.neck.rotation.x = s.peck > 0 ? clamp(Math.sin((1.2 - s.peck) * 4) * 1.9, 0, 1.6) : damp(m.neck.rotation.x, 0, 6, dt);
    if (s.t < 0) { if (Math.random() < 0.6) s.peck = 1.2; else if (s.shore) { s.tx = clamp(s.x + R(-5, 5), -92, 62); s.tz = shoreZ(); } else { [s.tx, s.tz] = fieldSpot(); if (Math.hypot(s.tx - s.x, s.tz - s.z) > 8) { s.tx = s.x + (s.tx - s.x) * 0.25; s.tz = s.z + (s.tz - s.z) * 0.25; } } s.t = R(2, 6); }   // (a short walk, towards somewhere open – not into the corn)
    s.y = ground(s.x, s.z);
    const who = near(s.x, s.z, G.petike.onBike ? 9 : 6);
    if (who) { s.st = 'up'; s.t = 0; s.alt = R(7, 12); const [x, z] = s.shore ? shoreSpot() : fieldSpot(); s.tx = x; s.tz = z; soundAt(s.x, s.z, () => sFlap(), 0.8); }
    m.wings[0].visible = m.wings[1].visible = false;
  } else if (s.st === 'up' || s.st === 'glide') {
    // up: a run-up, big slow flaps; then a wide glide to the new spot, legs trailing, the neck stretched; down again
    m.wings[0].visible = m.wings[1].visible = true; m.neck.rotation.x = 0.9;   // (the neck reaching forwards)
    for (let i = 0; i < 2; i++) m.legs[i].rotation.x = 1.3;
    const dx = s.tx - s.x, dz = s.tz - s.z, d = Math.hypot(dx, dz);
    s.h = dampAngle(s.h, Math.atan2(dx, dz), 1.2, dt);
    const sp = s.st === 'up' ? 3.5 : 6; s.x += Math.sin(s.h) * sp * dt; s.z += Math.cos(s.h) * sp * dt;
    const gy = ground(s.x, s.z), want = d < 10 ? gy + d * 0.5 : gy + s.alt;
    s.y = damp(s.y, want, s.st === 'up' ? 0.8 : 1.2, dt);
    flapWings(m, s.st === 'up' || d < 4 ? Math.sin(G.clockT * 5) * 0.55 : 0.05 + Math.sin(G.clockT * 0.8) * 0.04);
    m.body.rotation.x = -0.1;
    if (s.st === 'up' && s.y > gy + s.alt * 0.7) s.st = 'glide';
    if (d < 0.4) { s.st = 'walk'; s.x = s.tx; s.z = s.tz; s.y = gy; s.t = R(2, 5); m.body.rotation.x = 0; flapWings(m, 0); }
  } else if (s.st === 'nest') {   // on the nest: now and then the head thrown back, clattering
    s.t -= 0; m.body.position.y = 0.62; for (let i = 0; i < 2; i++) m.legs[i].rotation.x = 0;
    if (s.clat > 0) { s.clat -= dt; m.neck.rotation.x = -1.2 + Math.sin(G.clockT * 30) * 0.08; }
    else m.neck.rotation.x = damp(m.neck.rotation.x, Math.sin(G.clockT * 0.3 + s.x) * 0.2, 3, dt);
    if ((s.clatT -= dt) < 0) { s.clatT = R(12, 35); s.clat = 1.6; if (Math.hypot(s.x - camTarget.x, s.z - camTarget.z) < 45) soundAt(s.x, s.z, () => sfx.storkClatter(), 0.9); }
  }
  m.root.position.set(s.x, s.y, s.z); m.root.rotation.y = s.h;
}
function duckTick(d, dt) {
  if (d.land) return;   // (out on the bank after the crumbs: ducks4.js moves it)
  const m = d.m; d.t -= dt;
  const dx = d.tx - d.x, dz = d.tz - d.z, dist = Math.hypot(dx, dz);
  if (dist > 0.05) { d.h = dampAngle(d.h, Math.atan2(dx, dz), 2, dt); const k = Math.min(1, 0.35 * dt / dist); d.x += dx * k; d.z += dz * k; }
  if (d.t < 0) { d.t = R(3, 8); if (Math.random() < 0.3) d.dive = 1.6; else { d.tx = clamp(d.x + R(-3, 3), -95, 95); d.tz = clamp(d.z + R(-1.5, 1.5), L.RIVER.bankZ - 6, L.RIVER.bankZ - 1.8); } }
  const who = near(d.x, d.z, 3.2); if (who) { const a = Math.atan2(d.x - who.pos.x, d.z - who.pos.z); d.tx = d.x + Math.sin(a) * 3; d.tz = clamp(d.z + Math.cos(a) * 3, L.RIVER.bankZ - 7, L.RIVER.bankZ - 1.8); }   // (paddling off)
  d.dive -= dt; m.body.rotation.x = d.dive > 0 ? Math.min(1.3, Math.sin((1.6 - d.dive) / 1.6 * Math.PI) * 2) : 0;   // (bottoms up)
  if ((d.qT -= dt) < 0) { d.qT = R(10, 40); if (Math.hypot(d.x - camTarget.x, d.z - camTarget.z) < 30) soundAt(d.x, d.z, () => sfx.quack(), 0.6); }
  m.root.position.set(d.x, WATER_Y() + Math.sin(G.clockT * 1.7 + d.x) * 0.015, d.z); m.root.rotation.y = d.h;
}
function crowTick(c, dt) {
  const m = c.m; c.t -= dt;
  if (c.st === 'hop') {
    if (c.hop > 0) { c.hop -= dt; const k = 1 - c.hop / 0.3; c.x += Math.sin(c.h) * dt * 1.4; c.z += Math.cos(c.h) * dt * 1.4; m.body.position.y = 0.09 + Math.sin(k * Math.PI) * 0.1; }
    else m.body.position.y = 0.09;
    if (c.t < 0) { c.t = R(0.4, 2.5); c.h += R(-1.2, 1.2); if (Math.random() < 0.6) c.hop = 0.3; else m.body.rotation.x = 0.5; }
    else if (c.t < 0.2) m.body.rotation.x = 0;
    c.y = heightAt(BIKE.T, c.x, c.z);
    if (near(c.x, c.z, 4)) { c.st = 'fly'; const [x, z] = fieldSpot(); c.tx = x; c.tz = z; m.wings[0].visible = m.wings[1].visible = true; m.body.rotation.x = 0; soundAt(c.x, c.z, () => sfx.caw(), 0.6); }
  } else {
    const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz);
    c.h = dampAngle(c.h, Math.atan2(dx, dz), 3, dt); c.x += Math.sin(c.h) * 6 * dt; c.z += Math.cos(c.h) * 6 * dt;
    const gy = heightAt(BIKE.T, c.x, c.z); c.y = damp(c.y, d < 4 ? gy : gy + 4, 2, dt);
    flapWings(m, Math.sin(G.clockT * 18) * 0.7);
    if (d < 0.3) { c.st = 'hop'; c.t = 1; m.wings[0].visible = m.wings[1].visible = false; flapWings(m, 0); }
  }
  if ((c.cawT -= dt) < 0) { c.cawT = R(15, 50); if (Math.hypot(c.x - camTarget.x, c.z - camTarget.z) < 30) soundAt(c.x, c.z, () => sfx.caw(), 0.4); }
  m.root.position.set(c.x, c.y, c.z); m.root.rotation.y = c.h;
}
export function updateFauna4(dt) {
  for (const b of BIRDS) {
    const far = Math.hypot(b.x - camTarget.x, b.z - camTarget.z) > 70;
    b.m.root.visible = !far || b.kind === 'gull' || b.st === 'glide';
    if (far && b.kind !== 'gull' && b.st !== 'up' && b.st !== 'glide') continue;   // (far off: asleep)
    if (b.kind === 'gull') gullTick(b, dt); else if (b.kind === 'stork') storkTick(b, dt); else if (b.kind === 'duck') duckTick(b, dt); else crowTick(b, dt);
  }
}
