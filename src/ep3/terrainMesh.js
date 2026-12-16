// Petyus kalandjai – 3. rész: a domborzat és a víz hálói (three.js).
// Tetők: soronként összevont lapok (azonos magasság és anyag – kevesebb háromszög), őszies színfoltokkal; oldalak: csak ahol a
// szomszéd alacsonyabb (a sziklafalak rétegzett kő, a kis lépcsők földszínűek); a pálya szélén szoknya lefelé. 32 m-es darabok
// (a kamerán kívüli darabot a three nem rajzolja). A pálya szélén túl a talaj folytatódik (buildRim – a köd elnyeli). A víz: áttetsző, finoman hullámzó felszín a mederben.
import * as THREE from 'three';
import { MAT } from './terrain.js';
import { lightMaskUniforms } from '../lightmask.js';

const CHUNK = 64;   // cells (32 m)
const COLORS = {
  [MAT.GRASS]: [0x7f9c3e, 0x8ca545, 0x9aa83f, 0x748f39, 0xa3a24a],   // autumn grass: green going yellow
  [MAT.PATH]: [0x9c7a52, 0xa4835a, 0x94714b],
  [MAT.ROCK]: [0x8a8580, 0x7d7873, 0x96918a],
  [MAT.BED]: [0x7b746a, 0x8a8378, 0x6f685e],   // gravel
  [MAT.LEAVES]: [0xc8782c, 0xb5642a, 0xd29a3a, 0x9c4f24],   // fallen leaves
  [MAT.MUD]: [0x4a3222, 0x553a27, 0x45301f],   // mud (wet, dark)
  [MAT.GRAVEL]: [0x9a958c, 0xa39e94, 0x8f8a82, 0x96918a],   // the car park's gravel
  [MAT.ASPHALT]: [0x55575a, 0x5a5c5f, 0x515356],   // part 4: the bike path on the dike
  [MAT.FIELD]: [0x7a5a3a, 0x80603e, 0x765637],   // a ploughed field: the furrows' ridges
  [MAT.FIELD2]: [0x5f452c, 0x654a30, 0x5a4129],   // … and their bottoms
  [MAT.WOOD]: [0x8a6a44, 0x94734b, 0x7f603d],   // planks: the piers, the ferry's landing
  [MAT.SAND]: [0xb9a780, 0xc2b089, 0xae9d77],   // the river bank
  [MAT.SNOW]: [0xf4f7fb, 0xeef3f8, 0xe7eef5, 0xf8fafc],   // part 5: fresh snow
  [MAT.TRACKS]: [0xcdd7e3, 0xc6d1de, 0xd3dce7],   // … trodden, packed snow (the sled runs, the paths)
  [MAT.ICE]: [0xa9cbe0, 0xb4d3e5, 0x9fc3da],   // … the frozen pond
  [MAT.COBBLE]: [0x6f6a66, 0x7a746e, 0x67625e, 0x75706b],   // … the market square's cobbles (wet, in the evening)
};
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const colorOf = (mat, i, j) => { const list = COLORS[mat] || COLORS[MAT.GRASS]; return list[Math.floor(hash(Math.floor(i / 4), Math.floor(j / 4)) * list.length)]; };
const H = (T, i, j) => (i < 0 || j < 0 || i >= T.cols || j >= T.rows ? -Infinity : T.h[j * T.cols + i]);

// the faces the meshes will have: top runs + exposed sides (pure – tests/ep3/mesh.test.mjs)
export function faceCount(T) {
  let n = 0;
  eachTopRun(T, 0, 0, T.cols, T.rows, () => n++);
  eachSide(T, 0, 0, T.cols, T.rows, (i, j, di, dj, h, hn) => { n += h - hn > 1.2 ? Math.ceil((h - hn) / 0.75 - 1e-6) : 1; });   // (the cliffs: in bands)
  return n;
}
function eachTopRun(T, i0, j0, i1, j1, fn) {
  for (let j = j0; j < j1; j++) {
    let s = i0;
    for (let i = i0 + 1; i <= i1; i++) {
      const k0 = j * T.cols + s, k = j * T.cols + i;
      const same = i < i1 && T.h[k] === T.h[k0] && T.mat[k] === T.mat[k0] && colorOf(T.mat[k], i, j) === colorOf(T.mat[k0], s, j);
      if (!same) { fn(s, i, j, T.h[k0], T.mat[k0]); s = i; }
    }
  }
}
// a side wherever a cell is higher than its neighbour (+x, −x, +z, −z); the map's edge goes down to a skirt
function eachSide(T, i0, j0, i1, j1, fn) {
  for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
    const h = T.h[j * T.cols + i];
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let hn = H(T, i + di, j + dj); if (hn === -Infinity) hn = h - 3;
      if (hn < h) fn(i, j, di, dj, h, hn);
    }
  }
}

export function buildTerrainMeshes(T) {
  const meshes = [], mat = new THREE.MeshLambertMaterial({ vertexColors: true }), col = new THREE.Color(), c2 = new THREE.Color();
  for (let cj = 0; cj < T.rows; cj += CHUNK) for (let ci = 0; ci < T.cols; ci += CHUNK) {
    const i1 = Math.min(T.cols, ci + CHUNK), j1 = Math.min(T.rows, cj + CHUNK), P = [], N = [], C = [];
    const quad = (a, b, c, d, nx, ny, nz, color) => { for (const v of [a, b, c, a, c, d]) { P.push(...v); N.push(nx, ny, nz); C.push(color.r, color.g, color.b); } };
    eachTopRun(T, ci, cj, i1, j1, (s, e, j, h, m) => {
      const x0 = T.x0 + s * T.cell, x1 = T.x0 + e * T.cell, z0 = T.z0 + j * T.cell, z1 = z0 + T.cell;
      col.setHex(colorOf(m, s, j)); const k = 0.95 + hash(s, j) * 0.1; col.multiplyScalar(k);
      quad([x0, h, z0], [x0, h, z1], [x1, h, z1], [x1, h, z0], 0, 1, 0, col);
    });
    eachSide(T, ci, cj, i1, j1, (i, j, di, dj, h, hn) => {
      const x = T.x0 + i * T.cell, z = T.z0 + j * T.cell, c = T.cell, tall = h - hn > 1.2;
      // the cliffs: rock in bands; a small step: earth
      const snowy = T.mat[j * T.cols + i] >= MAT.SNOW && T.mat[j * T.cols + i] !== MAT.COBBLE;   // (part 5: a step in the snow is white)
      if (tall) { col.setHex(0x8a847c); c2.setHex(0x6f6a64); } else if (snowy) { col.setHex(0xcfdae7); c2.setHex(0xcfdae7); } else { col.setHex(0x7a5a3c); c2.setHex(0x664a30); }
      const band = (y) => (tall && Math.floor(y * 1.3 + hash(i, j) * 2) % 2 ? c2 : col);
      // one quad per 1 m of height (for the bands on the cliffs)
      for (let y = hn; y < h - 1e-6; y = Math.min(h, y + (tall ? 0.75 : 10))) {
        const yt = Math.min(h, y + (tall ? 0.75 : 10)), cc = band(y);
        if (di === 1) quad([x + c, y, z], [x + c, yt, z], [x + c, yt, z + c], [x + c, y, z + c], 1, 0, 0, cc);
        else if (di === -1) quad([x, y, z + c], [x, yt, z + c], [x, yt, z], [x, y, z], -1, 0, 0, cc);
        else if (dj === 1) quad([x + c, y, z + c], [x + c, yt, z + c], [x, yt, z + c], [x, y, z + c], 0, 0, 1, cc);
        else quad([x, y, z], [x, yt, z], [x + c, yt, z], [x + c, y, z], 0, 0, -1, cc);
        if (!tall) break;
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = true; meshes.push(m);
  }
  return meshes;
}

// beyond the map's edge: the edge cells' ground goes on outwards (W m) – flat strips at their heights, steps between them – and
// the fog swallows it (fps3.js edgeFog); not walkable, no collider: only the edge is not a cut-off any more
const RIM_COLOR = { [MAT.GRASS]: 0x86a042, [MAT.ROCK]: 0x8a8580, [MAT.BED]: 0x7b746a, [MAT.GRAVEL]: 0x9a958c, [MAT.ASPHALT]: 0x55575a, [MAT.FIELD]: 0x6c5035, [MAT.FIELD2]: 0x6c5035, [MAT.SAND]: 0xb9a780, [MAT.PATH]: 0x9c7a52, [MAT.SNOW]: 0xf1f5f9, [MAT.TRACKS]: 0xe6ecf2, [MAT.ICE]: 0xf1f5f9, [MAT.COBBLE]: 0x6f6a66 };
export function buildRim(T, W = 24) {
  const P = [], N = [], C = [], col = new THREE.Color(), c = T.cell;
  const X0 = T.x0, Z0 = T.z0, X1 = T.x0 + T.cols * c, Z1 = T.z0 + T.rows * c;
  const quad = (a, b, cc, d, nx, ny, nz) => { for (const v of [a, b, cc, a, cc, d]) { P.push(...v); N.push(nx, ny, nz); C.push(col.r, col.g, col.b); } };
  const hOf = (i, j) => T.h[j * T.cols + i], mOf = (i, j) => T.mat[j * T.cols + i];
  // the four edges: k along the edge → its cell; a: the coordinate along (from), across: [near, far] out from the map
  const edges = [
    { n: T.cols, cell: (k) => [k, 0], x: true, across: [Z0, Z0 - W] }, { n: T.cols, cell: (k) => [k, T.rows - 1], x: true, across: [Z1, Z1 + W] },
    { n: T.rows, cell: (k) => [0, k], x: false, across: [X0, X0 - W] }, { n: T.rows, cell: (k) => [T.cols - 1, k], x: false, across: [X1, X1 + W] },
  ];
  for (const E of edges) {
    const [n0, n1] = E.across, lo = Math.min(n0, n1), hi = Math.max(n0, n1), base = E.x ? X0 : Z0;
    let s = 0;
    for (let k = 1; k <= E.n; k++) {
      const [i0, j0] = E.cell(s), h0 = hOf(i0, j0), m0 = mOf(i0, j0);
      if (k < E.n) { const [i, j] = E.cell(k); if (hOf(i, j) === h0 && mOf(i, j) === m0) continue; }
      // a run s…k−1 at one height: its top strip
      const a0 = base + s * c, a1 = base + k * c;
      col.setHex(RIM_COLOR[m0] ?? RIM_COLOR[MAT.GRASS]).multiplyScalar(0.97 + hash(s, k) * 0.06);   // (one calm colour: the edge cells' leaves, paths would run out in stripes)
      if (E.x) quad([a0, h0, lo], [a0, h0, hi], [a1, h0, hi], [a1, h0, lo], 0, 1, 0); else quad([lo, h0, a0], [hi, h0, a0], [hi, h0, a1], [lo, h0, a1], 0, 1, 0);
      // the step to the next run (the side of the higher one)
      if (k < E.n) {
        const [i, j] = E.cell(k), h1 = hOf(i, j); if (h1 !== h0) {
          const yl = Math.min(h0, h1), yh = Math.max(h0, h1), sg = h0 > h1 ? 1 : -1; col.setHex(yh - yl > 1.2 ? 0x8a847c : m0 >= MAT.SNOW ? 0xe2e9f1 : 0x7a5a3c);
          if (E.x) quad([a1, yl, lo], [a1, yh, lo], [a1, yh, hi], [a1, yl, hi], sg, 0, 0); else quad([lo, yl, a1], [lo, yh, a1], [hi, yh, a1], [hi, yl, a1], 0, 0, sg);
        }
      }
      s = k;
    }
  }
  // the corners: the corner cell's ground
  for (const [i, j, xa, xb, za, zb] of [[0, 0, X0 - W, X0, Z0 - W, Z0], [T.cols - 1, 0, X1, X1 + W, Z0 - W, Z0], [0, T.rows - 1, X0 - W, X0, Z1, Z1 + W], [T.cols - 1, T.rows - 1, X1, X1 + W, Z1, Z1 + W]]) {
    const h = hOf(i, j); col.setHex(RIM_COLOR[mOf(i, j)] ?? RIM_COLOR[MAT.GRASS]); quad([xa, h, za], [xa, h, zb], [xb, h, zb], [xb, h, za], 0, 1, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.receiveShadow = true; return m;
}

// the water: the bed's cells, a translucent surface that ripples (the shader moves it a little, along the flow)
export const waterTime = { value: 0 };
export function buildWater(T, W = 24) {
  const P = [];
  for (let j = 0; j < T.rows; j++) {
    let s = -1;
    for (let i = 0; i <= T.cols; i++) {
      const w = i < T.cols ? T.water[j * T.cols + i] : -Infinity, ws = s >= 0 ? T.water[j * T.cols + s] : -Infinity;
      if (s >= 0 && w !== ws) {
        const x0 = T.x0 + s * T.cell - (s === 0 ? W : 0), x1 = T.x0 + i * T.cell + (i === T.cols ? W : 0), z0 = T.z0 + j * T.cell - (j === 0 ? W : 0), z1 = T.z0 + (j + 1) * T.cell + (j === T.rows - 1 ? W : 0);   // (the edge rows: out over the rim)
        P.push(x0, ws, z0, x0, ws, z1, x1, ws, z1, x0, ws, z0, x1, ws, z1, x1, ws, z0); s = -1;
      }
      if (s < 0 && w > -Infinity) s = i;
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); g.computeBoundingSphere();
  const mat = new THREE.MeshLambertMaterial({ color: 0x5f9fc8, transparent: true, opacity: 0.62, emissive: 0x1d3f55, depthWrite: false });
  mat.onBeforeCompile = (sh) => {
    lightMaskUniforms(sh); sh.uniforms.waterTime = waterTime;
    sh.vertexShader = 'uniform float waterTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed.y += sin(position.x * 3.1 + position.z * 2.3 + waterTime * 3.0) * 0.012;');
  };
  const m = new THREE.Mesh(g, mat); m.renderOrder = 2; return m;
}
