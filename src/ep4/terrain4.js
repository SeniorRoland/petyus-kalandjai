// Petyus kalandjai – 4. rész: a domborzat (tiszta számítás, Node-ban is fut – tests/ep4/).
// Ugyanaz a rács, mint a 3. részben (0,5 m-es oszlopok, 0,25 m-es lépcsők: ep3/terrain.js – a magasság, a lépés, az ugrás és a
// hálók onnan jönnek), csak a táj más: a folyó medre és partja, az ártéri erdő enyhén hullámzó talaja, a gát (2,5 m, a rézsűk
// 0,25 m / cella – fel lehet sétálni, tekerni), a dűlőút, a parkoló, a szántó barázdái, a pumpapálya halmai, a stégek deszkái.
import { MAT } from '../ep3/terrain.js';

const CELL = 0.5;
const q = (h) => Math.round(h * 4) / 4;
const smooth = (t) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };
const lerp = (a, b, t) => a + (b - a) * t;
const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
export function distToPolyline(pts, x, z) {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    const t = L2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}
const inBox = (b, x, z) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
// the pump track's ring: the distance from the oval, and where on it (the angle: 0 at the east end – the big jump)
export function pumpAt(P, x, z) {
  const th = Math.atan2((z - P.z) / P.rz, (x - P.x) / P.rx);
  return { d: Math.hypot(x - P.x - P.rx * Math.cos(th), z - P.z - P.rz * Math.sin(th)), th };
}
const FOREST_H = -0.25;
// the floodplain forest's ground: a gentle wave (−0.5 … 0)
const forestH = (x, z) => FOREST_H + 0.22 * Math.sin(x * 0.21 + z * 0.13) * Math.cos(z * 0.3 - x * 0.05);

export function buildTerrain4(L) {
  const B = L.BOUNDS, cols = Math.round((B.x1 - B.x0) / CELL), rows = Math.round((B.z1 - B.z0) / CELL);
  const T = { x0: B.x0, z0: B.z0, cell: CELL, cols, rows, h: new Float32Array(cols * rows), mat: new Uint8Array(cols * rows), water: new Float32Array(cols * rows).fill(-Infinity) };
  const D = L.DIKE, R = L.RIVER, footN = D.z0 - D.slope, footS = D.z1 + D.slope;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = B.x0 + (i + 0.5) * CELL, z = B.z0 + (j + 0.5) * CELL, k = j * cols + i;
    let h, m;
    if (L.PIERS.some(([x0, x1, z0, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1) || (x >= L.FERRY.x0 && x <= L.FERRY.x1 && z >= L.FERRY.z0 && z <= L.FERRY.z1)) {
      T.h[k] = -0.25; T.mat[k] = MAT.WOOD; continue;   // the planks: over the water (no water under them in the grid)
    }
    if (z < R.bankZ) {   // the bank down into the river
      h = lerp(FOREST_H, R.bedH, smooth((R.bankZ - z) / (R.bankZ - R.bedZ)));
      T.h[k] = q(h); T.mat[k] = T.h[k] > R.level ? MAT.SAND : MAT.BED;
      if (T.h[k] < R.level) T.water[k] = R.level;
      continue;
    }
    if (z < footN) {   // the floodplain forest
      h = forestH(x, z); const fade = smooth((z - (R.bankZ)) / 2);   // (flat into the bank)
      h = lerp(FOREST_H, h, fade);
      const dt = distToPolyline(L.TRAIL, x, z), dk = Math.hypot(x - L.KIOSK.x, z - L.KIOSK.z + 1.5);   // (the gravel in front of the counter: north)
      const Y = L.KIOSK_YARD, yd = Math.max(Y.x0 - x, x - Y.x1, Y.z0 - z, z - Y.z1, 0), inYard = yd === 0;
      h = lerp(FOREST_H, h, smooth(yd / 2));   // the kiosk's yard: flat (and 2 m round it, easing into the forest)
      if (dt < 1.4) h = lerp(h, FOREST_H, smooth((1.4 - dt) / 0.6));   // the trail: level
      T.h[k] = q(h);
      const pud = L.PUDDLES.find(([px, pz, pr]) => Math.hypot(x - px, z - pz) < pr);
      if (pud) { T.mat[k] = MAT.MUD; T.water[k] = T.h[k] + 0.06; }
      else T.mat[k] = dt < 0.9 || L.SIDE_PATHS.some(([px, a, b]) => Math.abs(x - px) < 0.75 && z >= a && z <= b) || (Math.abs(x - L.KIOSK.pathX) < 0.75 && z > L.KIOSK.z - 1) ? MAT.PATH : inYard || dk < 4.5 ? MAT.GRAVEL : hash(Math.floor(x / 2), Math.floor(z / 2)) > 0.45 ? MAT.LEAVES : MAT.GRASS;
      continue;
    }
    if (z <= footS) {   // the dike: the slopes and the crest
      if (z < D.z0) h = lerp(FOREST_H, D.h, (z - footN) / D.slope);
      else if (z <= D.z1) h = D.h;
      else h = lerp(D.h, 0, (z - D.z1) / D.slope);
      T.h[k] = q(h);
      const onTrail = distToPolyline(L.TRAIL, x, z) < 0.9, ramp = x >= L.RAMP.x0 && x <= L.RAMP.x1 && z > D.z1, toKiosk = Math.abs(x - L.KIOSK.pathX) < 0.75 && z < D.z0;
      T.mat[k] = z >= D.path0 && z <= D.path1 ? MAT.ASPHALT : z >= D.z0 && z <= D.z1 ? MAT.GRASS : ramp ? MAT.GRAVEL : onTrail || toKiosk ? MAT.PATH : MAT.GRASS;
      continue;
    }
    // south of the dike: flat (the pump track's mounds aside)
    h = 0; m = MAT.GRASS;
    const pk = L.PARKING, inPark = inBox(pk, x, z), P = pumpAt(L.PUMP, x, z);
    if (inPark || (x >= L.RAMP.x0 && x <= L.RAMP.x1 && z < pk.z0)) m = MAT.GRAVEL;   // (the gravel way from the car park to the ramp)
    else if (inBox(L.TRACK, x, z)) m = MAT.PATH;
    else if (P.d < L.PUMP.w) {
      m = MAT.PATH;
      const jump = Math.abs(P.th) < 0.28 ? 0.25 : 0;
      h = Math.max(0, q(0.28 + 0.3 * Math.sin(P.th * 8))) + jump;
    } else if (inBox(L.VILLAGE, x, z) || x > 60 || x < pk.x1 - 1) m = MAT.GRASS;
    else if (z > L.TRACK.z1 + 0.5) m = j % 2 ? MAT.FIELD : MAT.FIELD2;   // the furrows: 0.5 m ridges and bottoms
    T.h[k] = h; T.mat[k] = m;
  }
  return T;
}
