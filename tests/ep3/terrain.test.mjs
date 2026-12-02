// 3. rész – a pálya adatai és a domborzat (node --test)
import test from 'node:test'; import assert from 'node:assert/strict';
import * as L from '../../src/ep3/layout.js';
import { buildTerrain, heightAt, canStep, jumpTarget, waterAt, matAt, MAT } from '../../src/ep3/terrain.js';
const T = buildTerrain(L);
test('a patak medre mélyebben van, mint a partja', () => { const [x, z] = L.STREAM.pts[3], [nx, nz] = L.STREAM.pts[4], d = Math.hypot(nx - x, nz - z), px = -(nz - z) / d, pz = (nx - x) / d; for (const s of [-1, 1]) assert.ok(heightAt(T, x, z) <= heightAt(T, x + px * 6 * s, z + pz * 6 * s) - 0.5); });   // (6 m from the bed, square to the stream)
test('a patakban 10–30 cm a víz', () => { const [x, z] = L.STREAM.pts[3]; const d = waterAt(T, x, z) - heightAt(T, x, z); assert.ok(d >= 0.1 && d <= 0.3, String(d)); });
test('a fennsík 8–10 m-rel magasabb, mint a tisztás', () => { const p = L.PLATEAU.pts, cx = p.reduce((s, q) => s + q[0], 0) / p.length, cz = p.reduce((s, q) => s + q[1], 0) / p.length; const d = heightAt(T, cx, cz) - heightAt(T, L.CLEARING.x, L.CLEARING.z); assert.ok(d >= 8 && d <= 10, String(d)); });
test('a tisztás sík (±0,25 m)', () => { const c = L.CLEARING; const hs = [[0, 0], [5, 0], [-5, 3], [0, -6]].map(([dx, dz]) => heightAt(T, c.x + dx, c.z + dz)); assert.ok(Math.max(...hs) - Math.min(...hs) <= 0.25); });
test('az ösvény végig járható (a ferrata nélkül)', () => { const pts = L.TRAIL.slice(0, L.TRAIL_FERRATA_INDEX + 1); for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25); for (let k = 1; k <= n; k++) { const t0 = (k - 1) / n, t1 = k / n; assert.ok(canStep(T, ax + (bx - ax) * t0, az + (bz - az) * t0, ax + (bx - ax) * t1, az + (bz - az) * t1), `elakad: ${i}/${k}`); } } });
test('a fennsíkon az ösvény a kilátóig járható', () => { const pts = L.TRAIL.slice(L.TRAIL_FERRATA_INDEX + 1); for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25); for (let k = 1; k <= n; k++) { const t0 = (k - 1) / n, t1 = k / n; assert.ok(canStep(T, ax + (bx - ax) * t0, az + (bz - az) * t0, ax + (bx - ax) * t1, az + (bz - az) * t1), `elakad: ${i}/${k}`); } } });
test('a fennsík pereméről nem lehet lelépni a mélybe', () => { const [x, , z] = L.FERRATA.pts.at(-1); assert.equal(canStep(T, x, z, x, z + 3), false); });
test('a térkép széléről nem lehet kilépni', () => { assert.equal(canStep(T, L.BOUNDS.x1 - 0.3, 0, L.BOUNDS.x1 + 0.5, 0), false); });
test('az átkelőknél ugrással át lehet jutni', () => { assert.equal(L.CROSSINGS.length, 3); for (const c of L.CROSSINGS) assert.ok(jumpTarget(T, c.x - Math.sin(c.dir) * 1.0, c.z - Math.cos(c.dir) * 1.0, c.dir) !== null); });
test('falnak ugorva nincs cél', () => { const [x, , z] = L.FERRATA.pts[0]; assert.equal(jumpTarget(T, x, z, L.FERRATA.wallHeading), null); });
test('a ferrata folytonos és a fennsíkra visz', () => { const p = L.FERRATA.pts; for (let i = 1; i < p.length; i++) assert.ok(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2]) <= 0.6, `ugrás: ${i}`); assert.ok(Math.abs(p.at(-1)[1] - heightAt(T, p.at(-1)[0], p.at(-1)[2])) < 0.3); assert.ok(Math.abs(p[0][1] - heightAt(T, p[0][0], p[0][2])) < 0.3); });
test('a kilátó és a sziklafal a pálya északkeleti részén (a kamerával szemben)', () => { assert.ok(L.LOOKOUT.x > 0 && L.LOOKOUT.z < 0); assert.ok(L.START.x < 0 && L.START.z > 0); });
test('az ösvény anyaga földút', () => { const [x, z] = L.TRAIL[2]; assert.equal(matAt(T, x, z), MAT.PATH); });
