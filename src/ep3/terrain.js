// Petyus kalandjai – 3. rész: a domborzat (tiszta számítás, Node-ban is fut – tests/ep3/).
// 0,5 m-es oszlopok, a magasságuk 0,25 m-enként: enyhén hullámzó erdőtalaj, a patak völgye (a mederben −1,2 m, 5 m-en
// belül lejtő partok, a mederben 20 cm víz), a sík tisztás, az ösvény (földút), a sziklás fennsík függőleges peremmel.
// Járni csak legfeljebb 0,5 m-es lépcsőn lehet (canStep); ugrani 1 m-t előre, 0,6 m-t fel (jumpTarget).

export const MAT = { GRASS: 0, PATH: 1, ROCK: 2, BED: 3, LEAVES: 4, MUD: 5, GRAVEL: 6, ASPHALT: 7, FIELD: 8, FIELD2: 9, WOOD: 10, SAND: 11, SNOW: 12, TRACKS: 13, ICE: 14, COBBLE: 15 };   // (7–11: part 4 – ep4/terrain4.js; 12–15: part 5 – ep5/terrain5.js, the market's cobbles: ep5/market)
const CELL = 0.5, STEP = 0.5, JUMP_UP = 0.6, JUMP_DOWN = 1.5;
const q = (h) => Math.round(h * 4) / 4;
const smooth = (t) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };
function distToPolyline(pts, x, z) {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    const t = L2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}
export function inPolygon(pts, x, z) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i], [xj, zj] = pts[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
// a cheap repeatable noise for the leaf litter patches
const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
const baseH = (x, z) => 1.0 + 0.6 * Math.sin(x * 0.08) + 0.5 * Math.cos(z * 0.07) + 0.3 * Math.sin((x + z) * 0.13);

export function buildTerrain(L) {
  const B = L.BOUNDS, cols = Math.round((B.x1 - B.x0) / CELL), rows = Math.round((B.z1 - B.z0) / CELL);
  const T = { x0: B.x0, z0: B.z0, cell: CELL, cols, rows, h: new Float32Array(cols * rows), mat: new Uint8Array(cols * rows), water: new Float32Array(cols * rows).fill(-Infinity) };
  const C = L.CLEARING, cH = baseH(C.x, C.z), pH = q(baseH((L.PARKING.x0 + L.PARKING.x1) / 2, (L.PARKING.z0 + L.PARKING.z1) / 2)), top = q(cH + L.PLATEAU.h), half = L.STREAM.width / 2;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = B.x0 + (i + 0.5) * CELL, z = B.z0 + (j + 0.5) * CELL, k = j * cols + i;
    if (inPolygon(L.PLATEAU.pts, x, z)) {   // the plateau: flat on top, a rocky rim
      T.h[k] = top; T.mat[k] = distToPolyline([...L.PLATEAU.pts, L.PLATEAU.pts[0]], x, z) < 1.5 ? MAT.ROCK : MAT.GRASS; continue;
    }
    let h = baseH(x, z);
    const dc = Math.hypot(x - C.x, z - C.z); h += (cH - h) * smooth((C.r + 3 - dc) / 3);   // the clearing: flat
    const dk = Math.hypot(x - L.KIOSK.x, z - L.KIOSK.z); h += (cH - h) * smooth((5 - dk) / 2);   // the kiosk's ground: flat with the clearing
    const dw = Math.hypot(x - L.OUTHOUSE.x, z - L.OUTHOUSE.z); h += (cH - h) * smooth((3.5 - dw) / 2);   // the outhouse's too
    const PK = L.PARKING, dp = Math.max(PK.x0 - x, x - PK.x1, PK.z0 - z, z - PK.z1, 0), inPark = x >= PK.x0 && x <= PK.x1 && z >= PK.z0 && z <= PK.z1;
    h += (pH - h) * smooth((4 - dp) / 4);   // the car park: flat (eased into the forest around it)
    if (inPark) { T.h[k] = pH; T.mat[k] = MAT.GRAVEL; continue; }
    const ds = distToPolyline(L.STREAM.pts, x, z), v = ds <= half ? 1 : smooth(1 - (ds - half) / 5);
    h -= 1.2 * v;   // the stream's valley
    T.h[k] = q(h);
    const dt = distToPolyline(L.TRAIL, x, z);
    const mud = L.MUD.some(([mx, mz, mr]) => Math.hypot(x - mx, z - mz) < mr);
    T.mat[k] = ds <= half ? MAT.BED : mud ? MAT.MUD : dt < 0.9 ? MAT.PATH : dc < C.r ? MAT.GRASS : hash(Math.floor(x / 2), Math.floor(z / 2)) > 0.55 ? MAT.LEAVES : MAT.GRASS;
    if (ds <= half) T.water[k] = T.h[k] + L.STREAM.depth;
  }
  buildFerrata(T, L, top);
  return T;
}
// the via ferrata's path against the real heights: a ladder up, a rising traverse along the wall, the resting ledge (flat),
// a second rising traverse, a ladder to the top, over the edge
function buildFerrata(T, L, top) {
  const W = L.FERRATA_WALL, P = L.FERRATA.pts; P.length = 0;
  const [bx, bz] = W.edgePt(W.t0, 0.5), gb = heightAt(T, bx, bz), y1 = gb + 3.0, y2 = top - 2.0, ym = (y1 + y2) / 2;
  // the ladders stand out from the real rock face: the 0.5 m columns make the diagonal wall a staircase, so the face is
  // 0–0.4 m off the edge line; measured over the ladder's width (±0.3 m), the climber 0.47 m in front of it (the ladder
  // 0.15 m: world3.js puts it 0.32 m behind his feet) – at least 0.5 m out, as on the traverses
  const ed = Math.hypot(...W.edgePt(1, 0).map((v, i) => v - W.edgePt(0, 0)[i]));
  const ladderOut = (t) => { let f = -1; for (const du of [-0.3, 0, 0.3]) for (let o = -0.6; o <= 1.2; o += 0.05) { const [x, z] = W.edgePt(t + du / ed, o); if (heightAt(T, x, z) > gb + 3) f = Math.max(f, o); } return Math.max(0.5, f + 0.05 + 0.47); };
  const o0 = ladderOut(W.t0), o1 = ladderOut(W.t1);
  const [lx, lz] = W.edgePt(W.t0, o0);
  for (let y = gb; y < y1; y += 0.5) P.push([lx, y, lz]);
  const along = (ta, tb, ya, yb, oa, ob, first) => {   // along the wall from ta to tb, the feet from ya to yb (0.4 m apart), oa → ob out from the edge
    const [ax, az] = W.edgePt(ta, oa), [cx, cz] = W.edgePt(tb, ob), n = Math.ceil(Math.hypot(cx - ax, cz - az) / 0.4);
    for (let k = first ? 0 : 1; k <= n; k++) { const u = k / n, t = ta + (tb - ta) * u, [x, z] = W.edgePt(t, oa + (ob - oa) * u); P.push([x, ya + (yb - ya) * u, z]); }
  };
  along(W.t0, W.ta, y1, ym, o0, 0.5, true);
  along(W.ta, W.tb, ym, ym, 0.5, 0.5, false);   // the ledge: a rest on the iron grate
  along(W.tb, W.t1, ym, y2, 0.5, o1, false);
  L.FERRATA.ledge = { a: [...W.edgePt(W.ta, 0.5)], b: [...W.edgePt(W.tb, 0.5)], y: ym };
  const [tx, tz] = W.edgePt(W.t1, o1);
  for (let y = y2 + 0.5; y < top; y += 0.5) P.push([tx, y, tz]);
  for (let out = o1; out >= -1.2 - 1e-6; out -= 0.4) { const [x, z] = W.edgePt(W.t1, out); P.push([x, top, z]); }
  const [ex, ez] = W.edgePt(W.t1, -1.2); if (Math.hypot(P.at(-1)[0] - ex, P.at(-1)[2] - ez) > 1e-3) P.push([ex, top, ez]);
  L.FERRATA.out = [o0, o1];   // (the two ladders' distance from the edge line)
}

const idx = (T, x, z) => { const i = Math.max(0, Math.min(T.cols - 1, Math.floor((x - T.x0) / T.cell))), j = Math.max(0, Math.min(T.rows - 1, Math.floor((z - T.z0) / T.cell))); return j * T.cols + i; };
const inside = (T, x, z) => x > T.x0 + 0.5 && x < T.x0 + T.cols * T.cell - 0.5 && z > T.z0 + 0.5 && z < T.z0 + T.rows * T.cell - 0.5;
export const heightAt = (T, x, z) => T.h[idx(T, x, z)];
export const matAt = (T, x, z) => T.mat[idx(T, x, z)];
export const waterAt = (T, x, z) => T.water[idx(T, x, z)];
// walking from one point to the next: inside the map, at most a 0.5 m step up or down
export function canStep(T, x0, z0, x1, z1) { return inside(T, x1, z1) && Math.abs(heightAt(T, x1, z1) - heightAt(T, x0, z0)) <= STEP + 1e-6; }
// a jump: 1 m ahead; nothing on the way higher than 0.6 m over the start, the landing at most 0.6 m up and 1.5 m down → { x, z, y }
export function jumpTarget(T, x, z, heading) {
  const h0 = heightAt(T, x, z), dx = Math.sin(heading), dz = Math.cos(heading);
  let hit = null;
  for (const s of [0.5, 1.0]) {
    const px = x + dx * s, pz = z + dz * s;
    if (!inside(T, px, pz)) return null;
    const hh = heightAt(T, px, pz);
    if (hh - h0 > JUMP_UP + 1e-6) return null;
    hit = { x: px, z: pz, y: hh };
  }
  return hit.y - h0 < -JUMP_DOWN ? null : hit;
}
// one walking step (dx, dz) from pos: where it ends – if the whole step can't be taken, first along x, then along z
// (so a wall met at an angle lets him slide along it); a step it can't take at all leaves him where he is
export function moveStep(T, pos, dx, dz) {
  const x = pos.x, z = pos.z;
  if (canStep(T, x, z, x + dx, z + dz)) return { x: x + dx, z: z + dz };
  if (Math.abs(dx) > 1e-9 && canStep(T, x, z, x + dx, z)) return { x: x + dx, z };
  if (Math.abs(dz) > 1e-9 && canStep(T, x, z, x, z + dz)) return { x, z: z + dz };
  return { x, z };
}
