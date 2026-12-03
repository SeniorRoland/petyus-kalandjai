// Petyus kalandjai – 3. rész: a domborzat és a víz hálói (three.js).
// Tetők: soronként összevont lapok (azonos magasság és anyag – kevesebb háromszög), őszies színfoltokkal; oldalak: csak ahol a
// szomszéd alacsonyabb (a sziklafalak rétegzett kő, a kis lépcsők földszínűek); a pálya szélén szoknya lefelé. 32 m-es darabok
// (a kamerán kívüli darabot a three nem rajzolja). A víz: áttetsző, finoman hullámzó felszín a mederben.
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
      if (tall) { col.setHex(0x8a847c); c2.setHex(0x6f6a64); } else { col.setHex(0x7a5a3c); c2.setHex(0x664a30); }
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

// the water: the bed's cells, a translucent surface that ripples (the shader moves it a little, along the flow)
export const waterTime = { value: 0 };
export function buildWater(T) {
  const P = [];
  for (let j = 0; j < T.rows; j++) {
    let s = -1;
    for (let i = 0; i <= T.cols; i++) {
      const w = i < T.cols ? T.water[j * T.cols + i] : -Infinity, ws = s >= 0 ? T.water[j * T.cols + s] : -Infinity;
      if (s >= 0 && w !== ws) {
        const x0 = T.x0 + s * T.cell, x1 = T.x0 + i * T.cell, z0 = T.z0 + j * T.cell, z1 = z0 + T.cell;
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
