// Petyus kalandjai – 5. rész: a szánkódomb domborzata (tiszta számítás, Node-ban is fut – tests/ep5/).
// Ugyanaz a rács, mint a 3–4. részben (0,5 m-es oszlopok, 0,25 m-es lépcsők: ep3/terrain.js – a magasság, a lépés, az ugrás és
// a hálók onnan jönnek), csak a táj más: a domb (észak felé emelkedik, két oldalt is lejt), a szánkópályák letaposott hava, a
// bucka a meredek pályán, a befagyott tó, a letaposott ösvények, a parkoló.
import { MAT, heightAt } from '../ep3/terrain.js';

const CELL = 0.5;
const q = (h) => Math.round(h * 4) / 4;
const smooth = (t) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };
export function distToPolyline(pts, x, z) {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    const t = L2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}
// the run under (x, z), or null
export const runAt = (L, x, z) => (z >= L.RUN_Z[0] && z <= L.RUN_Z[1] ? L.RUNS.find((r) => Math.abs(x - r.x) <= r.w) || null : null);
// the rest area round the hut: trodden snow (a ragged edge)
const restAt = (L, x, z) => { const B = L.REST, e = 1.2 * Math.sin(x * 0.9 + z * 0.4); return x > B.x0 + 2 + e && x < B.x1 - 2 - e && z > L.KIOSK.z && z < B.z1 - 3 + e; };
// the pond's outline: the ellipse's radius at angle a (in the ellipse's own, scaled space) wobbles – bays and points
export const pondR = (a) => 1 + 0.13 * Math.sin(2 * a + 0.7) + 0.09 * Math.sin(3 * a + 2.1) + 0.05 * Math.sin(5 * a + 0.4);
// inside the pond (m: a margin round it, metres)
export const inPond = (L, x, z, m = 0) => { const P = L.POND, u = (x - P.x) / (P.rx + m), v = (z - P.z) / (P.rz + m); return u * u + v * v <= pondR(Math.atan2(v, u)) ** 2; };
// the hill's smooth height (before the 0.25 m steps): a cosine slope from the foot up to the top, the sides falling off, a gentle
// wave on the open snow (none on the runs: they stay even), the bump across the steep run
export function hillH(L, x, z) {
  const H = L.HILL, t = smooth((H.footZ - z) / (H.footZ - H.topZ)), side = smooth((H.edge - Math.abs(x)) / (H.edge - H.core));
  let h = H.h * (0.5 - 0.5 * Math.cos(Math.PI * t)) * side;
  const run = L.RUNS.reduce((m, r) => Math.min(m, Math.abs(x - r.x) - r.w), Infinity);
  const wave = 0.35 * Math.sin(x * 0.17 + 1.3) * Math.cos(z * 0.21) * smooth(t * 3) * smooth((1 - t) * 4) * smooth(run / 2);   // (not on the flat top, nor at the foot)
  h += wave;
  const B = L.BUMP, db = Math.abs(z - B.z);
  if (Math.abs(x - B.x) < 3 && db < B.len) h += B.h * (1 - (db / B.len) ** 2);
  return Math.max(0, h);
}

// the fresh snow's depth: the ground (T.h – what people walk on) stays, the snow's surface (T.snow on top) is drawn higher: where
// the snow is trodden (the runs, the paths, the car park, round the hut) a white wall edges it; whoever walks in the fresh snow sinks
// in to the ankles. (The crows, the hares, the falling flakes: on top of it – snowTop.)
export const SNOW_DEPTH = 0.16;
export const snowTop = (T, x, z) => { const i = Math.floor((x - T.x0) / T.cell), j = Math.floor((z - T.z0) / T.cell); return heightAt(T, x, z) + (i >= 0 && j >= 0 && i < T.cols && j < T.rows ? T.snow[j * T.cols + i] : 0); };
// the terrain as it is drawn: the ground + the snow
export const snowView = (T) => ({ ...T, h: T.h.map((h, k) => h + T.snow[k]) });

export function buildTerrain5(L) {
  const B = L.BOUNDS, cols = Math.round((B.x1 - B.x0) / CELL), rows = Math.round((B.z1 - B.z0) / CELL);
  const T = { x0: B.x0, z0: B.z0, cell: CELL, cols, rows, h: new Float32Array(cols * rows), mat: new Uint8Array(cols * rows), water: new Float32Array(cols * rows).fill(-Infinity), snow: new Float32Array(cols * rows) };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = B.x0 + (i + 0.5) * CELL, z = B.z0 + (j + 0.5) * CELL, k = j * cols + i;
    if (inPond(L, x, z)) { T.h[k] = -0.25; T.mat[k] = MAT.ICE; continue; }
    T.h[k] = q(hillH(L, x, z));
    const P = L.PARKING, park = x >= P.x0 && x <= P.x1 && z >= P.z0 && z <= P.z1;
    T.mat[k] = park || runAt(L, x, z) || L.PATHS.some((p) => distToPolyline(p, x, z) < 0.9) || Math.hypot(x - L.KIOSK.x, z - L.KIOSK.z - 2) < 4 || restAt(L, x, z) ? MAT.TRACKS : MAT.SNOW;
    const hut = Math.abs(x - L.KIOSK.x) < 2.3 && Math.abs(z - L.KIOSK.z) < 1.8;   // (no snow inside the hut)
    if (T.mat[k] === MAT.SNOW && !hut) T.snow[k] = SNOW_DEPTH;
  }
  return T;
}
