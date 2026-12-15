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
// the frozen pond at the foot (south-east): an ellipse of ice a step lower than the snow
export const POND = { x: 26, z: 24, rx: 10, rz: 6.5 };
// the snack hut at the foot (its counter to the south: the camera), benches beside it
export const KIOSK = { x: -6, z: 20, rot: 0 };
export const BENCHES = [[-12, 24.5, 0], [-0.5, 24.5, 0], [4, 17, -Math.PI / 2]];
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
