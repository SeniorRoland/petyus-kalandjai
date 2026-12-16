// 5. rész – a szánkódomb: a domborzat (node --test)
import test from 'node:test'; import assert from 'node:assert/strict';
import * as L from '../../src/ep5/layout.js';
import { buildTerrain5, inPond } from '../../src/ep5/terrain5.js';
import { MAT, canStep, heightAt, matAt } from '../../src/ep3/terrain.js';
import { faceCount } from '../../src/ep3/terrainMesh.js';
const T = buildTerrain5(L);
const walkable = (pts) => { for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25); for (let k = 1; k <= n; k++) { const t0 = (k - 1) / n, t1 = k / n; if (!canStep(T, ax + (bx - ax) * t0, az + (bz - az) * t0, ax + (bx - ax) * t1, az + (bz - az) * t1)) return `${i}/${k}`; } } return null; };
test('a domb teteje 9 m, a lába sík', () => { assert.equal(heightAt(T, 0, -45), L.HILL.h); assert.equal(heightAt(T, -30, 30), 0); });
test('a szánkópályák letaposott hóból vannak, végig felsétálhatók', () => { for (const r of L.RUNS) { assert.equal(matAt(T, r.x, -10), MAT.TRACKS); assert.equal(walkable([[r.x, L.RUN_Z[1]], [r.x, L.RUN_Z[0]]]), null); } });
test('a meredek pályán bucka van', () => { const B = L.BUMP; assert.ok(heightAt(T, B.x, B.z) - heightAt(T, B.x - 4, B.z) >= 0.5); });
test('a tó jég, a parkolóból a büfén át a pályák aljáig el lehet sétálni', () => { assert.equal(matAt(T, L.POND.x, L.POND.z), MAT.ICE); for (const p of L.PATHS) assert.equal(walkable(p), null); assert.equal(walkable([[L.START.x, L.START.z], L.PATHS[0][0]]), null); });
test('a domb oldala is járható', () => { assert.equal(walkable([[-50, 10], [-50, -45], [50, -45], [50, 10]]), null); });
test('a domborzat kevesebb, mint 200 000 háromszög', () => { const n = faceCount(T) * 2; assert.ok(n > 1000 && n < 200000, String(n)); });
test('a tó nem ér a szánkópályák kifutójába és az ösvényekre', () => {
  for (const r of L.RUNS) for (let z = L.RUN_Z[0]; z <= L.HILL.footZ + 14; z += 0.5) for (let x = r.x - r.w - 1; x <= r.x + r.w + 1; x += 0.5) assert.ok(!inPond(L, x, z), `${x},${z}`);
  for (const p of L.PATHS) for (const [x, z] of p) assert.ok(!inPond(L, x, z, 1.5), `${x},${z}`);
});
