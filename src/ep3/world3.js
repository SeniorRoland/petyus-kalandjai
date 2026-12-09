// Petyus kalandjai – 3. rész: a túrapálya felépítése.
// A domborzat és a víz (terrainMesh.js), az őszi erdő (fák, fenyők, bokrok, kövek, rönkök, avar, gombák – az ösvénytől és a
// pataktól távolabb, a minőségszint szerint ritkítva), a lépőkövek az átkelőknél, a tisztás (rönkasztalok, rönkpadok, tűzrakó,
// faházikós büfé a büfés nénivel, virágok), a túratábla, a via ferrata (létrák, kapaszkodó vasak, sodronykötél) és a kilátó.
// A kellékek példányosítva (put3 → flush3: fajtánként, változatonként és 32 m-es cellánként egy háló – a kamerán kívüli cella
// nem rajzolódik), az INSTANCES-be is (occlude.js: ami Petyus elé kerül, áttetsző).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp } from '../util.js';
import { scene } from '../scene.js';
import { INSTANCES, addBoxCol, addCircleCol, colliders, partMesh, setGround, vcMat } from '../world.js';
import { CATALOG, getGeometry } from '../voxels.js';
import { LOOKOUT_DIM } from '../voxels-hike.js';
import { makePerson } from '../rigs.js';
import { Actor } from '../actors.js';
import { Q } from '../quality.js';
import * as L from './layout.js';
import { MAT, buildTerrain, heightAt, inPolygon, matAt, waterAt } from './terrain.js';
import { buildRim, buildTerrainMeshes, buildWater } from './terrainMesh.js';
import { buildCar } from './car3.js';
import { buildOuthouse } from './outhouse3.js';

export const HIKE = { car: null, T: null, benches: [], stones: [], ferrata: L.FERRATA, decks: [], deckBox: null, lookoutRoof: null, kiosk: null, bushes: [], leafPiles: [], vendor: null, streamPts: L.STREAM.pts };

// a repeatable random (the forest looks the same every time)
let seed = 12345;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const R = (a, b) => a + rnd() * (b - a);

// ---------------------------------------------------------------- instancing
const lists = new Map();
const DEF = (id) => CATALOG.find((d) => d.id === id);
function put3(id, x, z, rot = 0, v = 0, o = {}) {
  const y = o.y ?? heightAt(HIKE.T, x, z), cs0 = SMALL.has(id) ? 64 : CELL, K = `${id}:${v}:${Math.floor(x / cs0)}:${Math.floor(z / cs0)}`;
  if (!lists.has(K)) lists.set(K, []);
  lists.get(K).push({ x, y, z, rot, s: o.s || 1, occ: !o.noOcc });
  const c = !o.noCol && DEF(id).collider;
  if (c) {
    const s = o.s || 1;
    if (c.r !== undefined) addCircleCol(x, z, c.r * s, c.h * s);
    else { const cs = Math.abs(Math.cos(rot)), sn = Math.abs(Math.sin(rot)), hx = (cs * c.hx + sn * c.hz) * s, hz = (sn * c.hx + cs * c.hz) * s; addBoxCol(x - hx, z - hz, x + hx, z + hz, c.h * s); }
  }
}
// one mesh per kind, variant and 16 m cell: a cell outside the view (or the sun's shadow box) is not drawn at all
const CELL = 16, SMALL = new Set(['grass', 'wildflower', 'mushroom', 'leaf_pile', 'rung', 'cable_post', 'step_stone']);   // (tiny props: few, big cells – their triangles are cheap, the draw calls are not)
// the trees' shadows: their voxel models are heavy (3–4 thousand triangles each), and the shadow pass drew them all again –
// so a tree casts its shadow from a light stand-in (a trunk and a round crown, or a cone for a pine: ~100 triangles), drawn
// only into the shadow map (layer 1: the sun's shadow camera sees it, the view camera does not – ep3.js turns it on)
const SHADOW_PROXY = { autumn_tree: 'crown', birch: 'crown', pine: 'cone' };
const proxyCache = new Map(), shadowMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
function proxyGeo(id, v, geo) {
  const K = id + ':' + v; if (proxyCache.has(K)) return proxyCache.get(K);
  const bb = geo.boundingBox, H = bb.max.y, W = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z), parts = [];
  const trunk = new THREE.CylinderGeometry(W * 0.07, W * 0.08, H * 0.55, 6); trunk.translate(0, H * 0.275, 0); parts.push(trunk);
  if (SHADOW_PROXY[id] === 'cone') { const c = new THREE.ConeGeometry(W * 0.48, H * 0.85, 8); c.translate(0, H * 0.15 + H * 0.425, 0); parts.push(c); }
  else { const c = new THREE.SphereGeometry(0.5, 8, 6); c.scale(W * 0.92, H * 0.58, W * 0.92); c.translate(0, H * 0.66, 0); parts.push(c); }
  const g = mergeGeometries(parts.map((p) => p.toNonIndexed())); proxyCache.set(K, g); return g;
}
function flush3() {
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), eu = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
  for (const [K, list] of lists) {
    const [id, v] = K.split(':'), geo = getGeometry(id, +v); if (!geo.boundingBox) geo.computeBoundingBox();
    const bb = geo.boundingBox, gr = Math.max(-bb.min.x, bb.max.x, -bb.min.z, bb.max.z), gh = bb.max.y;
    const mesh = new THREE.InstancedMesh(geo, vcMat, list.length), proxy = SHADOW_PROXY[id] ? new THREE.InstancedMesh(proxyGeo(id, v, geo), shadowMat, list.length) : null;
    list.forEach((it, n) => {
      eu.set(0, it.rot, 0); qq.setFromEuler(eu); sc.setScalar(it.s); ps.set(it.x, it.y, it.z); m4.compose(ps, qq, sc); mesh.setMatrixAt(n, m4);
      if (proxy) proxy.setMatrixAt(n, m4);
      if (it.occ) INSTANCES.push({ mesh, n, id, x: it.x, y: it.y, z: it.z, r: gr * it.s, h: gh * it.s, matrix: m4.clone() });
    });
    mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere();
    mesh.castShadow = !DEF(id).noShadow && !proxy; mesh.receiveShadow = true; scene.add(mesh);
    if (proxy) { proxy.instanceMatrix.needsUpdate = true; proxy.computeBoundingSphere(); proxy.castShadow = true; proxy.layers.set(1); scene.add(proxy); }
  }
  lists.clear();
}

// ---------------------------------------------------------------- the build
const distSeg = (pts, x, z) => { let b = Infinity; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0; b = Math.min(b, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return b; };
export const streamDist = (x, z) => distSeg(L.STREAM.pts, x, z);
// the outdoor furniture (benches, tables, the fire pit, the counter, crates, big rocks: colliders 0.25–1.2 m high): whoever
// walks into it is pushed back out, the way Petyus is (the trees, walls: the walkers' routes keep clear of those already).
// own: [x, z] of a collider to leave out (the bench one is sitting down on / getting up from)
export function keepOut(p, r = 0.28, own = null, maxH = 1.2) {   // (maxH: a runner off the trail – gags3.js – keeps out of the trees too)
  for (const c of colliders) {
    if (c.h < 0.25 || c.h > maxH || c.soft) continue;
    const cx = c.box ? (c.x0 + c.x1) / 2 : c.x, cz = c.box ? (c.z0 + c.z1) / 2 : c.z;
    if (own && Math.hypot(cx - own[0], cz - own[1]) < 0.35) continue;
    if (c.box) {
      if (p.x < c.x0 - r || p.x > c.x1 + r || p.z < c.z0 - r || p.z > c.z1 + r) continue;
      const qx = clamp(p.x, c.x0, c.x1), qz = clamp(p.z, c.z0, c.z1), dx = p.x - qx, dz = p.z - qz, d = Math.hypot(dx, dz);
      if (d >= r) continue;
      if (d > 1e-6) { p.x = qx + dx / d * r; p.z = qz + dz / d * r; }
      else { const pen = [p.x - c.x0, c.x1 - p.x, p.z - c.z0, c.z1 - p.z], k = pen.indexOf(Math.min(...pen)); if (k === 0) p.x = c.x0 - r; else if (k === 1) p.x = c.x1 + r; else if (k === 2) p.z = c.z0 - r; else p.z = c.z1 + r; }
    } else {
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r;
      if (d < m && d > 1e-6) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; }
    }
  }
}
export const trailDist = (x, z) => distSeg(L.TRAIL, x, z);
const ferrataFootDist = (x, z) => distSeg([L.FERRATA_WALL.edgePt(0.12, 1.2), L.FERRATA_WALL.edgePt(0.86, 1.2)], x, z);   // (no tree in front of the climb)

export function buildHike() {
  seed = 12345; lists.clear(); HIKE.benches.length = 0; HIKE.stones.length = 0; HIKE.bushes.length = 0; HIKE.leafPiles.length = 0; HIKE.decks.length = 0;
  const T = buildTerrain(L); HIKE.T = T;
  setGround((x, z) => heightAt(T, x, z));
  for (const m of buildTerrainMeshes(T)) scene.add(m);
  scene.add(buildWater(T)); scene.add(buildRim(T));
  buildForest(T); buildRimForest(T); buildCrossings(T); buildClearing(T); buildOuthouse(T); buildParking(T); buildTrailhead(T); buildFerrata(T); buildLookout(T);
  { const [bx, bz, bs] = L.WC_BUSH; put3('autumn_bush', bx, bz, 0.7, 1, { s: bs }); }   // (behind the outhouse: the telescope's view – telescope3.js)
  flush3();
  return HIKE;
}

// a tall tree between the (default, south-east) camera and the trail would hide Petyus: none in that strip, 1–8 m on the camera's side
const hidesTrail = (x, z) => [1.5, 3, 4.5, 6, 7.5].some((k) => trailDist(x - k * 0.707, z - k * 0.707) < 2.4 || Math.hypot(x - k * 0.707 - L.START.x, z - k * 0.707 - L.START.z) < 3);
// the forest goes on beyond the edge, into the fog: trees on the north and west rims (the far sides from the camera – on the
// south and east they would stand between the camera and the level); their own random numbers (the forest inside is unchanged)
function buildRimForest(T) {
  const B = L.BOUNDS, dense = Q.level >= 2 ? 0.85 : Q.level === 1 ? 0.55 : 0, h = (x, z) => { const v = Math.sin(x * 91.7 + z * 47.3) * 43758.5; return v - Math.floor(v); };
  if (!dense) return;
  const tree = (x, z) => {
    if (h(x, z) > dense) return;
    const tx = x + (h(z, x) - 0.5) * 2.4, tz = z + (h(x + 3, z) - 0.5) * 2.4, y = heightAt(T, tx, tz), top = inPolygon(L.PLATEAU.pts, clamp(tx, B.x0 + 0.3, B.x1 - 0.3), clamp(tz, B.z0 + 0.3, B.z1 - 0.3));
    if (streamDist(clamp(tx, B.x0, B.x1), clamp(tz, B.z0, B.z1)) < 4 && Math.abs(tx - clamp(tx, B.x0, B.x1)) + Math.abs(tz - clamp(tz, B.z0, B.z1)) < 30) return;   // (not in the stream's way out)
    const r = h(tx, tz), v = Math.floor(h(tz, tx) * 4), rot = Math.floor(h(tx * 2, tz) * 4) * Math.PI / 2;
    if (r < 0.62) put3('autumn_tree', tx, tz, rot, v, { y, s: top ? 1.4 : 1.7 + h(tx, 1) * 0.6, noCol: true, noOcc: true });
    else put3('pine', tx, tz, 0, v, { y, s: top ? 1.1 : 1.3 + h(1, tz) * 0.4, noCol: true, noOcc: true });
  };
  for (let x = B.x0 - 16; x < B.x1 + 2; x += 3.4) for (let z = B.z0 - 16; z < B.z0 - 1; z += 3.4) tree(x, z);   // north
  for (let x = B.x0 - 16; x < B.x0 - 1; x += 3.4) for (let z = B.z0 - 1; z < B.z1 + 2; z += 3.4) tree(x, z);   // west
  // the south and east rims: only low bushes (nothing to stand between the camera and the level)
  const bush = (x, z) => { if (h(x, z) > dense * 0.9) return; const bx = x + (h(z, x) - 0.5) * 2, bz = z + (h(x + 3, z) - 0.5) * 2; if (streamDist(clamp(bx, B.x0, B.x1), clamp(bz, B.z0, B.z1)) < 4) return; put3('autumn_bush', bx, bz, h(bx, bz) * 6.28, Math.floor(h(bz, bx) * 3), { y: heightAt(T, bx, bz), s: 1 + h(bx, 2) * 0.5, noCol: true, noOcc: true }); };
  for (let x = B.x0 - 1; x < B.x1 + 12; x += 2.6) for (let z = B.z1 + 1.5; z < B.z1 + 12; z += 2.6) bush(x, z);   // south
  for (let x = B.x1 + 1.5; x < B.x1 + 12; x += 2.6) for (let z = B.z0 - 1; z < B.z1 + 1; z += 2.6) bush(x, z);   // east
}
function buildForest(T) {
  const dense = Q.level >= 2 ? 1 : Q.level === 1 ? 0.7 : 0.45;
  const C = L.CLEARING, B = L.BOUNDS;
  const free = (x, z, trail, stream) => trailDist(x, z) > trail && streamDist(x, z) > stream && Math.hypot(x - C.x, z - C.z) > C.r + 2 && Math.hypot(x - L.LOOKOUT.x, z - L.LOOKOUT.z) > 7 && Math.hypot(x - L.TRAILHEAD.x, z - L.TRAILHEAD.z) > 4 && !inParking(x, z, 2.5) && Math.hypot(x - L.KIOSK.x, z - L.KIOSK.z) > 4.5 && Math.hypot(x - L.OUTHOUSE.x, z - L.OUTHOUSE.z) > 3.2 && ferrataFootDist(x, z) > 2.8 && Math.hypot(x - L.LOOKOUT.x, z - L.LOOKOUT.z - 5) > 5;   // (nor in front of the lookout's stairs)
  // trees: a jittered grid; autumn broadleaves mostly, pines among them; on the plateau sparser and lower
  for (let x = B.x0 + 2; x < B.x1 - 1; x += 3.4) for (let z = B.z0 + 2; z < B.z1 - 1; z += 3.4) {
    if (rnd() > dense) continue;
    const tx = x + R(-1.2, 1.2), tz = z + R(-1.2, 1.2), top = inPolygon(L.PLATEAU.pts, tx, tz);
    if (!free(tx, tz, 2.6, 3.2) || hidesTrail(tx, tz) || (top && (rnd() < 0.55 || distSeg([...L.PLATEAU.pts, L.PLATEAU.pts[0]], tx, tz) < 2.5))) continue;
    const r = rnd();
    if (r < 0.66) put3('autumn_tree', tx, tz, Math.floor(rnd() * 4) * Math.PI / 2, Math.floor(rnd() * 4), { s: top ? R(1.3, 1.6) : R(1.7, 2.3) });
    else if (r < 0.9) put3('pine', tx, tz, 0, Math.floor(rnd() * 4), { s: top ? R(1.0, 1.2) : R(1.3, 1.7) });
    else put3('birch', tx, tz, 0, Math.floor(rnd() * 4), { s: R(1.0, 1.25) });
  }
  // bushes, rocks, logs, leaf piles, mushrooms; the stream's banks rockier
  for (let n = 0; n < 260 * dense; n++) {
    const x = R(B.x0 + 1, B.x1 - 1), z = R(B.z0 + 1, B.z1 - 1), td = trailDist(x, z), sd = streamDist(x, z);
    if (!free(x, z, 1.6, 1.6)) continue;
    const r = rnd();
    if (r < 0.4) { const rot = rnd() * 6.28, v = Math.floor(rnd() * 3), s = R(0.9, 1.3); put3('autumn_bush', x, z, rot, v, { s }); HIKE.bushes.push([x, z, s]); }   // (the same order of the random numbers: the same forest)
    else if (r < 0.55 || sd < 4) put3('rock_big', x, z, rnd() * 6.28, Math.floor(rnd() * 4), { s: R(0.6, 1.2) });
    else if (r < 0.65) put3('fallen_log', x, z, rnd() * 6.28, Math.floor(rnd() * 2));
    else if (r < 0.85 && td < 6) { put3('leaf_pile', x, z, rnd() * 6.28, Math.floor(rnd() * 4), { noCol: true, s: 1.4 }); HIKE.leafPiles.push([x, z]); }   // (leaves3.js: one can hide in it)
    else put3('mushroom', x, z, rnd() * 6.28, Math.floor(rnd() * 2), { noCol: true });
  }
  // bushes close to the trail, here and there (gags3.js: somebody squats behind one or another)
  for (let n = 0, k = 0; n < 80 && k < 14; n++) {
    const i = 1 + Math.floor(rnd() * (L.TRAIL.length - 1)), [ax, az] = L.TRAIL[i - 1], [bx, bz] = L.TRAIL[i], t = rnd(), d = Math.hypot(bx - ax, bz - az) || 1, side = rnd() < 0.5 ? -1 : 1, off = R(3, 4.8);
    const x = ax + (bx - ax) * t - (bz - az) / d * off * side, z = az + (bz - az) * t + (bx - ax) / d * off * side;
    if (!free(x, z, 2.6, 2.5) || HIKE.bushes.some(([qx, qz]) => Math.hypot(qx - x, qz - z) < 6) || colliders.some((c) => c.box ? x > c.x0 - 1.4 && x < c.x1 + 1.4 && z > c.z0 - 1.4 && z < c.z1 + 1.4 : Math.hypot(x - c.x, z - c.z) < c.r + 1.4)) continue;   // (not on a tree, a rock – room behind it)
    const s = R(1.1, 1.35); put3('autumn_bush', x, z, rnd() * 6.28, Math.floor(rnd() * 3), { s }); HIKE.bushes.push([x, z, s]); k++;
  }
  // leaf piles right by the trail (leaves3.js: the leaf monster waits in them for the walkers)
  for (let n = 0, k = 0; n < 90 && k < 16; n++) {
    const i = 1 + Math.floor(rnd() * (L.TRAIL_FERRATA_INDEX - 1)), [ax, az] = L.TRAIL[i - 1], [bx, bz] = L.TRAIL[i], t = rnd(), d = Math.hypot(bx - ax, bz - az) || 1, side = rnd() < 0.5 ? -1 : 1, off = R(1.7, 2.6);
    const x = ax + (bx - ax) * t - (bz - az) / d * off * side, z = az + (bz - az) * t + (bx - ax) / d * off * side;
    if (!free(x, z, 1.5, 2.5) || HIKE.leafPiles.some(([qx, qz]) => Math.hypot(qx - x, qz - z) < 7) || colliders.some((c) => c.box ? x > c.x0 - 0.9 && x < c.x1 + 0.9 && z > c.z0 - 0.9 && z < c.z1 + 0.9 : Math.hypot(x - c.x, z - c.z) < c.r + 0.9)) continue;
    put3('leaf_pile', x, z, rnd() * 6.28, Math.floor(rnd() * 4), { noCol: true, s: 1.7 }); HIKE.leafPiles.push([x, z]); k++;
  }
  // a few big rocks at the cliff's foot (the gorge)
  for (let n = 0; n < 18; n++) { const t = rnd(), [ax, az] = L.PLATEAU.pts[5], [bx, bz] = L.PLATEAU.pts[4]; const x = ax + (bx - ax) * t - 2.2 - rnd() * 2, z = az + (bz - az) * t + 1.5 + rnd() * 2.5; if (trailDist(x, z) > 2 && !inPolygon(L.PLATEAU.pts, x, z)) put3('rock_big', x, z, rnd() * 6.28, Math.floor(rnd() * 4), { s: R(0.8, 1.4) }); }
  // grass tufts (and the clearing's flowers: buildClearing)
  for (let n = 0; n < 900 * dense; n++) { const x = R(B.x0 + 1, B.x1 - 1), z = R(B.z0 + 1, B.z1 - 1); if (matAt(T, x, z) === MAT.GRASS && trailDist(x, z) > 1) put3('grass', x, z, rnd() * 6.28, Math.floor(rnd() * 6), { noCol: true, s: R(0.9, 1.3) }); }
}
// stepping stones across the stream where the trail crosses it: their tops a little over the water
function buildCrossings(T) {
  for (const c of L.CROSSINGS) {
    const dx = Math.sin(c.dir), dz = Math.cos(c.dir);
    for (const o of [-0.85, 0, 0.85]) {
      const x = c.x + dx * o + R(-0.08, 0.08), z = c.z + dz * o + R(-0.08, 0.08), y = heightAt(T, x, z);
      put3('step_stone', x, z, rnd() * 6.28, Math.floor(rnd() * 3), { y, noCol: true });
      HIKE.stones.push({ x, z, top: y + 0.33 });
    }
  }
}
function buildClearing(T) {
  const C = L.CLEARING, y = heightAt(T, C.x, C.z);
  // three tables, each with a bench on its two long sides (facing the table); the fire pit; the kiosk
  for (const [dx, dz] of [[-4.5, -4], [0, -5.5], [4.5, -4]]) {
    const tx = C.x + dx, tz = C.z + dz; put3('log_table', tx, tz, 0, 0, { y });
    for (const s of [-1, 1]) { put3('log_bench', tx, tz + s * 0.95, 0, 0, { y }); HIKE.benches.push({ x: tx, z: tz + s * 0.95 + s * 0.05, h: s > 0 ? Math.PI : 0, seatH: 0.45, base: y }); }
  }
  put3('fire_pit', C.x + 1, C.z + 3, 0, 0, { y });
  for (const [dx, dz, rot] of [[-1.6, 3, Math.PI / 2], [3.6, 3, -Math.PI / 2], [1, 5.6, Math.PI]]) { put3('log_bench', C.x + dx, C.z + dz, rot, 0, { y }); HIKE.benches.push({ x: C.x + dx + Math.sin(rot) * 0.05, z: C.z + dz + Math.cos(rot) * 0.05, h: rot, seatH: 0.45, base: y }); }
  const K = L.KIOSK, ky = heightAt(T, K.x, K.z);
  put3('kiosk', K.x, K.z, K.rot, 0, { y: ky }); HIKE.kiosk = { x: K.x, z: K.z + 2.75 };
  addBoxCol(K.x - 1.8, K.z + 1.5, K.x + 1.8, K.z + 2.25, 1.0);   // the counter out front
  HIKE.chimney = [K.x + 1.1, ky + 4.6, K.z - 0.6];               // (the smoke: ep3.js)
  buildCounterGoods(K.x, ky, K.z);
  // the side door (west wall, towards the outhouse): planks on a hinge at its south edge, opens outwards
  { const pv = new THREE.Group(); pv.position.set(K.x - 2.02, ky, K.z - 0.1); scene.add(pv);
    const dm = partMesh((b) => { for (let i = 0; i < 4; i++) b.bx(-0.02, 0.1, -0.1 - i * 0.2, 0.05, 1.8, 0.19, i % 2 ? 0xa87a4a : 0x8a6440, 0, 0.04); b.bx(-0.05, 0.95, -0.68, 0.03, 0.1, 0.04, 0x3a2a1a, 0, 0); });
    pv.add(dm); HIKE.kioskDoor = { pivot: pv, open: 0, want: 0, x: K.x - 2.0, z: K.z - 0.5 }; }
  // the sign over the counter: „BÜFÉ”
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const g = cv.getContext('2d');
  g.fillStyle = '#f3f1ec'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#8a3a22'; g.font = 'bold 46px Bangers, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BÜFÉ', 128, 34);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.48), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(cv) }));
  sign.position.set(K.x, ky + 3.15, K.z + 1.84); scene.add(sign);
  // the vendor behind the counter
  const v = new Actor(makePerson({ scale: 0.92, shirt: 0xc0392b, hat: false, glasses: true, dress: true, longHair: true }), 'Büfés néni');
  v.place(K.x, K.z + 1.15, 0); HIKE.vendor = v;   // (right behind the counter window)
  // flowers on the clearing (round its edge more)
  for (let n = 0; n < 160; n++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * (C.r - 0.5), x = C.x + Math.cos(a) * d, z = C.z + Math.sin(a) * d; if (Math.hypot(x - C.x - 1, z - C.z - 3) < 2 || Math.abs(z - C.z + 4.6) < 2.2 && Math.abs(x - C.x) < 6.5) continue; put3('wildflower', x, z, rnd() * 6.28, Math.floor(rnd() * 7), { noCol: true, s: R(0.9, 1.3) }); }
}
// what is out on the counter: sweets on the left (jars of sweets, lollipops, chocolate bars), pastries in the middle (pogácsa,
// croissants), drinks on the right (bottles of cola, orange, lemonade, water; cans); a crate of bottles on the ground, a
// chalk board with the prices beside the counter. Small boxes (one mesh), on the counter's top board (1 m)
function buildCounterGoods(kx, ky, kz) {
  const top = ky + 1.0, z0 = kz + 1.86;
  const m = partMesh((b) => {
  // sweets: jars (glass-pale, filled with colours, red lids)
  [[-1.62, 0xe63946], [-1.44, 0xf4a261], [-1.26, 0x2a9d8f], [-1.08, 0x9b5de5]].forEach(([x, c], n) => {
    b.box(kx + x, top + 0.1, z0 - 0.05, 0.14, 0.2, 0.14, 0xd8e6ee, 0, 0); b.box(kx + x, top + 0.08, z0 - 0.05, 0.12, 0.13, 0.12, c, 0, 0.12); b.box(kx + x, top + 0.215, z0 - 0.05, 0.15, 0.03, 0.15, 0xc0392b, 0, 0);
  });
  b.box(kx - 0.86, top + 0.06, z0, 0.12, 0.12, 0.12, 0x8a6440, 0, 0);   // the lollipops' cup…
  for (const [dx, dz, c] of [[-0.03, -0.02, 0xe63946], [0.03, 0.02, 0xf2c14e], [0, 0.04, 0x3a86ff], [0.02, -0.04, 0x8ac24a]]) { b.box(kx - 0.86 + dx, top + 0.2, z0 + dz, 0.012, 0.16, 0.012, 0xf3f1ec, 0, 0); b.box(kx - 0.86 + dx, top + 0.3, z0 + dz, 0.07, 0.07, 0.02, c, 0, 0.1); }
  for (let n = 0; n < 6; n++) b.box(kx - 0.62, top + 0.015 + n * 0.022, z0 + 0.12, 0.18, 0.02, 0.08, [0x6b3e26, 0xc0392b, 0x3a5fa0, 0x7a3b8f][n % 4], 0, 0.05);   // chocolate bars
  // pastries: a wooden tray with pogácsa, a basket of croissants
  b.box(kx - 0.12, top + 0.01, z0, 0.5, 0.02, 0.34, 0x8a6440, 0, 0);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) b.box(kx - 0.3 + i * 0.12, top + 0.05, z0 - 0.11 + k * 0.11, 0.08, 0.06, 0.08, 0xd8a04a, 0, 0.1);
  b.box(kx + 0.35, top + 0.06, z0, 0.32, 0.12, 0.26, 0xa07a4a, 0, 0.05);
  for (let i = 0; i < 3; i++) b.box(kx + 0.27 + i * 0.08, top + 0.14, z0 + (i % 2 ? 0.05 : -0.04), 0.1, 0.05, 0.05, 0xc98a3a, 0.6, 0.1);
  // drinks: bottles in rows (a cap, a label), cans in front
  const DRINK = [[0x3a1c10, 0xc0392b], [0xf08c1a, 0x2a9d8f], [0xe8d24a, 0x3a86ff], [0x9cc8e8, 0x3a86ff], [0x4a8a2a, 0xf3f1ec]];
  for (let i = 0; i < 9; i++) for (let r = 0; r < 2; r++) {
    const [c, lab] = DRINK[(i + r * 2) % DRINK.length], x = kx + 0.68 + i * 0.11, z = z0 - 0.08 + r * 0.12;
    b.box(x, top + 0.11, z, 0.07, 0.22, 0.07, c, 0, 0.03); b.box(x, top + 0.1, z, 0.075, 0.07, 0.075, lab, 0, 0); b.box(x, top + 0.25, z, 0.035, 0.06, 0.035, c, 0, 0); b.box(x, top + 0.285, z, 0.04, 0.02, 0.04, 0xf3f1ec, 0, 0);
  }
  for (let i = 0; i < 5; i++) b.box(kx + 0.72 + i * 0.18, top + 0.06, z0 + 0.22, 0.06, 0.12, 0.06, [0xc0392b, 0x3a86ff, 0x8ac24a, 0xf2c14e, 0x9b5de5][i], 0, 0.05);
  // a crate of bottles on the ground beside the counter
  b.box(kx + 2.25, ky + 0.15, kz + 1.9, 0.5, 0.3, 0.36, 0x8a6440, 0, 0.05);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { b.box(kx + 2.07 + i * 0.12, ky + 0.38, kz + 1.78 + k * 0.12, 0.07, 0.18, 0.07, DRINK[(i + k) % 3][0], 0, 0.03); b.box(kx + 2.07 + i * 0.12, ky + 0.49, kz + 1.78 + k * 0.12, 0.04, 0.04, 0.04, 0xf3f1ec, 0, 0); }
  });
  scene.add(m);
  addBoxCol(kx + 1.98, kz + 1.7, kx + 2.52, kz + 2.1, 0.5);
  // the chalk board: an easel by the counter, with the prices
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 320; const g = cv.getContext('2d');
  g.fillStyle = '#26332b'; g.fillRect(0, 0, 256, 320); g.strokeStyle = '#8a6440'; g.lineWidth = 14; g.strokeRect(7, 7, 242, 306);
  g.fillStyle = '#f3f1ec'; g.textAlign = 'center'; g.font = 'bold 40px Bangers, Impact, sans-serif'; g.fillText('MA KAPHATÓ', 128, 58);
  g.font = '30px "Patrick Hand", sans-serif'; g.textAlign = 'left';
  [['Forró tea', '300'], ['Kakaó', '400'], ['Pogácsa', '250'], ['Kifli', '200'], ['Üdítő', '500'], ['Csoki', '350']].forEach(([t, p], n) => { g.fillStyle = '#f3f1ec'; g.fillText(t, 26, 108 + n * 36); g.fillStyle = '#f2c14e'; g.textAlign = 'right'; g.fillText(p + ' Ft', 232, 108 + n * 36); g.textAlign = 'left'; });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.78), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(cv) }));
  board.position.set(kx - 2.35, ky + 0.62, kz + 2.05); board.rotation.set(-0.18, 0.35, 0, 'YXZ'); scene.add(board);
  const legs = partMesh((q) => { q.box(kx - 2.35 - 0.26, ky + 0.5, kz + 2.0, 0.04, 1.0, 0.04, 0x6b4a2b, 0, 0); q.box(kx - 2.35 + 0.26, ky + 0.5, kz + 2.1, 0.04, 1.0, 0.04, 0x6b4a2b, 0, 0); q.box(kx - 2.35, ky + 0.5, kz + 1.82, 0.5, 0.95, 0.04, 0x5a3e24, 0.35, 0); });
  scene.add(legs); addBoxCol(kx - 2.7, kz + 1.75, kx - 2.0, kz + 2.3, 1.0);
}
const inParking = (x, z, m = 0) => { const P = L.PARKING; return x > P.x0 - m && x < P.x1 + m && z > P.z0 - m && z < P.z1 + m; };
// the car park: gravel (terrain.js), white bay lines, timber kerbs round it (open towards the trail), the family's black estate,
// two other hikers' cars
function buildParking(T) {
  const P = L.PARKING, y = heightAt(T, (P.x0 + P.x1) / 2, (P.z0 + P.z1) / 2);
  const kerb = partMesh((b) => {
    for (let x = P.x0 + 1; x <= P.x1 - 1.5; x += 2.6) { b.bx(x, y, P.z0 + 3.2, 0.08, 0.012, 5.2, 0xf2f2ee, 0, 0); b.bx(x, y, P.z1 - 3.2, 0.08, 0.012, 5.2, 0xf2f2ee, 0, 0); }   // the bays
    b.bx((P.x0 + P.x1) / 2, y, P.z0 + 0.2, P.x1 - P.x0, 0.16, 0.22, 0x8a6440, 0, 0.04);     // the kerbs: north…
    b.bx(P.x0 + 0.2, y, (P.z0 + P.z1) / 2, 0.22, 0.16, P.z1 - P.z0, 0x8a6440, 0, 0.04);    // …west…
    b.bx((P.x0 + P.x1) / 2, y, P.z1 - 0.2, P.x1 - P.x0, 0.16, 0.22, 0x8a6440, 0, 0.04);    // …south (the east side: open)
  });
  kerb.receiveShadow = true; scene.add(kerb);
  const C = L.CAR; HIKE.car = buildCar(C.x, C.z, C.h, y);
  addBoxCol(C.x - 1.0, C.z - 2.45, C.x + 1.0, C.z + 2.45, 1.6);
  // the other cars: in the north row
  for (const [cx, v] of [[-56.7, 1], [-48.9, 4]]) { put3('car', cx, P.z0 + 3.2, 0, v, { y }); addBoxCol(cx - 1.0, P.z0 + 1.0, cx + 1.0, P.z0 + 5.4, 1.5); }
}
function buildTrailhead(T) { const H = L.TRAILHEAD; put3('trail_sign', H.x, H.z, Math.PI * 0.75, 0); }
// the via ferrata on the wall: a board at its foot; ladders on the vertical legs, staples on the traverses (a foot one, a hand
// one), the resting ledge (an iron grate with a railing); the steel cable along the whole climb (beside the ladders, over the
// traverses) on bolted eyes; at the top a chain along the rim, open where the climb comes over
export const ferrataCable = { off: -0.27, side: 0.34, up: 1.1 };   // (where the cable runs from the climber's feet: move3.js clips him to it)
function buildFerrata(T) {
  const P = L.FERRATA.pts, W = L.FERRATA_WALL, rot = Math.atan2(W.nx, W.nz), off = -0.32, top = P.at(-1)[1], ledgeY = L.FERRATA.ledge.y;
  for (let i = 0; i < P.length - 1; i++) {
    const [x, y, z] = P[i], [x2, y2, z2] = P[i + 1], vert = Math.hypot(x2 - x, z2 - z) < 0.01 && y2 > y;
    if (vert && (i === 0 || Math.round((y - P[0][1]) * 2) % 2 === 0)) put3('ladder', x + W.nx * off, z + W.nz * off, rot, 0, { y, noCol: true });
    else if (!vert && y2 > y + 0.01) { put3('rung', x + W.nx * off, z + W.nz * off, rot, 0, { y: y + 0.05, noCol: true }); if (i % 2 === 0) put3('rung', x + W.nx * off, z + W.nz * off, rot, 0, { y: y + 1.0, noCol: true }); }
  }
  for (let t = W.ta - 0.02; t <= W.tb + 0.021; t += 0.034) { const [x, z] = W.edgePt(t, 0.42); put3('ferrata_grate', x, z, rot, 0, { y: ledgeY, noCol: true }); }   // the ledge
  // the cable: from the foot to the top of the last ladder; beside a ladder it runs 0.34 m to the side (the first ladder: towards
  // the traverse, the last one: on the side it comes from)
  const C = ferrataCable, pts = [];
  for (let i = 0; i < P.length; i++) {
    const [x, y, z] = P[i]; if (y > top - 0.01) break;
    const vNext = i + 1 < P.length && Math.hypot(P[i + 1][0] - x, P[i + 1][2] - z) < 0.01, vPrev = i > 0 && Math.hypot(P[i - 1][0] - x, P[i - 1][2] - z) < 0.01;
    const sx = vNext || vPrev ? (y < ledgeY ? C.side : -C.side) : 0;
    pts.push(new THREE.Vector3(x + W.nx * C.off + W.ux * sx, y + C.up, z + W.nz * C.off + W.uz * sx));
  }
  const path = new THREE.CurvePath(); for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(path, pts.length * 3, 0.013, 4), new THREE.MeshLambertMaterial({ color: 0x9aa3ac })));
  pts.forEach((p, i) => { if (i % 3 === 0 || i === pts.length - 1) put3('cable_post', p.x - W.nx * 0.05, p.z - W.nz * 0.05, rot, 0, { y: p.y - 0.15, noCol: true }); });
  // the board at the foot
  { const [sx, sz] = W.edgePt(W.t0 - 0.13, 1.7), sy = heightAt(T, sx, sz), sr = rot + 0.9;   // (turned towards the trail and the camera)
    put3('ferrata_sign', sx, sz, sr, 0, { y: sy });
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 224; const g = cv.getContext('2d');
    g.fillStyle = '#f3f1ec'; g.fillRect(0, 0, 320, 224); g.fillStyle = '#c0392b'; g.fillRect(0, 0, 320, 52);
    g.fillStyle = '#fff'; g.font = 'bold 42px Bangers, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('VIA FERRATA', 160, 28);
    g.fillStyle = '#2a2a2a'; g.font = '23px "Patrick Hand", sans-serif';
    ['Szurdok-fal · B nehézség', 'Hossza 40 m · 9 m szint', 'Sisak, beülő, kantár kell!', 'Gyerek csak felnőttel!'].forEach((t, n) => g.fillText(t, 160, 76 + n * 39));
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 0.88), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(cv) }));
    board.position.set(sx + Math.sin(sr) * 0.012, sy + 1.25, sz + Math.cos(sr) * 0.012); board.rotation.y = sr; scene.add(board); }
  // the chain along the rim at the top (the gap: where the climb comes over)
  for (const side of [-1, 1]) {
    const posts = [0.05, 0.1, 0.15].map((d) => { const [x, z] = W.edgePt(W.t1 + side * d, -0.35); put3('chain_post', x, z, rot, 0, { y: top, noCol: true }); return new THREE.Vector3(x, top + 0.72, z); });
    for (let i = 1; i < posts.length; i++) { const a = posts[i - 1], b = posts[i], m = a.clone().lerp(b, 0.5); m.y -= 0.12; scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 8, 0.018, 4), new THREE.MeshLambertMaterial({ color: 0x6a6f74 }))); }
  }
}
// the lookout on the plateau: the tower (with its stairs), the roof on its own (it fades while Petyus is up there: move3.js);
// the walkable timber (HIKE.decks: the two flights, the landing, the platform – the same sizes as the voxel model: LOOKOUT_DIM)
function buildLookout(T) {
  const K = L.LOOKOUT, y = heightAt(T, K.x, K.z), D = LOOKOUT_DIM;
  put3('lookout', K.x, K.z, 0, 0, { y, noOcc: true });
  const roofMat = vcMat.clone(); roofMat.transparent = true;
  const roof = new THREE.Mesh(getGeometry('lookout_roof', 0), roofMat); roof.position.set(K.x, y, K.z); roof.castShadow = true; roof.receiveShadow = true; scene.add(roof);
  HIKE.lookoutRoof = roof;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) addCircleCol(K.x + sx * 1.6, K.z + sz * 1.6, 0.16, 6);   // the posts
  const steps = (zLow, y0) => (x, z) => y + y0 + clamp(Math.floor((zLow - z) / D.run) + 1, 0, 7) * D.rise;   // (a flight: its low end at zLow, climbing northwards)
  HIKE.decks.push(
    { x0: K.x - D.half, x1: K.x + D.half, z0: K.z + D.land1, z1: K.z + D.foot, h: steps(K.z + D.foot, 0) },
    { x0: K.x - D.half - 0.05, x1: K.x + D.half + 0.05, z0: K.z + D.land0, z1: K.z + D.land1, h: () => y + 7 * D.rise },
    { x0: K.x - D.half, x1: K.x + D.half, z0: K.z + D.R - 0.1, z1: K.z + D.land0, h: steps(K.z + D.land0, 7 * D.rise) },
    { x0: K.x - D.R, x1: K.x + D.R, z0: K.z - D.R, z1: K.z + D.R, h: () => y + D.PL },
  );
  HIKE.deckBox = [K.x - D.R, K.x + D.R, K.z - D.R, K.z + D.foot];
  HIKE.lookoutY = y;
}
