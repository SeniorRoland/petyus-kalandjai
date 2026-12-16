// Petyus kalandjai – 5. rész: a szánkódomb felépítése.
// A domborzat (terrain5.js) és a 3. rész hálói (terrainMesh.js: a talaj, a pálya szélén túl folytatódó föld), havas fenyves a
// domb két oldalán és a tetején túl, kopasz fák és havas bokrok a domb lábánál, a büfé padokkal, a célzászlók a pályák alján, a
// parkoló a családi kombival. A kellékek példányosítva (put5 → flush5: fajtánként, változatonként és 16 m-es cellánként egy háló),
// az INSTANCES-be is (occlude.js: ami Petyus elé kerül, áttetsző).
import * as THREE from 'three';
import { scene } from '../scene.js';
import { INSTANCES, addBoxCol, addCircleCol, partMesh, setGround, vcMat } from '../world.js';
import { CATALOG, getGeometry } from '../voxels.js';
import '../voxels-hike.js';   // (the kiosk)
import '../voxels-winter.js';   // (the snowy pines, bare trees, snowy bushes)
import { Q } from '../quality.js';
import * as L from './layout.js';
import { heightAt } from '../ep3/terrain.js';
import { buildRim, buildTerrainMeshes } from '../ep3/terrainMesh.js';
import { buildCar } from '../ep3/car3.js';
import { buildTerrain5, distToPolyline, inPond } from './terrain5.js';

export const HILL = { T: null, car: null, benches: [], seats: [], fires: [], spots: [], trees: [], pines: [] };   // (seats: where people sit – life5.js; fires: the flames – fire5.js; spots: around the fires and the tables, standing)

let seed = 5151;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const R = (a, b) => a + rnd() * (b - a);

// ---------------------------------------------------------------- instancing (as in parts 3–4)
const lists = new Map();
const DEF = (id) => CATALOG.find((d) => d.id === id);
const CELL = 16;
function put5(id, x, z, rot = 0, v = 0, o = {}) {
  const y = o.y ?? heightAt(HILL.T, x, z), K = `${id}:${v}:${Math.floor(x / CELL)}:${Math.floor(z / CELL)}`;
  if (!lists.has(K)) lists.set(K, []);
  lists.get(K).push({ x, y, z, rot, s: o.s || 1, occ: !o.noOcc });
  if (id === 'snow_pine') HILL.pines.push([x, z, o.s || 1]);   // (the snow off a shaken pine: a mischief to come)
  const c = !o.noCol && DEF(id).collider;
  if (c) {
    const s = o.s || 1;
    if (c.r !== undefined) addCircleCol(x, z, c.r * s, c.h * s);
    else { const cs = Math.abs(Math.cos(rot)), sn = Math.abs(Math.sin(rot)), hx = (cs * c.hx + sn * c.hz) * s, hz = (sn * c.hx + cs * c.hz) * s; addBoxCol(x - hx, z - hz, x + hx, z + hz, c.h * s); }
  }
}
function flush5() {
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), eu = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
  for (const [K, list] of lists) {
    const [id, v] = K.split(':'), geo = getGeometry(id, +v); if (!geo.boundingBox) geo.computeBoundingBox();
    const bb = geo.boundingBox, gr = Math.max(-bb.min.x, bb.max.x, -bb.min.z, bb.max.z), gh = bb.max.y;
    const mesh = new THREE.InstancedMesh(geo, vcMat, list.length);
    list.forEach((it, n) => {
      eu.set(0, it.rot, 0); qq.setFromEuler(eu); sc.setScalar(it.s); ps.set(it.x, it.y, it.z); m4.compose(ps, qq, sc); mesh.setMatrixAt(n, m4);
      if (it.occ) INSTANCES.push({ mesh, n, id, x: it.x, y: it.y, z: it.z, r: gr * it.s, h: gh * it.s, matrix: m4.clone() });
    });
    mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere();
    mesh.castShadow = !DEF(id).noShadow; mesh.receiveShadow = true; scene.add(mesh);
  }
  lists.clear();
}

// ---------------------------------------------------------------- the build
export function buildHill() {
  seed = 5151; lists.clear(); for (const k of ['benches', 'seats', 'fires', 'spots', 'pines']) HILL[k].length = 0;
  const T = buildTerrain5(L); HILL.T = T;
  setGround((x, z) => heightAt(T, x, z));
  for (const m of buildTerrainMeshes(T)) scene.add(m);
  scene.add(buildRim(T, 30));
  buildWoods(T); buildFoot(T); buildKiosk(T); buildFlags(T); buildParking(T); buildParkTrees(T);
  flush5();
  return HILL;
}

// what must stay open: the runs (and 2 m beside them), the paths, the hut, the pond, the car park, Lili's place
const onRun = (x, z, m) => z > L.RUN_Z[0] - 3 && z < L.RUN_Z[1] + 3 && L.RUNS.some((r) => Math.abs(x - r.x) < r.w + m);
const keepOpen = (x, z) => onRun(x, z, 2.2) || L.PATHS.some((p) => distToPolyline(p, x, z) < 2) || Math.hypot(x - L.KIOSK.x, z - L.KIOSK.z) < 7 || inPond(L, x, z) || ((x - L.POND.x) / (L.POND.rx + 2)) ** 2 + ((z - L.POND.z) / (L.POND.rz + 2)) ** 2 < 1
  || (x > L.REST.x0 && x < L.REST.x1 && z > L.REST.z0 && z < L.REST.z1) || (x > L.PARKING.x0 - 2 && x < L.PARKING.x1 + 2 && z > L.PARKING.z0 - 2) || Math.hypot(x - L.LILI.x, z - L.LILI.z) < 4;
// a tall pine between the (south-east) camera and a run would hide the sledding: none in that strip
const hidesRun = (x, z) => [2, 4, 6, 8].some((k) => onRun(x - k * 0.707, z - k * 0.707, 0.5));

// the pine woods: thick on the hill's two sides and beyond its top (north), a few loose groups between the runs
function buildWoods(T) {
  const dense = Q.level >= 2 ? 1 : Q.level === 1 ? 0.7 : 0.45, n = Math.round(520 * dense);
  for (let k = 0; k < n; k++) {
    const x = R(L.BOUNDS.x0 + 1, L.BOUNDS.x1 - 1), z = R(L.BOUNDS.z0 + 1, L.HILL.footZ + 2);
    const side = Math.abs(x) > 30, beyond = z < L.HILL.topZ - 6, between = Math.abs(x) < 9 && z > L.HILL.topZ + 4;
    if (!side && !beyond && !(between && rnd() < 0.35)) continue;
    if (keepOpen(x, z) || hidesRun(x, z)) continue;
    const r = rnd();
    if (r < 0.78) put5('snow_pine', x, z, R(0, 6.28), Math.floor(R(0, 4)), { s: R(0.9, 1.35) });
    else if (r < 0.9) put5('bare_tree', x, z, R(0, 6.28), Math.floor(R(0, 4)), { s: R(0.9, 1.2) });
    else put5('snow_bush', x, z, R(0, 6.28), Math.floor(R(0, 3)), { s: R(0.8, 1.3) });
  }
  // the top: a open, flat strip for starting (no trees north of the runs' start for 6 m)
}
// the hill's foot: bare trees and snowy bushes, loosely; low ones only on the camera's side (south, east)
function buildFoot(T) {
  for (let k = 0; k < 70; k++) {
    const x = R(L.BOUNDS.x0 + 2, L.BOUNDS.x1 - 2), z = R(L.HILL.footZ + 2, L.BOUNDS.z1 - 2);
    if (keepOpen(x, z)) continue;
    const low = z > 28 || x > 40;   // (the camera's side)
    if (!low && rnd() < 0.45) put5('bare_tree', x, z, R(0, 6.28), Math.floor(R(0, 4)), { s: R(0.85, 1.15) });
    else put5('snow_bush', x, z, R(0, 6.28), Math.floor(R(0, 3)), { s: R(0.7, 1.2) });
  }
  // the pond's edge: bushes, a bench facing the ice
  for (let a = 0; a < 6.28; a += 0.5) { const x = L.POND.x + Math.cos(a) * (L.POND.rx + 1.6), z = L.POND.z + Math.sin(a) * (L.POND.rz + 1.6); if (rnd() < 0.5 && z < 30) put5('snow_bush', x, z, R(0, 6.28), Math.floor(R(0, 3)), { s: R(0.7, 1) }); }
}
// the snack hut: the kiosk (its counter to the south), benches (HILL.benches: where people sit), a bin
function buildKiosk(T) {
  const K = L.KIOSK; put5('kiosk', K.x, K.z, K.rot, 0);
  { const c = Math.cos(K.rot), z0 = K.z + c * 1.5, z1 = K.z + c * 2.25; addBoxCol(K.x - 1.85, Math.min(z0, z1), K.x + 1.85, Math.max(z0, z1), 1.0); }   // (the counter out in front)
  for (const [x, z, h] of L.BENCHES) { put5('bench', x, z, h, 0); HILL.benches.push({ x, z, h }); for (const o of [-0.5, 0.5]) HILL.seats.push({ x: x + Math.cos(h) * o, z: z - Math.sin(h) * o, h, base: heightAt(T, x, z), seatH: 0.45 }); }
  buildRestArea(T);
  put5('bin', K.x + 3, K.z + 2.6, 0, 0);
  // a sign over the counter: „BÜFÉ – tea · forralt bor · kürtőskalács” (a red board)
  const y = heightAt(T, K.x, K.z);
  scene.add(partMesh((b) => { b.bx(K.x, y + 2.55, K.z + 1.62, 2.4, 0.42, 0.06, 0xb0302a, 0, 0); b.bx(K.x, y + 2.6, K.z + 1.66, 2.0, 0.16, 0.02, 0xf4e9d0, 0, 0); }));
}
// the rest area: a campfire ring with four log benches round it, fire baskets, standing tables (HILL.seats / spots: life5.js)
function buildRestArea(T) {
  const [px, pz] = L.FIRE_PIT, py = heightAt(T, px, pz);
  put5('fire_pit', px, pz, 0, 0); HILL.fires.push({ x: px, z: pz, y: py + 0.12, s: 1.3, pit: true });
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4, bx = px + Math.sin(a) * 2.0, bz = pz + Math.cos(a) * 2.0, h = a + Math.PI;   // (facing the fire)
    put5('log_bench', bx, bz, h, 0); for (const o of [-0.45, 0.45]) HILL.seats.push({ x: bx + Math.cos(h) * o, z: bz - Math.sin(h) * o, h, base: heightAt(T, bx, bz), seatH: 0.45 });
  }
  for (const [x, z] of L.FIRE_BASKETS) {
    put5('fire_basket', x, z, 0, 0); HILL.fires.push({ x, z, y: heightAt(T, x, z) + 0.95, s: 1 });
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.5; HILL.spots.push({ x: x + Math.sin(a) * 0.95, z: z + Math.cos(a) * 0.95, h: a + Math.PI, fire: true }); }
  }
  for (const [x, z] of L.STAND_TABLES) {
    put5('stand_table', x, z, 0, 0);
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + 1.2; HILL.spots.push({ x: x + Math.sin(a) * 0.7, z: z + Math.cos(a) * 0.7, h: a + Math.PI, table: [x, z] }); }
  }
}
// the finish flags at the runs' foot: two red poles each side of the run, a banner between them
function buildFlags(T) {
  for (const [fx, fz] of L.FLAGS) {
    const y = heightAt(T, fx, fz), r = L.RUNS.find((q) => q.x === fx), w = (r ? r.w : 2.6) + 0.6;
    scene.add(partMesh((b) => {
      for (const s of [-1, 1]) { b.bx(fx + s * w, y, fz, 0.1, 2.4, 0.1, 0xc0392b, 0, 0); b.bx(fx + s * w, y + 2.3, fz, 0.16, 0.12, 0.16, 0xf2f0ea, 0, 0); }
      for (let i = 0; i < 8; i++) b.bx(fx - w + (i + 0.5) * (2 * w / 8), y + 2.05, fz, 2 * w / 8, 0.3, 0.03, i % 2 ? 0xf2f0ea : 0x1f1f1f, 0, 0);
    }));
    for (const s of [-1, 1]) addCircleCol(fx + s * w, fz, 0.1, 2.4);
  }
}
// the car park: trodden snow (the terrain), a snowbank along its edges, the family's black estate car and two others
function buildParking(T) {
  const P = L.PARKING, y = 0;
  scene.add(partMesh((b) => { b.bx(P.x0 + 0.4, y, (P.z0 + P.z1) / 2, 0.8, 0.35, P.z1 - P.z0, 0xeef3f8, 0, 0.1); b.bx((P.x0 + P.x1) / 2, y, P.z1 - 0.4, P.x1 - P.x0, 0.35, 0.8, 0xeef3f8, 0, 0.1); }));
  const C = L.CAR; HILL.car = buildCar(C.x, C.z, C.h, y);
  addBoxCol(C.x - 2.45, C.z - 1.0, C.x + 2.45, C.z + 1.0, 1.6);
  for (const [cz, v] of [[21.5, 2], [32.5, 5]]) { put5('car', C.x, cz, Math.PI / 2, v, { y }); addBoxCol(C.x - 2.2, cz - 1.0, C.x + 2.2, cz + 1.0, 1.5); }
}

// trees round the car park: a snowy pine wood behind it (north) and past its west end (out into the fog), a row of bare trees
// and bushes along its east side (the way out to the hut stays open); on the camera's side (south) only low bushes – a tall
// tree there would hide the car and the start
function buildParkTrees(T) {
  const P = L.PARKING, near = (x, z) => x > P.x0 - 1.5 && x < P.x1 + 1.5 && z > P.z0 - 1.5 && z < P.z1 + 1.5;
  const pathOpen = (x, z) => L.PATHS.some((p) => distToPolyline(p, x, z) < 2.6);
  // north: a pine wood between the car park and the hill's foot
  for (let k = 0; k < 70; k++) {
    const x = R(P.x0 - 8, P.x1 + 4), z = R(P.z0 - 11, P.z0 - 2);
    if (near(x, z) || pathOpen(x, z) || keepOpenTree(x, z)) continue;
    if (rnd() < 0.75) put5('snow_pine', x, z, R(0, 6.28), Math.floor(R(0, 4)), { s: R(0.9, 1.3) });
    else put5('bare_tree', x, z, R(0, 6.28), Math.floor(R(0, 4)), { s: R(0.9, 1.15) });
  }
  // west: pines along the edge and on into the fog beyond it
  for (let k = 0; k < 40; k++) {
    const x = R(P.x0 - 12, P.x0 - 1.8), z = R(P.z0 - 4, P.z1 + 6);
    if (near(x, z)) continue;
    put5(rnd() < 0.8 ? 'snow_pine' : 'bare_tree', x, z, R(0, 6.28), Math.floor(R(0, 4)), { s: R(0.9, 1.3) });
  }
  // east: a loose row of bare trees, bushes between them (they go see-through when Petyus is behind them: occlude.js)
  for (let z = P.z0 - 1; z < P.z1 + 3; z += R(2.4, 3.6)) {
    const x = P.x1 + R(1.8, 3.2); if (pathOpen(x, z)) continue;
    if (rnd() < 0.6) put5('bare_tree', x, z, R(0, 6.28), Math.floor(R(0, 4)), { s: R(0.85, 1.1) });
    else put5('snow_bush', x, z, R(0, 6.28), Math.floor(R(0, 3)), { s: R(0.8, 1.2) });
  }
  // south (the camera's side): low snowy bushes only
  for (let x = P.x0 - 1; x < P.x1 + 3; x += R(1.6, 2.8)) { const z = P.z1 + R(1.4, 3.2); if (!pathOpen(x, z)) put5('snow_bush', x, z, R(0, 6.28), Math.floor(R(0, 3)), { s: R(0.7, 1.15) }); }
}
// (the car park's own woods: only the runs, the paths and the hut matter here)
const keepOpenTree = (x, z) => onRun(x, z, 2.2) || Math.hypot(x - L.KIOSK.x, z - L.KIOSK.z) < 7 || (x > L.REST.x0 && x < L.REST.x1 && z > L.REST.z0 && z < L.REST.z1);

// ---------------------------------------------------------------- a small plastic sled (Lili's; later the family's too)
export function makeSled(color = 0xd63a3a) {
  const g = new THREE.Group();
  g.add(partMesh((b) => {
    b.bx(0, 0.02, 0, 0.5, 0.06, 0.95, color, 0, 0.02);   // the bed
    b.bx(0, 0.06, 0.5, 0.5, 0.14, 0.08, color, 0, 0.02);   // the curled front
    for (const s of [-1, 1]) b.bx(s * 0.24, 0.06, 0, 0.04, 0.1, 0.95, color, 0, 0);   // the rims
    b.bx(0, 0.18, 0.54, 0.3, 0.03, 0.03, 0x222222, 0, 0);   // the rope's knot
  }));
  return g;
}
