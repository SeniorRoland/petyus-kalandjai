// 3. rész – a domborzat hálója: telefonon is elbírható háromszögszám
import test from 'node:test'; import assert from 'node:assert/strict';
import * as L from '../../src/ep3/layout.js';
import { buildTerrain } from '../../src/ep3/terrain.js';
import { faceCount } from '../../src/ep3/terrainMesh.js';
test('a domborzat kevesebb, mint 150 000 háromszög', () => { const n = faceCount(buildTerrain(L)) * 2; assert.ok(n > 1000 && n < 150000, String(n)); });
