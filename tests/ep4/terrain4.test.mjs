// 4. rész – a biciklitúra pályája: a domborzat (node --test)
import test from 'node:test'; import assert from 'node:assert/strict';
import * as L from '../../src/ep4/layout.js';
import { buildTerrain4 } from '../../src/ep4/terrain4.js';
import { MAT, canStep, heightAt, matAt, waterAt } from '../../src/ep3/terrain.js';
import { faceCount } from '../../src/ep3/terrainMesh.js';
const T = buildTerrain4(L);
const walkable = (pts) => { for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25); for (let k = 1; k <= n; k++) { const t0 = (k - 1) / n, t1 = k / n; if (!canStep(T, ax + (bx - ax) * t0, az + (bz - az) * t0, ax + (bx - ax) * t1, az + (bz - az) * t1)) return `${i}/${k}`; } } return null; };
test('a gát teteje 2,5 m-en aszfalt', () => { const z = (L.DIKE.z0 + L.DIKE.z1) / 2; for (const x of [-80, 0, 80]) { assert.equal(heightAt(T, x, z), L.DIKE.h); assert.equal(matAt(T, x, z), MAT.ASPHALT); } });
test('a parkolóból a feljárón fel lehet menni a gátra', () => { const x = (L.RAMP.x0 + L.RAMP.x1) / 2; assert.equal(walkable([[L.START.x, L.START.z], [x, L.PARKING.z0 - 1], [x, (L.DIKE.z0 + L.DIKE.z1) / 2]]), null); });
test('az erdei ösvény végig járható, a gátról le és vissza', () => { assert.equal(walkable(L.TRAIL), null); });
test('a folyóban víz van, a stégeken nincs', () => { assert.ok(waterAt(T, 0, L.BOUNDS.z0 + 2) > heightAt(T, 0, L.BOUNDS.z0 + 2) + 0.5); const [x0, x1, z0, z1] = L.PIERS[0]; assert.equal(matAt(T, (x0 + x1) / 2, (z0 + z1) / 2), MAT.WOOD); assert.equal(waterAt(T, (x0 + x1) / 2, (z0 + z1) / 2), -Infinity); });
test('a stégre és a komphoz le lehet sétálni az erdőből', () => { const [x0, x1, , z1] = L.PIERS[0], x = (x0 + x1) / 2; assert.equal(walkable([[x, L.DIKE.z0 - L.DIKE.slope - 1], [x, z1 - 4]]), null); assert.equal(walkable([[L.SIDE_PATHS[0][0], L.SIDE_PATHS[0][2]], [L.SIDE_PATHS[0][0], L.FERRY.z0 + 1]]), null); });
test('a pumpapálya körbe járható', () => { const P = L.PUMP, pts = []; for (let k = 0; k <= 64; k++) { const a = k / 64 * Math.PI * 2; pts.push([P.x + P.rx * Math.cos(a), P.z + P.rz * Math.sin(a)]); } assert.equal(walkable(pts), null); });
test('a domborzat kevesebb, mint 200 000 háromszög', () => { const n = faceCount(T) * 2; assert.ok(n > 1000 && n < 200000, String(n)); });
