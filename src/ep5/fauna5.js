// Petyus kalandjai – 5. rész: a domb állatai.
// Varjak a domb lábánál és a parkoló mellett a havon: ugrálnak, a hóban csipegetnek, kárognak; ha valaki közel jön, felrebbennek,
// köröznek, és máshol szállnak le – néhány a kopasz fák ágain ül. Mezei nyulak a fenyves szélén: ülnek, fülelnek, apránként
// odébb ugrálnak; ha valaki közel jön, cikázva a fák közé menekülnek, később visszajönnek. Mókusok a fenyők alatt: szaladgálnak,
// felülnek, farkukat rázzák; ha valaki közel jön, felszaladnak a legközelebbi fenyő törzsén, onnan cserregnek, aztán lejönnek.
// (Saját, kis modellek – a 3–4. rész faunájának mintájára, de azok pályáját nem töltik be.)
import * as THREE from 'three';
import { camTarget, scene } from '../scene.js';
import { G } from '../state.js';
import { partMesh } from '../world.js';
import { soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { Q } from '../quality.js';
import { clamp, damp, dampAngle } from '../util.js';
import * as L from './layout.js';
import { snowTop } from './terrain5.js';
import { HILL } from './world5.js';
import { inPond, runAt } from './terrain5.js';
import { LIFE5 } from './life5.js';

const R = (a, b) => a + Math.random() * (b - a);
const ground = (x, z) => snowTop(HILL.T, x, z);   // (on top of the fresh snow)
// who scares them: Petyus, mum and dad, the children (walking), the grown-ups
const watchers = () => [G.petike, G.petya, G.angi, ...LIFE5.kids.map((k) => k.a), ...LIFE5.adults.map((p) => p.a)].filter(Boolean);
const nearest = (x, z) => { let d = 1e9, who = null; for (const a of watchers()) { const e = Math.hypot(a.pos.x - x, a.pos.z - z); if (e < d) { d = e; who = a; } } return [d, who]; };
const free = (x, z) => x > L.BOUNDS.x0 + 2 && x < L.BOUNDS.x1 - 2 && z > L.BOUNDS.z0 + 2 && z < L.BOUNDS.z1 - 2 && !runAt(L, x, z) && !inPond(L, x, z) && !(x > L.REST.x0 && x < L.REST.x1 && z > L.REST.z0 && z < L.REST.z1);

// ---------------------------------------------------------------- the models (nose: +z)
function wing(side, len, w, col, tip) {
  const g = new THREE.Group();
  g.add(partMesh((b) => { b.bx(side * len * 0.3, 0, 0, len * 0.6, 0.02, w, col, 0, 0.02); b.bx(side * len * 0.78, 0, -w * 0.08, len * 0.38, 0.018, w * 0.8, tip, 0, 0.02); }));
  return g;
}
function makeCrow() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.position.y = 0.09;
  body.add(partMesh((b) => {
    b.bx(0, -0.04, 0, 0.09, 0.09, 0.2, 0x1e1f24, 0, 0.04); b.bx(0, 0.0, 0.11, 0.07, 0.07, 0.07, 0x23242a, 0, 0.03);
    b.bx(0, 0.02, 0.17, 0.025, 0.025, 0.06, 0x111111, 0, 0); b.bx(0, -0.02, -0.15, 0.06, 0.02, 0.1, 0x16171b, 0, 0);
    for (const s of [-1, 1]) b.bx(s * 0.025, -0.09, 0, 0.01, 0.06, 0.01, 0x2a2a2a, 0, 0);
  }));
  const wl = wing(1, 0.28, 0.12, 0x1e1f24, 0x15161a), wr = wing(-1, 0.28, 0.12, 0x1e1f24, 0x15161a);
  wl.position.set(0.04, 0.02, 0); wr.position.set(-0.04, 0.02, 0); wl.visible = wr.visible = false; body.add(wl, wr);
  return { root, body, wings: [wl, wr] };
}
function makeHare() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const fur = 0x8a7158, dark = 0x6a5440, light = 0xe8dcc8;
  body.add(partMesh((b) => {
    b.bx(0, 0.06, -0.02, 0.15, 0.15, 0.28, fur, 0, 0.05); b.bx(0, 0.05, 0.02, 0.11, 0.07, 0.16, light, 0, 0);   // the body, a pale belly
    b.bx(0, 0.0, -0.12, 0.16, 0.1, 0.12, fur, 0, 0.04);   // the haunches
    b.bx(0, 0.15, 0.13, 0.1, 0.1, 0.12, fur, 0, 0.04); b.bx(0, 0.15, 0.195, 0.04, 0.035, 0.02, 0x3a2a22, 0, 0);   // the head, the nose
    for (const s of [-1, 1]) b.bx(s * 0.052, 0.18, 0.15, 0.008, 0.022, 0.022, 0x1a120c, 0, 0);   // the eyes
    for (const s of [-1, 1]) { b.bx(s * 0.04, -0.03, 0.08, 0.03, 0.05, 0.04, dark, 0, 0); b.bx(s * 0.06, -0.03, -0.12, 0.04, 0.04, 0.13, dark, 0, 0); }   // the legs, long hind feet
    b.bx(0, 0.08, -0.17, 0.06, 0.06, 0.05, 0xf6f2ea, 0, 0);   // the white tail
  }));
  const ears = [];
  for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * 0.025, 0.19, 0.11); body.add(e); e.add(partMesh((b) => { b.bx(0, 0, 0, 0.03, 0.17, 0.045, fur, 0, 0.03); b.bx(0, 0.15, 0, 0.032, 0.03, 0.047, 0x1a120c, 0, 0); })); ears.push(e); }
  return { root, body, ears };
}
function makeSquirrel() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.rotation.order = 'YXZ';
  body.add(partMesh((m) => {
    m.bx(0, 0.04, 0, 0.09, 0.09, 0.17, 0xa8482a, 0, 0.05); m.bx(0, 0.04, 0.02, 0.07, 0.05, 0.1, 0xf0dcc0, 0, 0);
    m.bx(0, 0.09, 0.1, 0.08, 0.08, 0.08, 0xa8482a, 0, 0.04); m.bx(0, 0.1, 0.145, 0.03, 0.03, 0.02, 0x2a1a10, 0, 0);
    for (const sx of [-0.03, 0.03]) { m.bx(sx, 0.17, 0.09, 0.02, 0.04, 0.02, 0x96401f, 0, 0); m.bx(sx * 1.35, 0.12, 0.125, 0.012, 0.015, 0.015, 0x111111, 0, 0); }
    for (const sx of [-0.035, 0.035]) { m.bx(sx, 0, 0.06, 0.025, 0.04, 0.03, 0x8a3a1c, 0, 0); m.bx(sx, 0, -0.06, 0.03, 0.05, 0.05, 0x8a3a1c, 0, 0); }
  }));
  const tail = new THREE.Group(); tail.position.set(0, 0.06, -0.08); body.add(tail);
  tail.add(partMesh((m) => { m.bx(0, 0, -0.04, 0.07, 0.07, 0.08, 0xb8542c, 0, 0.06); m.bx(0, 0.06, -0.07, 0.09, 0.14, 0.08, 0xb8542c, 0, 0.06); m.bx(0, 0.19, -0.05, 0.08, 0.08, 0.07, 0xc86434, 0, 0.06); }));
  return { root, body, tail };
}
const flap = (m, a) => { m.wings[0].rotation.z = a; m.wings[1].rotation.z = -a; };

// ---------------------------------------------------------------- the places
// crows: the open snow at the foot, beside the car park, the lower slopes off the runs
function crowSpot() {
  for (let i = 0; i < 40; i++) {
    const x = R(-58, 56), z = R(-4, 38);
    if (free(x, z) && !(x > L.PARKING.x0 && x < L.PARKING.x1 && z > L.PARKING.z0 && z < L.PARKING.z1)) return [x, z];
  }
  return [30, 34];
}
// hares, squirrels: the woods' edge (where the pines are, not deep in them), a few between the runs
const pines = () => HILL.pines;
function edgeSpot() {
  const P = pines();
  for (let i = 0; i < 40; i++) {
    const [px, pz] = P[Math.floor(Math.random() * P.length)] || [40, 0], a = R(0, 6.28), d = R(2, 6), x = px + Math.cos(a) * d, z = pz + Math.sin(a) * d;
    if (free(x, z)) return [x, z];
  }
  return [40, 0];
}

const crows = [], hares = [], squirrels = [];
export const FAUNA5 = { crows, hares, squirrels };
let cullT = 0, shadowOff = false;

export function buildFauna5() {
  crows.length = hares.length = squirrels.length = 0; shadowOff = false; cullT = 0;
  const k = Q.level >= 1 ? 1 : 0.6;
  for (let i = 0; i < Math.round(10 * k); i++) {
    const m = makeCrow(); m.root.scale.setScalar(1.5); scene.add(m.root);
    const [x, z] = crowSpot(); crows.push({ m, x, z, y: ground(x, z), h: R(0, 6.28), st: 'hop', t: R(0.5, 2), hop: 0, tx: 0, tz: 0, cawT: R(3, 30), up: 0 });
  }
  for (let i = 0; i < Math.round(5 * k); i++) {
    const m = makeHare(); m.root.scale.setScalar(1.4); scene.add(m.root);
    const [x, z] = edgeSpot(); hares.push({ m, x, z, y: ground(x, z), h: R(0, 6.28), st: 'sit', t: R(1, 5), hopT: 0, goal: null, zig: 0, home: [x, z] });
  }
  for (let i = 0; i < Math.round(6 * k); i++) {
    const m = makeSquirrel(); m.root.scale.setScalar(1.3); scene.add(m.root);
    const [x, z] = edgeSpot(); squirrels.push({ m, home: [x, z], x, z, y: ground(x, z), heading: R(0, 6.28), st: 'idle', t: R(1, 4), tree: null, climbY: 0, sp: 0, chatT: 0 });
  }
}

// ---------------------------------------------------------------- crows
function crowTick(c, dt) {
  const m = c.m; c.t -= dt;
  if (c.st === 'hop') {
    if (c.hop > 0) { c.hop -= dt; const k = 1 - c.hop / 0.3; c.x += Math.sin(c.h) * dt * 1.4; c.z += Math.cos(c.h) * dt * 1.4; m.body.position.y = 0.09 + Math.sin(k * Math.PI) * 0.1; }
    else m.body.position.y = 0.09;
    if (c.t < 0) { c.t = R(0.4, 2.5); c.h += R(-1.2, 1.2); if (Math.random() < 0.6) c.hop = 0.3; else m.body.rotation.x = 0.55; }   // (a hop – or a peck in the snow)
    else if (c.t < 0.2) m.body.rotation.x = 0;
    c.y = ground(c.x, c.z);
    const [d] = nearest(c.x, c.z);
    if (d < 4.5) {   // up and away: a wide circle overhead, then down somewhere else
      c.st = 'fly'; c.up = R(5, 9); const [x, z] = crowSpot(); c.tx = x; c.tz = z; m.wings[0].visible = m.wings[1].visible = true; m.body.rotation.x = 0;
      soundAt(c.x, c.z, () => sfx.caw(), 0.6);
    }
  } else {
    const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz);
    c.h = dampAngle(c.h, Math.atan2(dx, dz), 2.5, dt); c.x += Math.sin(c.h) * 6 * dt; c.z += Math.cos(c.h) * 6 * dt;
    const gy = ground(c.x, c.z); c.y = damp(c.y, d < 4 ? gy : gy + c.up, 2, dt);
    flap(c.m, d < 3 ? Math.sin(G.clockT * 22) * 0.9 : Math.sin(G.clockT * 14) * 0.6);
    if (d < 0.3) { c.st = 'hop'; c.t = 1; c.y = gy; m.wings[0].visible = m.wings[1].visible = false; flap(c.m, 0); }
  }
  if ((c.cawT -= dt) < 0) { c.cawT = R(12, 40); if (Math.hypot(c.x - camTarget.x, c.z - camTarget.z) < 30) soundAt(c.x, c.z, () => sfx.caw(), 0.4); }
  m.root.position.set(c.x, c.y, c.z); m.root.rotation.y = c.h;
}

// ---------------------------------------------------------------- hares
// a hop: a short arc forward (body stretched, ears back); sitting: upright now and then, the ears turning
function hareTick(h, dt) {
  const m = h.m; h.t -= dt;
  const [d, who] = nearest(h.x, h.z);
  if (h.st !== 'flee' && d < 6) {   // off, zig-zagging, into the trees (away from whoever came)
    h.st = 'flee'; h.t = R(3, 5); h.zig = 0;
    const a = Math.atan2(h.x - who.pos.x, h.z - who.pos.z); h.goal = [h.x + Math.sin(a) * 14, h.z + Math.cos(a) * 14];
    soundAt(h.x, h.z, () => sfx.scamper(), 0.5);
  }
  let speed = 0;
  if (h.st === 'sit') {
    m.body.rotation.x = Math.sin(h.t * 0.9) > 0.6 ? -0.45 : 0;   // (up on the hind legs, listening)
    for (const [i, e] of m.ears.entries()) e.rotation.x = Math.sin(G.clockT * 0.8 + i * 2 + h.home[0]) * 0.25;
    if (h.t <= 0) {
      h.t = R(2.5, 7);
      const far = Math.hypot(h.x - h.home[0], h.z - h.home[1]) > 9, a = far ? Math.atan2(h.home[0] - h.x, h.home[1] - h.z) : h.h + R(-1.6, 1.6);
      h.goal = [h.x + Math.sin(a) * R(1, 2.5), h.z + Math.cos(a) * R(1, 2.5)]; h.st = 'hop'; h.hopT = 0;
    }
  }
  if (h.st === 'hop' || h.st === 'flee') {
    if (!h.goal || !free(h.goal[0], h.goal[1])) { const [x, z] = edgeSpot(); h.goal = [x, z]; }
    if (h.st === 'flee' && (h.zig -= dt) <= 0) { h.zig = R(0.35, 0.7); h.h += R(-0.9, 0.9); }   // (the zig-zag)
    const dx = h.goal[0] - h.x, dz = h.goal[1] - h.z, dd = Math.hypot(dx, dz);
    h.h = dampAngle(h.h, Math.atan2(dx, dz), h.st === 'flee' ? 4 : 6, dt);
    speed = h.st === 'flee' ? 7 : 1.6;
    h.hopT += dt * (h.st === 'flee' ? 4.5 : 2.6);
    const ph = h.hopT % 1, air = Math.sin(ph * Math.PI);
    m.body.rotation.x = (ph < 0.5 ? -0.25 : 0.2) * air; for (const e of m.ears) e.rotation.x = -0.7 * (h.st === 'flee' ? 1 : air);
    const st = Math.min(dd, speed * dt); h.x += Math.sin(h.h) * st; h.z += Math.cos(h.h) * st;
    h.y = ground(h.x, h.z) + air * (h.st === 'flee' ? 0.22 : 0.12);
    if (dd < 0.2 || (h.st === 'flee' && h.t <= 0 && d > 10)) { h.st = 'sit'; h.t = R(2, 6); h.y = ground(h.x, h.z); m.body.rotation.x = 0; if (h.st === 'sit' && d > 10) h.home = [h.x, h.z]; }
  }
  m.root.position.set(h.x, h.y, h.z); m.root.rotation.y = h.h;
}

// ---------------------------------------------------------------- squirrels (as in part 3, round the pines)
function squirrelTick(s, dt) {
  const m = s.m; s.t -= dt;
  m.tail.rotation.x = Math.sin(G.clockT * (s.st === 'idle' ? 9 : 4) + s.home[0]) * (s.st === 'idle' ? 0.25 : 0.1);
  if (s.st === 'up') {
    m.body.rotation.x = 0;
    if ((s.chatT -= dt) <= 0) { s.chatT = R(3, 7); if (Math.hypot(s.x - G.petike.pos.x, s.z - G.petike.pos.z) < 15) soundAt(s.x, s.z, () => sfx.squirrel(), 0.8); }
    if (s.t <= 0 && nearest(s.x, s.z)[0] > 5) s.st = 'down';
  } else if (s.st === 'climb' || s.st === 'down') {
    const dir = s.st === 'climb' ? 1 : -1;
    s.y += dir * 2.6 * dt; m.root.rotation.x = -Math.PI / 2 * dir;
    if (dir > 0 && s.y >= s.climbY) { s.y = s.climbY; s.st = 'up'; s.t = R(6, 12); s.chatT = 0.3; m.root.rotation.x = Math.PI / 2; }
    const g = ground(s.x, s.z); if (dir < 0 && s.y <= g) { s.y = g; s.st = 'idle'; s.t = R(1, 3); m.root.rotation.x = 0; s.tree = null; }
  } else {
    if (nearest(s.x, s.z)[0] < 4.5) {   // to the nearest pine and up its trunk
      let best = null, bd = 12; for (const p of pines()) { const d = Math.hypot(p[0] - s.x, p[1] - s.z); if (d < bd) { best = p; bd = d; } }
      if (best) { s.tree = best; s.st = 'run'; const dd = Math.max(0.01, bd); s.goal = [best[0] + (s.x - best[0]) / dd * 0.26, best[1] + (s.z - best[1]) / dd * 0.26]; s.sp = 5; soundAt(s.x, s.z, () => sfx.scamper(), 0.7); }
    }
    if (s.st === 'idle') {
      m.body.rotation.x = s.t % 3 < 1 ? -0.7 : 0;
      if (s.t <= 0) {
        const far = Math.hypot(s.x - s.home[0], s.z - s.home[1]) > 7, a = far ? Math.atan2(s.home[0] - s.x, s.home[1] - s.z) : s.heading + R(-1.8, 1.8), d = R(1, 3);
        const gx = s.x + Math.sin(a) * d, gz = s.z + Math.cos(a) * d;
        if (free(gx, gz)) { s.goal = [gx, gz]; s.st = 'run'; s.sp = 2.2; } else s.t = 0.5;
      }
    }
    if (s.st === 'run') {
      m.body.rotation.x = 0;
      const dx = s.goal[0] - s.x, dz = s.goal[1] - s.z, d = Math.hypot(dx, dz);
      s.heading = Math.atan2(dx, dz);
      if (d < 0.08) {
        if (s.tree) { s.st = 'climb'; s.climbY = ground(s.tree[0], s.tree[1]) + clamp(2.2 * s.tree[2], 1.8, 3.2); s.heading = Math.atan2(s.tree[0] - s.x, s.tree[1] - s.z); }
        else { s.st = 'idle'; s.t = R(1.5, 4); }
      } else { const st = Math.min(d, s.sp * dt); s.x += dx / d * st; s.z += dz / d * st; s.y = ground(s.x, s.z) + Math.abs(Math.sin(G.clockT * 16)) * 0.05; }
    }
  }
  m.root.position.set(s.x, s.y, s.z); m.root.rotation.y = s.heading;
}

// ---------------------------------------------------------------- every frame
export function updateFauna5(dt) {
  if (!shadowOff) { shadowOff = true; for (const o of [...crows, ...hares, ...squirrels]) o.m.root.traverse((c) => { if (c.isMesh) c.castShadow = false; }); }
  if ((cullT -= dt) <= 0) {   // far from the view: not drawn, asleep (the flying crows always fly on)
    cullT = 0.3; const C = G.fps ? G.petike.pos : camTarget, far = (G.fps ? 60 : 34) * Math.max(1, G.zoom || 1);
    for (const o of [...crows, ...hares, ...squirrels]) o.near = Math.abs(o.x - C.x) < far && Math.abs(o.z - C.z) < far;
    for (const o of [...crows, ...hares, ...squirrels]) o.m.root.visible = o.near || o.st === 'fly';
  }
  for (const c of crows) if (c.near || c.st === 'fly') crowTick(c, dt);
  for (const h of hares) if (h.near) hareTick(h, dt);
  for (const s of squirrels) if (s.near) squirrelTick(s, dt);
}
