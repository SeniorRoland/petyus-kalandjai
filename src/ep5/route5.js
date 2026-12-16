// Petyus kalandjai – 5. rész: útkeresés a szánkódombon – ha valaki (apa) céllal sétál (a padhoz, a büféhez, a hóemberhez), ne
// menjen át a padokon, a büfén, a fenyőkön, a tűzkosarakon: egyenesen, ha szabad; különben A* egy 0,5 m-es rácson (az ütközők
// körül ráhagyással, a lépcsők – 0,5 m-nél magasabb szint – zárva), utána a sarkok levágva.
import { colliders } from '../world.js';
import { canStep } from '../ep3/terrain.js';
import * as L from './layout.js';
import { HILL } from './world5.js';

const M = 0.42;   // (body half-width + a little: how far from a thing he keeps)
const blocked = (near, x, z) => near.some((c) => (c.box ? x > c.x0 - M && x < c.x1 + M && z > c.z0 - M && z < c.z1 + M : Math.hypot(x - c.x, z - c.z) < c.r + M));
const pineAt = (pines, x, z) => pines.some(([px, pz, s]) => Math.abs(x - px) < 1.4 && Math.abs(z - pz) < 1.4 && Math.hypot(x - px, z - pz) < 0.45 * s + M);
const solid = () => colliders.filter((c) => c.h >= 0.25 && !c.soft);
// only what lies near the box x0…x1, z0…z1 (there are hundreds of pines and colliders: every test against all of them was far too slow)
const inBox = (c, x0, z0, x1, z1) => (c.box ? c.x1 > x0 - 1 && c.x0 < x1 + 1 && c.z1 > z0 - 1 && c.z0 < z1 + 1 : c.x + c.r > x0 - 1 && c.x - c.r < x1 + 1 && c.z + c.r > z0 - 1 && c.z - c.r < z1 + 1);
const pinesIn = (x0, z0, x1, z1) => HILL.pines.filter(([px, pz]) => px > x0 - 2 && px < x1 + 2 && pz > z0 - 2 && pz < z1 + 2);
// may he walk straight from a to b?
export function straight5(ax, az, bx, bz) {
  const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), z0 = Math.min(az, bz), z1 = Math.max(az, bz);
  const near = solid().filter((c) => inBox(c, x0, z0, x1, z1)), pines = pinesIn(x0, z0, x1, z1);
  const T = HILL.T, n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25)); let px = ax, pz = az;
  for (let i = 1; i <= n; i++) {
    const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
    if (!canStep(T, px, pz, x, z) || blocked(near, x, z) || pineAt(pines, x, z)) return false;
    px = x; pz = z;
  }
  return true;
}
// the way from a to b: a list of points for Actor.walkTo (the last one b) – straight if it can be, else round things
export function findWay5(ax, az, bx, bz) {
  if (straight5(ax, az, bx, bz)) return [[bx, bz]];
  const T = HILL.T, S = 0.5, pad = 10, B = L.BOUNDS;
  const x0 = Math.max(B.x0 + 0.5, Math.min(ax, bx) - pad), z0 = Math.max(B.z0 + 0.5, Math.min(az, bz) - pad);
  const W = Math.ceil((Math.min(B.x1 - 0.5, Math.max(ax, bx) + pad) - x0) / S), H = Math.ceil((Math.min(B.z1 - 0.5, Math.max(az, bz) + pad) - z0) / S);
  if (W * H > 30000) return [[bx, bz]];
  const cx = (i) => x0 + (i + 0.5) * S, cz = (j) => z0 + (j + 0.5) * S, id = (i, j) => j * W + i;
  const local = solid().filter((c) => inBox(c, x0, z0, x0 + W * S, z0 + H * S)), pines = pinesIn(x0, z0, x0 + W * S, z0 + H * S);
  const free = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) free[id(i, j)] = blocked(local, cx(i), cz(j)) || pineAt(pines, cx(i), cz(j)) ? 0 : 1;
  const cell = (x, z) => [Math.max(0, Math.min(W - 1, Math.floor((x - x0) / S))), Math.max(0, Math.min(H - 1, Math.floor((z - z0) / S)))];
  const [si, sj] = cell(ax, az), [ti, tj] = cell(bx, bz), start = id(si, sj), goal = id(ti, tj);
  free[start] = free[goal] = 1;   // (standing right by a bench: his own cell, the goal by a counter are fine)
  const g = new Float32Array(W * H).fill(Infinity), from = new Int32Array(W * H).fill(-1), done = new Uint8Array(W * H), open = [start]; g[start] = 0;
  // (the open list: a binary heap on g + h – a plain scan of it was too slow on a big grid)
  const f = (n) => g[n] + hh(n), up = (k) => { while (k > 0) { const p = (k - 1) >> 1; if (f(open[p]) <= f(open[k])) break; [open[p], open[k]] = [open[k], open[p]]; k = p; } };
  const pop = () => { const top = open[0], last = open.pop(); if (open.length) { open[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let s = k; if (l < open.length && f(open[l]) < f(open[s])) s = l; if (r < open.length && f(open[r]) < f(open[s])) s = r; if (s === k) break; [open[s], open[k]] = [open[k], open[s]]; k = s; } } return top; };
  const hh = (n) => Math.hypot((n % W) - ti, Math.floor(n / W) - tj);
  let found = false;
  for (let it = 0; open.length && it < 40000; it++) {
    const n = pop();
    if (done[n]) continue; done[n] = 1; if (n === goal) { found = true; break; }
    const i = n % W, j = Math.floor(n / W);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= W || nj >= H) continue;
      const m = id(ni, nj); if (!free[m] || done[m]) continue;
      if (di && dj && (!free[id(i + di, j)] || !free[id(i, j + dj)])) continue;   // (no cutting past a corner)
      if (!canStep(T, cx(i), cz(j), cx(ni), cz(nj))) continue;
      const ng = g[n] + (di && dj ? 1.414 : 1); if (ng < g[m]) { g[m] = ng; from[m] = n; open.push(m); up(open.length - 1); }
    }
  }
  if (!found) return [[bx, bz]];
  const pts = []; for (let n = goal; n !== start && n >= 0; n = from[n]) pts.push([cx(n % W), cz(Math.floor(n / W))]);
  pts.reverse(); if (pts.length) pts[pts.length - 1] = [bx, bz]; else pts.push([bx, bz]);
  // the corners cut: straight on to the farthest point of the route reachable over free cells (tested on the grid – cheap)
  const lineFree = (ax2, az2, bx2, bz2) => {
    const n = Math.max(1, Math.ceil(Math.hypot(bx2 - ax2, bz2 - az2) / (S * 0.5))); let [pi, pj] = cell(ax2, az2);
    for (let k = 1; k <= n; k++) { const [i2, j2] = cell(ax2 + (bx2 - ax2) * k / n, az2 + (bz2 - az2) * k / n); if (!free[id(i2, j2)] || !canStep(T, cx(pi), cz(pj), cx(i2), cz(j2))) return false; pi = i2; pj = j2; }
    return true;
  };
  const out = []; let px = ax, pz = az, i = 0;
  while (i < pts.length) { let m = i; for (let q = pts.length - 1; q > i; q--) if (lineFree(px, pz, pts[q][0], pts[q][1])) { m = q; break; } out.push(pts[m]); [px, pz] = pts[m]; i = m + 1; }
  return out;
}
// walk an actor there round things
export function walkRound(a, x, z, speed) { a.walkTo(findWay5(a.pos.x, a.pos.z, x, z), speed); }
