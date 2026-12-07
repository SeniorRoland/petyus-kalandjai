// Petyus kalandjai – a túra kellékei (3. rész: Október) a voxel-katalógusban, „Túra” kategória.
// Like voxels-home.js: it adds itself to CATALOG when loaded (part 3 and the catalogue page – the park never loads it).
// Everything faces +z (a bench's sitter, the kiosk's counter, a ladder's climber look that way).
import { CATALOG, VoxelGrid } from './voxels.js';

const hash3 = (i, j, k, s) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7 + s * 19.3) * 43758.5453; return v - Math.floor(v); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pickH = (arr, h) => arr[clamp(Math.floor(h * arr.length), 0, arr.length - 1)];
const P = {
  bark: 0x6e5038, barkDark: 0x4d3826, barkLight: 0x8a6a4c,
  autumn: [[0xe8b52c, 0xf0c63a, 0xd99a22, 0xf5d65a], [0xe0782a, 0xf08c34, 0xc8621f, 0xf2a44a], [0xc0392b, 0xd4472f, 0xa52f22, 0xe2603c], [0xa0522d, 0xb5652f, 0x8b4422, 0xc87a3c]],
  rock: [0x8a8580, 0x7d7873, 0x96918a, 0x6f6a64], moss: 0x6b8a3a,
  wood: 0xa87a4a, woodDark: 0x7a5432, woodLight: 0xc8995e, log: 0x8a6440, logEnd: 0xd8b27a, ring: 0xb48a58,
  iron: 0x5a6168, ironLight: 0x8a939c, roof: 0x5e3b2a, red: 0xc0392b, white: 0xf3f1ec, ash: 0x55514c, ember: 0xd2552a,
};

// ---------------------------------------------------------------- plants, stones
function autumnTree(seed) {   // a beech / oak in its autumn colours (the variant picks the colour: yellow, orange, red, rust)
  const g = new VoxelGrid(0.15, seed), r = g.r, pal = P.autumn[(seed - 1) % 4];
  const H = 11 + Math.floor(r() * 4);
  for (let j = 0; j <= H; j++) for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) {
    if (Math.abs(i) === 1 && Math.abs(k) === 1 && j > 1) continue;
    g.set(i, j, k, hash3(i, j, k, seed) < 0.3 ? P.barkDark : (hash3(j, i, k, 3) < 0.15 ? P.barkLight : P.bark));
  }
  const leafC = (i, j, k) => pickH(pal, hash3(i, j, k, seed + 5) * 0.8 + (j - H) / 40);
  const blobs = [[0, H + 6, 0, 6.5 + r(), 5 + r(), 6.5 + r()]];
  for (let b = 0; b < 4; b++) {
    const a = b / 4 * Math.PI * 2 + r() * 0.8, d = 4 + r() * 2, h = H + 3 + r() * 4;
    g.line([0, H - 2, 0], [Math.round(Math.cos(a) * d * 0.7), Math.round(h - 1), Math.round(Math.sin(a) * d * 0.7)], P.bark);
    blobs.push([Math.cos(a) * d, h, Math.sin(a) * d, 4 + r() * 1.5, 3.2 + r(), 4 + r() * 1.5]);
  }
  for (const b of blobs) g.ellipsoid(b[0], b[1], b[2], b[3], b[4], b[5], leafC, 0.5, 'leaf');
  // a few leaves already on the ground round it
  for (let n = 0; n < 14; n++) { const a = r() * 6.28, d = 3 + r() * 5; g.set(Math.round(Math.cos(a) * d), 0, Math.round(Math.sin(a) * d), pickH(pal, r())); }
  return g;
}
function autumnBush(seed) {
  const g = new VoxelGrid(0.1, seed), r = g.r, pal = P.autumn[(seed + 1) % 4];
  const leafC = (i, j, k) => (hash3(i, j, k, seed) < 0.3 ? 0x7a8a3a : pickH(pal, hash3(k, j, i, seed + 2)));
  g.ellipsoid(0, 4, 0, 5.5 + r() * 1.5, 4, 5 + r(), leafC, 0.45, 'leaf');
  for (let b = 0; b < 2; b++) { const a = r() * 6.28; g.ellipsoid(Math.cos(a) * 3, 3 + r() * 2, Math.sin(a) * 3, 3 + r(), 3, 3 + r(), leafC, 0.45, 'leaf'); }
  if (seed % 3 === 0) g.sprinkle('leaf', 0.05, [0xb0203a, 0x6a1a4a]);   // berries (hawthorn, sloe)
  return g;
}
function rockBig(seed) {
  const g = new VoxelGrid(0.1, seed), r = g.r;
  const rc = (i, j, k) => (j >= 6 && hash3(i, j, k, seed) < 0.45 ? P.moss : pickH(P.rock, hash3(i, j, k, seed + 1)));
  g.ellipsoid(0, 3, 0, 7 + r() * 3, 6 + r() * 2, 6 + r() * 2, rc, 0.55);
  g.ellipsoid(5 + r() * 2, 1.5, 3, 3.5, 3, 3, rc, 0.5);
  return g;
}
function stepStone(seed) {   // a flat stone in the stream: its top a little over the water
  const g = new VoxelGrid(0.05, seed), r = g.r;
  const rc = (i, j, k) => (j >= 5 && hash3(i, j, k, seed) < 0.25 ? P.moss : pickH(P.rock, hash3(i, j, k, seed + 3)));
  g.ellipsoid(0, 2, 0, 6.5 + r() * 2, 4, 5.5 + r() * 1.5, rc, 0.3);
  return g;
}
function fallenLog(seed) {
  const g = new VoxelGrid(0.08, seed), r = g.r, L = 12 + Math.floor(r() * 6);
  for (let i = -L; i <= L; i++) for (let j = -3; j <= 3; j++) for (let k = -3; k <= 3; k++) {
    if (j * j + k * k > 9.5) continue;
    const end = Math.abs(i) === L, c = end ? (j * j + k * k < 3 ? P.ring : P.logEnd) : (j >= 2 && hash3(i, j, k, seed) < 0.4 ? P.moss : hash3(i, j, k, seed + 1) < 0.3 ? P.barkDark : P.bark);
    g.set(i, j + 3, k, c);
  }
  return g;
}
function leafPile(seed) {
  const g = new VoxelGrid(0.08, seed), pal = P.autumn[(seed - 1) % 4];
  g.ellipsoid(0, 0, 0, 7, 2.5, 6, (i, j, k) => pickH(pal, hash3(i, j, k, seed)), 0.6, 'leaf');
  return g;
}
function mushroom(seed) {
  const g = new VoxelGrid(0.05, seed), red = seed % 2 === 1;
  for (const [x, z, s] of [[0, 0, 1], [3, 2, 0.7], [-2, 3, 0.6]]) {
    const H = Math.round(3 * s) + 1;
    for (let j = 0; j < H; j++) g.set(x, j, z, 0xf0e8d8);
    g.ellipsoid(x, H, z, 2.2 * s + 0.6, 1.2 * s + 0.4, 2.2 * s + 0.6, (i, j, k) => (red && hash3(i, j, k, seed) < 0.2 ? P.white : red ? P.red : 0x9a6a3a), 0);
  }
  return g;
}

// ---------------------------------------------------------------- the clearing
function logBench(seed) {   // half a log on two stumps; the seat 0.45 m high, 1.8 m long
  const g = new VoxelGrid(0.05, seed);
  for (const x of [-12, 12]) g.box(x - 3, 0, -3, x + 3, 6, 3, (i, j, k) => (j === 6 ? P.logEnd : hash3(i, j, k, seed) < 0.3 ? P.barkDark : P.bark));
  for (let i = -18; i <= 18; i++) for (let j = 0; j <= 2; j++) for (let k = -4; k <= 4; k++) {
    if (j * 4 + Math.abs(k) * 0.9 > 9) continue;
    const top = j === 2 || (j === 1 && Math.abs(k) >= 3);
    g.set(i, 7 + j, k, Math.abs(i) === 18 ? P.logEnd : top ? (hash3(i, j, k, seed) < 0.15 ? P.wood : P.woodLight) : P.bark);
  }
  return g;
}
function logTable(seed) {   // a thick plank top (1.8 × 0.8 m, 0.75 m high) on log legs
  const g = new VoxelGrid(0.05, seed);
  for (const [x, z] of [[-14, -5], [14, -5], [-14, 5], [14, 5]]) g.box(x - 2, 0, z - 2, x + 2, 13, z + 2, (i, j, k) => (hash3(i, j, k, seed) < 0.3 ? P.barkDark : P.bark));
  g.box(-18, 14, -8, 18, 15, 8, (i, j, k) => (k % 4 === 0 ? P.woodDark : hash3(i, j, k, seed) < 0.2 ? P.wood : P.woodLight));
  return g;
}
function firePit(seed) {   // a ring of stones, crossed logs, ash and a few embers
  const g = new VoxelGrid(0.05, seed), r = g.r;
  for (let a = 0; a < 16; a++) { const an = a / 16 * Math.PI * 2, x = Math.round(Math.cos(an) * 11), z = Math.round(Math.sin(an) * 11); g.ellipsoid(x, 1.5, z, 2.4 + r(), 2, 2.4 + r(), (i, j, k) => pickH(P.rock, hash3(i, j, k, seed + a)), 0.3); }
  g.disc(0, 0, 9, 0, 0, (i, j, k) => (hash3(i, j, k, seed) < 0.15 ? P.ember : P.ash));
  for (const [ax, az, bx, bz] of [[-7, -3, 7, 3], [-6, 4, 6, -4], [-2, -7, 2, 7]]) g.line([ax, 1, az], [bx, 3, bz], P.barkDark, 1);
  return g;
}
function kiosk(seed) {   // a log hut with a wide counter window at the front (+z), a big counter out front, a gable roof, a chimney, a sign board
  const g = new VoxelGrid(0.1, seed);
  const W = 20, D = 15, H = 26;
  g.box(-W, 0, -D, W, H, D, (i, j, k) => (j % 3 === 0 ? P.woodDark : hash3(i, j, k, seed) < 0.15 ? P.wood : P.woodLight));
  g.box(-W + 1, 1, -D + 1, W - 1, H - 1, D - 1, null);   // hollow
  g.box(-15, 10, D, 15, 20, D, null);   // the counter window (wide)
  g.box(-W, 1, -9, -W, 19, -1, null);   // the side door's opening (west wall: the door leaf itself is in world3.js)
  for (const x of [-W, W]) g.box(x, 0, D, x, H, D, P.woodDark);   // corner posts
  // the counter out front: a closed wooden front, a light top board, a shelf under the window
  g.box(-17, 0, D + 1, 17, 8, D + 6, (i, j) => (j % 3 === 0 ? P.woodDark : P.wood));
  g.box(-18, 9, D, 18, 9, D + 7, P.woodLight);
  g.box(-17, 1, D + 7, 17, 1, D + 7, P.woodDark);   // a kick board
  // the awning: red and white stripes, sloping down over the counter
  for (let x = -18; x <= 18; x++) for (let z = D; z <= D + 9; z++) g.set(x, 22 - Math.floor((z - D) / 3), z, Math.floor((x + 18) / 3) % 2 ? P.white : P.red);
  // the roof: overhanging boards in two colours
  for (let n = 0; n < 11; n++) { const dd = D + 3 - n * 2; if (dd < -D - 3) break; g.box(-W - 3, H + 1 + n * 1.5 | 0, -dd, W + 3, H + 1 + n * 1.5 | 0, dd, n % 2 ? P.roof : 0x6e4632); }
  // the chimney: bricks up through the roof, a cap on top
  g.box(9, H - 4, -8, 13, H + 18, -4, (i, j, k) => ((j + (i + k) % 2) % 3 === 0 ? 0x7d3a2a : hash3(i, j, k, seed) < 0.3 ? 0xa24c36 : 0x9a4532));
  g.box(8, H + 19, -9, 14, H + 19, -3, 0x5a5552);
  g.box(-10, H + 3, D + 3, 10, H + 8, D + 3, P.white);   // the sign board (the word: world3.js)
  return g;
}
function trailSign(seed) {   // a post with a map board
  const g = new VoxelGrid(0.05, seed);
  for (const x of [-9, 9]) g.box(x - 1, 0, -1, x + 1, 30, 1, P.woodDark);
  g.box(-12, 16, 0, 12, 32, 1, P.wood); g.box(-10, 18, 2, 10, 30, 2, (i, j) => ((i * 3 + j * 2) % 11 === 0 ? 0x3a86ff : (i + j) % 7 === 0 ? 0x6a9a3a : 0xf0e6c8));
  g.box(-13, 33, -2, 13, 34, 3, P.roof);
  return g;
}

// ---------------------------------------------------------------- the via ferrata, the lookout
function ladder(seed) {   // 1 m of iron ladder: two rails 0.4 m apart, rungs every 0.25 m, the brackets to the rock behind (−z)
  const g = new VoxelGrid(0.05, seed);
  for (const x of [-4, 4]) g.box(x, 0, 0, x, 19, 0, P.iron);
  for (let j = 2; j < 20; j += 5) g.box(-4, j, 0, 4, j, 0, P.ironLight);
  for (const j of [3, 15]) for (const x of [-4, 4]) g.box(x, j, -3, x, j, -1, P.iron);
  return g;
}
function rung(seed) {   // a staple to step / hold on
  const g = new VoxelGrid(0.05, seed);
  g.box(-3, 0, 0, 3, 0, 0, P.ironLight); g.box(-3, 0, -3, -3, 0, -1, P.iron); g.box(3, 0, -3, 3, 0, -1, P.iron);
  return g;
}
function cablePost(seed) {   // a short iron post with an eye for the steel cable
  const g = new VoxelGrid(0.05, seed);
  g.box(0, 0, -2, 0, 3, 0, P.iron); g.box(-1, 3, 0, 1, 5, 0, P.ironLight); g.box(0, 4, 0, 0, 4, 0, null);
  return g;
}
// the resting ledge of the via ferrata: 0.5 m of it – an iron frame with a grate floor (its top at y 0), a railing at the front
// (+z, away from the rock), brackets down to the rock behind (−z)
function ferrataGrate(seed) {
  const g = new VoxelGrid(0.05, seed);
  g.box(-5, -1, -8, 5, -1, 8, (i, j, k) => (i % 2 === 0 || k % 3 === 0 ? P.iron : null));   // the grate
  for (const k of [-8, 8]) g.box(-5, -2, k, 5, -1, k, P.iron);                                 // the frame
  for (const i of [-5, 5]) g.box(i, -2, -8, i, -1, 8, P.iron);
  for (const i of [-5, 5]) { g.box(i, 0, 8, i, 18, 8, P.iron); g.line([i, -2, 6], [i, -12, -8], P.iron); }   // the railing's posts, the brackets
  g.box(-5, 18, 8, 5, 18, 8, P.ironLight); g.box(-5, 10, 8, 5, 10, 8, P.ironLight);           // the rails
  return g;
}
// the board at the foot of the via ferrata: two posts, a little roof (the board's text: world3.js)
function ferrataSign(seed) {
  const g = new VoxelGrid(0.05, seed);
  for (const x of [-11, 11]) g.box(x - 1, 0, -1, x + 1, 36, 1, P.woodDark);
  g.box(-13, 16, -1, 13, 34, -1, P.wood);
  for (let n = 0; n < 3; n++) g.box(-14 + n, 37 + n, -4 + n, 14 - n, 37 + n, 3 - n, n % 2 ? P.roof : 0x6e4632);
  return g;
}
// a short post at the plateau's edge for the chain (the via ferrata's exit)
function chainPost(seed) {
  const g = new VoxelGrid(0.05, seed);
  g.box(-1, 0, -1, 1, 16, 1, P.iron); g.box(-2, 17, -2, 2, 18, 2, P.ironLight); g.box(0, 14, 2, 0, 15, 2, P.ironLight);
  return g;
}
// a wooden lookout (0.1 m voxels, the tower's centre at 0): stone footings, four posts with cross braces, a platform at 3.5 m
// (railing, a bench on the north side, a coin telescope, a panorama board); two flights of stairs from the south (the foot
// 7.6 m out), a landing between them at 1.75 m, handrails on both sides. The roof: lookout_roof (on its own: it fades when
// Petyus is up there). The walkable surfaces in the game: world3.js (HIKE.decks) – keep the two in step
export const LOOKOUT_DIM = { R: 1.65, PL: 3.5, foot: 7.6, land0: 4.22, land1: 5.22, top: 1.84, half: 0.5, rise: 0.25, run: 0.34 };
function lookout(seed) {
  const g = new VoxelGrid(0.1, seed);
  const R = 16, PL = 35, TOP = 57, E = 18;
  const stone = (i, j, k) => P.rock[(Math.abs(i * 7 + j * 3 + k * 5)) % 4];
  for (const [x, z] of [[-R, -R], [R, -R], [-R, R], [R, R]]) { g.box(x - 2, 0, z - 2, x + 2, 2, z + 2, stone); g.box(x - 1, 3, z - 1, x + 1, TOP, z + 1, P.woodDark); }
  for (const s of [-1, 1]) {   // the cross braces (an X on each side), the ring beam under the floor
    g.line([-R, 5, s * R], [R, PL - 3, s * R], P.wood); g.line([R, 5, s * R], [-R, PL - 3, s * R], P.wood);
    g.line([s * R, 5, -R], [s * R, PL - 3, R], P.wood); g.line([s * R, 5, R], [s * R, PL - 3, -R], P.wood);
    g.box(-E, PL - 4, s * E, E, PL - 3, s * E, P.woodDark); g.box(s * E, PL - 4, -E, s * E, PL - 3, E, P.woodDark);
  }
  g.box(-E, PL - 2, -E, E, PL - 1, E, (i, j, k) => (i % 3 === 0 ? P.woodDark : (i + k) % 7 === 0 ? P.woodLight : P.wood));   // the floor (its top at 3.5 m)
  // the railing: posts, a top and a middle rail; the opening at the top of the stairs (south)
  const open = (x) => Math.abs(x) <= 6;
  for (let x = -E; x <= E; x += 4) for (const s of [-1, 1]) { g.box(s * E, PL, x, s * E, PL + 9, x, P.woodDark); if (!(s > 0 && open(x))) g.box(x, PL, s * E, x, PL + 9, s * E, P.woodDark); }
  for (const s of [-1, 1]) for (const j of [PL + 4, PL + 9]) {
    g.box(s * E, j, -E, s * E, j, E, P.wood); g.box(-E, j, -E, E, j, -E, P.wood);
    g.box(-E, j, E, -7, j, E, P.wood); g.box(7, j, E, E, j, E, P.wood);
  }
  // a bench along the north rail, a coin telescope in the south-east corner, a panorama board on the west rail
  g.box(-9, PL + 4, -16, 9, PL + 4, -13, P.woodLight); for (const x of [-8, 8]) g.box(x, PL, -15, x, PL + 3, -14, P.woodDark); g.box(-9, PL + 5, -17, 9, PL + 8, -17, P.wood);
  g.box(13, PL, 13, 13, PL + 10, 13, P.iron); g.box(12, PL + 11, 12, 15, PL + 13, 15, 0x2f6f4c); g.box(13, PL + 12, 16, 14, PL + 12, 17, 0x1b1b1b); g.box(12, PL + 11, 11, 15, PL + 13, 11, 0x1b1b1b);
  for (const z of [-5, 5]) g.box(-17, PL, z, -17, PL + 7, z, P.woodDark);
  g.box(-17, PL + 8, -7, -16, PL + 11, 7, (i, j, k) => (i === -16 ? ((j * 5 + k * 3) % 9 === 0 ? 0x3a86ff : (j + k) % 6 === 0 ? 0x6a9a3a : 0xf0e6c8) : P.wood));
  // the stairs: two flights (7 steps of 0.25 m each), the landing between them; stringers, handrails
  const D = LOOKOUT_DIM, VZ = (m) => Math.round(m * 10), VY = (m) => Math.round(m * 10);
  const flight = (z0, y0) => {   // z0: where it starts (its low end, south), y0: its height there; it climbs northwards
    for (let n = 0; n < 7; n++) {
      const k1 = VZ(z0 - n * D.run) - 1, k0 = VZ(z0 - (n + 1) * D.run), j = VY(y0 + (n + 1) * D.rise) - 1;
      g.box(-5, j - 1, k0, 5, j, k1, (i) => (i === -5 || i === 5 ? P.woodDark : P.wood));
      if (n % 2 === 0) for (const x of [-6, 6]) g.box(x, VY(y0 + n * D.rise), k1, x, VY(y0 + n * D.rise) + 9, k1, P.woodDark);   // the handrail's posts
    }
    const zt = z0 - 7 * D.run, yt = y0 + 7 * D.rise;
    for (const x of [-6, 6]) {
      g.line([x, VY(y0), VZ(z0)], [x, VY(yt) - 1, VZ(zt)], P.woodDark);                                      // the stringer
      g.line([x, VY(y0) + 9, VZ(z0)], [x, VY(yt) + 9, VZ(zt)], P.wood);                                      // the handrail
    }
  };
  flight(D.foot, 0); flight(D.land0, D.rise * 7);
  const lj = VY(D.rise * 7) - 1;
  g.box(-6, lj - 1, VZ(D.land0), 6, lj, VZ(D.land1) - 1, (i, j, k) => (k % 3 === 0 ? P.woodDark : P.wood));   // the landing
  for (const x of [-6, 6]) { for (const z of [D.land0, D.land1]) g.box(x, 0, VZ(z), x, lj + 9, VZ(z), P.woodDark); g.box(x, lj + 9, VZ(D.land0), x, lj + 9, VZ(D.land1), P.wood); }
  for (const x of [-6, 6]) g.box(x, 0, VZ(6.4), x, VY(0.85), VZ(6.4), P.woodDark);   // a prop under each flight
  for (const x of [-6, 6]) g.box(x, 0, VZ(3.0), x, VY(2.6), VZ(3.0), P.woodDark);
  return g;
}
// the lookout's roof (the same origin as the tower; starts at 5.5 m): a ring beam, a shingled pyramid, a flagpole with a flag
function lookoutRoof(seed) {
  const g = new VoxelGrid(0.1, seed);
  const R = 16, TOP = 57, E = 18;
  for (const s of [-1, 1]) { g.box(-E, TOP - 2, s * E, E, TOP - 1, s * E, P.woodDark); g.box(s * E, TOP - 2, -E, s * E, TOP - 1, E, P.woodDark); }
  for (let n = 0; n < 11; n++) g.box(-R - 5 + n * 2, TOP + n, -R - 5 + n * 2, R + 5 - n * 2, TOP + n, R + 5 - n * 2, (i, j, k) => ((i + k + n) % 4 === 0 ? 0x4a2e20 : n % 2 ? P.roof : 0x6e4632));
  g.box(0, TOP + 11, 0, 0, TOP + 24, 0, P.ironLight);
  for (let j = 0; j < 6; j++) g.box(1, TOP + 18 + j, 0, 8, TOP + 18 + j, 0, j < 2 ? 0x4a8a3a : j < 4 ? 0xf3f1ec : 0xc8302a);   // (red, white, green)
  return g;
}

export const HIKE_CATALOG = [
  { id: 'autumn_tree', name: 'Őszi lombos fa', cat: 'Túra', variants: 4, build: autumnTree, collider: { r: 0.35, h: 6 }, desc: 'Bükk / tölgy őszi lombbal: sárga, narancs, vörös, rozsda; alatta már hullott levelek.', use: 'A völgy lejtőin' },
  { id: 'autumn_bush', name: 'Őszi bokor', cat: 'Túra', variants: 3, build: autumnBush, collider: { r: 0.5, h: 0.8 }, desc: 'Sárguló, pirosló bokor; némelyiken bogyók (galagonya, kökény).', use: 'Az ösvény és a patak mellett' },
  { id: 'rock_big', name: 'Nagy kő', cat: 'Túra', variants: 4, build: rockBig, collider: { r: 0.8, h: 1.0 }, desc: 'Mohás szikladarab.', use: 'A patakparton, a szurdokban' },
  { id: 'step_stone', name: 'Lépőkő', cat: 'Túra', variants: 3, build: stepStone, collider: null, desc: 'Lapos kő a patakban – a teteje épp a víz fölött.', use: 'Az átkelőknél' },
  { id: 'fallen_log', name: 'Kidőlt fatörzs', cat: 'Túra', variants: 2, build: fallenLog, collider: { hx: 1.2, hz: 0.25, h: 0.5 }, desc: 'Mohás, korhadó rönk.', use: 'Az erdőben' },
  { id: 'leaf_pile', name: 'Avarkupac', cat: 'Túra', variants: 4, build: leafPile, collider: null, noShadow: true, desc: 'Összefújt őszi levelek.', use: 'Az ösvény mellett' },
  { id: 'mushroom', name: 'Gomba', cat: 'Túra', variants: 2, build: mushroom, collider: null, noShadow: true, desc: 'Piros, fehér pöttyös (légyölő) vagy barna gombák.', use: 'Az erdő alján' },
  { id: 'log_bench', name: 'Rönkpad', cat: 'Túra', variants: 1, build: logBench, collider: { hx: 0.9, hz: 0.25, h: 0.5 }, desc: 'Félbevágott rönk két tönkön; az ülés 45 cm magasan.', use: 'A tisztáson' },
  { id: 'log_table', name: 'Rönkasztal', cat: 'Túra', variants: 1, build: logTable, collider: { hx: 0.9, hz: 0.4, h: 0.8 }, desc: 'Vastag deszkalap rönklábakon.', use: 'A tisztáson' },
  { id: 'fire_pit', name: 'Tűzrakó hely', cat: 'Túra', variants: 1, build: firePit, collider: { r: 0.65, h: 0.3 }, desc: 'Kőkör, keresztbe rakott hasábok, hamu, parázs.', use: 'A tisztás közepén' },
  { id: 'kiosk', name: 'Faházikós büfé', cat: 'Túra', variants: 1, build: kiosk, collider: { hx: 2.1, hz: 1.6, h: 2.8 }, desc: 'Gerendaház széles pultablakkal, elöl nagy pulttal, piros-fehér csíkos ponyvával, nyeregtetővel, füstölgő téglakéménnyel, táblával.', use: 'A tisztás szélén' },
  { id: 'trail_sign', name: 'Túratábla', cat: 'Túra', variants: 1, build: trailSign, collider: { hx: 0.6, hz: 0.1, h: 1.7 }, desc: 'Térképes tábla két oszlopon, tetővel.', use: 'A túrakezdésnél' },
  { id: 'ladder', name: 'Vaslétra (1 m)', cat: 'Túra', variants: 1, build: ladder, collider: null, desc: 'Via ferrata létradarab, konzolokkal a sziklához.', use: 'A sziklafalon' },
  { id: 'rung', name: 'Kapaszkodó vas', cat: 'Túra', variants: 1, build: rung, collider: null, noShadow: true, desc: 'U alakú vas: lépni és kapaszkodni.', use: 'A sziklafalon' },
  { id: 'cable_post', name: 'Kötéltartó', cat: 'Túra', variants: 1, build: cablePost, collider: null, noShadow: true, desc: 'Vasoszlop szemmel a sodronykötélnek.', use: 'A sziklafal peremén' },
  { id: 'ferrata_grate', name: 'Pihenőpárkány (0,5 m)', cat: 'Túra', variants: 1, build: ferrataGrate, collider: null, desc: 'Via ferrata pihenő: vasrács, elöl korlát, konzolok a sziklához.', use: 'A sziklafal közepén' },
  { id: 'ferrata_sign', name: 'Via ferrata tábla', cat: 'Túra', variants: 1, build: ferrataSign, collider: { hx: 0.6, hz: 0.1, h: 1.8 }, desc: 'Tábla két oszlopon, kis tetővel – az útvonal adatai, figyelmeztetés.', use: 'A via ferrata alján' },
  { id: 'chain_post', name: 'Láncoszlop', cat: 'Túra', variants: 1, build: chainPost, collider: null, noShadow: true, desc: 'Rövid vasoszlop a peremkorlát láncának.', use: 'A fennsík peremén' },
  { id: 'lookout', name: 'Kilátó', cat: 'Túra', variants: 1, build: lookout, collider: null, desc: 'Fa kilátó kőalapon: négy oszlop keresztmerevítéssel, 3,5 m-es pihenő korláttal, paddal, távcsővel és panorámatáblával; délről két lépcsőszakasz, köztük pihenő, kétoldalt kapaszkodó.', use: 'A fennsíkon' },
  { id: 'lookout_roof', name: 'A kilátó teteje', cat: 'Túra', variants: 1, build: lookoutRoof, collider: null, desc: 'Zsindelyes gúlatető koszorúgerendával, a csúcsán zászló.', use: 'A kilátón' },
];
// into the object catalogue (getGeometry, the catalogue page) – once this file is loaded (part 3 / designterv.html)
if (!CATALOG.some((d) => d.id === HIKE_CATALOG[0].id)) CATALOG.push(...HIKE_CATALOG);
