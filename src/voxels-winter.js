// Petyus kalandjai – a tél kellékei (5. rész: December) a voxel-katalógusban, „Tél” kategória.
// Like voxels-hike.js: it adds itself to CATALOG when loaded (part 5 and the catalogue page – the park never loads it).
import { CATALOG, PAL, VoxelGrid, hash3 } from './voxels.js';

const SNOW = [0xf6f9fc, 0xeaf1f7, 0xdfe8f1];
const snowC = (i, j, k, s) => SNOW[Math.floor(hash3(i, j, k, s) * SNOW.length)];
// snow on everything that faces the sky: every voxel with nothing above it turns white (prob), and some get a voxel more on top
function snowOn(g, seed, R, H, prob = 0.85, cap = 0.45, only = null) {
  const add = [], done = new Set();
  for (let i = -R; i <= R; i++) for (let k = -R; k <= R; k++) for (let j = H; j >= 0; j--) {
    if (!g.has(i, j, k)) continue;
    if (only && !only(i, j, k)) break;
    if (hash3(i, j, k, seed + 3) < prob) { g.set(i, j, k, snowC(i, j, k, seed), 'snow'); done.add(`${i},${j},${k}`); if (hash3(k, j, i, seed + 7) < cap) add.push([i, j + 1, k]); }
    break;   // (only the top voxel of each column)
  }
  for (const [i, j, k] of add) g.set(i, j, k, snowC(i, j, k, seed + 1), 'snow');
  // the lower tiers' upper faces too: a needle voxel with air above it, under the column's top (the tiers' shelves)
  for (let i = -R; i <= R; i++) for (let k = -R; k <= R; k++) for (let j = 0; j < H; j++) {
    if (!g.has(i, j, k) || g.has(i, j + 1, k) || done.has(`${i},${j},${k}`)) continue;
    if (hash3(i, j, k, seed + 11) < prob * 0.8 && (!only || only(i, j, k))) g.set(i, j, k, snowC(i, j, k, seed), 'snow');
  }
}
function snowPine(seed) {
  const g = CATALOG.find((d) => d.id === 'pine').build(seed);
  snowOn(g, seed, 12, 40, 0.8, 0.35);
  return g;
}
// a bare deciduous tree in winter: trunk, a few branches forking upwards, snow along their tops
function bareTree(seed) {
  const g = new VoxelGrid(0.15, seed), r = g.r, H = 12 + Math.floor(r() * 4);
  for (let j = 0; j <= H; j++) for (let i = 0; i <= 1; i++) for (let k = 0; k <= 1; k++) g.set(i, j, k, hash3(i, j, k, seed) < 0.3 ? PAL.barkDark : PAL.bark);
  const n = 5 + Math.floor(r() * 3);
  for (let b = 0; b < n; b++) {
    const a = b / n * Math.PI * 2 + r() * 0.7, d = 4 + r() * 3, h0 = H - 4 + Math.floor(r() * 5), h1 = H + 4 + r() * 5;
    const ex = Math.round(Math.cos(a) * d), ez = Math.round(Math.sin(a) * d);
    g.line([0, h0, 0], [ex, Math.round(h1), ez], PAL.bark);
    for (let t = 0; t < 2; t++) { const a2 = a + (t ? 0.7 : -0.7); g.line([ex, Math.round(h1), ez], [Math.round(ex + Math.cos(a2) * 2.5), Math.round(h1 + 2 + r() * 2), Math.round(ez + Math.sin(a2) * 2.5)], PAL.barkDark); }
  }
  snowOn(g, seed, 12, H + 14, 0.6, 0.2, (i, j) => j > 3);
  return g;
}
// a low bush under snow: a white mound with dark twigs showing through
function snowBush(seed) {
  const g = new VoxelGrid(0.1, seed), r = g.r;
  g.ellipsoid(0, 2, 0, 5 + r() * 1.5, 3.4, 4.5 + r(), (i, j, k) => (hash3(i, j, k, seed) < 0.18 && j < 4 ? 0x4b3a2a : snowC(i, j, k, seed)), 0.4);
  return g;
}

// a fire basket (tűzkosár): an iron basket of bars on three legs, logs in it, the embers glowing on top (the flames: fire5.js)
function fireBasket(seed) {
  const g = new VoxelGrid(0.05, seed), IRON = 0x2f2f33, IRON2 = 0x45454b;
  for (const a of [0, 2.1, 4.2]) g.line([Math.round(Math.cos(a) * 6), 0, Math.round(Math.sin(a) * 6)], [Math.round(Math.cos(a) * 4), 12, Math.round(Math.sin(a) * 4)], IRON);
  g.disc(0, 0, 6, 12, 13, IRON2);   // the bottom plate
  for (let t = 0; t < 16; t++) { const a = t / 16 * Math.PI * 2; g.line([Math.round(Math.cos(a) * 6), 13, Math.round(Math.sin(a) * 6)], [Math.round(Math.cos(a) * 8), 22, Math.round(Math.sin(a) * 8)], IRON); }   // the bars, widening upwards
  g.disc(0, 0, 8, 22, 22, IRON2, 7);   // the rim
  g.disc(0, 0, 6, 14, 17, (i, j, k) => (hash3(i, j, k, seed) < 0.5 ? 0x5a3a22 : 0x6e4a2c));   // the logs
  g.disc(0, 0, 6, 18, 19, (i, j, k) => [0xff7a1a, 0xffb02e, 0xd2421c, 0x3a2a22][Math.floor(hash3(i, j, k, seed + 1) * 4)]);   // the embers
  return g;
}
// a standing table (állóasztal): a round top on a pole, a heavy round foot; a ring of snow on the top's edge
function standTable(seed) {
  const g = new VoxelGrid(0.05, seed), WOOD = 0x8a6440, WOOD2 = 0x7a5634, IRON = 0x3a3a40;
  g.disc(0, 0, 5, 0, 0, IRON);
  g.box(-1, 1, -1, 0, 20, 0, IRON);
  g.disc(0, 0, 7, 21, 21, (i, j, k) => (hash3(i, j, k, seed) < 0.3 ? WOOD2 : WOOD));
  g.disc(0, 0, 7, 22, 22, (i, j, k) => (hash3(i, j, k, seed + 2) < 0.35 ? SNOW[0] : undefined), 5);
  return g;
}

export const WINTER_CATALOG = [
  { id: 'snow_pine', name: 'Havas fenyő', cat: 'Tél', variants: 4, build: snowPine, collider: { r: 0.2, h: 3 }, desc: 'A fenyő hósapkával: minden szintjének tetején hó.', use: 'A szánkódomb oldalán' },
  { id: 'bare_tree', name: 'Kopasz fa', cat: 'Tél', variants: 4, build: bareTree, collider: { r: 0.22, h: 3 }, desc: 'Lombtalan fa, az ágak tetején hó.', use: 'A domb lábánál, a parkoló mellett' },
  { id: 'snow_bush', name: 'Havas bokor', cat: 'Tél', variants: 3, build: snowBush, collider: { r: 0.5, h: 0.7 }, desc: 'Hó alatti bokor, kilógó ágakkal.', use: 'A domb lábánál, a tó partján' },
  { id: 'fire_basket', name: 'Tűzkosár', cat: 'Tél', variants: 1, build: fireBasket, collider: { r: 0.42, h: 1.1 }, desc: 'Vasrudakból hegesztett kosár három lábon, benne hasábok és izzó parázs (a lángokat a játék rajzolja).', use: 'A büfé körül, melegedőnek' },
  { id: 'stand_table', name: 'Állóasztal', cat: 'Tél', variants: 1, build: standTable, collider: { r: 0.38, h: 1.1 }, desc: 'Kerek fa lap egy vasoszlopon, a szélén egy kis hó.', use: 'A büfé előtt' },
];
if (!CATALOG.some((d) => d.id === WINTER_CATALOG[0].id)) CATALOG.push(...WINTER_CATALOG);
