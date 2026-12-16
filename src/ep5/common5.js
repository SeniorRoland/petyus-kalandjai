// Petyus kalandjai – 5. rész: ami a szánkódombon és az adventi vásárban is ugyanaz – Petyus gyalog (a friss hóban lassabb, a
// jégen csúszik), apa és anya lazán a nyomában (B: egészen mellé jönnek), a nézet léptetése. A helyszínek (ep5.js – a domb,
// market/market5.js – a vásár) a saját dolgaikat a W5 horgain adják meg; így a vásár nem húzza be a domb kódját.
import { updateFx } from '../actors.js';
import { updateCamera } from '../camera.js';
import { keys, touch } from '../input.js';
import { updateOcclusion } from '../occlude.js';
import { updateViewTurn } from '../viewturn.js';
import { CAM_FWD, CAM_RIGHT } from '../player.js';
import { G } from '../state.js';
import { camTarget } from '../scene.js';
import { say, updateBubbles } from '../ui.js';
import { $, damp, dampAngle, pick } from '../util.js';
import { collide } from '../world.js';
import { sStep } from '../audio.js';
import { MAT, heightAt, matAt, moveStep } from '../ep3/terrain.js';
import { fp, updateFpsCam3 } from '../ep3/fps3.js';

export const me = { y: 0, vx: 0, vz: 0, spd: 0, stepN: 0, place: '', lineT: 8, slip: 0, fall: 0, wob: 0 };
export const crumbs = [];   // Petyus's trail (the parents follow it)
// the place's own parts: its terrain, the floor of a hut, the people about (pushed apart), what mum and dad say where, what
// dad is busy with (a mischief has him: 'skip' – not moved here, 'update' – only his own update)
export const W5 = { T: null, floor: () => 0, bodies: () => [], others: () => [], lines: {}, lookAt: () => null, dadBusy: () => null, lookLine: null };
export function resetWalk5(x, z) {
  Object.assign(me, { vx: 0, vz: 0, spd: 0, fall: 0, wob: 0, place: '', lineT: 8 });
  me.y = heightAt(W5.T, x, z) + W5.floor(x, z); crumbs.length = 0; crumbs.push([x, z]); called = 0;
}

// ---------------------------------------------------------------- Petyus on foot (camera-relative, the 0.25 m steps)
// o: frozen – no walking (throwing a snowball, shaking a pine…), slow – a factor on his speed, pose(a) – his own pose on top
export function walkPetyus5(dt, o = {}) {
  const a = G.petike, T = W5.T;
  let ix = 0, iy = 0;
  if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
  if (keys.KeyW || keys.ArrowUp) iy += 1; if (keys.KeyS || keys.ArrowDown) iy -= 1;
  if (touch.active) { ix = touch.x; iy = touch.y; }
  let wx = CAM_RIGHT.x * ix + CAM_FWD.x * iy, wz = CAM_RIGHT.z * ix + CAM_FWD.z * iy;
  if (fp.on) {   // first person (fps3.js): forward / sideways where he looks, ← → turn
    if (keys.ArrowLeft) fp.yaw += 2.2 * dt; if (keys.ArrowRight) fp.yaw -= 2.2 * dt;
    if (keys.ArrowLeft || keys.ArrowRight) ix = (keys.KeyA ? -1 : 0) + (keys.KeyD ? 1 : 0);
    const fx = Math.sin(fp.yaw), fz = Math.cos(fp.yaw); wx = fx * iy - fz * ix; wz = fz * iy + fx * ix;
  }
  const m = matAt(T, a.pos.x, a.pos.z), ice = m === MAT.ICE, deep = m === MAT.SNOW;
  if (me.fall > 0) { me.fall -= dt; wx = wz = 0; }
  if (o.frozen) wx = wz = 0;
  const il = Math.hypot(wx, wz); if (il > 1) { wx /= il; wz /= il; }
  // fresh snow is slower than the trodden; on the ice (in boots, no skates) he slides: hardly gets going, hardly stops, hardly
  // turns – the old speed carries on –, his feet wander off sideways; a sharp turn or a stop at speed: down he goes
  const maxSp = (keys.ShiftLeft || keys.ShiftRight || touch.run ? 4.0 : 2.4) * (deep ? 0.85 : 1) * (o.slow ?? 1);
  const grip = ice ? (me.fall > 0 ? 0.9 : 0.45) : 10;
  if (ice && me.fall <= 0) {
    const sp0 = Math.hypot(me.vx, me.vz), turn = sp0 > 1e-3 && il > 0.1 ? (me.vx * wx + me.vz * wz) / (sp0 * Math.hypot(wx, wz)) : 1;
    if (sp0 > 1.9 && turn < -0.2 && Math.random() < dt * 2.5) { me.fall = 1.6; say(a, pick(['Hoppá!', 'Aúú, a fenekem!', 'Bumm!', 'Ez csúszik!']), 1.4); }
    me.wob += dt * 1.9; const w = 0.55 * Math.min(1, sp0 / 1.5 + 0.3);   // (the feet wander)
    me.vx += Math.sin(me.wob) * w * dt; me.vz += Math.cos(me.wob * 1.3) * w * dt;
  }
  me.vx = damp(me.vx, wx * maxSp, grip, dt); me.vz = damp(me.vz, wz * maxSp, grip, dt);
  const n = moveStep(T, a.pos, me.vx * dt, me.vz * dt);
  a.pos.x = n.x; a.pos.z = n.z;
  collide(a.pos, 0.22, 0, null);
  if (Math.abs(heightAt(T, a.pos.x, a.pos.z) - heightAt(T, n.x, n.z)) > 0.5) { a.pos.x = n.x; a.pos.z = n.z; }   // (pushed off a collider onto a step: back)
  for (const b of [...W5.bodies(), G.petya, G.angi, ...W5.others()]) {   // (the people about: he is pushed round them)
    if (!b) continue; const p = b.pos || b, dx = a.pos.x - p.x, dz = a.pos.z - p.z, d = Math.hypot(dx, dz);
    if (d < 0.5 && d > 1e-4) { a.pos.x = p.x + dx / d * 0.5; a.pos.z = p.z + dz / d * 0.5; }
  }
  const spd = Math.hypot(me.vx, me.vz), moving = spd > 0.15;
  me.spd = spd;
  if (moving && (!ice || il > 0.1)) a.targetHeading = Math.atan2(me.vx, me.vz);
  a.heading = dampAngle(a.heading, a.targetHeading, 10, dt);
  if (fp.on) a.heading = a.targetHeading = fp.yaw;
  me.y = damp(me.y, heightAt(T, a.pos.x, a.pos.z) + W5.floor(a.pos.x, a.pos.z), 14, dt);
  a.seatH = 0.02; a.sitTarget = me.fall > 0.5 ? 1 : 0;   // (a fall: sat down on the ice)
  a.animate(dt, moving && !(ice && il < 0.1) && a.sit < 0.05, spd);
  if (ice && a.sit < 0.05 && me.fall <= 0) { const w = Math.sin(G.clockT * 7) * 0.5; a.rig.sh[0].rotation.z = -0.7 + w * 0.3; a.rig.sh[1].rotation.z = 0.7 + w * 0.3; }   // (arms out for balance)
  if (o.pose) o.pose(a);
  a.sync(); a.rig.root.position.y = me.y;
  if (ice && spd > 2.2 && (me.slip -= dt) <= 0) { me.slip = 8; say(a, pick(['Hűű, de csúszik!', 'Wiii!', 'Vigyááázz!']), 1.4); }
  // footsteps: the snow crunches (the trodden softer)
  if (moving && !ice) {
    const k = Math.floor(a.phase / Math.PI);
    if (k !== me.stepN) { me.stepN = k; sStep('grass', spd > 3 ? 1 : 0); }
  }
  const last = crumbs.at(-1); if (!last || Math.hypot(a.pos.x - last[0], a.pos.z - last[1]) > 0.5) { crumbs.push([a.pos.x, a.pos.z]); if (crumbs.length > 600) crumbs.shift(); }
}

// ---------------------------------------------------------------- mum and dad: on his trail
// they let him roam: they watch from a few metres off, and set off after him only when he is well away (slack) –
// so he can get far enough (and behind dad) for a snowball; B (called) brings them right up to him
const FOLLOW = [{ who: 'petya', gap: 7, near: 1.3 }, { who: 'angi', gap: 8.5, near: 2.0 }], SLACK = 3;
let called = 0;
export function callParents() { called = 6; say(G.petike, pick(['Apa, anya, gyertek!', 'Gyertek már!', 'Ide nézzetek!']), 1.8); }
export const parentsCalled = () => called > 0;
function routeFor(a, gap) {
  const p = G.petike.pos;
  let k = crumbs.length - 1; while (k > 0 && Math.hypot(crumbs[k][0] - p.x, crumbs[k][1] - p.z) < gap) k--;
  let j = -1, best = 1e9; for (let i = 0; i <= k; i++) { const d = Math.hypot(crumbs[i][0] - a.pos.x, crumbs[i][1] - a.pos.z); if (d < best - 0.3 || (d < 1.5 && i > j)) { best = Math.min(best, d); j = i; } }
  const out = []; for (let i = Math.max(0, j); i <= k; i += 2) out.push(crumbs[i]); if (out.length && out.at(-1) !== crumbs[k]) out.push(crumbs[k]);
  return out;
}
// standing about, now and then they look away – at the place's sights (W5.lookAt: a heading or null) – for a few seconds
// (that's when a snowball can catch dad unawares: snowball5.js `dadSees`)
function lookAround(F, a, dt) {
  if (called) { F.look = 0; return false; }
  if (F.look > 0) { F.look -= dt; a.targetHeading = F.lookH; if (F.look <= 0) F.lookCd = 4 + Math.random() * 6; return true; }
  if ((F.lookCd = (F.lookCd ?? 3) - dt) > 0) return false;
  const p = G.petike.pos, toP = Math.atan2(p.x - a.pos.x, p.z - a.pos.z);
  F.look = 4 + Math.random() * 5; F.lookH = W5.lookAt(a, toP) ?? toP + Math.PI + (Math.random() - 0.5) * 2.2;   // (by default: away from him)
  if (F.who === 'petya' && W5.lookLine && Math.random() < 0.35) say(a, pick(W5.lookLine), 2.2);
  return true;
}
export function followParents5(dt) {
  const p = G.petike.pos; called = Math.max(0, called - dt);
  for (const F of FOLLOW) {
    if (F.who === 'petya') { const b = W5.dadBusy(); if (b === 'skip') continue; if (b === 'update') { G.petya.update(dt); continue; } }
    const a = G[F.who], dist = Math.hypot(p.x - a.pos.x, p.z - a.pos.z), gap = called ? F.near : F.gap;   // (called: they come right up to him)
    if (dist > 40) { const c = crumbs[Math.max(0, crumbs.length - 12)]; a.place(c[0], c[1]); a.path = null; }   // (left far behind: catch up off-screen)
    if (dist > gap + (called ? 0.9 : SLACK) && !a.path) { const r = routeFor(a, gap); if (r.length) a.walkTo(r, 2.4); }
    else if (a.path && dist < gap) a.path = null;
    if (a.path) a.speed = called || dist > gap + 6 ? 4.2 : dist > gap + 2.5 ? 3.4 : 2.4;   // (falling behind: they hurry)
    if (!a.path && !lookAround(F, a, dt)) a.targetHeading = Math.atan2(p.x - a.pos.x, p.z - a.pos.z);
    a.update(dt);
  }
  const d = G.petya, m = G.angi, dx = m.pos.x - d.pos.x, dz = m.pos.z - d.pos.z, dd = Math.hypot(dx, dz);
  if (dd < 0.7 && dd > 1e-4) { m.pos.x = d.pos.x + dx / dd * 0.7; m.pos.z = d.pos.z + dz / dd * 0.7; }
  // now and then a line (the place he is at)
  if ((me.lineT -= dt) <= 0) {
    me.lineT = 14 + Math.random() * 10;
    const who = Math.random() < 0.55 ? G.petya : G.angi, L = W5.lines[me.place];
    if (L) say(who, pick(L), 2.6);
  }
}

// ---------------------------------------------------------------- the view, the HUD's 📍 (every frame, at the step's end)
export function stepView5(dt, placeName) {
  if (G.mode === 'play') {
    const P = G.petike.pos, pl = placeName(P.x, P.z);
    if (pl !== me.place) { me.place = pl; const el = $('e5Place'); if (el) el.textContent = pl; }
  }
  camTarget.y = damp(camTarget.y, me.y, 3, dt);
  updateViewTurn(dt);
  updateFx(dt); updateCamera(dt); updateFpsCam3(); updateOcclusion(dt); updateBubbles(dt);
  if (G.toastT > 0) { G.toastT -= dt; if (G.toastT <= 0) $('toast').classList.remove('show'); }
  if (G.bigT > 0) { G.bigT -= dt; if (G.bigT <= 0) $('big').classList.remove('show'); }
}
