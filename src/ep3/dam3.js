// Petyus kalandjai – 3. rész: „Patakgát” (4. csibészség).
// A patakparton, a lépőkövek közelében nagyobb kövek hevernek (E – felvétel, F – lerakás). Minden átkelőnél, a lépőkövek alatt
// (folyásirányban 1,8 m-re) van egy gát helye: ott F – a kő a gátba (5 kő kell). Ha kész, a víz a gát fölött ~4 mp alatt
// megemelkedik: a lépőkövek víz alá kerülnek, a partok széle is elázik. Aki ilyenkor átkel – a túrázók, apa –, beázik.
//   ★ kész a gát · ★★ egy túrázó beázik („Ez tegnap még nem volt itt!”) · ★★★ apa is („Na most már mindketten vizesek vagyunk.”).
// Két perc múlva a víz átszakítja a gátat: a kövek a mederbe gurulnak (onnan újra felvehetők), a víz visszahúzódik.
import * as THREE from 'three';
import { G } from '../state.js';
import { scene } from '../scene.js';
import { say } from '../ui.js';
import { colliders, partMesh } from '../world.js';
import { V3, pick } from '../util.js';
import { soundAt } from '../audio.js';
import { spawnFx } from '../actors.js';
import * as sfx from '../sfx.js';
import { award } from '../mischief.js';
import * as L from './layout.js';
import { heightAt, waterAt } from './terrain.js';
import { buildWater } from './terrainMesh.js';
import { HIKE, streamDist, trailDist } from './world3.js';
import { floorAt, me } from './move3.js';
import { setWet } from './outfit.js';

const SLOTS = [-0.88, -0.44, 0, 0.44, 0.88], RISE = 0.22, HOLD = 120;
const DM = { rocks: [], dams: [], flood: null, said: new Set(), dadWet: 0 };
export const DAM = DM;   // (debugging)

// the stream at (x, z): the nearest point of its middle line, and its direction (downstream: the points run north → south)
function streamAt(x, z) {
  const P = L.STREAM.pts; let best = Infinity, out = null;
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], [bx, bz] = P[i], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz), l = Math.sqrt(l2) || 1;
    if (d < best) { best = d; out = [px, pz, dx / l, dz / l]; }
  }
  return out;
}
const rockMesh = () => partMesh((b) => { b.bx(0, 0, 0, 0.3, 0.17, 0.26, 0x8d8a82, 0, 0.1); b.bx(0.02, 0.15, -0.01, 0.22, 0.08, 0.19, 0x9e9a90, 0, 0.1); b.bx(-0.08, 0.05, 0.08, 0.1, 0.08, 0.08, 0x6f6c66, 0, 0.1); });
export const carriedRock = rockMesh;   // (frogwc.js: the one in his hand)

export function buildDam() {
  for (const r of DM.rocks) r.mesh.removeFromParent();
  Object.assign(DM, { rocks: [], dams: [], flood: null, said: new Set(), dadWet: 0, hikerDone: false, firstTaken: false });
  const T = HIKE.T; let seed = 4242; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const clearOfStones = (x, z) => HIKE.stones.every((s) => Math.hypot(s.x - x, s.z - z) > 0.7);
  for (const c of L.CROSSINGS) {
    // the dam's place: 1.8 m downstream of the stones, across the stream
    const [sx, sz, ux, uz] = streamAt(c.x, c.z), [cx, cz, dx, dz] = streamAt(sx + ux * 1.8, sz + uz * 1.8);
    DM.dams.push({ x: cx, z: cz, ux: dx, uz: dz, nx: -dz, nz: dx, slots: SLOTS.map(() => null), done: false });
    // the loose rocks: on the two banks round the crossing (not on the trail, not in the water)
    for (let n = 0, k = 0; n < 200 && k < 7; n++) {
      const a = rnd() * 6.28, d = 2 + rnd() * 5, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d, sd = streamDist(x, z);
      if (sd < 1.5 || sd > 3.4 || trailDist(x, z) < 1.1 || !clearOfStones(x, z) || waterAt(T, x, z) !== -Infinity || DM.rocks.some((r) => Math.hypot(r.x - x, r.z - z) < 0.9)) continue;
      if (colliders.some((o) => (o.box ? x > o.x0 - 0.4 && x < o.x1 + 0.4 && z > o.z0 - 0.4 && z < o.z1 + 0.4 : Math.hypot(x - o.x, z - o.z) < o.r + 0.4))) continue;   // (not against a tree, a rock)
      addRock(x, z, rnd() * 6.28); k++;
    }
  }
}
function addRock(x, z, rot) {
  const m = rockMesh(); m.rotation.y = rot; scene.add(m);
  const r = { x, z, mesh: m, dam: null }; placeRock(r, x, z); DM.rocks.push(r); return r;
}
function placeRock(r, x, z, s = 1) { r.x = x; r.z = z; r.mesh.position.set(x, heightAt(HIKE.T, x, z), z); r.mesh.scale.setScalar(s); r.mesh.visible = true; }

// ---------- what E / F do (move3.js action3 asks)
export function damAction(p) {
  const c = me.carry;
  if (c && c.kind === 'rock') {
    const dm = damNear(p);
    if (dm) { const n = dm.slots.filter(Boolean).length; return { txt: `F – a kő a gátba (${n}/5)`, drop: () => intoDam(dm) }; }
    return { txt: streamDist(p.x, p.z) < 4 ? 'F – a kő lerakása · a gát helye: a lépőkövek alatt' : 'F – a kő lerakása', drop: dropRock };
  }
  if (c) return null;
  let best = null, bd = 0.8;
  for (const r of DM.rocks) { if (r.dam || r.held) continue; const d = Math.hypot(r.x - p.x, r.z - p.z); if (d < bd) { bd = d; best = r; } }
  if (best) return { txt: 'E – kő felvétele', use: () => takeRock(best) };
  return null;
}
const damNear = (p) => DM.dams.find((d) => !d.done && !DM.flood && Math.hypot(d.x - p.x, d.z - p.z) < 2.0) || null;
function takeRock(r) {
  r.held = true; r.mesh.visible = false; me.carry = { kind: 'rock', r };
  soundAt(r.x, r.z, () => sfx.stoneClack(), 0.8);
  if (!DM.firstTaken) { DM.firstTaken = true; say(G.petike, pick(['Hű, de nehéz!', 'Ez jó lesz valamire…', 'Egy szép nagy kő!']), 1.6); }
}
function dropRock() {
  const c = me.carry; if (!c || c.kind !== 'rock') return; me.carry = null;
  const a = G.petike, x = a.pos.x + Math.sin(a.heading) * 0.45, z = a.pos.z + Math.cos(a.heading) * 0.45, r = c.r;
  r.held = false; placeRock(r, x, z);
  if (waterAt(HIKE.T, x, z) > heightAt(HIKE.T, x, z)) { soundAt(x, z, () => sfx.stonePlunk(), 1); splashFx(x, z, 6); } else soundAt(x, z, () => sfx.thud(0.6), 1);
}
function intoDam(dm) {
  const c = me.carry; if (!c || c.kind !== 'rock') return; me.carry = null;
  const i = dm.slots.findIndex((s) => !s); if (i < 0) return;
  const r = c.r, o = SLOTS[i], x = dm.x + dm.nx * o, z = dm.z + dm.nz * o;
  r.held = false; r.dam = dm; dm.slots[i] = r; placeRock(r, x, z, 1.7); r.mesh.rotation.y = Math.atan2(dm.nx, dm.nz) + (Math.random() - 0.5) * 0.5;
  soundAt(x, z, () => { sfx.stonePlunk(); sfx.stoneClack(); }, 1); splashFx(x, z, 8);
  const n = dm.slots.filter(Boolean).length;
  if (n < 5) say(G.petike, n === 1 ? pick(['Ide egy kő…', 'Gátat építek!']) : n === 3 ? 'Még kettő!' : n === 4 ? 'Már csak egy kő kell!' : pick(['Még egy!', 'Ez is a helyére!']), 1.4);
  else { dm.done = true; startFlood(dm); }
}
function splashFx(x, z, n) { const y = waterAt(HIKE.T, x, z); for (let i = 0; i < n; i++) spawnFx(new V3(x, y + 0.02, z), new V3((Math.random() - 0.5) * 1.6, 1 + Math.random() * 1.4, (Math.random() - 0.5) * 1.6), 0x9cc8e8, 0.04, 0.6, 9); }

// ---------- the flood: the water behind the dam rises (T.water changes: everyone wades there), then the dam breaks
function startFlood(dm) {
  const T = HIKE.T, base = waterAt(T, dm.x, dm.z), top = base + RISE, cells = [];
  const fake = { x0: T.x0, z0: T.z0, cell: T.cell, cols: T.cols, rows: T.rows, water: new Float32Array(T.cols * T.rows).fill(-Infinity) };
  const i0 = Math.max(0, Math.floor((dm.x - 8 - T.x0) / T.cell)), i1 = Math.min(T.cols - 1, Math.floor((dm.x + 8 - T.x0) / T.cell));
  const j0 = Math.max(0, Math.floor((dm.z - 8 - T.z0) / T.cell)), j1 = Math.min(T.rows - 1, Math.floor((dm.z + 8 - T.z0) / T.cell));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const x = T.x0 + (i + 0.5) * T.cell, z = T.z0 + (j + 0.5) * T.cell, s = (x - dm.x) * dm.ux + (z - dm.z) * dm.uz, k = j * T.cols + i;
    if (s > 0.25 || s < -7 || Math.abs((x - dm.x) * dm.nx + (z - dm.z) * dm.nz) > 4.5 || streamDist(x, z) > 3.6 || T.h[k] >= top) continue;
    cells.push({ k, old: T.water[k], h: T.h[k] }); fake.water[k] = top;
  }
  const mesh = buildWater(fake); mesh.position.y = base - top; scene.add(mesh);
  DM.flood = { dm, base, top, level: base, cells, mesh, t: 0, st: 'rise', wet: new Set() };
  soundAt(dm.x, dm.z, () => sfx.waterRise(), 1.2);
  say(G.petike, pick(['Kész a gát! Nézd, apa, nő a víz!', 'Hihi… a lépőkövek eltűnnek!', 'Gátat építettem! Most jön a víz…']), 2.4);
  award('r3-gat', 1);
}
function setLevel(F, lv) {
  F.level = lv; const T = HIKE.T;
  for (const c of F.cells) T.water[c.k] = lv > c.h + 0.01 ? Math.max(c.old, lv) : c.old;
  F.mesh.position.y = lv - F.top; F.mesh.visible = lv > F.base + 0.01;
}
// someone standing in the risen water (deeper than the stones' tops)
function inFlood(x, z) { const F = DM.flood; return F && F.level > F.base + 0.12 && waterAt(HIKE.T, x, z) > floorAt(x, z) + 0.03 && F.cells.some((c) => c.k === cellK(x, z)); }
const cellK = (x, z) => { const T = HIKE.T; return Math.floor((z - T.z0) / T.cell) * T.cols + Math.floor((x - T.x0) / T.cell); };
const HIKER_WET = ['Hé! Ez tegnap még nem volt itt!', 'Jaj! Beázott a cipőm!', 'Hát ez meg?! Hova lettek a kövek?', 'Brr, de hideg!', 'Ki rakott ide egy tavat?!'];
const KID_WET = ['Juhú, pancsolunk!', 'Anya, nézd, tó lett!', 'Hihi, vizes lett a lábam!'];

export function damTick(dt) {
  const F = DM.flood, d = G.petya;
  // dad's boots dry slowly (as Petyus's)
  if (DM.dadWet > 0) { DM.dadWet = Math.max(0, DM.dadWet - dt / 150); setWet(d.rig, DM.dadWet); }
  if (!F) return;
  F.t += dt;
  if (F.st === 'rise') { setLevel(F, F.base + RISE * Math.min(1, F.t / 4)); if (F.t >= 4) { F.st = 'hold'; F.t = 0; } }
  else if (F.st === 'hold' && F.t > HOLD) { F.st = 'break'; F.t = 0; breakDam(F); }
  else if (F.st === 'break') { setLevel(F, F.top - RISE * Math.min(1, F.t / 3)); if (F.t >= 3) endFlood(F); return; }
  if (G.mode !== 'play') return;
  // who wades in it: the hikers (★★), dad (★★★)
  for (const a of HIKE.people || []) {
    if (F.wet.has(a) || !inFlood(a.pos.x, a.pos.z)) continue;
    F.wet.add(a); const kid = /^Kis/.test(a.name || '');
    say(a, pick(kid ? KID_WET : HIKER_WET), 2.4); soundAt(a.pos.x, a.pos.z, () => sfx.splash(0.6), 1); splashFx(a.pos.x, a.pos.z, 8);
    if (!DM.hikerDone) { DM.hikerDone = true; award('r3-gat', 2); setTimeout(() => say(G.petike, pick(['Hihihi!', 'Bocsánat! …Hihi.']), 1.4), 1400); }
  }
  if (!F.wet.has(d) && inFlood(d.pos.x, d.pos.z)) {
    F.wet.add(d); DM.dadWet = 1; setWet(d.rig, 1); soundAt(d.pos.x, d.pos.z, () => sfx.splash(0.8), 1); splashFx(d.pos.x, d.pos.z, 10);
    say(d, pick(['Hűű! Ez jéghideg!', 'Mi a…?! Honnan jött ez a víz?!']), 1.8);
    setTimeout(() => say(d, 'Na most már mindketten vizesek vagyunk. Gratulálok.', 3), 2000);
    award('r3-gat', 3);
  }
}
function breakDam(F) {
  const dm = F.dm; soundAt(dm.x, dm.z, () => sfx.damBreak(), 1.3); splashFx(dm.x, dm.z, 20);
  // the rocks: washed a little downstream, into the bed (they can be taken again)
  dm.slots.forEach((r, i) => { if (!r) return; r.dam = null; placeRock(r, dm.x + dm.ux * (1.5 + Math.random() * 2) + dm.nx * SLOTS[i] * 0.8, dm.z + dm.uz * (1.5 + Math.random() * 2) + dm.nz * SLOTS[i] * 0.8); });
  dm.slots = SLOTS.map(() => null); dm.done = false;
  if (Math.hypot(G.petike.pos.x - dm.x, G.petike.pos.z - dm.z) < 14) say(G.petike, pick(['Jaj, átszakadt a gát!', 'Na tessék, elvitte a víz…']), 2);
}
function endFlood(F) {
  const T = HIKE.T; for (const c of F.cells) T.water[c.k] = c.old;
  F.mesh.removeFromParent(); F.mesh.geometry.dispose(); DM.flood = null;
}
export const damReset = () => { if (DM.flood) endFlood(DM.flood); };
