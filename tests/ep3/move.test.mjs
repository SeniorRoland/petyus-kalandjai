// 3. rész – mozgás a domborzaton (tiszta lépés: moveStep)
import test from 'node:test'; import assert from 'node:assert/strict';
import * as L from '../../src/ep3/layout.js';
import { buildTerrain, heightAt, waterAt, moveStep } from '../../src/ep3/terrain.js';
const T = buildTerrain(L);
test('a fennsík pereméről lefelé nem enged (a pozíció marad)', () => { const [x, , z] = L.FERRATA.pts.at(-1); const W = L.FERRATA_WALL; const p = { x: x + W.nx * 0.9, z: z + W.nz * 0.9 }; for (let k = 0; k < 10; k++) Object.assign(p, moveStep(T, p, W.nx * 0.3, W.nz * 0.3)); assert.equal(heightAt(T, p.x, p.z), heightAt(T, x, z)); });   // (it may slide along the rim, but never off it)
test('falnak ferdén menve a fal mentén elcsúszik', () => { const [x, , z] = L.FERRATA.pts[0]; const W = L.FERRATA_WALL; const ux = W.nz, uz = -W.nx; const r = moveStep(T, { x, z }, -W.nx * 0.3 + ux * 0.3, -W.nz * 0.3 + uz * 0.3); assert.ok(Math.hypot(r.x - x, r.z - z) > 0.1, 'megmozdult'); assert.ok(Math.abs(heightAt(T, r.x, r.z) - heightAt(T, x, z)) <= 0.5, 'nem mászott fel a falra'); });
test('a patakmederben víz van a talaj fölött (gázolás)', () => { const [x, z] = L.STREAM.pts[5]; assert.ok(waterAt(T, x, z) > heightAt(T, x, z)); });
test('sík úton a lépés teljesen megtörténik', () => { const [x, z] = L.TRAIL[9]; const r = moveStep(T, { x, z }, 0.1, 0); assert.ok(Math.abs(r.x - (x + 0.1)) < 1e-9 && Math.abs(r.z - z) < 1e-9); });
