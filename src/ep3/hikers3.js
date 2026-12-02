// Petyus kalandjai – 3. rész: a többi túrázó. Csoportok az ösvényen (fiatal pár, család két gyerekkel, idős pár bottal, két
// barát, egy idős bácsi egyedül) – a túratábla és a via ferrata alja között járnak oda-vissza, a tisztáson megpihennek a rönkpadokon,
// a sziklafal alján felnéznek; ha Petyus mellett elhaladnak, köszönnek („Jó napot!”), és apa visszaköszön. A patakon libasorban
// kelnek át (a köveken). A tisztáson egy család piknikezik az egyik asztalnál.
import { Actor } from '../actors.js';
import { makePerson } from '../rigs.js';
import { G } from '../state.js';
import { say } from '../ui.js';
import { collide, partMesh } from '../world.js';
import { damp, dampAngle, pick } from '../util.js';
import * as L from './layout.js';
import { HIKE } from './world3.js';
import { floorAt } from './move3.js';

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

// ---------------------------------------------------------------- the people
function backpack(rig, col, small = false) {   // on the back of a voxel person (makePerson: the torso 0.86–1.38, ±0.125 deep)
  const k = small ? 0.8 : 1;
  rig.S.add(partMesh((b) => { b.bx(0, 0.84, -0.2 * k, 0.32 * k, 0.44 * k, 0.15 * k, col, 0, 0.03); b.bx(0, 1.15, -0.2 * k, 0.33 * k, 0.12, 0.16 * k, 0x2b2b2b, 0, 0); for (const sx of [-0.09, 0.09]) b.bx(sx, 0.9, 0.125, 0.04, 0.46, 0.02, 0x2b2b2b, 0, 0); }));
}
function stick(rig) {   // a walking stick in the right hand (it swings with the arm)
  rig.sh[0].add(partMesh((b) => { b.bx(0, -1.38, 0.06, 0.035, 0.92, 0.035, 0x6b4a2b, 0, 0); b.bx(0, -0.5, 0.06, 0.05, 0.06, 0.05, 0x3a2a1a, 0, 0); }));
}
function person(o, name) {
  const rig = makePerson({ dress: false, longHair: false, ...o });
  if (o.pack !== false) backpack(rig, o.pack ?? pick([0x2f4f7a, 0x7a2f2f, 0x3f6f3f, 0x5a5a5a, 0xc07a2a]), (o.scale || 1) < 0.8);
  if (o.stick) stick(rig);
  const a = new Actor(rig, name); a.stride = (o.scale || 1) < 0.8 ? 6 : 4.4;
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
  { speed: 0.75, s: 0.3, dir: 1, kind: 'old', who: [
    [{ shirt: 0x8a6a4a, pants: 0x5a5a4a, shoe: 0x3a2a1a, hair: 0xe8e8e8, glasses: true, hat: true, hatColor: 0x3d5a3d, stick: true }, 'Túrázó bácsi'],
    [{ shirt: 0xb5544a, pants: 0x4a4f57, shoe: 0x3a2a1a, hair: 0xb0b0b0, longHair: true, glasses: true, scale: 0.92, stick: true }, 'Túrázó néni'] ] },
  { speed: 1.6, s: 0.85, dir: -1, kind: 'young', who: [
    [{ shirt: 0x26272b, pants: 0x3a5a3a, shoe: 0x222222, hair: 0x1a1a1a, hat: true, hatColor: 0x3d405b }, 'Túrázó'],
    [{ shirt: 0xe07a2a, pants: 0x2b2f38, shoe: 0x222222, hair: 0xa0402a }, 'Túrázó'] ] },
  { speed: 0.85, s: 0.7, dir: 1, kind: 'old', who: [
    [{ shirt: 0x4a6a8a, pants: 0x4a4f57, shoe: 0x5a3a22, hair: 0xd8d8d8, glasses: true, hat: true, hatColor: 0x6b4a2b, stick: true }, 'Túrázó bácsi'] ] },
];
const HELLO = { young: ['Szia!', 'Sziasztok!', 'Csá!'], family: ['Jó napot!', 'Szép napot!'], old: ['Jó napot kívánok!', 'Jó napot! Szép idő van, ugye?', 'Csak óvatosan a köveken, fiam!'] };
const KIDS = ['Szia!', 'Te is a kilátóba mész?', 'Láttál már mókust?'];
const groups = [], picnic = [];

export function buildHikers() {
  groups.length = picnic.length = 0; HIKE.people = [];
  S_CLEAR = sNear(L.CLEARING.x, L.CLEARING.z); S_CROSS = L.CROSSINGS.map((c) => sNear(c.x, c.z));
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

export function updateHikers(dt) {
  const P = G.petike.pos;
  for (const g of groups) {
    const lead = g.members[0];
    // resting on the clearing / looking up at the rock face: standing (or sitting) for a while
    if (g.st !== 'walk') {
      g.t -= dt;
      if (g.t <= 0) { g.st = 'walk'; for (const m of g.members) if (m.bench) { m.bench.taken = false; m.bench = null; m.seated = false; m.a.sitTarget = 0; } }
    } else {
      g.s += g.dir * g.speed * dt;
      // the clearing: once per pass a rest on the benches (the old ones longer)
      if (!g.rested && Math.abs(g.s - S_CLEAR) < 0.3) { g.rested = true; rest(g); }
      if (Math.abs(g.s - S_CLEAR) > 6) g.rested = false;
      // the ends: the trailhead → turn back; the rock face's foot → look up, then back
      if (g.s >= LEN) { g.s = LEN; g.dir = -1; g.st = 'look'; g.t = R(6, 10); say(lead.a, pick(['Hű, de magas!', 'Ezt majd legközelebb…', 'Nézd, ott másznak fel!']), 2.6); }
      if (g.s <= 0) { g.s = 0; g.dir = 1; g.st = 'look'; g.t = R(4, 8); }
      if (G.mode === 'intro' && g.dir < 0 && g.s < S_CLEAR - 3) { g.dir = 1; }   // (during the opening film: not down the trail towards the car park)
    }
    // the members: one behind the other (lag), side by side where the trail is wide; single file at the crossings
    const cross = S_CROSS.some((c) => Math.abs(g.s - c) < 3.5);
    g.members.forEach((m, i) => {
      const a = m.a;
      if (m.bench) {   // to the bench (on the flat clearing: straight), then sit
        const b = m.bench, bx = b.x, bz = b.z, dx = bx - a.pos.x, dz = bz - a.pos.z, d = Math.hypot(dx, dz);
        if (!m.seated && d > 0.08) { const st = Math.min(d, 1.2 * dt); a.pos.x += dx / d * st; a.pos.z += dz / d * st; if (d > 0.6) collide(a.pos, 0.22, 0, null, true); a.targetHeading = Math.atan2(dx, dz); a.heading = dampAngle(a.heading, a.targetHeading, 8, dt); a.animate(dt, true, 1.2); a.sync(); a.rig.root.position.y = floorAt(a.pos.x, a.pos.z); return; }
        if (!m.seated) { m.seated = true; a.place(b.x, b.z, b.h); a.seatH = b.seatH; a.seatBase = b.base; a.sitTarget = 1; }
        a.animate(dt, false, 0); a.sync(); a.rig.root.position.y = b.base; return;
      }
      const sm = g.s - g.dir * (cross ? i * 1.0 : m.lag * 0.55), [px, pz, dx, dz] = at(sm);
      // step aside for Petyus (and dad) when they stand on the trail ahead
      let want = cross ? 0 : m.side;
      for (const o of [G.petike, G.petya]) { const ox = o.pos.x - px, oz = o.pos.z - pz; if (Math.hypot(ox, oz) < 1.6) { const sideOf = ox * -dz + oz * dx; want = sideOf > 0 ? -1.1 : 1.1; } }
      m.off = damp(m.off, want, 3, dt);
      let tx = px - dz * m.off, tz = pz + dx * m.off, mx = tx - a.pos.x, mz = tz - a.pos.z, d = Math.hypot(mx, mz);
      if (d > 0.5) { const st = Math.min(d, (g.speed + 0.8) * dt); tx = a.pos.x + mx / d * st; tz = a.pos.z + mz / d * st; }   // (back from the bench: walking, not a jump)
      const moving = (g.st === 'walk' || d > 0.5) && d > 0.01;
      a.pos.x = tx; a.pos.z = tz; collide(a.pos, 0.25, 0, null, true);   // (round the fire pit, the tables, a rock)
      if (moving) a.targetHeading = Math.atan2(mx, mz);
      else if (g.st === 'look' && g.s > LEN / 2) a.targetHeading = Math.atan2(L.FERRATA_WALL.nx * -1, L.FERRATA_WALL.nz * -1);
      a.heading = dampAngle(a.heading, a.targetHeading, 6, dt);
      a.animate(dt, moving, moving ? d / dt : 0); a.sync(); a.rig.root.position.y = floorAt(a.pos.x, a.pos.z);
    });
    // passing Petyus: a greeting (and dad answers)
    const dl = Math.hypot(lead.a.pos.x - P.x, lead.a.pos.z - P.z);
    if (!g.greeted && G.mode === 'play' && dl < 3.5 && g.st === 'walk') {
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
// on the clearing: each one on a free bench nearby, for a while
function rest(g) {
  g.st = 'rest'; g.t = g.kind === 'old' ? R(25, 40) : R(12, 22);
  for (const m of g.members) {
    let best = null, bd = 14; for (const b of HIKE.benches) { if (b.taken) continue; const d = Math.hypot(b.x - m.a.pos.x, b.z - m.a.pos.z); if (d < bd) { best = b; bd = d; } }
    if (!best) continue;
    best.taken = true; m.bench = best; m.seated = false;
  }
}
