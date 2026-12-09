// Petyus kalandjai – 3. rész (Október – túra): a pálya adatai (tiszta adat, Node-ban is betölthető).
// A Rám-szakadék hangulatában: a túrakezdés délnyugaton, a patak északról dél felé kanyarog, az ösvény háromszor átkel rajta,
// a tisztás a patak nyugati partján, északkeleten a sziklás fennsík (9 m-rel magasabban), a falán a via ferrata, fent a kilátó.
// (A délkeleti kamera így a sziklafalakat szemből látja.) Koordináták: x kelet, z dél, méterben.

export const BOUNDS = { x0: -60, x1: 60, z0: -45, z1: 45 };
// the car park (south-west): the level starts here – the family's black estate car (CAR: in a bay of the south row, nose to
// the south; its left side – the doors they get out of – to the east, to the trail and the camera); START: beside its driver's door
export const PARKING = { x0: -59, x1: -45, z0: 31, z1: 44 };
export const CAR = { x: -54.1, z: 40.6, h: 0 };
export const START = { x: -52.55, z: 40.9, h: Math.PI * 0.6 };
export const TRAILHEAD = { x: -44, z: 35 };
// muddy patches on the trail [x, z, r]
export const MUD = [[-26, 30, 0.9], [-13.5, 27.5, 0.8], [-13, 3, 0.8], [-14, -13, 0.8]];

// the stream, from the north (the gorge) to the south; width: the bed, depth: the water over it
export const STREAM = { pts: [[-5, -45], [-2, -34], [-8, -24], [-3, -14], [6, -6], [4, 4], [-4, 14], [-6, 24], [2, 34], [0, 45]], width: 2.2, depth: 0.2 };
export const CLEARING = { x: -28, z: -2, r: 11 };
// the rocky plateau (north-east): a polygon, its height over the clearing
export const PLATEAU = { pts: [[18, -45], [60, -45], [60, -12], [40, -12], [28, -18], [18, -26]], h: 9 };
export const LOOKOUT = { x: 42, z: -33 };   // (the tower's centre; its stairs come down southwards to z + 7.6)
export const KIOSK = { x: -35, z: -11.5, rot: 0 };
// the wooden outhouse: on the clearing's west side, near the kiosk; its door faces south (the camera)
export const OUTHOUSE = { x: -41, z: -5 };   // (on the clearing's north-west edge: the counter faces the tables)
// a bush behind the outhouse (west of it: the outhouse hides him from the clearing – only the lookout's telescope sees him,
// telescope3.js) [x, z, scale]; the man squats east of it, his back to the lookout [x, z, heading] (no tree there)
export const WC_BUSH = [-46.4, -5.2, 1.3];
export const WC_SPOT = [-45.3, -5.6, -1.29];

// the via ferrata on the plateau's south-west face (the edge (18, −26) → (28, −18)): a ladder up, a rising traverse along the
// wall (rungs, the cable), a resting ledge (an iron grate), a second rising traverse, a ladder to the top, over the edge.
// Points [x, y, z] (y: the climber's feet); built in terrain.js against the real heights – here the wall's geometry
// (t: along the edge 0…1; ta…tb: the ledge)
const EA = [18, -26], EB = [28, -18];
const ED = Math.hypot(EB[0] - EA[0], EB[1] - EA[1]), UX = (EB[0] - EA[0]) / ED, UZ = (EB[1] - EA[1]) / ED;
const NX = -UZ, NZ = UX;   // the outward normal (away from the plateau)
const edgePt = (t, out) => [EA[0] + UX * ED * t + NX * out, EA[1] + UZ * ED * t + NZ * out];
export const FERRATA_WALL = { edgePt, ux: UX, uz: UZ, nx: NX, nz: NZ, t0: 0.26, ta: 0.44, tb: 0.54, t1: 0.72 };
export const FERRATA = { pts: [], ledge: null, wallHeading: Math.atan2(-NX, -NZ) };   // (pts, ledge: terrain.js fills them in, from the heights)

// the trail: from the start along the stream (three crossings), through the clearing, to the foot of the via ferrata; then on the
// plateau to the lookout
const base = edgePt(FERRATA_WALL.t0, 0.5);
export const TRAIL = [
  [-46, 37], [-34, 32], [-18, 28], [-9, 27], [5, 25], [10, 15], [8, 8], [-8, 6], [-18, 0], [-28, -2], [-18, -10], [-10, -16], [4, -18], [12, -22], [16.5, -22.5],
  [base[0], base[1]],
  [edgePt(FERRATA_WALL.t1, -1.2)[0], edgePt(FERRATA_WALL.t1, -1.2)[1]], [30, -26], [36, -28], [LOOKOUT.x, LOOKOUT.z + 8.4],
];
export const TRAIL_FERRATA_INDEX = 15;

// where the trail crosses the stream: { x, z, dir } (dir: the trail's heading there)
function segX(a, b, c, d) {
  const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + r[0] * t, a[1] + r[1] * t] : null;
}
export const CROSSINGS = [];
for (let i = 1; i <= TRAIL_FERRATA_INDEX; i++) for (let j = 1; j < STREAM.pts.length; j++) {
  const p = segX(TRAIL[i - 1], TRAIL[i], STREAM.pts[j - 1], STREAM.pts[j]);
  if (p) CROSSINGS.push({ x: p[0], z: p[1], dir: Math.atan2(TRAIL[i][0] - TRAIL[i - 1][0], TRAIL[i][1] - TRAIL[i - 1][1]) });
}
