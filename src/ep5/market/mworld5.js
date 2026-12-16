// Petyus kalandjai – 5. rész: az adventi vásár felépítése (Tököl főtere, este).
// A tér kockakő (a 3–5. rész rácsán: ep3/terrain.js, a hálók: terrainMesh.js), körben letaposott hó, a pálya szélén friss hó; a
// templom (megvilágítva), a házsor kivilágított ablakokkal, a színpad, a nagy adventi koszorú, a karácsonyfa fényfüzérrel, a
// faházas bódék (mindegyiken fényfüzér, cégér, áru a pulton), a korcsolyapálya palánkkal, a Mikulás trónja, az élő betlehem, a
// parkoló a családi kombival, lámpaoszlopok, fényfüzérek a fáról a bódék felé. Az este: a fényt a világító anyagok adják
// (MeshBasic – a lámpák, ablakok, égők, gyertyák), és néhány valódi pontfény (mobilon kevesebb).
import * as THREE from 'three';
import { scene } from '../../scene.js';
import { INSTANCES, addBoxCol, addCircleCol, partMesh, setGround, vcMat, Batch } from '../../world.js';
import { CATALOG, getGeometry } from '../../voxels.js';
import '../../voxels-winter.js';   // (the snowy pines, bushes)
import { Q } from '../../quality.js';
import { MAT, heightAt } from '../../ep3/terrain.js';
import { buildRim, buildTerrainMeshes } from '../../ep3/terrainMesh.js';
import { buildCar } from '../../ep3/car3.js';
import * as L from './mlayout.js';

export const MKT = { T: null, car: null, stalls: [], benches: [], seats: [], glow: [], lights: [], treeTop: null, santa: null };

let seed = 1224;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const R = (a, b) => a + rnd() * (b - a);

// ---------------------------------------------------------------- the ground
const SNOW_DEPTH = 0.12;
const inRect = (B, x, z, m = 0) => x >= B.x0 - m && x <= B.x1 + m && z >= B.z0 - m && z <= B.z1 + m;
export function buildTerrainM() {
  const B = L.BOUNDS, C = 0.5, cols = Math.round((B.x1 - B.x0) / C), rows = Math.round((B.z1 - B.z0) / C);
  const T = { x0: B.x0, z0: B.z0, cell: C, cols, rows, h: new Float32Array(cols * rows), mat: new Uint8Array(cols * rows), water: new Float32Array(cols * rows).fill(-Infinity), snow: new Float32Array(cols * rows) };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = B.x0 + (i + 0.5) * C, z = B.z0 + (j + 0.5) * C, k = j * cols + i;
    const sq = inRect(L.SQUARE, x, z), rink = inRect(L.RINK, x, z, -0.2), park = inRect(L.PARKING, x, z);
    // the square: cobbles; the rink: ice; the car park and a 4 m band round the square: trodden snow; further out: fresh snow
    T.mat[k] = rink ? MAT.ICE : sq ? MAT.COBBLE : park || inRect(L.SQUARE, x, z, 4) ? MAT.TRACKS : MAT.SNOW;
    if (T.mat[k] === MAT.SNOW) T.snow[k] = SNOW_DEPTH;
    // the church's steps: 0.25 m up in front of it
    if (Math.abs(x - L.CHURCH.x) < 4 && z < L.CHURCH.z + L.CHURCH.d / 2 + 1.5 && z > L.CHURCH.z) T.h[k] = 0.25;
  }
  return T;
}

// ---------------------------------------------------------------- instancing (the catalogue's props: benches, bins, bushes, cars)
const lists = new Map();
const DEF = (id) => CATALOG.find((d) => d.id === id);
function putM(id, x, z, rot = 0, v = 0, o = {}) {
  const y = o.y ?? heightAt(MKT.T, x, z), K = `${id}:${v}`;
  if (!lists.has(K)) lists.set(K, []);
  lists.get(K).push({ x, y, z, rot, s: o.s || 1 });
  const c = !o.noCol && DEF(id).collider;
  if (c) {
    const s = o.s || 1;
    if (c.r !== undefined) addCircleCol(x, z, c.r * s, c.h * s);
    else { const cs = Math.abs(Math.cos(rot)), sn = Math.abs(Math.sin(rot)), hx = (cs * c.hx + sn * c.hz) * s, hz = (sn * c.hx + cs * c.hz) * s; addBoxCol(x - hx, z - hz, x + hx, z + hz, c.h * s); }
  }
}
function flushM() {
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), eu = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
  for (const [K, list] of lists) {
    const [id, v] = K.split(':'), geo = getGeometry(id, +v); if (!geo.boundingBox) geo.computeBoundingBox();
    const bb = geo.boundingBox, gr = Math.max(-bb.min.x, bb.max.x, -bb.min.z, bb.max.z), gh = bb.max.y;
    const mesh = new THREE.InstancedMesh(geo, vcMat, list.length);
    list.forEach((it, n) => {
      eu.set(0, it.rot, 0); qq.setFromEuler(eu); sc.setScalar(it.s); ps.set(it.x, it.y, it.z); m4.compose(ps, qq, sc); mesh.setMatrixAt(n, m4);
      INSTANCES.push({ mesh, n, id, x: it.x, y: it.y, z: it.z, r: gr * it.s, h: gh * it.s, matrix: m4.clone() });
    });
    mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere();
    mesh.castShadow = !DEF(id).noShadow; mesh.receiveShadow = true; scene.add(mesh);
  }
  lists.clear();
}

// ---------------------------------------------------------------- the lights: glowing materials (three sets that twinkle apart)
const glowMat = () => new THREE.MeshBasicMaterial({ vertexColors: true });
const GLOW = [glowMat(), glowMat(), glowMat()];   // (0 steady: windows, lamps, candles; 1–2: the bulbs, twinkling – updateMarketLights)
const glowBatch = () => [new Batch(), new Batch(), new Batch()];
function addGlow(bs) { bs.forEach((b, i) => { if (b.p.length) scene.add(b.mesh(false, false, GLOW[i])); }); }
const BULBS = [0xff4d4d, 0xffd34d, 0x4dff88, 0x4db8ff, 0xff8af0, 0xfff2c0];
// a string of bulbs along a sagging line from a to b (world points), every `step` metres
function garland(gb, a, b, sag = 0.6, step = 0.45, colors = BULBS) {
  const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2], b[1] - a[1]) / step));
  for (let k = 0; k <= n; k++) {
    const t = k / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), z = a[2] + (b[2] - a[2]) * t;
    gb[1 + (k % 2)].box(x, y, z, 0.07, 0.07, 0.07, colors[k % colors.length], 0, 0);
  }
}

// ---------------------------------------------------------------- the church (north): a lit front, the tower with a spire
function buildChurch(gb) {
  const C = L.CHURCH, z0 = C.z - C.d / 2, z1 = C.z + C.d / 2, wall = 0xe9dfc8, trim = 0xcfc2a4, roof = 0x5a3a32;
  scene.add(partMesh((b) => {
    b.bx(C.x, 0, C.z, C.w, 8, C.d, wall, 0, 0.02);                                   // the nave
    for (let k = 0; k < 6; k++) b.bx(C.x, 8 + k * 0.6, C.z, C.w - k * 2.6, 0.6, C.d + 0.4, roof, 0, 0.02);   // the roof, stepped
    b.bx(C.x, 0, z1 + 0.6, 6, 0.25, 2.4, trim, 0, 0);                                // the steps
    b.bx(C.x, 0, z1 - 1, 5, 14, 4, wall, 0, 0.02);                                   // the tower
    b.bx(C.x, 14, z1 - 1, 5.4, 0.4, 4.4, trim, 0, 0);
    b.bx(C.x, 14.4, z1 - 1, 4.2, 3, 3.4, wall, 0, 0.02);                             // the belfry
    for (let k = 0; k < 6; k++) b.bx(C.x, 17.4 + k * 0.75, z1 - 1, 3.6 - k * 0.6, 0.75, 3 - k * 0.5, 0x3f6f5a, 0, 0.02);   // the spire (copper green)
    b.bx(C.x, 21.9, z1 - 1, 0.12, 1.2, 0.12, 0xd8b84a, 0, 0); b.bx(C.x, 22.5, z1 - 1, 0.6, 0.12, 0.12, 0xd8b84a, 0, 0);   // the cross
    b.bx(C.x, 0, z1 + 1.02, 1.8, 3, 0.1, 0x4a2e1e, 0, 0);                            // the door
    for (const s of [-1, 1]) { b.bx(C.x + s * 2.7, 0, z1 + 1.05, 0.5, 13.6, 0.3, trim, 0, 0); b.bx(C.x + s * 6.5, 0, z1 + 0.1, 0.4, 8, 0.3, trim, 0, 0); }
    b.bx(C.x, 7.6, z1 + 1.05, 5.4, 0.3, 0.3, trim, 0, 0);
  }));
  // the lit windows (tall, arched), the clock, the floodlight's glow on the front
  for (const s of [-1, 1]) for (const dx of [4.2, 6.2]) gb[0].box(C.x + s * dx, 4.2, z1 + 0.06, 0.8, 2.6, 0.05, 0xffc86a, 0, 0);
  gb[0].box(C.x, 9.2, z1 + 1.07, 1.2, 2.2, 0.05, 0xffd890, 0, 0); gb[0].box(C.x, 12.3, z1 + 1.07, 1.3, 1.3, 0.05, 0xf6f2e0, 0, 0);   // the tower's window, the clock
  addBoxCol(C.x - C.w / 2, z0, C.x + C.w / 2, z1 + 1.1, 8);
}

// ---------------------------------------------------------------- the houses round the square: fronts with lit windows
function facade(b, gb, x, z, w, h, rot, col) {
  const c = Math.cos(rot), s = Math.sin(rot), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  b.bx(x, 0, z, w, h, 1.2, col, rot, 0.02);
  b.bx(x, h, z, w + 0.4, 0.5, 1.6, 0x4a3530, rot, 0.02);                                     // the eaves
  for (let k = 0; k < 3; k++) b.bx(x, h + 0.5 + k * 0.7, z, w - k * 1.6, 0.7, 1.4 - k * 0.3, 0x6a3a2e, rot, 0.02);   // the roof
  const floors = Math.max(1, Math.floor((h - 1) / 3));
  for (let f = 0; f < floors; f++) for (let wx = -w / 2 + 1.2; wx <= w / 2 - 1.1; wx += 2) {
    const [px, pz] = at(wx, 0.62), lit = rnd() < 0.62, y = 1.2 + f * 3;
    (lit ? gb[0] : b).box(px, y + 0.7, pz, 0.9, 1.3, 0.05, lit ? pick2([0xffd27a, 0xffc060, 0xfff0c0, 0xffb070]) : 0x2a3040, rot, 0);
  }
  const [dx, dz] = at(0, 0.62); b.box(dx, 1.1, dz, 1.1, 2.2, 0.06, 0x4a2e1e, rot, 0);   // a door
}
const pick2 = (a) => a[Math.floor(rnd() * a.length)];
function buildHouses(gb) {
  const B = L.BOUNDS, COLS = [0xe8d4a8, 0xd9b08c, 0xc9d3c0, 0xe7c6b8, 0xd8d0c0, 0xbfcbd8, 0xe0c890];
  scene.add(partMesh((b) => {
    // north: either side of the church
    for (let x = B.x0 + 4; x < B.x1 - 3; x += 9) { if (Math.abs(x - L.CHURCH.x) < 12) continue; facade(b, gb, x, B.z0 + 2, 8.6, R(6, 9.5), 0, COLS[Math.floor(rnd() * COLS.length)]); addBoxCol(x - 4.3, B.z0 + 1, x + 4.3, B.z0 + 3, 8); }
    // west (behind the car park) and east (behind the rink): their fronts to the square
    for (let z = B.z0 + 9; z < B.z1 - 8; z += 9) {
      facade(b, gb, B.x0 + 1.6, z, 8.6, R(5.5, 8), -Math.PI / 2, COLS[Math.floor(rnd() * COLS.length)]); addBoxCol(B.x0, z - 4.3, B.x0 + 2.4, z + 4.3, 8);
      facade(b, gb, B.x1 - 1.6, z, 8.6, R(5.5, 8), Math.PI / 2, COLS[Math.floor(rnd() * COLS.length)]); addBoxCol(B.x1 - 2.4, z - 4.3, B.x1, z + 4.3, 8);
    }
  }));
  // south (the camera's side): no houses – a low hedge of snowy bushes, a few pines in the far corners
  for (let x = B.x0 + 3; x < B.x1 - 2; x += R(2.2, 3.4)) if (Math.abs(x - 0) > 4) putM('snow_bush', x, B.z1 - 1.5, R(0, 6.28), Math.floor(R(0, 3)), { s: R(0.7, 1.1) });
}

// ---------------------------------------------------------------- the stage, the Advent wreath
function buildStage(gb) {
  const S = L.STAGE, z0 = S.z - S.d / 2;
  scene.add(partMesh((b) => {
    b.bx(S.x, 0, S.z, S.w, S.h, S.d, 0x5a4030, 0, 0.03);                             // the platform
    for (let k = 0; k < 3; k++) b.bx(S.x, k * 0.27, S.z + S.d / 2 + 0.3 - k * 0.3, 3, 0.27, 0.6, 0x6a4a36, 0, 0);   // the steps up
    b.bx(S.x, S.h, z0 + 0.2, S.w, 3.4, 0.2, 0x2a2440, 0, 0);                         // the backdrop
    for (const s of [-1, 1]) b.bx(S.x + s * (S.w / 2 - 0.15), S.h, S.z, 0.25, 3.8, 0.25, 0x2a2a2a, 0, 0);   // the posts
    b.bx(S.x, S.h + 3.8, S.z, S.w, 0.25, S.d, 0x2a2a2a, 0, 0);                       // the truss
    for (const s of [-1, 1]) b.bx(S.x + s * 0.8, S.h, z0 + 2.2, 0.2, 1.1, 0.2, 0x1a1a1a, 0, 0);   // two music stands
  }));
  // stars on the backdrop, the spotlights' faces
  for (let k = 0; k < 9; k++) gb[1 + (k % 2)].box(S.x - 4 + k, S.h + 1.4 + (k % 3) * 0.7, z0 + 0.32, 0.22, 0.22, 0.04, 0xfff2b0, 0, 0);
  for (const s of [-2.5, 0, 2.5]) gb[0].box(S.x + s, S.h + 3.65, S.z + 0.5, 0.35, 0.25, 0.3, 0xfff6d0, 0, 0);
  addBoxCol(S.x - S.w / 2, z0, S.x + S.w / 2, S.z + S.d / 2, S.h + 0.2);
  // the wreath: a big ring of fir on a stand, four candles (3 purple, 1 pink), all lit
  const W = L.WREATH;
  scene.add(partMesh((b) => {
    b.bx(W.x, 0, W.z, 0.3, 1.0, 0.3, 0x4a3020, 0, 0);
    for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2; b.box(W.x + Math.cos(a) * 1.2, 1.15, W.z + Math.sin(a) * 1.2, 0.5, 0.32, 0.5, k % 5 ? 0x2f5f3a : 0xc0392b, a, 0.08); }
    for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + 0.4; b.bx(W.x + Math.cos(a) * 1.2, 1.3, W.z + Math.sin(a) * 1.2, 0.18, 0.55, 0.18, k === 2 ? 0xe8a0c0 : 0x7a3e8a, 0, 0); }
  }));
  for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + 0.4; gb[0].box(W.x + Math.cos(a) * 1.2, 1.94, W.z + Math.sin(a) * 1.2, 0.08, 0.14, 0.08, 0xffd060, 0, 0); }
  addCircleCol(W.x, W.z, 1.5, 1.4);
}

// ---------------------------------------------------------------- the Christmas tree: stepped layers, a garland of bulbs, the star
function buildTree(gb) {
  const P = L.TREE, H = P.h, layers = 11;
  scene.add(partMesh((b) => {
    b.bx(P.x, 0, P.z, 0.6, 1.4, 0.6, 0x5a3a24, 0, 0);
    b.bx(P.x, 0, P.z, 2.2, 0.5, 2.2, 0x7a2a2a, 0, 0.02);                             // the base box (red)
    for (let k = 0; k < layers; k++) {
      const t = k / layers, r = 3.4 * (1 - t) + 0.3, y = 1.2 + t * (H - 2.2), hh = (H - 2.2) / layers + 0.15;
      b.bx(P.x, y, P.z, r * 2, hh, r * 2, k % 2 ? 0x24543a : 0x2b6343, 0, 0.04);
      b.bx(P.x, y, P.z, r * 1.42, hh, r * 2.15, 0x285c3e, Math.PI / 4, 0.04);       // (rounder: a second square, turned)
      b.bx(P.x, y + hh - 0.06, P.z, r * 1.6, 0.08, r * 1.6, 0xeef3f8, Math.PI / 8, 0.02);   // snow on the boughs
    }
    // presents under it
    for (const [dx, dz, c, s] of [[1.6, 1.2, 0xc0392b, 0.6], [-1.4, 1.5, 0x2f7fd6, 0.5], [0.4, 1.9, 0xf2c14e, 0.45], [-1.9, -0.6, 0x3aa35a, 0.55], [1.8, -0.9, 0x7c3f6e, 0.5]]) { b.bx(P.x + dx, 0, P.z + dz, s, s * 0.8, s, c, 0.3, 0); b.bx(P.x + dx, s * 0.8, P.z + dz, s * 0.15, 0.04, s + 0.02, 0xf6f2ea, 0.3, 0); }
  }));
  // the garland: a spiral of bulbs up the tree; baubles; the star
  const layerR = (t, a) => {   // (the bough layer's surface at that height and angle: the two squares, the second turned by 45°)
    const r = 3.4 * (1 - Math.floor(t * layers) / layers) + 0.3, c = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a));
    const c2 = Math.abs(Math.cos(a - Math.PI / 4)), s2 = Math.abs(Math.sin(a - Math.PI / 4));
    return Math.max(r / Math.max(c, sn), 1 / Math.max(c2 / (r * 0.71), s2 / (r * 1.075)));
  };   // (the outer edge of the bough layer at that height: the bulbs hang in front of it)
  const turns = 6, N = 170;
  for (let k = 0; k < N; k++) {
    const t = k / N, a = t * turns * Math.PI * 2, r = layerR(t, a) + 0.08, y = 1.2 + t * (H - 2.2);
    gb[1 + (k % 2)].box(P.x + Math.cos(a) * r, y, P.z + Math.sin(a) * r, 0.11, 0.11, 0.11, BULBS[k % BULBS.length], 0, 0);
  }
  for (let k = 0; k < 40; k++) { const t = rnd() * 0.9, a = rnd() * 6.28, r = layerR(t, a) + 0.05, y = 1.2 + t * (H - 2.2); gb[0].box(P.x + Math.cos(a) * r, y - 0.1, P.z + Math.sin(a) * r, 0.18, 0.18, 0.18, pick2([0xd8b84a, 0xc0392b, 0xe8e8f0]), a, 0); }
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; gb[0].box(P.x + Math.sin(a) * 0.3, H + 0.25 + Math.cos(a) * 0.3, P.z, 0.22, 0.22, 0.12, 0xffe680, a, 0); }
  gb[0].box(P.x, H + 0.25, P.z, 0.36, 0.36, 0.16, 0xfff2a0, 0, 0);
  MKT.treeTop = [P.x, H - 0.4, P.z];
  addCircleCol(P.x, P.z, 3.0, 10);
  for (const [x, z, h] of L.TREE_BENCHES) { putM('bench', x, z, h, 0); MKT.benches.push({ x, z, h }); for (const o of [-0.5, 0.5]) MKT.seats.push({ x: x + Math.cos(h) * o, z: z - Math.sin(h) * o, h, base: 0, seatH: 0.45 }); }
}

// ---------------------------------------------------------------- the stalls: wooden huts, the counter open on their front
const SIGN = { langos: ['LÁNGOS', 0xe0a82e], kurtos: ['KÜRTŐS', 0xc98634], forralt: ['FORRALT BOR', 0xb8282a], mezeskalacs: ['MÉZESKALÁCS', 0xa8641e], jatek: ['JÁTÉK', 0x2f7fd6],
  gesztenye: ['GESZTENYE', 0x7a4a2a], celbadobo: ['CÉLBADOBÓ', 0x3aa35a], kezmuves: ['KÉZMŰVES', 0x7c3f6e], gyertya: ['GYERTYA', 0xe0782a], vattacukor: ['VATTACUKOR', 0xff8ac0], fagyongy: ['FAGYÖNGY', 0x2f8f5a], sajt: ['SAJT · KOLBÁSZ', 0xd9b03a] };
const GOODS = { langos: [0xe8c070, 0xf6f2ea], kurtos: [0xc98634, 0xa8641e], forralt: [0xb8282a, 0x6a1020], mezeskalacs: [0xa8641e, 0xf6f2ea, 0xc0392b], jatek: [0xc0392b, 0x8a5a30, 0x2f7fd6, 0xf2c14e],
  gesztenye: [0x5a3420, 0x7a4a2a], celbadobo: [0xf6f2ea, 0xc0392b, 0x8a5a30], kezmuves: [0xc0392b, 0x2f7fd6, 0xf2f0ea], gyertya: [0xf2e8d0, 0xc0392b, 0xe0a82e], vattacukor: [0xffc0e0, 0xf6f6ff], fagyongy: [0x3a7a4a, 0xf6f6f2], sajt: [0xe8c050, 0x8a3a2a] };
function buildStall(gb, [x, z, rot, kind]) {
  const W = L.STALL_W, D = L.STALL_D, c = Math.cos(rot), s = Math.sin(rot), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  const wood = pick2([0x8a5a34, 0x7a4e2e, 0x936240]), dark = 0x5a3a22, [sTxt, sCol] = SIGN[kind];
  const lo = kind === 'celbadobo' || kind === 'kezmuves' || kind === 'gyertya' || kind === 'vattacukor';   // (the south row: their backs to the camera – lower)
  const H = lo ? 2.3 : 2.5;
  scene.add(partMesh((b) => {
    const box = (lx, y, lz, w, h, d, col, jit = 0.03) => { const [px, pz] = at(lx, lz); b.bx(px, y, pz, w, h, d, col, rot, jit); };
    box(0, 0, -D / 2 + 0.08, W, H, 0.16, wood);                                       // the back wall
    for (const sx of [-1, 1]) box(sx * (W / 2 - 0.08), 0, 0, 0.16, H, D, wood);         // the sides
    for (let y = 0.3; y < H; y += 0.3) box(0, y, -D / 2 - 0.01, W, 0.03, 0.02, dark, 0);   // (the planks' lines, behind)
    box(0, 0, D / 2 - 0.25, W - 0.3, 1.0, 0.5, wood);                                // the counter
    box(0, 1.0, D / 2 - 0.2, W - 0.2, 0.06, 0.7, dark, 0);
    for (let k = 0; k < 4; k++) box(0, H + k * 0.22, -0.05 * k, W + 0.5 - k * 0.55, 0.22, D + 0.6 - k * 0.3, 0x6a4028);   // the roof, stepped
    box(0, H + 0.9, 0, W - 1.3, 0.12, D - 0.3, 0xf2f6fa, 0.02);                      // snow on it
    box(0, H + 0.22, D / 2 + 0.31, W + 0.5, 0.12, 0.05, 0xf2f6fa, 0);
    // the awning stripes, the sign board above the front
    for (let k = 0; k < 8; k++) box(-W / 2 + (k + 0.5) * (W / 8), H - 0.35, D / 2 + 0.05, W / 8, 0.35, 0.05, k % 2 ? 0xf6f2ea : sCol, 0);
    box(0, H + 0.95, D / 2 - 0.2, Math.min(W, 0.3 + sTxt.length * 0.2), 0.45, 0.08, sCol, 0);
    // goods on the counter and the shelves behind
    const G = GOODS[kind];
    for (let k = 0; k < 7; k++) box(-W / 2 + 0.45 + k * ((W - 0.9) / 6), 1.06, D / 2 - 0.25 + (k % 2) * 0.12, 0.22, 0.18 + (k % 3) * 0.06, 0.2, G[k % G.length], 0.04);
    for (let k = 0; k < 6; k++) box(-W / 2 + 0.5 + k * 0.48, 1.5, -D / 2 + 0.3, 0.3, 0.26, 0.2, G[(k + 1) % G.length], 0.04);
    box(0, 1.35, -D / 2 + 0.3, W - 0.4, 0.05, 0.3, dark, 0);
    if (kind === 'fagyongy') { const [px, pz] = at(0, D / 2 + 0.45); b.bx(px, H - 0.75, pz, 0.35, 0.3, 0.35, 0x3a7a4a, rot, 0.1); b.bx(px, H - 0.45, pz, 0.03, 0.45, 0.03, 0xc0392b, rot, 0); }   // the mistletoe over the front
    if (kind === 'celbadobo') for (let k = 0; k < 3; k++) { const [px, pz] = at(-0.9 + k * 0.9, -D / 2 + 0.45); for (const [dx, dy] of [[-0.12, 0], [0.12, 0], [0, 0.2]]) b.bx(px + dx * c, 1.4 + dy, pz - dx * s, 0.2, 0.2, 0.2, 0xf6f2ea, rot, 0); }   // (tins in pyramids)
  }));
  // the bulbs along the roof's front edge, the sign's lit letters (a strip), a lamp inside
  const [ax, az] = at(-W / 2 - 0.2, D / 2 + 0.3), [bx2, bz2] = at(W / 2 + 0.2, D / 2 + 0.3);
  garland(gb, [ax, H + 0.05, az], [bx2, H + 0.05, bz2], 0.12, 0.3, kind === 'gyertya' || kind === 'forralt' ? [0xfff0b0, 0xffd070] : BULBS);
  { const [px, pz] = at(0, D / 2 - 0.12); gb[0].box(px, H + 1.17, pz, Math.min(W, sTxt.length * 0.2), 0.14, 0.04, 0xfff6e0, rot, 0); }
  { const [px, pz] = at(0, 0); gb[0].box(px, H - 0.12, pz, 0.3, 0.1, 0.3, 0xfff2c8, 0, 0); }
  // its colliders: the hut (the back half) and the counter (the vendor's side is inside – shut off)
  const corners = [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2]].map(([lx, lz]) => at(lx, lz));
  const xs = corners.map((p) => p[0]), zs = corners.map((p) => p[1]);
  addBoxCol(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), 2.4);
  const front = at(0, D / 2 + 0.9), inside = at(0, -0.2);
  MKT.stalls.push({ x, z, rot, kind, front, inside, name: sTxt, queue: [] });
}

// ---------------------------------------------------------------- the rink, Santa's throne
function buildRink(gb) {
  const K = L.RINK, H = 1.0, col = 0xf2f0ea, ad = [0xc0392b, 0x2f7fd6, 0x3aa35a, 0xf2c14e];
  scene.add(partMesh((b) => {
    b.bx((K.x0 + K.x1) / 2, 0, K.z0, K.x1 - K.x0, H, 0.15, col, 0, 0.01);
    b.bx((K.x0 + K.x1) / 2, 0, K.z1, K.x1 - K.x0, H, 0.15, col, 0, 0.01);
    b.bx(K.x1, 0, (K.z0 + K.z1) / 2, 0.15, H, K.z1 - K.z0, col, 0, 0.01);
    const [g0, g1] = K.gate, mz = (K.z0 + K.z1) / 2;
    b.bx(K.x0, 0, (K.z0 + mz + g0) / 2, 0.15, H, mz + g0 - K.z0, col, 0, 0.01);       // the west board, the gate's gap in it
    b.bx(K.x0, 0, (mz + g1 + K.z1) / 2, 0.15, H, K.z1 - mz - g1, col, 0, 0.01);
    for (let x = K.x0 + 1; x < K.x1 - 1; x += 2.6) b.bx(x + 1, 0.3, K.z1 + 0.09, 2.2, 0.45, 0.03, ad[Math.floor(x) % 4], 0, 0);   // the boards' ads (the camera's side)
    // the skate hire: a little hut north-west of the rink
    b.bx(K.x0 + 1.5, 0, K.z0 - 2.4, 2.6, 2.3, 1.8, 0x7a4e2e, 0, 0.03); b.bx(K.x0 + 1.5, 2.3, K.z0 - 2.4, 3, 0.25, 2.2, 0x5a3a22, 0, 0);
    b.bx(K.x0 + 1.5, 2.55, K.z0 - 2.4, 2.4, 0.14, 1.8, 0xf2f6fa, 0, 0);
    // Santa's throne: a red, gold-edged chair on a dais, a sack of presents
    const S = L.SANTA;
    b.bx(S.x, 0, S.z, 2.6, 0.3, 2, 0x7a2a2a, 0, 0);
    b.bx(S.x, 0.3, S.z, 1.1, 0.55, 0.9, 0xb8282a, 0, 0); b.bx(S.x, 0.3, S.z - 0.45, 1.1, 1.6, 0.2, 0xb8282a, 0, 0);
    b.bx(S.x, 1.9, S.z - 0.45, 1.2, 0.12, 0.24, 0xd8b84a, 0, 0); for (const s of [-1, 1]) b.bx(S.x + s * 0.6, 0.3, S.z, 0.12, 0.8, 0.9, 0xd8b84a, 0, 0);
    b.bx(S.x + 1.0, 0.3, S.z + 0.1, 0.55, 0.6, 0.5, 0x8a6a44, 0, 0.05);
  }));
  for (let x = K.x0; x <= K.x1; x += 1.2) for (const z of [K.z0, K.z1]) gb[1 + (Math.round(x) % 2)].box(x, H + 0.08, z, 0.07, 0.07, 0.07, BULBS[Math.round(x * 3) % BULBS.length], 0, 0);
  addBoxCol(K.x0, K.z0 - 0.1, K.x1, K.z0 + 0.1, H); addBoxCol(K.x0, K.z1 - 0.1, K.x1, K.z1 + 0.1, H); addBoxCol(K.x1 - 0.1, K.z0, K.x1 + 0.1, K.z1, H);
  const [g0, g1] = K.gate, mz = (K.z0 + K.z1) / 2;
  addBoxCol(K.x0 - 0.1, K.z0, K.x0 + 0.1, mz + g0, H); addBoxCol(K.x0 - 0.1, mz + g1, K.x0 + 0.1, K.z1, H);
  addBoxCol(K.x0 + 0.2, K.z0 - 3.3, K.x0 + 2.8, K.z0 - 1.5, 2.3);
  addBoxCol(L.SANTA.x - 1.3, L.SANTA.z - 1, L.SANTA.x + 1.3, L.SANTA.z + 1, 0.3);
}

// ---------------------------------------------------------------- the live nativity: a timber stable, straw, the manger; the pen
function buildNativity(gb) {
  const N = L.NATIVITY, P = L.PEN, z0 = N.z - N.d / 2, wood = 0x6a4a2e;
  scene.add(partMesh((b) => {
    b.bx(N.x, 0, z0 + 0.1, N.w, 2.8, 0.2, wood, 0, 0.04);
    for (const s of [-1, 1]) b.bx(N.x + s * (N.w / 2 - 0.1), 0, N.z, 0.2, 2.8, N.d, wood, 0, 0.04);
    for (let k = 0; k < 4; k++) b.bx(N.x, 2.8 + k * 0.2, N.z - k * 0.05, N.w + 0.6 - k * 0.9, 0.2, N.d + 0.7 - k * 0.2, 0xc8a050, 0, 0.06);   // the thatch
    b.bx(N.x, 3.6, N.z, N.w - 3, 0.12, N.d - 0.4, 0xf2f6fa, 0, 0);
    b.bx(N.x, 0, N.z + 0.3, N.w - 0.4, 0.08, N.d - 0.6, 0xd8b860, 0, 0.1);            // straw on the floor
    b.bx(N.x, 0, N.z + 0.4, 1.1, 0.55, 0.6, 0x7a5a36, 0, 0); b.bx(N.x, 0.55, N.z + 0.4, 0.9, 0.08, 0.45, 0xe8d090, 0, 0);   // the manger, the hay
    b.bx(N.x - 2.6, 0, N.z - 0.8, 0.9, 0.6, 0.7, 0xd8b860, 0, 0.08);                  // a bale
    // the pen: a split-rail fence round it, its gate (south side) – the donkey inside
    for (const [x0, z0b, x1, z1b] of [[P.x0, P.z0, P.x1, P.z0], [P.x0, P.z0, P.x0, P.z1], [P.x1, P.z0, P.x1, P.z1], [P.x0, P.z1, P.x0 + 1.6, P.z1], [P.x1 - 1.6, P.z1, P.x1, P.z1]]) {
      const len = Math.hypot(x1 - x0, z1b - z0b), r = Math.atan2(x1 - x0, z1b - z0b);
      for (const y of [0.45, 0.85]) b.bx((x0 + x1) / 2, y, (z0b + z1b) / 2, 0.08, 0.1, len, 0x8a6a44, r, 0.03);
      for (let t = 0; t <= len; t += 1.4) b.bx(x0 + (x1 - x0) * t / len, 0, z0b + (z1b - z0b) * t / len, 0.12, 1.0, 0.12, 0x6a4a2e, 0, 0);
    }
    b.bx((P.x0 + P.x1) / 2, 0, (P.z0 + P.z1) / 2, P.x1 - P.x0 - 0.3, 0.05, P.z1 - P.z0 - 0.3, 0xc8a860, 0, 0.12);   // straw in the pen
  }));
  gb[0].box(N.x, 2.5, N.z, 0.25, 0.18, 0.25, 0xffd890, 0, 0);                         // a lantern
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; gb[0].box(N.x + Math.sin(a) * 0.25, 4.3 + Math.cos(a) * 0.25, z0 + N.d + 0.2, 0.2, 0.2, 0.08, 0xffe680, a, 0); }   // the star over it
  addBoxCol(N.x - N.w / 2, z0, N.x + N.w / 2, z0 + 0.3, 2.8);
  for (const s of [-1, 1]) addBoxCol(N.x + s * (N.w / 2 - 0.1) - 0.12, z0, N.x + s * (N.w / 2 - 0.1) + 0.12, z0 + N.d, 2.8);
  addBoxCol(N.x - 0.6, N.z + 0.1, N.x + 0.6, N.z + 0.7, 0.6);
  addBoxCol(P.x0 - 0.1, P.z0 - 0.1, P.x1 + 0.1, P.z0 + 0.1, 1); addBoxCol(P.x0 - 0.1, P.z0, P.x0 + 0.1, P.z1, 1); addBoxCol(P.x1 - 0.1, P.z0, P.x1 + 0.1, P.z1, 1);
  addBoxCol(P.x0, P.z1 - 0.1, P.x0 + 1.6, P.z1 + 0.1, 1); addBoxCol(P.x1 - 1.6, P.z1 - 0.1, P.x1, P.z1 + 0.1, 1);
}

// ---------------------------------------------------------------- the car park, the lamps
function buildParking() {
  const P = L.PARKING, C = L.CAR;
  scene.add(partMesh((b) => { b.bx(P.x0 + 0.4, 0, (P.z0 + P.z1) / 2, 0.8, 0.4, P.z1 - P.z0, 0xe6ecf2, 0, 0.1); b.bx((P.x0 + P.x1) / 2, 0, P.z0 - 0.4, P.x1 - P.x0, 0.4, 0.8, 0xe6ecf2, 0, 0.1); }));
  MKT.car = buildCar(C.x, C.z, C.h, 0);
  addBoxCol(C.x - 2.45, C.z - 1.0, C.x + 2.45, C.z + 1.0, 1.6);
  for (const [cz, v] of [[0.5, 3], [14, 1]]) { putM('car', C.x, cz, Math.PI / 2, v, { y: 0 }); addBoxCol(C.x - 2.2, cz - 1.0, C.x + 2.2, cz + 1.0, 1.5); }
}
function buildLamps(gb) {
  scene.add(partMesh((b) => { for (const [x, z] of L.LAMPS) { b.bx(x, 0, z, 0.3, 0.3, 0.3, 0x1f1f24, 0, 0); b.bx(x, 0, z, 0.14, 3.6, 0.14, 0x26262c, 0, 0); b.bx(x, 3.55, z, 0.5, 0.12, 0.5, 0x1f1f24, 0, 0); b.bx(x, 4.0, z, 0.56, 0.12, 0.56, 0x1f1f24, 0, 0); } }));
  for (const [x, z] of L.LAMPS) { gb[0].box(x, 3.88, z, 0.4, 0.34, 0.4, 0xfff0c8, 0, 0); addCircleCol(x, z, 0.16, 3.6); }
}
// strings of bulbs from the tree's top out over the square to the stalls' roofs (and between the lamps on the south side)
function buildGarlands(gb) {
  const [tx, ty, tz] = MKT.treeTop;
  for (const s of MKT.stalls) { if (s.kind === 'fagyongy' || s.kind === 'sajt') continue; garland(gb, [tx, ty - 3, tz], [s.x, 3.1, s.z], 1.6, 0.6); }
  const south = L.LAMPS.filter(([, z]) => z > 15).sort((a, b) => a[0] - b[0]);
  for (let k = 1; k < south.length; k++) garland(gb, [south[k - 1][0], 3.7, south[k - 1][1]], [south[k][0], 3.7, south[k][1]], 0.8, 0.5);
}

// ---------------------------------------------------------------- the real lights (a few: they cost) – updateMarketLights twinkles
function addLight(x, y, z, color, power, dist) { const l = new THREE.PointLight(color, power, dist, 1.6); l.position.set(x, y, z); scene.add(l); MKT.lights.push({ l, base: power, ph: rnd() * 6 }); }
function buildLights() {
  MKT.lights.length = 0;
  const n = Q.level >= 2 ? 1 : Q.level === 1 ? 0.6 : 0.35;
  addLight(L.TREE.x, 6, L.TREE.z + 2.5, 0xffd9a0, 60, 22);                          // the tree
  addLight(L.STAGE.x, L.STAGE.h + 3.4, L.STAGE.z + 2, 0xfff0d0, 30, 12);            // the stage
  if (n >= 0.6) { addLight(L.CHURCH.x, 3, L.CHURCH.z + 9, 0xffe0b0, 55, 22); addLight(32, 3.5, -2, 0xcfe0ff, 30, 16); }   // the church's front, the rink
  if (n >= 1) { for (const [x, z] of [[-14, -9], [14, -9], [-17, 8.5], [17, 8.5], [-25, 0]]) addLight(x, 2.8, z, 0xffc070, 22, 10); addLight(L.NATIVITY.x, 2.4, L.NATIVITY.z + 1.5, 0xffc880, 14, 8); }   // the stalls, the stable
}
let lt = 0;
export function updateMarketLights(dt) {
  lt += dt;
  // the bulbs: two sets breathing out of step; the real lights flicker a little
  const a = 0.75 + 0.25 * Math.sin(lt * 2.1), b = 0.75 + 0.25 * Math.sin(lt * 2.1 + Math.PI);
  GLOW[1].color.setScalar(a); GLOW[2].color.setScalar(b);
  for (const o of MKT.lights) o.l.intensity = o.base * (0.93 + 0.07 * Math.sin(lt * 3.1 + o.ph));
}

// ---------------------------------------------------------------- the build
export function buildMarket() {
  seed = 1224; lists.clear(); for (const k of ['stalls', 'benches', 'seats']) MKT[k].length = 0;
  const T = buildTerrainM(); MKT.T = T;
  setGround((x, z) => heightAt(T, x, z));
  const TV = { ...T, h: T.h.map((h, k) => h + T.snow[k]) };   // (drawn with the fresh snow on top)
  for (const m of buildTerrainMeshes(TV)) scene.add(m);
  scene.add(buildRim(TV, 30));
  const gb = glowBatch();
  buildChurch(gb); buildHouses(gb); buildStage(gb); buildTree(gb);
  for (const s of L.STALLS) buildStall(gb, s);
  buildRink(gb); buildNativity(gb); buildParking(); buildLamps(gb); buildGarlands(gb);
  for (const [x, z] of [[-29, 12], [29, 12], [-29, -13], [3, 18], [-3, 18]]) putM('bin', x, z, 0, 0);
  addGlow(gb); buildLights(); flushM();
  return MKT;
}
