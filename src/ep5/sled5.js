// Petyus kalandjai – 5. rész: Petyus szánkója, a szánkózás – és két csibészség: „Szánkóverseny Lilivel” (5.), „Apa a kisszánkón” (2.).
// Petyus mindig húzza a saját piros kisszánkóját (kötélen, az orránál fogva – mint a gyerekek a life5.js-ben). A domboldalon a szánkó
// mellett E: ráül, és lecsúszik – A / D kormányoz (a szánkóhoz képest), Shift: hasra fekve gyorsabb, de nehezebb kormányozni, S fékez,
// W a sík tetőn lökdösi magát; fenyőnek, padnak, embernek ütközve felborul. Lent megáll, feláll, húzza tovább. A jégen nincs tapadás:
// a szánkó arra csúszik, amerre ment, akárhogy fordul.
// Verseny: a meredek pálya tetején Lilinél E – „Versenyezzünk!”: visszaszámlálás, lecsúsztok; aki előbb ér a célzászló vonalához,
// nyer. Ha apa a közelben van, beszáll – egy nejlonzacskón –, elszáguld a cél mellett, és a befagyott tavon pörög ki.
// Apa a kisszánkón: a domb tetején apánál E – leül a kisszánkóra (a térde a füléig ér), Szóköz – meglököd (minél többször, annál
// gyorsabban megy). A meredek pályán a buckán ugrat, a pálya alján a gyerekek hóemberébe csapódik.
import * as THREE from 'three';
import { G } from '../state.js';
import { camTarget, scene } from '../scene.js';
import { keys } from '../input.js';
import { spawnFx } from '../actors.js';
import { say, bigText } from '../ui.js';
import { clamp, damp, dampAngle, pick } from '../util.js';
import { soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { award } from '../mischief.js';
import { setPrompt } from '../activities/drinking.js';
import { atHeight, cineEnd, cineStart } from '../cine.js';
import { addCircleCol, collide, colliders, partMesh } from '../world.js';
import { MAT, heightAt, matAt } from '../ep3/terrain.js';
import { splatter } from '../ep3/outfit.js';
import * as L from './layout.js';
import { HILL, makeSled } from './world5.js';
import { LIFE5, lifeBodies5 } from './life5.js';
import { hillH, inPond, snowTop } from './terrain5.js';
import { dadWarmSoon } from './snowman5.js';

const R = (a, b) => a + Math.random() * (b - a);
const ROPE = 1.0, NOSE = 0.5, SEAT = 0.14;
const STEEP = L.RUNS.find((r) => r.name === 'meredek'), FINISH_Z = L.FLAGS[1][1];
export const PS = { sled: null, rope: null, yaw: 0, st: 'tow', r: null, t: 0, scene: null, lili: null, snowman: null, raceBest: 0, dadBest: 0 };

// ---------------------------------------------------------------- the ground under a sled, and one step of sliding
const groundY = (x, z) => (inPond(L, x, z) ? heightAt(HILL.T, x, z) : hillH(L, x, z));
const newRider = (x, z, yaw) => ({ x, z, y: groundY(x, z), yaw, dir: yaw, v: 0, vy: 0, air: false, pitch: 0, runT: 0 });
// o: maxV, mu (×), turn (rad/s), push (m/s² on the flat while slow)
function slide(r, dt, steer, o) {
  const T = HILL.T, x = r.x, z = r.z, m = matAt(T, x, z), ice = m === MAT.ICE;
  if (!ice && !r.air) r.dir = dampAngle(r.dir, r.yaw, 7, dt);   // (the runners: it goes where it points – not on the ice)
  const sx = Math.sin(r.dir), sz = Math.cos(r.dir);
  const gx = (groundY(x + 0.3, z) - groundY(x - 0.3, z)) / 0.6, gz = (groundY(x, z + 0.3) - groundY(x, z - 0.3)) / 0.6;
  const slope = -(gx * sx + gz * sz);   // (> 0: downhill ahead)
  const mu = (m === MAT.TRACKS ? 0.05 : m === MAT.SNOW ? 0.16 : ice ? 0.012 : 0.1) * (o.mu || 1) * (!ice && z > L.HILL.footZ ? 2.2 : 1);   // (the flat at the foot: the snow brakes)
  if (!r.air) r.v = Math.max(0, r.v + (9.8 * slope / Math.hypot(1, slope) - mu * 9.8 - 0.012 * r.v * r.v) * dt);
  if (o.push && !r.air && r.v < 3) r.v += o.push * dt;
  r.v = Math.min(r.v, o.maxV);
  r.yaw += steer * (o.turn || 1.6) * Math.min(1, r.v / 1.5 + (ice ? 0.4 : 0)) * dt;
  const B = L.BOUNDS, nx = clamp(x + sx * r.v * dt, B.x0 + 1, B.x1 - 1), nz = clamp(z + sz * r.v * dt, B.z0 + 1, B.z1 - 1);
  const g0 = groundY(x, z), g1 = groundY(nx, nz);
  if (!r.air) {
    if (r.v > 3 && g1 < r.y + r.vy * dt - 4.9 * dt * dt - 0.002) r.air = true;   // (over a crest faster than the ground falls: airborne)
    else { r.vy = (g1 - g0) / Math.max(dt, 1e-3); r.y = g1; }
  }
  let landed = false;
  if (r.air) { r.vy -= 9.8 * dt; r.y += r.vy * dt; if (r.y <= g1) { r.y = g1; r.air = false; r.vy = 0; landed = true; soundAt(nx, nz, () => sfx.snowThump(0.8), 0.9); } }
  r.x = nx; r.z = nz;
  r.pitch = r.air ? -r.vy * 0.04 : Math.atan(slope) * 0.9;
  if ((r.runT -= dt) <= 0 && r.v > 2 && !r.air) { r.runT = 0.42; soundAt(nx, nz, () => sfx.sledRun(Math.min(1.5, r.v / 6)), 0.7); }
  return landed;
}
const pineHit = (x, z) => HILL.pines.some(([px, pz, s]) => Math.abs(x - px) < 0.7 && Math.abs(z - pz) < 0.7 && Math.hypot(x - px, z - pz) < 0.5 * s);
const people = () => [G.petya, G.angi, ...lifeBodies5(), ...LIFE5.adults.filter((p) => p.role === 'sit').map((p) => p.a), ...LIFE5.extra].filter(Boolean);

// ---------------------------------------------------------------- building: Petyus's sled and rope, the snowman, the nylon bag
export function buildSled5(lili) {
  const sled = makeSled(0xd63a3a); scene.add(sled);
  const rope = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0x3a3a3a })); rope.frustumCulled = false; scene.add(rope);
  Object.assign(PS, { sled, rope, st: 'tow', r: null, t: 0, scene: null, lili, raceBest: 0, dadBest: 0 });
  const P = G.petike.pos; PS.yaw = G.petike.heading; sled.position.set(P.x - Math.sin(PS.yaw) * 1.4, heightAt(HILL.T, P.x, P.z), P.z - Math.cos(PS.yaw) * 1.4);
  // the children's snowman at the foot of the steep run (just off its line: the sleds stop short of it)
  const sx = STEEP.x + 1.7, sz = L.HILL.footZ + 9;
  const sm = partMesh((b) => {
    b.bx(0, 0, 0, 0.8, 0.62, 0.8, 0xf4f7fb, 0, 0.03); b.bx(0, 0.62, 0, 0.6, 0.48, 0.6, 0xf6f9fc, 0, 0.03); b.bx(0, 1.1, 0, 0.42, 0.38, 0.42, 0xf8fafc, 0, 0.02);
    for (const s of [-1, 1]) b.bx(s * 0.09, 1.3, 0.21, 0.05, 0.05, 0.02, 0x1a1a1a, 0, 0);   // coal eyes
    b.bx(0, 1.22, 0.24, 0.05, 0.05, 0.16, 0xe0782a, 0, 0);   // the carrot
    for (let i = 0; i < 3; i++) b.bx(0, 0.72 + i * 0.13, 0.305, 0.04, 0.04, 0.02, 0x1a1a1a, 0, 0);   // buttons
    for (const s of [-1, 1]) b.bx(s * 0.45, 0.9, 0, 0.42, 0.04, 0.04, 0x6b4226, s * 0.4, 0);   // stick arms
    b.bx(0, 1.48, 0, 0.3, 0.06, 0.3, 0x2a2a2a, 0, 0); b.bx(0, 1.54, 0, 0.22, 0.2, 0.22, 0x2a2a2a, 0, 0);   // a pot for a hat
  });
  sm.position.set(sx, snowTop(HILL.T, sx, sz) - 0.08, sz); sm.rotation.y = 0.3; scene.add(sm);
  addCircleCol(sx, sz, 0.42, 1.6); const col = colliders[colliders.length - 1];
  PS.snowman = { mesh: sm, x: sx, z: sz, col, down: 0 };
  const bag = partMesh((b) => b.bx(0, 0, 0, 0.75, 0.02, 0.95, 0x2f7fd6, 0, 0.03)); bag.visible = false; scene.add(bag); PS.bag = bag;
}
function snowmanBurst() {
  const S = PS.snowman; if (!S || S.down > 0) return;
  S.down = 45; S.mesh.visible = false; S.col.h = -1;
  for (let i = 0; i < 40; i++) spawnFx(new THREE.Vector3(S.x + R(-0.4, 0.4), S.mesh.position.y + R(0.2, 1.4), S.z + R(-0.4, 0.4)), new THREE.Vector3(R(-2.5, 2.5), R(1, 4), R(-2.5, 2.5)), pick([0xf6f9fc, 0xffffff, 0xe9eff6]), R(0.08, 0.16), R(0.8, 1.4), 8);
  soundAt(S.x, S.z, () => { sfx.snowThump(1.6); setTimeout(() => sfx.snowThump(1.2), 90); }, 1);
}

// ---------------------------------------------------------------- the sled in tow (the nose on the rope: a towed trailer)
function tow(dt) {
  const a = G.petike, s = PS.sled.position;
  if (PS.st === 'tow') {
    let nx = s.x + Math.sin(PS.yaw) * NOSE, nz = s.z + Math.cos(PS.yaw) * NOSE;
    const dx = a.pos.x - nx, dz = a.pos.z - nz, d = Math.hypot(dx, dz);
    if (d > 6) { PS.yaw = a.heading; s.x = a.pos.x - Math.sin(a.heading) * 1.4; s.z = a.pos.z - Math.cos(a.heading) * 1.4; }   // (placed elsewhere: it comes along)
    else if (d > ROPE) {
      nx = a.pos.x - dx / d * ROPE; nz = a.pos.z - dz / d * ROPE;
      const bx = nx - s.x, bz = nz - s.z, bl = Math.hypot(bx, bz) || 1;
      s.x = nx - bx / bl * NOSE; s.z = nz - bz / bl * NOSE; PS.yaw = Math.atan2(bx, bz);
    }
    const c = { x: s.x, z: s.z }; collide(c, 0.3, 0, null); s.x = c.x; s.z = c.z;
  }
  const top = snowTop(HILL.T, s.x, s.z), g = heightAt(HILL.T, s.x, s.z);
  s.y = damp(s.y, top > g ? top - 0.07 : g + 0.01, 10, dt);
  PS.sled.rotation.set(damp(PS.sled.rotation.x, 0, 8, dt), PS.yaw, 0);
  const on = PS.st === 'tow', r = PS.rope; r.visible = on;
  if (on) {
    const p = r.geometry.attributes.position, hand = a.heading - 0.5;
    p.setXYZ(0, s.x + Math.sin(PS.yaw) * (NOSE + 0.04), s.y + 0.19, s.z + Math.cos(PS.yaw) * (NOSE + 0.04));
    p.setXYZ(1, a.pos.x + Math.sin(hand) * 0.22, a.rig.root.position.y + 0.62, a.pos.z + Math.cos(hand) * 0.22); p.needsUpdate = true; r.geometry.computeBoundingSphere();
  }
}

// ---------------------------------------------------------------- Petyus on the sled (returns true: the sled moves him this frame)
export function sledTakeover(dt, me) {
  const a = G.petike; dt0 = dt;
  if (PS.st === 'mount') {
    PS.t += dt; const s = PS.sled.position;
    a.pos.x = damp(a.pos.x, s.x, 10, dt); a.pos.z = damp(a.pos.z, s.z, 10, dt); a.heading = dampAngle(a.heading, PS.yaw, 10, dt);
    a.seatH = SEAT; a.sitTarget = 1; a.seatBase = s.y; me.y = s.y;
    a.animate(dt, false, 0); a.sync(); a.rig.root.position.y = s.y;
    if (PS.t > 0.55) { PS.st = 'ride'; PS.r = newRider(s.x, s.z, PS.yaw); PS.r.v = 0.3; PS.r.y = s.y; PS.r.age = 0; }
    return true;
  }
  if (PS.st === 'ride') { ride(dt, me); return true; }
  if (PS.st === 'stop') {
    PS.t += dt; a.seatBase = PS.sled.position.y; a.animate(dt, false, 0); a.sync(); a.rig.root.rotation.x = 0; a.rig.root.position.y = a.seatBase;
    if (PS.t > 0.7) { PS.st = 'getup'; PS.t = 0; a.sitTarget = 0; PS.gx = a.pos.x + Math.cos(PS.yaw) * 0.75; PS.gz = a.pos.z - Math.sin(PS.yaw) * 0.75; }
    return true;
  }
  if (PS.st === 'getup') {
    PS.t += dt; const g = heightAt(HILL.T, a.pos.x, a.pos.z);
    if (a.sit < 0.6) { a.pos.x = damp(a.pos.x, PS.gx, 6, dt); a.pos.z = damp(a.pos.z, PS.gz, 6, dt); }
    a.seatBase = g + (PS.sled.position.y - g) * a.sit; me.y = a.seatBase;
    a.animate(dt, false, 0); a.sync(); a.rig.root.position.y = a.seatBase;
    if (a.sit <= 0 && PS.t > 0.5) { PS.st = 'tow'; me.vx = me.vz = 0; }
    return true;
  }
  return false;
}
function ride(dt, me) {
  const a = G.petike, r = PS.r, rc = PS.scene && PS.scene.kind === 'race' ? PS.scene : null;
  if (rc && rc.st === 'count') { holdOnSled(a, r, me); return; }   // (waiting for the start)
  let steer = 0;
  if (keys.KeyA || keys.ArrowLeft) steer += 1; if (keys.KeyD || keys.ArrowRight) steer -= 1;
  const belly = !!(keys.ShiftLeft || keys.ShiftRight), flatTop = r.z < L.HILL.topZ + 1.5;
  r.age = (r.age || 0) + dt; const startPush = r.age < 2.2 && r.v < 2.5;   // (off he goes: pushing with his hands for a moment)
  if (keys.KeyS || keys.ArrowDown) r.v = Math.max(0, r.v - 4 * dt);   // (heels in: braking)
  const steep = r.x > STEEP.x - 4 && r.x < STEEP.x + 4;
  slide(r, dt, steer, { maxV: (steep ? 9.4 : 7.2) * (belly ? 1.12 : 1), mu: belly ? 0.85 : 1, turn: belly ? 0.8 : 1.7, push: startPush || ((keys.KeyW || keys.ArrowUp) && (flatTop || r.v < 1)) ? 2.6 : 0 });
  // what it runs into: a pine, a bench or pole, a person – over it goes
  let crash = '';
  if (pineHit(r.x, r.z)) crash = 'pine';
  else { const c = { x: r.x, z: r.z }; collide(c, 0.28, 0, null); if (Math.hypot(c.x - r.x, c.z - r.z) > 0.04) { if (r.v > 2.2) crash = 'thing'; else { r.x = c.x; r.z = c.z; r.v *= 0.5; } } }
  if (!crash && r.v > 2) for (const o of people()) if (Math.hypot(o.pos.x - r.x, o.pos.z - r.z) < 0.55) { crash = 'person'; say(o, pick(['Hé!! Vigyázz!', 'Aúú!', 'Nézz a lábad elé!']), 1.6); break; }
  const S = PS.snowman; if (!crash && S && S.down <= 0 && Math.hypot(S.x - r.x, S.z - r.z) < 0.65) { crash = 'snowman'; snowmanBurst(); }
  if (crash) {
    soundAt(r.x, r.z, () => sfx.thud(0.8), 0.9); r.v = 0;
    say(a, pick(crash === 'snowman' ? ['Hupsz! A hóember!', 'Bocsi, hóember!'] : ['Aúú!', 'Bumm!', 'Hoppá!']), 1.4);
    for (let i = 0; i < 12; i++) spawnFx(new THREE.Vector3(r.x, r.y + 0.3, r.z), new THREE.Vector3(R(-1.5, 1.5), R(0.5, 2), R(-1.5, 1.5)), 0xf6f9fc, R(0.05, 0.1), 0.8, 6);
    PS.st = 'stop'; PS.t = 0; placeOnSled(a, r, me); return;
  }
  placeOnSled(a, r, me, belly);
  // a race: over the finish line?
  if (rc) raceCross(rc, 'me', r);
  // stopped (on the flat), or E when slow: off
  if (r.v < 0.15 && !startPush && !keys.KeyW) { PS.t += dt; if (PS.t > 0.8) { PS.st = 'stop'; PS.t = 0; } } else PS.t = 0;
  if (G.usePressed && r.v < 1.2) { G.usePressed = false; PS.st = 'stop'; PS.t = 0.5; }
}
function placeOnSled(a, r, me, belly = false) {
  const s = PS.sled, lift = matAt(HILL.T, r.x, r.z) === MAT.SNOW ? 0.08 : 0.01;
  s.position.set(r.x, r.y + lift, r.z); s.rotation.set(r.pitch, r.yaw, 0, 'YXZ'); PS.yaw = r.yaw;
  a.pos.x = r.x; a.pos.z = r.z; a.heading = a.targetHeading = r.yaw; a.seatH = SEAT; a.sitTarget = 1; a.seatBase = r.y + lift; me.y = r.y + lift;
  a.animate(dt0, false, 0);
  for (let i = 0; i < 2; i++) a.rig.sh[i].rotation.x = belly ? -2.6 : -0.9;
  if (belly) a.rig.inner.rotation.x = 0.75;
  a.sync(); a.rig.root.rotation.set(r.pitch, r.yaw, 0, 'YXZ'); a.rig.root.position.y = r.y + lift;
}
let dt0 = 0.016;
function holdOnSled(a, r, me) { r.v = 0; r.age = 0; placeOnSled(a, r, me); }

// ---------------------------------------------------------------- prompts on foot (E): sit on the sled · race Lili · dad on the sled · pick the sled up
export function sledPrompts(dt, busy = false) {   // (busy: E is taken – rolling a snowball, dad's things: snowman5.js)
  dt0 = dt;
  const a = G.petike, s = PS.sled.position;
  if (PS.st === 'left') {   // (put down – by him (F) or by dad: E picks up the rope; on the slope E sits on it)
    if (!PS.scene && !busy && Math.hypot(a.pos.x - s.x, a.pos.z - s.z) < 1.4) {
      const slope = a.pos.z < L.HILL.footZ - 1;
      setPrompt(slope ? 'E – ráülsz a szánkóra · F – fogod a kötelét' : 'E – fogod a szánkó kötelét');
      if (G.usePressed) { G.usePressed = false; if (slope) { PS.st = 'mount'; PS.t = 0; } else PS.st = 'tow'; }
      else if (G.invPressed) { G.invPressed = false; PS.st = 'tow'; }
    }
    tow(dt); return;
  }
  if (PS.st !== 'tow') return;
  if (G.invPressed && !PS.scene) { G.invPressed = false; PS.st = 'left'; soundAt(s.x, s.z, () => sfx.crunch(), 0.6); tow(dt); return; }   // F: put it down
  tow(dt);
  if (PS.scene || busy) return;
  const li = PS.lili && PS.lili.a, onHill = a.pos.z < L.HILL.footZ - 1;
  // Lili at the top of the steep run
  if (li && Math.hypot(a.pos.x - li.pos.x, a.pos.z - li.pos.z) < 2.6 && !PS.lili.away) {
    setPrompt('E – „Versenyezzünk, Lili!”'); if (G.usePressed) { G.usePressed = false; startRace(); } return;
  }
  // dad at the top
  const d = G.petya;
  if (a.pos.z < L.HILL.topZ + 6 && Math.hypot(a.pos.x - d.pos.x, a.pos.z - d.pos.z) < 2.6) {
    setPrompt('E – „Apa, próbáld ki a szánkót!”'); if (G.usePressed) { G.usePressed = false; startDadSled(); } return;
  }
  // the sled itself, on the slope
  if (onHill && Math.hypot(a.pos.x - s.x, a.pos.z - s.z) < 1.5) {
    setPrompt('E – ráülsz a szánkóra'); if (G.usePressed) { G.usePressed = false; PS.st = 'mount'; PS.t = 0; } }
}

// ---------------------------------------------------------------- the race with Lili (and dad on a nylon bag)
function startRace() {
  const Z0 = L.HILL.topZ - 0.6, li = PS.lili, a = G.petike, d = G.petya;
  const dadIn = Math.hypot(d.pos.x - STEEP.x, d.pos.z - Z0) < 15;
  PS.scene = { kind: 'race', st: 'count', t: 0, fin: {}, dadIn, li: newRider(STEEP.x + 1.1, Z0, 0), dad: dadIn ? newRider(STEEP.x - 2.2, Z0, 0) : null, liMax: R(8.6, 9.2) };
  // Petyus onto his sled beside her
  PS.st = 'ride'; PS.r = newRider(STEEP.x - 0.6, Z0, 0); PS.sled.position.set(PS.r.x, PS.r.y, PS.r.z); PS.yaw = 0;
  li.a.path = null; li.sled.position.set(STEEP.x + 1.1, PS.scene.li.y, Z0); li.sled.rotation.set(0, 0, 0);
  say(li.a, pick(['Rendben! De nem foglak kímélni!', 'Úgyis én nyerek!']), 2);
  if (dadIn) { d.path = null; setTimeout(() => say(d, 'Várjatok! Én is jövök!', 2), 1200); }
}
function raceCross(rc, who, r) {
  if (rc.fin[who] || r.z < FINISH_Z) return;
  rc.fin[who] = rc.t; rc.order = rc.order || []; rc.order.push(who);
  if (who === 'me' || who === 'li') {
    const done = rc.fin.me != null && rc.fin.li != null;
    if (rc.fin.me != null && rc.fin.li == null && who === 'me') { bigText('Te nyertél!', 2); }
    if (done) {
      const won = rc.order.indexOf('me') < rc.order.indexOf('li');
      setTimeout(() => say(PS.lili.a, won ? pick(['Csak hagytalak!', 'Jó, jó… most az egyszer.', 'Ez nem ér, a te szánkód gyorsabb!']) : pick(['Megmondtam! Én vagyok a leggyorsabb!', 'Hihi, legközelebb talán!']), 2.4), 900);
      const v = won ? 2 : 1; if (v > PS.raceBest) { PS.raceBest = v; award('r5-lili', v); }
    }
  }
}
function raceTick(dt) {
  const rc = PS.scene; if (!rc || rc.kind !== 'race') return;
  rc.t += dt; const li = PS.lili, la = li.a, d = G.petya;
  if (rc.st === 'count') {
    const n = 3 - Math.floor(rc.t);
    if (n !== rc.n) { rc.n = n; if (n > 0) { bigText(String(n), 0.8); sfx.countdown(false); } else { bigText('RAJT!', 1); sfx.countdown(true); rc.st = 'go'; rc.t = 0; } }
  }
  // Lili: down the run's line, pushing off on the flat top
  const lr = rc.li;
  if (rc.st === 'go' && !lr.stopped) {
    slide(lr, dt, clamp((STEEP.x + 0.6 - lr.x) * 0.6, -1, 1) - clamp(lr.yaw * 1.5, -1, 1), { maxV: rc.liMax, push: lr.z < L.HILL.topZ + 1.5 ? 2.4 : 0 });
    raceCross(rc, 'li', lr);
    if (lr.z > FINISH_Z + 2 && lr.v < 0.2) lr.stopped = true;
  }
  li.sled.position.set(lr.x, lr.y + 0.01, lr.z); li.sled.rotation.set(lr.pitch, lr.yaw, 0, 'YXZ');
  la.pos.x = lr.x; la.pos.z = lr.z; la.heading = lr.yaw; la.seatH = SEAT; la.sitTarget = 1; la.seatBase = lr.y;
  la.animate(dt, false, 0); la.rig.sh[0].rotation.x = la.rig.sh[1].rotation.x = -0.9; la.sync(); la.rig.root.rotation.set(lr.pitch, lr.yaw, 0, 'YXZ'); la.rig.root.position.y = lr.y + 0.01;
  // dad on his nylon bag: far too fast, past the finish – off towards the pond
  const dr = rc.dad;
  if (dr) {
    if (rc.st === 'go' && !dr.stopped) {
      let steer = 0;
      if (dr.z > L.HILL.footZ - 3) { const want = Math.atan2(L.POND.x - dr.x, L.POND.z - dr.z); steer = clamp(((want - dr.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI, -1, 1); }
      const onIce = matAt(HILL.T, dr.x, dr.z) === MAT.ICE;
      if (onIce) { dr.yaw += (4 + dr.v * 1.5) * dt; dr.v = Math.max(0, dr.v - 1.3 * dt); if (!rc.spun) { rc.spun = true; say(d, 'ÁÁÁÁ!! Nem tudok megállniii!', 2.2); setTimeout(() => say(G.angi, pick(['Ezt felveszem! Hihihi!', 'Hahaha! Petya, te pörgő csiga!']), 2.4), 1500); if (PS.raceBest < 3) { PS.raceBest = 3; award('r5-lili', 3); } rc.film = 6; } }
      slide(dr, dt, onIce ? 0 : steer, { maxV: 11.5, mu: 0.6, turn: 0.9, push: dr.z < L.HILL.topZ + 1.5 ? 2.0 : 0 });
      if (!rc.yelled && dr.v > 7) { rc.yelled = true; say(d, pick(['JUHÉÉÉ!', 'Na, ki a gyorsabb?!']), 1.6); }
      raceCross(rc, 'dad', dr);
      if (dr.z > FINISH_Z + 2 && dr.v < 0.15) { dr.stopped = true; dr.t = 0; if (rc.spun) say(d, 'Hűűű… forog velem a világ…', 2.4); }
    }
    const bag = PS.bag; bag.visible = !dr.up; bag.position.set(dr.x, dr.y + 0.01, dr.z); bag.rotation.set(dr.pitch, dr.yaw, 0, 'YXZ');
    if (!dr.up) {
      d.path = null; d.pos.x = dr.x; d.pos.z = dr.z; d.heading = dr.yaw; d.seatH = 0.05; d.sitTarget = 1; d.seatBase = dr.y;
      d.animate(dt, false, 0); if (dr.v > 4) { d.rig.sh[0].rotation.z = -1.3; d.rig.sh[1].rotation.z = 1.3; } d.sync(); d.rig.root.rotation.set(dr.pitch, dr.yaw, 0, 'YXZ'); d.rig.root.position.y = dr.y + 0.01;
    }
    if (dr.stopped && !dr.up && (dr.t += dt) > 2.5) { dr.up = true; dadWarmSoon(); d.sitTarget = 0; d.rig.root.rotation.set(0, d.heading, 0); bag.visible = false; }
  }
  if (rc.film > 0) filmPose(dt, rc, dr);
  // the end: everyone down (and dad up again)
  const meDone = PS.st !== 'ride', liDone = lr.stopped || rc.t > 40, dadDone = !dr || dr.up || rc.t > 45;
  if (rc.st === 'go' && meDone && liDone && dadDone) { endRace(); }
}
function filmPose(dt, rc, dr) {   // mum films dad on her phone
  rc.film -= dt; const m = G.angi; if (!dr) return;
  m.targetHeading = Math.atan2(dr.x - m.pos.x, dr.z - m.pos.z); m.heading = dampAngle(m.heading, m.targetHeading, 6, dt);
  m.rig.sh[1].rotation.x = -1.5; m.rig.sh[0].rotation.x = -1.3; m.sync();
}
function endRace() {
  const li = PS.lili, la = li.a; PS.scene = null;
  la.sitTarget = 0; la.rig.root.rotation.set(0, la.heading, 0); li.away = true;
  // back up to her place (her sled in tow: drawn behind her by liliSledTick)
  setTimeout(() => { la.walkTo([[STEEP.x + 3.5, la.pos.z - 1], [STEEP.x + 3.5, L.LILI.z + 1], [L.LILI.x, L.LILI.z]], 1.3); }, 2500);
}
// Lili walking back up with her sled behind her; at her place again: ready for another race
export function liliSledTick() {
  const li = PS.lili; if (!li || !li.away || PS.scene) return;
  const a = li.a, s = li.sled.position;
  if (a.path) { const bx = a.pos.x - Math.sin(a.heading) * 1.3, bz = a.pos.z - Math.cos(a.heading) * 1.3; s.set(bx, heightAt(HILL.T, bx, bz) + 0.01, bz); li.sled.rotation.set(0, a.heading, 0); }
  else if (Math.hypot(a.pos.x - L.LILI.x, a.pos.z - L.LILI.z) < 0.5) { li.away = false; s.set(L.LILI.x - 1.2, heightAt(HILL.T, L.LILI.x - 1.2, L.LILI.z), L.LILI.z); li.sled.rotation.set(0, Math.PI, 0); }
}

// ---------------------------------------------------------------- dad on the little sled
function startDadSled() {
  const d = G.petya, a = G.petike; d.path = null;
  PS.st = 'dad'; PS.rope.visible = false;
  const r = newRider(d.pos.x, d.pos.z + 0.4, 0);
  PS.scene = { kind: 'dad', st: 'sit', t: 0, n: 0, r, bumped: false };
  say(a, 'Apa, próbáld ki!', 1.6);
  setTimeout(() => say(d, pick(['Ez gyerekeknek való…', 'Hát… jó, de csak egyszer!', 'Ezen? Ez nekem kicsi!']), 2.2), 1400);
}
function dadSledTick(dt) {
  const sc = PS.scene; if (!sc || sc.kind !== 'dad') return;
  const d = G.petya, a = G.petike, r = sc.r, s = PS.sled;
  sc.t += dt;
  const seat = () => {
    d.pos.x = r.x; d.pos.z = r.z; d.heading = r.yaw; d.seatH = 0.12; d.sitTarget = 1; d.seatBase = r.y + 0.01;
    d.animate(dt, false, 0);
    for (let i = 0; i < 2; i++) { d.rig.hip[i].rotation.x = -2.0; d.rig.knee[i].rotation.x = 2.5; }   // (the knees up by his ears)
    if (sc.st === 'ride' && r.v > 3) { d.rig.sh[0].rotation.z = -1.4; d.rig.sh[1].rotation.z = 1.4; d.rig.sh[0].rotation.x = d.rig.sh[1].rotation.x = -1.2; }
    d.sync(); d.rig.root.rotation.set(r.pitch, r.yaw, 0, 'YXZ'); d.rig.root.position.y = r.y + 0.01;
    s.position.set(r.x, r.y + 0.01, r.z); s.rotation.set(r.pitch, r.yaw, 0, 'YXZ'); PS.yaw = r.yaw;
  };
  if (sc.st === 'sit') {
    seat();
    if (sc.t > 1.8) { sc.st = 'push'; sc.t = 0; a.pos.x = r.x; a.pos.z = r.z - 0.95; a.heading = a.targetHeading = 0; }
    return;
  }
  if ((sc.st === 'sit' || sc.st === 'push') && G.usePressed) {   // E: never mind – he gets up
    G.usePressed = false; say(d, pick(['Na, akkor nem.', 'Jó, úgyis fázik a fenekem.']), 1.8); finishDad(r, 0, 0); return;
  }
  if (sc.st === 'push') {
    setPrompt(`Szóköz – meglököd apát! (${sc.n}) · E – mégse`);
    if (G.kickPressed) { G.kickPressed = false; sc.n++; r.z += 0.06; a.pos.z = r.z - 0.95; soundAt(r.x, r.z, () => sfx.crunch(), 0.7); }
    seat();
    if (sc.t > 2.6) {
      sc.st = 'ride'; sc.t = 0; r.v = Math.min(6.5, 0.8 + sc.n * 0.6);
      cineStart(() => atHeight(r.x, r.y + 0.8 - camTarget.y, r.z + Math.min(3, r.v * 0.3)), 5.5);   // (the camera goes down the hill with him)
      say(d, sc.n > 5 ? 'ÁÁÁÁÁÁ!!' : pick(['Hé, ne olyan erősen!', 'Hűűű!']), 1.8); soundAt(r.x, r.z, () => sfx.scream(), 0.6);
    }
    return;
  }
  if (sc.st === 'ride') {
    // he can't steer – only, at the foot, he heads straight for the snowman (panic: „Ne, ne, NEEE!”)
    const S = PS.snowman; let steer = 0;
    if (S && S.down <= 0 && sc.n >= 8 && r.z > L.HILL.footZ - 4 && r.z < S.z && Math.abs(r.x - S.x) < 3.2) { const want = Math.atan2(S.x - r.x, S.z - r.z); steer = clamp((want - r.yaw) * 2, -1, 1); if (!sc.panic) { sc.panic = true; say(d, 'Ne, ne, NEEEE!', 1.4); } }
    if (slide(r, dt, steer, { maxV: 10.5, mu: 0.8, turn: 1.4 }) && !sc.bumped) { sc.bumped = true; say(d, 'JUHÚÚ… ÁÁÁ!', 1.4); }
    if (r.air && !sc.bumped) sc.bumped = true;
    seat();
    if (S && S.down <= 0 && Math.hypot(S.x - r.x, S.z - r.z) < 0.8 && sc.n >= 8) {
      snowmanBurst(); sc.st = 'crash'; sc.t = 0; r.v = 0;
      award('r5-kisszanko', 3); PS.dadBest = 3;
      setTimeout(() => cineEnd(10), 4200);
      setTimeout(() => say(G.angi, pick(['Hahaha! Ezt felvettem!', 'Petya! Jól vagy?! Hihihi…']), 2.4), 1600);
      return;
    }
    if (r.v < 0.15 && r.z <= L.HILL.footZ - 2 && sc.t > 1.5) {   // stuck up on the flat: not pushed hard enough
      sc.st = 'stopped'; sc.t = 0; cineEnd(10);
      say(d, pick(['Ennyi? Meg se mozdul!', 'Na, ez nem ment. Majd legközelebb.', 'Petyus, ezt jobban kell lökni!']), 2.2);
      return;
    }
    if (r.v < 0.15 && r.z > L.HILL.footZ - 2 && sc.t > 1.5) {
      sc.st = 'stopped'; sc.t = 0; const v = sc.bumped ? 2 : 1;
      if (v > PS.dadBest) { PS.dadBest = v; award('r5-kisszanko', v); }
      setTimeout(() => cineEnd(10), 1800);
      say(d, sc.bumped ? 'Hű… ez… ez jó volt!' : pick(['Na jó, ez tényleg jó volt.', 'Hű… a térdem…']), 2.2);
    }
    return;
  }
  if (sc.st === 'crash') {   // head first in the snowman: only his legs stick out
    d.sitTarget = 0; d.sit = 0; d.animate(dt, false, 0);
    for (let i = 0; i < 2; i++) { d.rig.hip[i].rotation.x = -0.3 + Math.sin(sc.t * 9 + i * 2) * 0.35; d.rig.sh[i].rotation.x = -2.8; }
    d.sync(); d.rig.root.rotation.set(1.35, r.yaw, 0, 'YXZ'); d.rig.root.position.y = r.y + 0.35;
    s.position.set(r.x - 0.6, r.y + 0.01, r.z - 0.7); s.rotation.set(0, r.yaw + 0.8, 0.4);
    if (sc.t > 0.5 && !sc.mmpf) { sc.mmpf = true; say(d, 'MMMPF!!', 1.6); }
    if (sc.t > 3) { d.rig.root.rotation.set(0, r.yaw, 0); splatter(d.rig, 8, [0xf6f9fc, 0xe9eff6, 0xffffff]); say(d, pick(['Brrr! Ki rakott ide hóembert?!', 'Pfff… tele van hóval a szám!']), 2.4); finishDad(r, -0.6, -0.7); }
    return;
  }
  if (sc.st === 'stopped') { seat(); if (sc.t > 2.2) finishDad(r, 0, 0); }
}
function finishDad(r, ox, oz) {
  const d = G.petya; dadWarmSoon();   // (all that sledding: he is warm – snowman5.js) d.sitTarget = 0; d.sit = 0; d.rig.root.rotation.set(0, d.heading, 0);
  PS.scene = null; PS.st = 'left'; PS.sled.position.set(r.x + ox, groundY(r.x + ox, r.z + oz) + 0.01, r.z + oz); PS.sled.rotation.set(0, r.yaw, 0); PS.yaw = r.yaw;
}

// ---------------------------------------------------------------- every frame
export function updateSled5(dt) {
  raceTick(dt); dadSledTick(dt); liliSledTick();
  const S = PS.snowman; if (S && S.down > 0 && (S.down -= dt) <= 0) { S.mesh.visible = true; S.col.h = 1.6; }   // (the children have built it again)
}
// dad or Lili busy with a sled scene (ep5.js leaves them be)
export const dadSledBusy = () => !!(PS.scene && (PS.scene.kind === 'dad' || (PS.scene.kind === 'race' && PS.scene.dad && !PS.scene.dad.up)));
export const liliSledBusy = () => !!(PS.lili && (PS.scene && PS.scene.kind === 'race' || PS.lili.away));
export const angiFilming = () => !!(PS.scene && PS.scene.film > 0);
