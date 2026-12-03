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
function lookout(seed) {   // a wooden lookout: four posts, a platform at 3.5 m with a railing and a roof; the stairs up its south side
  const g = new VoxelGrid(0.1, seed);
  const R = 15, PL = 35;
  for (const [x, z] of [[-R, -R], [R, -R], [-R, R], [R, R]]) g.box(x - 1, 0, z - 1, x + 1, PL + 22, z + 1, P.woodDark);
  g.box(-R - 2, PL, -R - 2, R + 2, PL + 1, R + 2, (i, j, k) => (i % 3 === 0 ? P.woodDark : P.wood));
  for (const s of [-1, 1]) { g.box(-R - 2, PL + 9, s * (R + 2), R + 2, PL + 10, s * (R + 2), P.woodDark); g.box(s * (R + 2), PL + 9, -R - 2, s * (R + 2), PL + 10, R + 2, P.woodDark); }
  for (let x = -R; x <= R; x += 4) for (const s of [-1, 1]) { g.box(x, PL + 2, s * (R + 2), x, PL + 8, s * (R + 2), P.wood); g.box(s * (R + 2), PL + 2, x, s * (R + 2), PL + 8, x, P.wood); }
  g.box(-6, PL + 2, R + 2, 6, PL + 10, R + 2, null);   // the opening at the top of the stairs
  for (let n = 0; n < 9; n++) g.box(-R - 4 + n * 2, PL + 22 + n, -R - 4 + n * 2, R + 4 - n * 2, PL + 22 + n, R + 4 - n * 2, n % 2 ? P.roof : 0x6e4632);
  // the stairs: from the ground 7 m south of the tower up to the platform's south opening
  for (let s = 0; s < 14; s++) { const z = R + 2 + 30 - s * 2.2 | 0, y = Math.round(s * PL / 14); g.box(-5, y, z, 5, y + 1, z + 2, P.wood); g.box(-6, 0, z, -6, y + 1, z, s % 3 ? null : P.woodDark); }
  for (const x of [-6, 6]) g.line([x, 10, R + 32], [x, PL + 9, R + 3], P.woodDark);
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
  { id: 'lookout', name: 'Kilátó', cat: 'Túra', variants: 1, build: lookout, collider: { hx: 1.7, hz: 1.7, h: 5 }, desc: 'Fa kilátó: négy oszlop, 3,5 m-es pihenő korláttal és tetővel, a déli oldalán lépcső.', use: 'A fennsík szélén' },
];
// into the object catalogue (getGeometry, the catalogue page) – once this file is loaded (part 3 / designterv.html)
if (!CATALOG.some((d) => d.id === HIKE_CATALOG[0].id)) CATALOG.push(...HIKE_CATALOG);
