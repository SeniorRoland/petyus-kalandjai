// Petyus kalandjai – 3. rész: a többi túrázó. Csoportok az ösvényen (fiatal pár, család két gyerekkel, idős pár bottal, két
// barát, egy idős bácsi egyedül) – a túratábla és a via ferrata alja között járnak oda-vissza, a tisztáson megpihennek a rönkpadokon,
// a sziklafal alján felnéznek; ha Petyus mellett elhaladnak, köszönnek („Jó napot!”), és apa visszaköszön. A patakon libasorban
// kelnek át (a köveken). A tisztáson egy család piknikezik az egyik asztalnál.
import { Actor } from '../actors.js';
import { makePerson } from '../rigs.js';
import { G } from '../state.js';
import { camTarget } from '../scene.js';
import { say } from '../ui.js';
import { colliders, partMesh } from '../world.js';
import { damp, dampAngle, pick } from '../util.js';
import * as L from './layout.js';
import { HIKE, keepOut } from './world3.js';
import { floorAt, me } from './move3.js';
import { OUT, outhouseFree, setDoor, setOutLock, shakeOuthouse } from './outhouse3.js';
import { soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { heightAt, waterAt } from './terrain.js';

const R = (a, b) => a + Math.random() * (b - a);
// the lower trail (the trailhead → the via ferrata's foot): its points and lengths
const PTS = L.TRAIL.slice(0, L.TRAIL_FERRATA_INDEX + 1), CUM = [0];
for (let i = 1; i < PTS.length; i++) CUM.push(CUM[i - 1] + Math.hypot(PTS[i][0] - PTS[i - 1][0], PTS[i][1] - PTS[i - 1][1]));
const LEN = CUM.at(-1);
function at(s) {   // → [x, z, dx, dz] (the direction along the trail)
  s = Math.max(0, Math.min(LEN, s)); let i = 1; while (i < CUM.length - 1 && CUM[i] < s) i++;
  const a = PTS[i - 1], b = PTS[i], d = CUM[i] - CUM[i - 1] || 1, u = (s - CUM[i - 1]) / d;
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, (b[0] - a[0]) / d, (b[1] - a[1]) / d];
}
const sNear = (x, z) => { let best = 0, bd = 1e9; for (let s = 0; s <= LEN; s += 0.5) { const [px, pz] = at(s), d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; best = s; } } return best; };
let S_CLEAR = 0, S_CROSS = [];

// ---------------------------------------------------------------- the lanes: where along the trail there is room to walk
// Every 0.5 m along the trail, the offsets across it (−2.6 … +2.6 m) that are free: no collider within 0.3 m (trees, rocks,
// benches, tables, the fire pit, the kiosk…), not a step up or down, not in the water (at the crossings: only the stones' line).
// A smooth middle line through the free offsets (CEN: a small dynamic programme – it never jumps, it never cuts through a
// thing) and the room on its two sides (LO / HI); the hikers walk inside it, so they never get stuck on a prop.
const LANE_STEP = 0.5, OFFS = []; for (let o = -2.6; o <= 2.61; o += 0.2) OFFS.push(Math.round(o * 10) / 10);
let CEN = [], LO = [], HI = [];
function clearAt(x, z, r = 0.3, own = null) {
  for (const c of colliders) {
    if (own && Math.hypot((c.box ? (c.x0 + c.x1) / 2 : c.x) - own[0], (c.box ? (c.z0 + c.z1) / 2 : c.z) - own[1]) < 0.35) continue;   // (the bench he is heading for)
    if (c.box) { if (x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) return false; }
    else if (Math.hypot(x - c.x, z - c.z) < c.r + r) return false;
  }
  return true;
}
function buildLanes() {
  const T = HIKE.T, n = Math.ceil(LEN / LANE_STEP) + 1, free = [];
  for (let k = 0; k < n; k++) {
    const s = k * LANE_STEP, [px, pz, dx, dz] = at(s), h0 = heightAt(T, px, pz), nearCross = S_CROSS.some((c) => Math.abs(s - c) < 2.5);
    free.push(OFFS.map((o) => {
      const x = px - dz * o, z = pz + dx * o;
      if (nearCross) return Math.abs(o) < 0.25;
      return clearAt(x, z) && Math.abs(heightAt(T, x, z) - h0) <= 0.5 && waterAt(T, x, z) === -Infinity;
    }));
  }
  // the middle line: the cheapest path over the samples (near the trail's middle, free, no jumps over 0.4 m per step)
  const N = OFFS.length, cost = OFFS.map((o, j) => (free[0][j] ? Math.abs(o) : 1e6)), back = [];
  for (let k = 1; k < n; k++) {
    const nc = new Array(N).fill(Infinity), bk = new Array(N).fill(0);
    for (let j = 0; j < N; j++) for (let i = Math.max(0, j - 2); i <= Math.min(N - 1, j + 2); i++) {
      const c = cost[i] + Math.abs(OFFS[j] - OFFS[i]) * 2 + (free[k][j] ? Math.abs(OFFS[j]) * 0.3 : 1e6);
      if (c < nc[j]) { nc[j] = c; bk[j] = i; }
    }
    back.push(bk); for (let j = 0; j < N; j++) cost[j] = nc[j];
  }
  const idx = new Array(n); idx[n - 1] = cost.indexOf(Math.min(...cost));
  for (let k = n - 1; k > 0; k--) idx[k - 1] = back[k - 1][idx[k]];
  CEN = idx.map((j) => OFFS[j]);
  // the room each side of it (the free run around the middle), the narrowest within ±1.5 m (so the room never jumps)
  const lo0 = [], hi0 = [];
  for (let k = 0; k < n; k++) { let a = idx[k], b = idx[k]; while (a > 0 && free[k][a - 1]) a--; while (b < N - 1 && free[k][b + 1]) b++; lo0.push(OFFS[a]); hi0.push(OFFS[b]); }
  LO = lo0.map((_, k) => Math.max(...lo0.slice(Math.max(0, k - 3), k + 4)));
  HI = hi0.map((_, k) => Math.min(...hi0.slice(Math.max(0, k - 3), k + 4)));
}
// the lane at s: the middle's offset and the room [lo, hi] (interpolated)
function laneAt(s) {
  const f = Math.max(0, Math.min(CEN.length - 1.001, s / LANE_STEP)), k = Math.floor(f), u = f - k;
  const L2 = (A) => A[k] + (A[k + 1] - A[k]) * u;
  return [L2(CEN), Math.min(L2(LO), L2(CEN)), Math.max(L2(HI), L2(CEN))];
}
// a straight walk across the clearing that does not go through a table: direct, or round a side point (or two).
// skip: the place it leads to – near = true: only that thing's own collider is left out (a bench: not the table in front of
// it); else everything within 1.2 m of it (the outhouse: its walls round the door)
function detour(ax, az, bx, bz, skip, near = false) {
  const ok = (x0, z0, x1, z1) => { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 0.25); for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; if ((near || !skip || Math.hypot(x - skip[0], z - skip[1]) > 1.2) && !clearAt(x, z, 0.25, near ? skip : null)) return false; } return true; };
  if (ok(ax, az, bx, bz)) return [[bx, bz]];
  const mx = (ax + bx) / 2, mz = (az + bz) / 2, d = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / d, nz = (bx - ax) / d;
  for (const k of [1.4, -1.4, 2.4, -2.4, 3.4, -3.4]) { const wx = mx + nx * k, wz = mz + nz * k; if (clearAt(wx, wz, 0.3) && ok(ax, az, wx, wz) && ok(wx, wz, bx, bz)) return [[wx, wz], [bx, bz]]; }
  // two side points: round a long table end to end (out to the side, along, back in)
  for (const k of [1.6, -1.6, 2.6, -2.6]) {
    const w1 = [ax + nx * k, az + nz * k], w2 = [bx + nx * k, bz + nz * k];
    if (clearAt(...w1, 0.3) && clearAt(...w2, 0.3) && ok(ax, az, ...w1) && ok(...w1, ...w2) && ok(...w2, bx, bz)) return [w1, w2, [bx, bz]];
  }
  return [[bx, bz]];   // (nothing better: straight – the furniture pushes him round it: keepOut)
}

// ---------------------------------------------------------------- the people
function backpack(rig, col, small = false) {   // on the back of a voxel person (makePerson: the torso 0.86–1.38, ±0.125 deep)
  const k = small ? 0.8 : 1;
  rig.S.add(partMesh((b) => { b.bx(0, 0.84, -0.2 * k, 0.32 * k, 0.44 * k, 0.15 * k, col, 0, 0.03); b.bx(0, 1.15, -0.2 * k, 0.33 * k, 0.12, 0.16 * k, 0x2b2b2b, 0, 0); for (const sx of [-0.09, 0.09]) b.bx(sx, 0.9, 0.125, 0.04, 0.46, 0.02, 0x2b2b2b, 0, 0); }));
}
function stick(rig) {   // a walking stick in the right hand (it swings with the arm)
  rig.stick = partMesh((b) => { b.bx(0, -1.38, 0.06, 0.035, 0.92, 0.035, 0x6b4a2b, 0, 0); b.bx(0, -0.5, 0.06, 0.05, 0.06, 0.05, 0x3a2a1a, 0, 0); });
  rig.sh[0].add(rig.stick);   // (leaves3.js: frightened, he drops it)
}
export function person(o, name) {   // (gags3.js: the man behind the bush)
  const rig = makePerson({ dress: false, longHair: false, ...o });
  if (o.pack !== false) backpack(rig, o.pack ?? pick([0x2f4f7a, 0x7a2f2f, 0x3f6f3f, 0x5a5a5a, 0xc07a2a]), (o.scale || 1) < 0.8);
  if (o.stick) stick(rig);
  const a = new Actor(rig, name); a.stride = (o.scale || 1) < 0.8 ? 6 : o.stick ? 6.4 : 4.4;   // (the old ones: short, careful steps)
  if (o.stick) a.swing = 0.42;
  return a;
}
// the groups: who, how fast, where on the trail they start, which way
const GROUPS = () => [
  { speed: 1.45, s: 0.12, dir: 1, kind: 'young', who: [
    [{ shirt: 0x3a86c8, pants: 0x2b2f38, shoe: 0x3a2a1a, hair: 0x5a3825, hat: true, hatColor: 0xf4a261 }, 'Túrázó srác'],
    [{ shirt: 0xd94f70, pants: 0x3c3c48, shoe: 0x3a2a1a, hair: 0xd8b45c, longHair: true, scale: 0.94 }, 'Túrázó lány'] ] },
  { speed: 1.05, s: 0.55, dir: -1, kind: 'family', who: [
    [{ shirt: 0x5a7a3a, pants: 0x4a4f57, shoe: 0x5a3a22, hair: 0x2b1d14 }, 'Apuka'],
    [{ shirt: 0x7a4a9a, pants: 0x3c4a5e, shoe: 0x5a3a22, hair: 0x8a5a2b, longHair: true, scale: 0.93 }, 'Anyuka'],
    [{ shirt: 0xf2c14e, pants: 0x3c4a5e, shoe: 0xe63946, hair: 0x8a5a2b, longHair: true, scale: 0.6, hat: true, hatColor: 0xe63946 }, 'Kislány'],
    [{ shirt: 0x2a9d8f, pants: 0x2b2f38, shoe: 0x222222, hair: 0x5a3825, scale: 0.66 }, 'Kisfiú'] ] },
  { speed: 0.5, s: 0.3, dir: 1, kind: 'old', who: [
    [{ shirt: 0x8a6a4a, pants: 0x5a5a4a, shoe: 0x3a2a1a, hair: 0xe8e8e8, glasses: true, hat: true, hatColor: 0x3d5a3d, stick: true }, 'Túrázó bácsi'],
    [{ shirt: 0xb5544a, pants: 0x4a4f57, shoe: 0x3a2a1a, hair: 0xb0b0b0, longHair: true, glasses: true, scale: 0.92, stick: true }, 'Túrázó néni'] ] },
  { speed: 1.6, s: 0.85, dir: -1, kind: 'young', who: [
    [{ shirt: 0x26272b, pants: 0x3a5a3a, shoe: 0x222222, hair: 0x1a1a1a, hat: true, hatColor: 0x3d405b }, 'Túrázó'],
    [{ shirt: 0xe07a2a, pants: 0x2b2f38, shoe: 0x222222, hair: 0xa0402a }, 'Túrázó'] ] },
  { speed: 0.55, s: 0.7, dir: 1, kind: 'old', who: [
    [{ shirt: 0x4a6a8a, pants: 0x4a4f57, shoe: 0x5a3a22, hair: 0xd8d8d8, glasses: true, hat: true, hatColor: 0x6b4a2b, stick: true }, 'Túrázó bácsi'] ] },
];
const HELLO = { young: ['Szia!', 'Sziasztok!', 'Csá!'], family: ['Jó napot!', 'Szép napot!'], old: ['Jó napot kívánok!', 'Jó napot! Szép idő van, ugye?', 'Csak óvatosan a köveken, fiam!'] };
const KIDS = ['Szia!', 'Te is a kilátóba mész?', 'Láttál már mókust?'];
const groups = [], picnic = [];
// signs3.js (the turned trail sign): a group at the trailhead may stop to talk it over ('ponder'), then go astray ('astray')
export const hikerHooks = { trailhead: null, group: null };
export const HIKERS = { groups, lanes: () => ({ CEN, LO, HI }), forceWc: () => { wcT = 0; } };   // (debugging)

export function buildHikers() {
  groups.length = picnic.length = 0; HIKE.people = [];
  S_CLEAR = sNear(L.CLEARING.x, L.CLEARING.z); S_CROSS = L.CROSSINGS.map((c) => sNear(c.x, c.z));
  buildLanes();
  for (const g of GROUPS()) {
    const members = g.who.map(([o, name], i) => {
      const a = person(o, name); HIKE.people.push(a);
      return { a, kid: (o.scale || 1) < 0.8, lag: i * 1.3, side: g.who.length === 1 ? 0 : (i % 2 ? 0.45 : -0.45), off: 0, bench: null };
    });
    groups.push({ ...g, s: S_CLEAR + 2 + g.s * (LEN - S_CLEAR - 2), members,   // (they start beyond the clearing: the opening film's trail is theirs later)
      st: 'walk', t: 0, rested: false, greeted: false, nextLook: R(30, 80) });
  }
  // the picnic: a family at the clearing's first table (the benches on its two sides)
  const tb = HIKE.benches.slice(0, 2);
  [[{ shirt: 0x3f6f9f, pants: 0x4a4f57, shoe: 0x5a3a22, hair: 0x5a3825, pack: false }, 'Piknikező apuka', 0, -0.35], [{ shirt: 0xd8a03a, pants: 0x3c4a5e, shoe: 0x5a3a22, hair: 0x2b1d14, longHair: true, scale: 0.93, pack: false }, 'Piknikező anyuka', 0, 0.35], [{ shirt: 0x8ac24a, pants: 0x2b2f38, shoe: 0xe63946, hair: 0xd8b45c, scale: 0.62, pack: false }, 'Kisfiú', 1, 0]].forEach(([o, name, bi, dx]) => {
    const b = tb[bi]; if (!b) return; b.taken = true;
    const a = person(o, name), x = b.x + Math.cos(b.h) * dx, z = b.z - Math.sin(b.h) * dx;
    a.place(x, z, b.h); a.seatH = b.seatH; a.seatBase = b.base; a.sit = a.sitTarget = 1; a.update(0.016);
    HIKE.people.push(a); picnic.push(a);
  });
}

let cullT = 0;
export function updateHikers(dt) {
  const P = G.petike.pos;
  if (G.mode === 'play') wcSchedule(dt);
  // far from the view: not drawn (they walk on all the same) – each one is a dozen meshes, twice with the shadow
  if ((cullT -= dt) <= 0) { cullT = 0.3; const far = 30 * Math.max(1, G.zoom || 1), c = HIKE.viewAt || camTarget; for (const a of HIKE.people) a.rig.root.visible = Math.abs(a.pos.x - c.x) < far && Math.abs(a.pos.z - c.z) < far && !(HIKE.viewAt && a === G.petike); }   // (HIKE.viewAt: what the lookout's telescope looks at – telescope3.js)
  for (const g of groups) {
    const lead = g.members[0];
    // resting on the clearing / looking up at the rock face: standing (or sitting) for a while
    if (g.st === 'waitwc') {   // one of them is at the outhouse: the others wait
      if (!g.members.some((m) => m.wc)) { g.st = 'walk'; g.t = 0; }
    } else if (g.st === 'ponder' || g.st === 'astray') {   // the trail sign (signs3.js)
      if (hikerHooks.group) hikerHooks.group(g, dt);
    } else if (g.st !== 'walk') {
      g.t -= dt;
      if (g.t <= 0) {
        g.st = 'walk';
        const [px, pz, dx, dz] = at(g.s), [cen] = laneAt(g.s), lx = px - dz * cen, lz = pz + dx * cen;   // (where the group's lane is now)
        for (const m of g.members) if (m.bench) { const b = m.bench, bh = behind(b); b.taken = false; m.bench = null; m.seated = false; m.a.sitTarget = 0; m.up = [b.x, b.z]; m.path = [bh, ...detour(bh[0], bh[1], lx, lz)]; }
      }
    } else if ((g.scareT = (g.scareT || 0) - dt) > 0) {   // frightened (leaves3.js): the group stops for a moment
    } else {
      g.s += g.dir * g.speed * dt;
      // the clearing: once per pass a rest on the benches (the old ones longer)
      if (!g.rested && Math.abs(g.s - S_CLEAR) < 0.3) { g.rested = true; rest(g); }
      if (Math.abs(g.s - S_CLEAR) > 6) g.rested = false;
      // the ends: the trailhead → turn back; the rock face's foot → look up, then back
      if (g.s >= LEN) { g.s = LEN; g.dir = -1; g.st = 'look'; g.t = R(6, 10); say(lead.a, pick(['Hű, de magas!', 'Ezt majd legközelebb…', 'Nézd, ott másznak fel!']), 2.6); }
      if (g.s <= 0) { g.s = 0; g.dir = 1; if (!(hikerHooks.trailhead && hikerHooks.trailhead(g))) { g.st = 'look'; g.t = R(4, 8); } }   // (the sign turned: they stop to think)
      if (G.mode === 'intro' && g.dir < 0 && g.s < S_CLEAR - 3) { g.dir = 1; }   // (during the opening film: not down the trail towards the car park)
    }
    // the members: one behind the other (lag), side by side where the trail is wide; single file at the crossings
    const cross = S_CROSS.some((c) => Math.abs(g.s - c) < 3.5);
    g.members.forEach((m, i) => {
      const a = m.a;
      if (m.wc) { wcStep(g, m, dt); return; }   // (at the outhouse)
      if (m.scare > 0) { scaredStep(m, dt); return; }   // (the leaf monster: leaves3.js)
      if (m.clap > 0) { clapStep(m, dt); return; }   // (dad up the via ferrata: ferrata3.js)
      if (m.bench && m.seated) { a.animate(dt, false, 0); a.sync(); a.rig.root.position.y = m.bench.base; return; }
      if (m.hold > 0) { m.hold -= dt; a.animate(dt, false, 0); a.sync(); a.rig.root.position.y = floorAt(a.pos.x, a.pos.z); return; }   // (waiting for his turn: the trail sign's detour, one after the other)
      // a short walk of its own: to a bench (from behind it), out from it again – then the lane
      if (m.path && m.path.length) {
        if (a.sit > 0.02) { a.animate(dt, false, 0); a.sync(); a.rig.root.position.y = a.seatBase; return; }   // (still getting up)
        const [tx, tz] = m.path[0], dx = tx - a.pos.x, dz = tz - a.pos.z, d = Math.hypot(dx, dz), sp = Math.min(g.speed, 1.1), st = Math.min(d, sp * dt);
        if (d > 1e-3) { a.pos.x += dx / d * st; a.pos.z += dz / d * st; a.targetHeading = Math.atan2(dx, dz); }
        const own = m.bench ? [m.bench.x, m.bench.z] : m.path.length > 1 ? m.up : null;   // (sitting down / getting up: his own bench lets him through)
        const bx0 = a.pos.x, bz0 = a.pos.z;
        if (!(m.bench && m.path.length === 1 && d < 0.9)) keepOut(a.pos, 0.28, own);   // (only the last step onto his own bench goes into it)
        m.stuckT = Math.hypot(a.pos.x - bx0 + dx / Math.max(d, 1e-6) * st, a.pos.z - bz0 + dz / Math.max(d, 1e-6) * st) < st * 0.25 && d > 0.4 ? (m.stuckT || 0) + dt : 0;
        if (m.stuckT > 1.2) {   // pressed against a table: a new way round it to the same point (the bench: from behind again)
          m.stuckT = 0; m.replan = (m.replan || 0) + 1;
          if (m.replan > 3) { m.replan = 0; if (m.bench) { m.bench.taken = false; m.bench = null; } m.path = null; m.up = null; return; }   // (no way through: he gives it up, back to the lane)
          const end = m.bench && m.path.length === 1 ? behind(m.bench) : m.path[0], way = detour(a.pos.x, a.pos.z, end[0], end[1], own, !!own);
          m.path.splice(0, m.bench && m.path.length === 1 ? 0 : 1, ...way);
        }
        a.heading = dampAngle(a.heading, a.targetHeading, 8, dt); a.animate(dt, true, sp); a.sync(); a.rig.root.position.y = floorAt(a.pos.x, a.pos.z);
        if (Math.hypot(tx - a.pos.x, tz - a.pos.z) <= 0.05 || (d <= st + 1e-3 && Math.hypot(tx - a.pos.x, tz - a.pos.z) < 0.4)) { m.path.shift(); m.replan = 0; if (!m.path.length) m.up = null; if (!m.path.length && m.bench) { const b = m.bench; m.seated = true; a.place(b.x, b.z, b.h); a.seatH = b.seatH; a.seatBase = b.base; a.sitTarget = 1; } }
        return;
      }
      if (g.st === 'ponder' || g.st === 'astray') {   // (at the trail sign: standing, looking at it)
        if (m.face != null) a.targetHeading = m.face; a.heading = dampAngle(a.heading, a.targetHeading, 5, dt);
        a.animate(dt, false, 0); a.sync(); a.rig.root.position.y = floorAt(a.pos.x, a.pos.z); return;
      }
      const sm = g.s - g.dir * (cross ? i * 1.0 : m.lag * 0.55), [px, pz, dx, dz] = at(sm), [cen, lo, hi] = laneAt(sm);
      // side by side where there is room; stepping aside for Petyus (and dad) on the trail ahead – always inside the free lane
      let want = cross ? 0 : m.side;
      for (const o of me.hide ? [G.petya] : [G.petike, G.petya]) { const ox = o.pos.x - px, oz = o.pos.z - pz; if (Math.hypot(ox, oz) < 1.6) { const sideOf = ox * -dz + oz * dx - cen; want = sideOf > 0 ? -1.1 : 1.1; } }
      m.off = damp(m.off, Math.max(lo + 0.05 - cen, Math.min(hi - 0.05 - cen, want)), 3, dt);
      const off = Math.max(lo, Math.min(hi, cen + m.off));
      let tx = px - dz * off, tz = pz + dx * off;
      const mx = tx - a.pos.x, mz = tz - a.pos.z, d = Math.hypot(mx, mz);
      // never faster than his own pace (a little more to catch up): no gliding, no jumps when the group turns round
      const maxSt = g.speed * (d > 0.4 ? 1.5 : 1.25) * dt, stepLen = Math.min(d, maxSt);
      if (d > 1e-6) { tx = a.pos.x + mx / d * stepLen; tz = a.pos.z + mz / d * stepLen; }
      const moving = stepLen > g.speed * 0.15 * dt;
      a.pos.x = tx; a.pos.z = tz; keepOut(a.pos, 0.28);   // (the lane is clear of the furniture; this keeps him off it when catching up)
      if (moving) a.targetHeading = Math.atan2(mx, mz);
      else if (g.st === 'look' && g.s > LEN / 2) a.targetHeading = Math.atan2(L.FERRATA_WALL.nx * -1, L.FERRATA_WALL.nz * -1);
      a.heading = dampAngle(a.heading, a.targetHeading, 6, dt);
      a.animate(dt, moving, moving ? stepLen / dt : 0); a.sync(); a.rig.root.position.y = floorAt(a.pos.x, a.pos.z);   // (the legs: as fast as he really goes)
    });
    // passing Petyus: a greeting (and dad answers)
    const dl = Math.hypot(lead.a.pos.x - P.x, lead.a.pos.z - P.z);
    if (!g.greeted && G.mode === 'play' && dl < 3.5 && g.st === 'walk' && !me.hide) {   // (hidden in the leaves: they don't see him)
      g.greeted = true; say(lead.a, pick(HELLO[g.kind]), 2.4);
      const kid = g.members.find((m) => m.kid); if (kid) setTimeout(() => say(kid.a, pick(KIDS), 2.2), 1400);
      if (Math.hypot(G.petya.pos.x - P.x, G.petya.pos.z - P.z) < 9) setTimeout(() => say(G.petya, pick(['Jó napot!', 'Jó napot kívánok!', 'Szép napot!']), 2), 900);
    }
    if (dl > 15) g.greeted = false;
  }
  // the picnic: a word now and then
  for (const a of picnic) { a.animate(dt, false, 0); a.sync(); a.rig.root.position.y = a.seatBase; }
  if (picnic.length && G.mode === 'play' && Math.random() < dt / 14 && Math.hypot(picnic[0].pos.x - P.x, picnic[0].pos.z - P.z) < 12) {
    const k = Math.floor(Math.random() * picnic.length);
    say(picnic[k], pick(k === 2 ? ['Anya, kérek még egy szendvicset!', 'Megyünk a kilátóba?', 'Ott egy mókus!'] : ['Kérsz még teát?', 'Finom ez a pogácsa a büféből.', 'Pihenjünk még egy kicsit.']), 2.6);
  }
}
// behind a bench (where you step over it to sit down: the table, if any, is in front)
const behind = (b) => [b.x - Math.sin(b.h) * 0.6, b.z - Math.cos(b.h) * 0.6];
// on the clearing: each one on a free bench nearby, for a while
function rest(g) {
  g.st = 'rest'; g.t = g.kind === 'old' ? R(25, 40) : R(12, 22);
  for (const m of g.members) {
    let best = null, bd = 14; for (const b of HIKE.benches) { if (b.taken) continue; const d = Math.hypot(b.x - m.a.pos.x, b.z - m.a.pos.z); if (d < bd) { best = b; bd = d; } }
    if (!best) continue;
    best.taken = true; m.bench = best; m.seated = false;
    const bh = behind(best); m.path = [...detour(m.a.pos.x, m.a.pos.z, bh[0], bh[1], [best.x, best.z], true), [best.x, best.z]];
  }
}

// ---------------------------------------------------------------- the outhouse: the hikers use it too
// Now and then one of a group near the clearing goes: to the door, opens it, in, shuts it, sits; a while later out again
// (the group waits). If it is shut from outside (Petyus's turn-button) when they want out: banging, then they force it.
// The frog prank (frogwc.js) breaks into this with wcEvent('panic' | 'flee').
let wcT = 40, wcMember = null;
const DOOR_FRONT = () => [OUT.x, OUT.z + OUT.W + 0.9], INSIDE = () => [OUT.x, OUT.z + 0.15];
export const wcOccupant = () => (wcMember && wcMember.wc && ['sit', 'trapped', 'panic'].includes(wcMember.wc.st) ? wcMember.a : null);
export const wcBusy = () => !!wcMember;
function wcSchedule(dt) {
  if (wcMember || (wcT -= dt) > 0) return;
  wcT = 5;   // (nobody now: look again soon)
  if (!outhouseFree()) return;
  const cands = [];
  for (const g of groups) {
    if (g.st !== 'walk' && g.st !== 'rest') continue;
    for (const m of g.members) if (!m.kid && !m.bench && !m.path?.length && Math.hypot(m.a.pos.x - OUT.x, m.a.pos.z - OUT.z) < 28) cands.push([g, m]);
  }
  if (!cands.length) return;
  const [g, m] = pick(cands);
  wcMember = m; g.st = 'waitwc'; wcT = R(45, 80);
  const df = DOOR_FRONT(); m.wc = { st: 'go', t: 0, path: detour(m.a.pos.x, m.a.pos.z, df[0], df[1], [OUT.x, OUT.z]) };
  if (Math.random() < 0.5) say(m.a, pick(['Mindjárt jövök!', 'Bocsánat, egy perc…', 'Ott egy budi! Megvárjatok?']), 2);
}
// walking a little path (the member's own): true when there
function walkWc(m, pts, sp, dt) {
  const a = m.a; if (!pts.length) return true;
  const [tx, tz] = pts[0], dx = tx - a.pos.x, dz = tz - a.pos.z, d = Math.hypot(dx, dz), st = Math.min(d, sp * dt);
  const x0 = a.pos.x, z0 = a.pos.z;
  if (d > 1e-3) { a.pos.x += dx / d * st; a.pos.z += dz / d * st; a.targetHeading = Math.atan2(dx, dz); }
  if (Math.hypot(a.pos.x - OUT.x, a.pos.z - OUT.z) > 1.6) {   // (out on the clearing: round the benches and tables, not through them – inside the outhouse the seat is his)
    keepOut(a.pos, 0.28);
    m.wcStuck = Math.hypot(a.pos.x - x0, a.pos.z - z0) < st * 0.25 && d > 0.4 ? (m.wcStuck || 0) + dt : 0;
    if (m.wcStuck > 1) { m.wcStuck = 0; m.wcTry = (m.wcTry || 0) + 1; if (m.wcTry > 3) { m.wcTry = 0; pts.shift(); } else pts.splice(0, 1, ...detour(a.pos.x, a.pos.z, tx, tz, null)); return !pts.length; }   // (a way round; after a few tries: on to the next point)
  }
  a.heading = dampAngle(a.heading, a.targetHeading, 9, dt); a.animate(dt, true, sp); a.sync(); a.rig.root.position.y = floorAt(a.pos.x, a.pos.z);
  if (Math.hypot(tx - a.pos.x, tz - a.pos.z) <= 0.05 || (d <= st + 1e-3 && Math.hypot(tx - a.pos.x, tz - a.pos.z) < 0.4)) pts.shift();
  return !pts.length;
}
function standStill(a, dt, face) { if (face !== undefined) a.targetHeading = face; a.heading = dampAngle(a.heading, a.targetHeading, 6, dt); a.animate(dt, false, 0); a.sync(); a.rig.root.position.y = a.sit > 0 ? a.seatBase : floorAt(a.pos.x, a.pos.z); }
function wcDone(m) { if (OUT.occupant === m.a) OUT.occupant = null; OUT.npcIn = false; m.wc = null; m.path = null; if (wcMember === m) wcMember = null; }
function wcStep(g, m, dt) {
  const w = m.wc, a = m.a; w.t += dt;
  switch (w.st) {
    case 'go':   // to the door
      if (walkWc(m, w.path, Math.min(g.speed, 1.1), dt)) {
        if (!outhouseFree()) { say(a, pick(['Foglalt…', 'Na, majd később.']), 1.6); w.st = 'back'; break; }
        if (!OUT.wantOpen) setDoor(true);
        w.st = 'enter'; w.t = 0; w.path = [INSIDE()]; OUT.npcIn = true;
      }
      break;
    case 'enter':   // in, shut the door, sit down
      if (w.t < 0.6) { standStill(a, dt, Math.PI); break; }
      if (walkWc(m, w.path, 1.0, dt)) {
        setDoor(false); OUT.occupant = a; OUT.occupantT = 0;
        const s = OUT.seat; a.place(s.x, s.z, s.h); a.seatH = s.seatH; a.seatBase = s.base; a.sitTarget = 1; OUT.lidWant = 1;
        w.st = 'sit'; w.t = 0; w.stay = R(16, 24);
      }
      break;
    case 'sit':
      OUT.occupantT = w.t; standStill(a, dt);
      if (w.t > w.stay) {
        if (OUT.outLock) { w.st = 'trapped'; w.t = 0; w.bangT = 0; a.sitTarget = 0; break; }
        a.sitTarget = 0; OUT.lidWant = 0; w.st = 'leave'; w.t = 0;
      }
      break;
    case 'trapped':   // shut in from outside: banging, shouting – after a while forcing the door
      standStill(a, dt, a.sit > 0.5 ? undefined : 0);
      if ((w.bangT -= dt) <= 0) { w.bangT = R(1.8, 2.6); soundAtDoor(() => sfx.knock()); say(a, pick(['Hé! Ki zárt be?!', 'Kiengedne valaki?!', 'HAHÓ! Bent vagyok!']), 1.8); shakeOuthouse(0.04); }
      if (!OUT.outLock) { w.st = 'leave'; w.t = 0.6; break; }
      if (w.t > 14) { setOutLock(false, true); say(a, 'Na végre!', 1.6); w.st = 'leave'; w.t = 0.6; }
      break;
    case 'leave':   // up, the door open, out, the door shut behind
      if (w.t < 0.6) { standStill(a, dt); break; }
      if (!w.path || !w.path.length) { if (!OUT.wantOpen) setDoor(true); w.path = [[OUT.x, OUT.z + 0.5], DOOR_FRONT()]; }
      if (walkWc(m, w.path, 1.0, dt)) { setDoor(false); w.st = 'back'; }
      break;
    case 'panic':   // the frog (not shut in): screaming, bursts out of the door – and away
      if (w.t < 0.35) { standStill(a, dt); break; }
      if (!w.path || !w.path.length) {
        a.sitTarget = 0; a.sit = 0; if (!OUT.wantOpen) setDoor(true, true);
        const [fx, fz] = DOOR_FRONT(); w.path = [[OUT.x, OUT.z + 0.5], [fx, fz], [fx + 6, fz + 7]];
      }
      armsUp(a);
      if (walkWc(m, w.path, 3.6, dt)) { w.st = 'back'; }
      break;
    case 'flee':   // the walls have fallen: off the seat, and run
      if (w.t < 0.2) { standStill(a, dt); break; }
      if (!w.path || !w.path.length) { a.sitTarget = 0; a.sit = 0; w.path = [[OUT.x + 0.4, OUT.z + 1.2], [OUT.x + 8, OUT.z + 6]]; }
      armsUp(a);
      if (walkWc(m, w.path, 3.8, dt)) { w.st = 'back'; }
      break;
    case 'back':   // done: back into the lane (the lane walk catches up)
      wcDone(m);
      break;
  }
}
// ---------------------------------------------------------------- the leaf monster (leaves3.js): a fright
const SCARED = { young: ['ÁÁÁÁ! Mi ez?!', 'Jézusom! Egy avarszörny!!', 'Hű, a frászt hoztad rám!'], family: ['Jaj! De megijesztettél!', 'Hű! A szívbajt hoztad rám, kisfiam!', 'Szent ég! Mi volt ez?!'], old: ['Jaj, a szívem!!', 'Uram atyám! Ilyet nem szabad, kisfiam!', 'Hogy az a… Majdnem elestem!'] };
const KID_SCARED = ['Hahaha! Még egyszer!', 'Én is akarok avarszörny lenni!', 'Ez nagyon vicces volt!'];
// he (or she) jumps, throws the hands up, steps back – a word; the old ones drop the stick (and pick it up again). false: not now
export function scareHiker(a, x, z) {
  for (const g of groups) for (const m of g.members) {
    if (m.a !== a) continue;
    if (m.wc || m.scare > 0) return false;
    const seated = !!(m.bench && m.seated);
    m.scare = 2.6; m.scareSeated = seated; g.scareT = Math.max(g.scareT || 0, 2.8);
    const dx = a.pos.x - x, dz = a.pos.z - z, d = Math.hypot(dx, dz) || 1; m.scareV = [dx / d, dz / d];
    a.targetHeading = Math.atan2(-dx, -dz);
    say(a, pick(m.kid ? KID_SCARED : SCARED[g.kind]), 2.4);
    if (!m.kid) soundAt(a.pos.x, a.pos.z, () => sfx.scream(), 1);
    const st = a.rig.stick;
    if (st && st.parent && !seated) {   // the stick: out of his hand, onto the ground
      const th = a.heading + 0.8, cx = a.pos.x + Math.sin(a.heading + 1.6) * 0.45, cz = a.pos.z + Math.cos(a.heading + 1.6) * 0.45;
      st.removeFromParent(); m.dropped = st; st.rotation.order = 'YXZ'; st.rotation.set(Math.PI / 2, th, 0);   // (laid down, then turned: its middle by his feet)
      st.position.set(cx + Math.sin(th) * 1.38, floorAt(cx, cz) + 0.08, cz + Math.cos(th) * 1.38); a.rig.root.parent.add(st);
      soundAt(cx, cz, () => sfx.thud(), 0.6);
    }
    return true;
  }
  return false;
}
function scaredStep(m, dt) {
  const a = m.a, u = 2.6 - m.scare; m.scare -= dt;
  if (!m.scareSeated && u < 0.45) { a.pos.x += m.scareV[0] * dt * 1.6; a.pos.z += m.scareV[1] * dt * 1.6; keepOut(a.pos, 0.28); }   // (a jump back)
  a.heading = dampAngle(a.heading, a.targetHeading, 10, dt);
  a.animate(dt, false, 0); a.sync();
  if (u < 1.6 && !m.kid) armsUp(a); else if (m.kid && u < 1.6) { const r = a.rig; r.sh[0].rotation.x = r.sh[1].rotation.x = -0.6 + Math.sin(G.clockT * 14) * 0.3; if (r.apply) r.apply(); }   // (the kids: clapping, laughing)
  const base = m.scareSeated ? m.bench.base : floorAt(a.pos.x, a.pos.z);
  a.rig.root.position.y = base + (!m.scareSeated && u < 0.45 ? Math.sin(u / 0.45 * Math.PI) * 0.35 : 0);
  if (m.scare <= 0 && m.dropped) {   // back into his hand
    const st = m.dropped; m.dropped = null; st.removeFromParent(); st.position.set(0, 0, 0); st.rotation.order = 'XYZ'; st.rotation.set(0, 0, 0); a.rig.sh[0].add(st);
    say(a, pick(['Na, hol a botom…', 'Ezek a mai gyerekek…', 'Megvan a botom.']), 1.8);
  }
}
// applause (ferrata3.js: dad made it up the rock face): the hikers within r of (x, z) stop, turn to the point and clap. → how many
export function applaud(x, z, r, kind = 'clap') {   // (kind 'shout': they look up and shake a fist – echo3.js)
  let n = 0;
  for (const g of groups) for (const m of g.members) {
    const a = m.a; if (m.wc || m.scare > 0 || Math.hypot(a.pos.x - x, a.pos.z - z) > r) continue;
    m.clap = 3.6 + Math.random() * 0.8; m.clapAt = [x, z]; m.clapKind = kind; g.scareT = Math.max(g.scareT || 0, m.clap + 0.2); n++;
    const lines = kind === 'shout' ? (m.kid ? ['Hahó! Hahóóó!', 'Én is kiabálhatok?'] : ['CSEND LEGYEN!', 'Ne kiabálj, kisfiam!', 'Itt túrázni kell, nem ordítani!', 'Halljuk, halljuk!', 'Elég már!']) : (m.kid ? ['Hurrá! Felért a bácsi!', 'Bravó!!'] : ['Bravó!', 'Ügyes, apuka!', 'Gratulálunk!', 'Szép volt!']);
    if (n <= (kind === 'shout' ? 3 : 2)) setTimeout(() => say(a, pick(lines), 2), 300 + n * 500);
  }
  return n;
}
function clapStep(m, dt) {
  const a = m.a, seated = !!(m.bench && m.seated); m.clap -= dt;
  a.targetHeading = Math.atan2(m.clapAt[0] - a.pos.x, m.clapAt[1] - a.pos.z); a.heading = dampAngle(a.heading, a.targetHeading, 6, dt);
  a.animate(dt, false, 0); a.sync();
  const r = a.rig, k = Math.abs(Math.sin(G.clockT * 11 + a.pos.x));
  if (m.clapKind === 'shout') { r.sh[0].rotation.x = -2.7 + Math.sin(G.clockT * 16 + a.pos.z) * 0.25; r.sh[0].rotation.z = 0.15; r.sh[1].rotation.x = -0.15; r.sh[1].rotation.z = -0.1; }   // (a fist up, shaking)
  else for (let i = 0; i < 2; i++) { r.sh[i].rotation.x = -1.25; r.sh[i].rotation.y = 0; r.sh[i].rotation.z = (i ? 1 : -1) * (0.05 + 0.3 * k); }
  if (r.apply) r.apply();
  a.rig.root.position.y = seated ? m.bench.base : floorAt(a.pos.x, a.pos.z);
}
// the dam (dam3.js): wading where the water rose – a word, once per flood
export function hikerGroupOf(a) { for (const g of groups) if (g.members.some((m) => m.a === a)) return g; return null; }
function armsUp(a) { const r = a.rig, t = G.clockT; r.sh[0].rotation.x = -2.6 + Math.sin(t * 18) * 0.4; r.sh[1].rotation.x = -2.6 + Math.sin(t * 18 + 2) * 0.4; if (r.apply) r.apply(); }
const soundAtDoor = (fn) => soundAt(OUT.x, OUT.z + 0.6, fn, 1);
// the frog prank (frogwc.js): 'panic' – it croaked, they run out (not shut in) / sit there screaming (shut in); 'flee' – the walls fell
export function wcEvent(kind) {
  const m = wcMember; if (!m || !m.wc) return;
  if (kind === 'panic') { if (OUT.outLock) { m.wc.st = 'trapped'; m.wc.t = -100; m.wc.bangT = 0; } else { m.wc.st = 'panic'; m.wc.t = 0; m.wc.path = null; OUT.occupant = null; } }
  if (kind === 'flee') { m.wc.st = 'flee'; m.wc.t = 0; m.wc.path = null; OUT.occupant = null; }
}
