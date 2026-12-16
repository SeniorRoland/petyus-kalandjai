// Petyus kalandjai – 5. rész (December – szánkódomb): a pálya adatai (tiszta adat, Node-ban is betölthető).
// Északon a domb teteje (9 m), dél felé lejt a domb lábáig; rajta két szánkópálya (nyugaton a szelíd, keleten a meredek, buckával),
// fenyves a két oldalán. A domb lábánál (dél) a befagyott tavacska (DK), a büfé padokkal, a parkoló (DNy, rajt).
// (A délkeleti kamera így a lejtőt szemből látja: a magas dolgok északon vannak.)
// Koordináták: x kelet, z dél, méterben. Terv: docs/terv-5-resz-december.md

export const BOUNDS = { x0: -62, x1: 62, z0: -52, z1: 40 };

// the hill: its top (flat) north of topZ at height h, its foot at footZ; across x its full height inside ±core, falling off to
// ±edge (the sides: walkable too)
export const HILL = { topZ: -36, footZ: 6, h: 9, core: 40, edge: 55 };
// the sled runs [x of the centre line, half width]: packed snow from the top to the foot (and a bit out onto the flat)
export const RUNS = [{ x: -18, w: 2.6, name: 'szelíd' }, { x: 18, w: 2.6, name: 'meredek' }];
export const RUN_Z = [-38, 12];
// the bump on the steep run (a jump): across the run at z, its height and half length
export const BUMP = { x: 18, z: -8, h: 0.75, len: 2.4 };
// the frozen pond at the foot (south-east): ice a step lower than the snow; an irregular outline round an ellipse (its radius
// wobbles with the angle: pondR in terrain5.js), skaters on it
export const POND = { x: 33.5, z: 26, rx: 12, rz: 8 };
// the snack hut at the foot (its counter to the south: the camera), benches beside it
export const KIOSK = { x: -6, z: 20, rot: 0 };
export const BENCHES = [[-12, 24.5, 0], [-0.5, 24.5, 0], [4, 17, -Math.PI / 2], [-5.5, 30.6, Math.PI], [1.5, 30.2, Math.PI], [8.6, 26.5, -Math.PI / 2], [-11.5, 32, Math.PI]];
// the vendor's stall in the open beside the hut (east of it): a long table – the chimney cake grill, the chestnut roaster, the
// mulled wine pot, the tea urn, the coffee machine – the vendor behind it (north), facing south (the buyers, the camera)
export const STALL = { x: -0.6, z: 20.1, len: 3.8 };
// the rest area south of the hut: a campfire ring with log benches, fire baskets to warm hands at, standing tables
export const FIRE_PIT = [-15.5, 28.5];
export const FIRE_BASKETS = [[-8, 28.2], [-1.5, 27.6], [5, 24.6]];
export const STAND_TABLES = [[-4.8, 26.4], [1.8, 25.4]];
export const REST = { x0: -21, x1: 11, z0: 14, z1: 35 };   // (kept clear of trees)
// the car park (south-west): the family's black estate car; START beside it
export const PARKING = { x0: -60, x1: -42, z0: 18, z1: 36 };
export const CAR = { x: -56, z: 27, h: Math.PI / 2 };
export const START = { x: -50, z: 27, h: Math.PI * 0.75 };
// the trodden paths in the snow: the car park → the hut → the foot of both runs
export const PATHS = [[[-46, 27], [-30, 24], [-14, 22], [-6, 23], [6, 20], [18, 13]], [[-14, 22], [-18, 13]]];
// the finish flags at the runs' foot
export const FLAGS = [[-18, 9], [18, 9]];
// Lili with her sled at the top of the steep run
export const LILI = { x: 21.5, z: -37.5, h: Math.PI };
