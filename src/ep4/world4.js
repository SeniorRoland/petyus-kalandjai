// Petyus kalandjai – 4. rész: a pálya felépítése (a biciklitúra helyszíne).
// A domborzat (terrain4.js) és a 3. rész hálói (terrainMesh.js: a talaj, a víz, a pálya szélén túl folytatódó föld), az
// ártéri erdő (őszi fák, bokrok, kidőlt rönkök, avar), a nádas a parton, a gát felezővonala, a halsütő büfé padokkal, a stégek
// cölöpei, a komp (tutaj kötélen), a kilátó, a parkoló a családi kombival, a faluszél házai kertekkel, a pumpapálya.
// A kellékek példányosítva (put4 → flush4: fajtánként, változatonként és 16 m-es cellánként egy háló), az INSTANCES-be is
// (occlude.js: ami Petyus elé kerül, áttetsző).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { scene } from '../scene.js';
import { INSTANCES, addBoxCol, addCircleCol, partMesh, setGround, vcMat } from '../world.js';
import { CATALOG, getGeometry } from '../voxels.js';
import '../voxels-hike.js';
import { Q } from '../quality.js';
import * as L from './layout.js';
import { heightAt } from '../ep3/terrain.js';
import { buildRim, buildTerrainMeshes, buildWater } from '../ep3/terrainMesh.js';
import { buildCar } from '../ep3/car3.js';
import { buildTerrain4, distToPolyline } from './terrain4.js';

export const BIKE = { T: null, car: null, raft: null, benches: [], seats: [] };

let seed = 4242;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const R = (a, b) => a + rnd() * (b - a);

// ---------------------------------------------------------------- instancing (as in part 3)
const lists = new Map();
const DEF = (id) => CATALOG.find((d) => d.id === id);
const CELL = 16, SMALL = new Set(['grass', 'wildflower', 'mushroom', 'leaf_pile']);
function put4(id, x, z, rot = 0, v = 0, o = {}) {
  const y = o.y ?? heightAt(BIKE.T, x, z), cs0 = SMALL.has(id) ? 64 : CELL, K = `${id}:${v}:${Math.floor(x / cs0)}:${Math.floor(z / cs0)}`;
  if (!lists.has(K)) lists.set(K, []);
  lists.get(K).push({ x, y, z, rot, s: o.s || 1, occ: !o.noOcc });
  const c = !o.noCol && DEF(id).collider;
  if (c) {
    const s = o.s || 1;
    if (c.r !== undefined) addCircleCol(x, z, c.r * s, c.h * s);
    else { const cs = Math.abs(Math.cos(rot)), sn = Math.abs(Math.sin(rot)), hx = (cs * c.hx + sn * c.hz) * s, hz = (sn * c.hx + cs * c.hz) * s; addBoxCol(x - hx, z - hz, x + hx, z + hz, c.h * s); }
  }
}
// the trees' shadows from light stand-ins (layer 1: only the sun's shadow camera sees them – ep4.js turns it on)
const SHADOW_PROXY = { autumn_tree: 'crown', birch: 'crown', oak: 'crown' };
const proxyCache = new Map(), shadowMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
function proxyGeo(id, v, geo) {
  const K = id + ':' + v; if (proxyCache.has(K)) return proxyCache.get(K);
  const bb = geo.boundingBox, H = bb.max.y, W = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z);
  const trunk = new THREE.CylinderGeometry(W * 0.07, W * 0.08, H * 0.55, 6); trunk.translate(0, H * 0.275, 0);
  const c = new THREE.SphereGeometry(0.5, 8, 6); c.scale(W * 0.92, H * 0.58, W * 0.92); c.translate(0, H * 0.66, 0);
  const g = mergeGeometries([trunk.toNonIndexed(), c.toNonIndexed()]); proxyCache.set(K, g); return g;
}
function flush4() {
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
export const trailDist = (x, z) => distToPolyline(L.TRAIL, x, z);
export function buildBike() {
  seed = 4242; lists.clear(); BIKE.benches.length = 0;
  const T = buildTerrain4(L); BIKE.T = T;
  setGround((x, z) => heightAt(T, x, z));
  for (const m of buildTerrainMeshes(T)) scene.add(m);
  scene.add(buildWater(T, 40)); scene.add(buildRim(T, 30));
  buildForest(T); buildReeds(T); buildDike(T); buildKiosk(T); buildPiers(T); buildFerry(T); buildLookout(T); buildParking(T); buildVillage(T); buildPump(T); buildFieldEdge(T);
  flush4();
  return BIKE;
}

// the fog banks along the map's edge: soft, see-through walls of fog (the background's colour, thick at the bottom, fading
// upwards and towards their ends), two layers on each side – high over the river and in the west, low on the camera's side
// (south, east: they must not hide the play); see-through at their foot as well, so they melt into the ground; with the edge fog (fps3.js edgeFog) the map's end is never seen
function fogTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.5)'); gr.addColorStop(0.75, 'rgba(255,255,255,0.8)'); gr.addColorStop(0.9, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');   // (thin at the foot too: where it cuts into the ground there is no hard line)
  g.fillStyle = gr; g.fillRect(0, 0, 64, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function buildFogBanks(color) {
  const B = L.BOUNDS, tex = fogTexture(), banks = [];
  // [the side's line: x0, z0 → x1, z1], how far out, the height, the facing (towards the map)
  const SIDES = [[[B.x0 - 30, B.z0], [B.x1 + 30, B.z0], -1, 16], [[B.x0, B.z0 - 30], [B.x0, B.z1 + 30], -1, 13], [[B.x1, B.z0 - 30], [B.x1, B.z1 + 30], 1, 5], [[B.x0 - 30, B.z1], [B.x1 + 30, B.z1], 1, 3.2]];
  for (const [[ax, az], [bx, bz], out, H] of SIDES) {
    const len = Math.hypot(bx - ax, bz - az), along = ax === bx ? 'z' : 'x';
    for (const [k, d, op] of [[1, 1.5, 0.75], [1.5, 6, 1]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(len, H * k), new THREE.MeshBasicMaterial({ color, map: tex, transparent: true, opacity: op, depthWrite: false, fog: false, side: THREE.DoubleSide }));
      const off = out * d;
      m.position.set((ax + bx) / 2 + (along === 'z' ? off : 0), H * k / 2 - 2, (az + bz) / 2 + (along === 'x' ? off : 0));
      if (along === 'z') m.rotation.y = Math.PI / 2;
      m.renderOrder = 5; scene.add(m); banks.push(m);
    }
  }
  BIKE.fogBanks = banks;
}

// the floodplain forest: autumn trees, birches, bushes, fallen logs, leaf piles – not on the trail, not by the kiosk; a tall tree
// between the (default, south-east) camera and the trail would hide Petyus: none in that strip
const hidesTrail = (x, z) => [1.5, 3, 4.5, 6].some((k) => trailDist(x - k * 0.707, z - k * 0.707) < 2.0);
function buildForest(T) {
  const dense = Q.level >= 2 ? 1 : Q.level === 1 ? 0.7 : 0.45, z0 = L.RIVER.bankZ + 2.2, z1 = L.DIKE.z0 - L.DIKE.slope - 1;
  const n = Math.round(400 * dense);   // (a thick wood)
  for (let k = 0; k < n; k++) {
    const x = R(L.BOUNDS.x0 + 1, L.BOUNDS.x1 - 1), z = R(z0, z1), dt = trailDist(x, z);
    const Y = L.KIOSK_YARD;
    if (dt < 2.2 || L.SIDE_PATHS.some(([px, a, b]) => Math.abs(x - px) < 2.6 && z >= a - 2 && z <= b + 1) || Math.hypot(x - L.KIOSK.x, z - L.KIOSK.z) < 7 || (x > Y.x0 - 2 && x < Y.x1 + 2 && z > Y.z0 - 2) || Math.hypot(x - L.LOOKOUT.x, z - L.LOOKOUT.z) < 5) continue;
    if (L.PIERS.some(([a, b]) => x > a - 3 && x < b + 3) || (x > L.FERRY.x0 - 3 && x < L.FERRY.x1 + 3)) continue;   // (the piers, the landing: open to the river)
    const r = rnd();
    if (r < 0.5) { if (hidesTrail(x, z)) continue; put4(r < 0.12 ? 'birch' : 'autumn_tree', x, z, R(0, 6.28), Math.floor(R(0, 4)), { s: R(0.85, 1.2) }); }
    else if (r < 0.72) put4('autumn_bush', x, z, R(0, 6.28), Math.floor(R(0, 3)), { s: R(0.8, 1.2) });
    else if (r < 0.8) put4('fallen_log', x, z, R(0, 6.28), Math.floor(R(0, 2)));
    else if (r < 0.9) put4('leaf_pile', x, z, R(0, 6.28), 0, { noCol: true, noOcc: true, s: R(0.9, 1.4) });
    else put4('mushroom', x, z, R(0, 6.28), Math.floor(R(0, 2)), { noCol: true, noOcc: true });
  }
}
// the reeds along the bank: tall tufts (the grass, scaled up), thinner by the piers
function buildReeds(T) {
  for (let x = L.BOUNDS.x0 + 0.5; x < L.BOUNDS.x1; x += R(0.5, 1.4)) {
    if (L.PIERS.some(([a, b]) => x > a - 1 && x < b + 1) || (x > L.FERRY.x0 - 1 && x < L.FERRY.x1 + 1) || Math.abs(x - L.BANK_ANGLER[0]) < 1.6) continue;   // (the piers, the landing, the angler on the bank: life4.js)
    const z = L.RIVER.bankZ - R(0.2, 2.4);
    put4('grass', x, z, R(0, 6.28), Math.floor(R(0, 4)), { s: R(2.2, 3.2), noCol: true, noOcc: true });
  }
}
// the dike: the bike path's dashed centre line, the kilometre posts, a bench up top looking at the river
function buildDike(T) {
  const D = L.DIKE, zc = (D.path0 + D.path1) / 2, y = D.h;
  const line = partMesh((b) => { for (let x = L.BOUNDS.x0 + 1; x < L.BOUNDS.x1 - 1; x += 3) b.bx(x, y, zc, 1.5, 0.012, 0.1, 0xe8e4d8, 0, 0.02); });
  line.receiveShadow = true; scene.add(line);
  const posts = partMesh((b) => { for (let x = -70; x <= 70; x += 35) { b.bx(x, y, D.z1 + 0.3, 0.12, 0.7, 0.12, 0xf2f0ea, 0, 0); b.bx(x, y + 0.5, D.z1 + 0.3, 0.13, 0.12, 0.13, 0xc0392b, 0, 0); } });
  scene.add(posts);
  for (const x of [-40, -8, 20, 44, 60]) { put4('bench', x, D.z0 + 0.45, Math.PI, 0); BIKE.benches.push({ x, z: D.z0 + 0.45, h: Math.PI }); }   // (on the verge, off the path, facing north: the river)
}
// the fish fryer: the kiosk (its counter faces south, the dike); log tables with log benches on both sides of it (BIKE.benches:
// where people sit – life4.js), a bike rack, a bin
function buildKiosk(T) {
  const K = L.KIOSK, y = heightAt(T, K.x, K.z); put4('kiosk', K.x, K.z, K.rot, 0);
  // the counter out in front of the hut (the model's collider is the hut only): solid too, up to its top board
  { const c = Math.cos(K.rot), z0 = K.z + c * 1.5, z1 = K.z + c * 2.25; addBoxCol(K.x - 1.85, Math.min(z0, z1), K.x + 1.85, Math.max(z0, z1), 1.0); }
  const c = Math.cos(K.rot), sn = Math.sin(K.rot); BIKE.chimney = [K.x - 1.2 * c - 0.9 * sn, y + 3.6, K.z + 1.2 * sn - 0.9 * c];   // (the model's (-1.2, -0.9), turned with it)
  BIKE.seats = [];
  for (const [tx, tz] of L.LOG_TABLES) {
    put4('log_table', tx, tz, 0, 0, { y });
    for (const s of [-1, 1]) { put4('log_bench', tx, tz + s * 0.95, 0, 0, { y }); for (const dx of [-0.45, 0.45]) BIKE.seats.push({ x: tx + dx, z: tz + s * 1.0, h: s > 0 ? Math.PI : 0, base: y, table: [tx, tz] }); }
  }
  put4('bikerack', 4.4, -14.4, Math.PI / 2, 0);
  put4('bin', 2.9, -17.9, 0, 0);   // (on the river side, past the frying stand: fryer4.js)
}
// the piers: posts at the corners and along the sides (the deck is the terrain's planks), a railing on the river end
function buildPiers(T) {
  const P = [...L.PIERS, [L.FERRY.x0, L.FERRY.x1, L.FERRY.z0, L.FERRY.z1]];
  scene.add(partMesh((b) => {
    for (const [x0, x1, z0, z1] of P) {
      for (let z = z0 + 0.2; z <= z1 - 0.2; z += 2) for (const x of [x0 + 0.1, x1 - 0.1]) b.bx(x, L.RIVER.bedH, z, 0.16, -0.05 - L.RIVER.bedH + 0.2, 0.16, 0x5e4a33, 0, 0.05);
      b.bx((x0 + x1) / 2, -0.25, z0 + 0.1, x1 - x0, 0.75, 0.08, 0x6e5235, 0, 0.03);   // the end rail
      for (let z = z0 + 0.5; z < z1; z += 0.5) b.bx((x0 + x1) / 2, -0.26, z, x1 - x0, 0.02, 0.04, 0x5c452c, 0, 0.02);   // the plank gaps
    }
  }));
}
// the ferry: a small raft on a rope stretched across the river (into the fog); the landing's posts
function buildFerry(T) {
  const F = L.FERRY, r = F.raft, lv = L.RIVER.level;
  const raft = new THREE.Group(); raft.position.set(r.x, lv, r.z);
  raft.add(partMesh((b) => {
    b.bx(0, -0.15, 0, 2.6, 0.3, 4.2, 0x7a5c3c, 0, 0.03);                           // the deck
    for (const s of [-1, 1]) { b.bx(s * 1.25, 0.15, 0, 0.08, 0.7, 4.0, 0x8a6a44, 0, 0.03); for (const z of [-1.8, 0, 1.8]) b.bx(s * 1.25, 0.15, z, 0.12, 0.8, 0.12, 0x5e4a33, 0, 0.03); }   // the rails
    b.bx(0.9, 0.15, 0, 0.14, 1.2, 0.14, 0x5e4a33, 0, 0.02); b.bx(0.9, 1.3, 0, 0.3, 0.1, 0.3, 0x3b2a18, 0, 0.02);   // the pulley post
  }));
  scene.add(raft); BIKE.raft = raft;
  // the rope: from the landing's post far out over the water
  scene.add(partMesh((b) => {
    b.bx(r.x + 0.9, -0.25, F.z1 - 0.5, 0.2, 1.8, 0.2, 0x5e4a33, 0, 0.02);
    b.box(r.x + 0.9, lv + 1.45, (F.z1 - 0.5 + L.BOUNDS.z0 - 30) / 2, 0.04, 0.04, F.z1 - 0.5 - (L.BOUNDS.z0 - 30), 0xc8b48a, 0, 0);
  }));
  addBoxCol(r.x - 1.3, r.z - 2.1, r.x + 1.3, r.z + 2.1, 1);
}
// the lookout (the part 3 model): its stone base and stairs block the way
function buildLookout(T) {
  const K = L.LOOKOUT, y = heightAt(T, K.x, K.z);
  put4('lookout', K.x, K.z, 0, 0, { y }); put4('lookout_roof', K.x, K.z, 0, 0, { y, noOcc: false });
  addBoxCol(K.x - 1.8, K.z - 1.8, K.x + 1.8, K.z + 1.8, 6);
  addBoxCol(K.x - 0.6, K.z + 1.8, K.x + 0.6, K.z + 7.6, 1.2);
}
// the car park: the kerbs, the family's black estate car, two other cars, a trail board
function buildParking(T) {
  const P = L.PARKING, y = 0;
  scene.add(partMesh((b) => {
    for (let i = 0; i <= L.BAYS.length; i++) b.bx(L.BAY.x, y, L.BAY.line0 + i * L.BAY.w, L.BAY.len, 0.012, 0.08, 0xf2f2ee, 0, 0);
    b.bx(P.x0 + 0.2, y, (P.z0 + P.z1) / 2, 0.22, 0.16, P.z1 - P.z0, 0x8a6440, 0, 0.04);
    b.bx((P.x0 + P.x1) / 2, y, P.z1 - 0.2, P.x1 - P.x0, 0.16, 0.22, 0x8a6440, 0, 0.04);
  }));
  const C = L.CAR; BIKE.car = buildCar(C.x, C.z, C.h, y);
  addBoxCol(C.x - 2.45, C.z - 1.0, C.x + 2.45, C.z + 1.0, 1.6);
  for (const [bi, v] of [[0, 2], [4, 5]]) { const cz = L.BAYS[bi]; put4('car', L.BAY.x, cz, Math.PI / 2, v, { y }); addBoxCol(L.BAY.x - 2.2, cz - 1.0, L.BAY.x + 2.2, cz + 1.0, 1.5); }   // (in the middle of their bays)
  put4('trail_sign', L.RAMP.x1 + 1.4, P.z0 - 1.2, Math.PI * 0.75, 0);
}
// the village edge: low houses (walls, a pitched tiled roof, a door, windows), gardens with hedges, a few fruit trees on the far side
const WALL = [0xeee3cc, 0xe8d6b0, 0xf2ece0, 0xdcc9a8], ROOF = [0xa4482c, 0x8e3b26, 0x6b5a4c];
function buildVillage(T) {
  L.HOUSES.forEach(([x, z, w, d], n) => {
    const g = partMesh((b) => {
      b.bx(x, 0, z, w, 2.6, d, WALL[n % WALL.length], 0, 0.02);
      b.bx(x, 0, z + d / 2 + 0.02, 1.0, 2.0, 0.06, 0x6b4a2a, 0, 0.02);   // the door (south: the camera)
      for (const dx of [-w / 2 + 1.2, w / 2 - 1.2]) b.bx(x + dx, 1.0, z + d / 2 + 0.02, 1.0, 1.0, 0.06, 0x9fb7c6, 0, 0.02);
      b.bx(x + w / 2 - 1.3, 2.6, z - d / 4, 0.5, 1.6, 0.5, 0x8a4a34, 0, 0.03);   // the chimney
    });
    scene.add(g);
    // the roof: a prism along x
    const sh = new THREE.Shape(); sh.moveTo(-d / 2 - 0.4, 0); sh.lineTo(d / 2 + 0.4, 0); sh.lineTo(0, 1.9); sh.lineTo(-d / 2 - 0.4, 0);
    const rg = new THREE.ExtrudeGeometry(sh, { depth: w + 0.6, bevelEnabled: false }); rg.translate(0, 0, -(w + 0.6) / 2); rg.rotateY(Math.PI / 2);
    const roof = new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ color: ROOF[n % ROOF.length], flatShading: true })); roof.position.set(x, 2.6, z); roof.castShadow = roof.receiveShadow = true; scene.add(roof);
    g.castShadow = g.receiveShadow = true;
    addBoxCol(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 4.5);
    // the hedge along the garden's north side (low: the camera sees over it)
    for (let hx = x - w / 2 - 1; hx <= x + w / 2 + 1; hx += 1.6) put4('bush', hx, z - d / 2 - 2.2, R(0, 6.28), Math.floor(R(0, 4)) * 2 % 4, { s: 0.75 });
  });
  for (const [x, z] of [[76, 21], [88, 21.5], [99, 25]]) put4('oak', x, z, R(0, 6.28), Math.floor(R(0, 4)), { s: 0.7 });
}
// the pump track: a start hill with a little board, tyre marks
function buildPump(T) {
  const P = L.PUMP;
  scene.add(partMesh((b) => {
    b.bx(P.x - P.rx - 2.2, 0, P.z, 0.1, 1.3, 0.1, 0x5e4a33, 0, 0.02); b.bx(P.x - P.rx - 2.2, 1.0, P.z, 1.0, 0.5, 0.06, 0xf2c94c, 0, 0.02);   // the board
  }));
}
// the field's north-west edge: a row of poplars along the car park's west side (far from the camera), straw bales on the field
// the field's edges: rows of trees round the ploughland (tree rows between the fields, as in the Csepel island's flat country) –
// along the dirt lane's south side, on the west edge (by the car park), the east edge (by the pump track), a hedge with trees
// across the middle; on the south edge (the camera's side) only bushes and a few low trees; lone oaks out in the field
const FIELD = { x0: -78, x1: 61, z0: L.TRACK.z1 + 1.2, z1: L.BOUNDS.z1 - 2 };
function treeRow(x0, z0, x1, z1, step, o = {}) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / step));
  for (let i = 0; i <= n; i++) {
    if (o.gaps && o.gaps.some(([a, b]) => i / n >= a && i / n <= b)) continue;   // (gaps: field entrances)
    const u = i / n, x = x0 + (x1 - x0) * u + R(-0.6, 0.6), z = z0 + (z1 - z0) * u + R(-0.6, 0.6), r = rnd();
    if (o.bushes && r < o.bushes) put4('autumn_bush', x, z, R(0, 6.28), Math.floor(R(0, 3)), { s: R(0.9, 1.25) });
    else put4(r < 0.25 ? 'birch' : r < 0.45 ? 'oak' : 'autumn_tree', x, z, R(0, 6.28), Math.floor(R(0, 4)), { s: R(0.75, 1.05) * (o.s || 1) });
    if (o.hedge) put4('autumn_bush', x + R(-1.6, 1.6), z + R(-1.6, 1.6), R(0, 6.28), Math.floor(R(0, 3)), { s: R(0.7, 1) });   // (the undergrowth between them)
  }
}
function buildFieldEdge(T) {
  for (let z = L.PARKING.z0 - 6; z < L.BOUNDS.z1; z += 4.2) put4('birch', L.BOUNDS.x0 + 1.2, z, R(0, 6.28), Math.floor(R(0, 4)), { s: 1.3 });
  const F = FIELD;
  treeRow(F.x0 + 2, F.z0, F.x1 - 2, F.z0, 6.5, { gaps: [[0.24, 0.27], [0.6, 0.63]], s: 0.95 });       // along the dirt lane
  treeRow(F.x0, F.z0 + 3, F.x0, F.z1, 5, { hedge: true });                                            // the west edge (by the car park)
  treeRow(F.x1, F.z0 + 3, F.x1, F.z1, 5, { hedge: true });                                            // the east edge (by the pump track)
  treeRow(-16, F.z0 + 6, -16, F.z1 - 2, 6, { hedge: true, gaps: [[0.45, 0.55]] });                    // across the middle
  treeRow(F.x0 + 4, F.z1, F.x1 - 4, F.z1, 5.5, { bushes: 0.7, s: 0.8 });                              // the south edge: low
  for (const [x, z, s] of [[-44, 14, 1.25], [-27, 30, 1.1], [16, 26, 1.3], [38, 12, 1.15], [48, 31, 1.05]]) put4('oak', x, z, R(0, 6.28), Math.floor(R(0, 4)), { s });   // lone oaks
  scene.add(partMesh((b) => { for (const [x, z] of [[-40, 22], [-37.5, 22.6], [-10, 30], [20, 18], [22.5, 18.4]]) b.bx(x, 0, z, 1.2, 0.9, 0.9, 0xd9b45a, 0.3, 0.06); }));
  for (const [x, z] of [[-40, 22], [-37.5, 22.6], [-10, 30], [20, 18], [22.5, 18.4]]) addBoxCol(x - 0.7, z - 0.6, x + 0.7, z + 0.6, 0.9);
}
