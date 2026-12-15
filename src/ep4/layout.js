// Petyus kalandjai – 4. rész (November – biciklitúra a Duna-parton): a pálya adatai (tiszta adat, Node-ban is betölthető).
// Északról délre: a Duna (a víz z < −27) → ártéri erdő a stégekkel és a sáros ösvénnyel → a gát (tetején aszfaltos kerékpárút,
// 2,5 m magasan) → dűlőút a gát lábánál → felszántott föld. DNy-on a parkoló (rajt), DK-en a faluszél és a pumpapálya,
// ÉK-en a komp és a kilátó. (A délkeleti kamera így a gátat és az erdőt szemből látja: a magas dolgok északon vannak.)
// Koordináták: x kelet, z dél, méterben. Terv: docs/terv-4-resz-november.md

export const BOUNDS = { x0: -100, x1: 100, z0: -54, z1: 40 };   // (z0: a wide Danube – 27 m of water before the fog)

// the river: below WATER_Z the bank goes down to the bed; the water's surface
export const RIVER = { bankZ: -26.5, bedZ: -30, bedH: -1.5, level: -0.6 };
// the dike: the crest from z0 to z1 at h – on it the asphalt bike path (path0…path1, 3 m), a grass verge on the river side
// with the benches (off the path); the slopes: 5 m wide each (0.25 m per 0.5 m cell – walkable, rideable)
export const DIKE = { z0: -8, z1: -3.5, h: 2.5, slope: 5, path0: -6.8, path1: -3.8 };
// the farm track at the dike's foot (south side), from the car park to the village
export const TRACK = { x0: -80, x1: 64, z0: 2, z1: 3.6 };

// the car park (south-west): the family's black estate car, the bikes on its rack; START: beside it
export const PARKING = { x0: -97, x1: -80, z0: 8, z1: 24 };
// the parking bays: painted lines across a 5.2 m wide row along the west edge (x0 + 1 … x0 + 6.2), 2.6 m apart; the cars stand in
// the middle of a bay (BAYS: the bays' centres, z), nose to the east
export const BAY = { x: PARKING.x0 + 3.6, len: 5.2, w: 2.6, line0: PARKING.z0 + 1.5 };
export const BAYS = Array.from({ length: Math.floor((PARKING.z1 - 1.5 - BAY.line0) / BAY.w) }, (_, i) => BAY.line0 + (i + 0.5) * BAY.w);
export const CAR = { x: BAY.x, z: BAYS[2], h: Math.PI / 2 };   // (the family's car, in the third bay)
export const START = { x: -86.5, z: 15.2, h: Math.PI * 0.75 };
// the gravel ramp up the dike from the car park
export const RAMP = { x0: -86, x1: -82.5 };

// the forest trail: off the dike in the west, through the floodplain forest, back up in the east
export const TRAIL = [[-32, -5], [-31, -11], [-25, -16], [-14, -19], [-2, -17.5], [10, -20], [22, -18.5], [34, -21], [44, -17], [49, -12], [51, -5]];
// puddles on the trail [x, z, r] (mud with a film of water)
export const PUDDLES = [[-19, -18.2, 1.3], [4, -18.6, 1.1], [28, -19.8, 1.4], [46, -15, 1.0]];

// the fish fryer kiosk at the dike's north foot, a path down to it from the crest
export const KIOSK = { x: 8, z: -15.4, rot: Math.PI, pathX: 11.4 };   // (its counter to the north: the river; the path down from the dike beside it, at pathX)
// the kiosk's yard: flat gravel (its counter faces south), log tables with log benches on both sides of it
export const KIOSK_YARD = { x0: -1, x1: 19.5, z0: -18.4, z1: -13 };
// the fish tub beside the kiosk (east, in front of its side door) and the anglers' path from the bank up to it [x, z0, z1]
export const FISH_TUB = [12.7, -17.3];
// the frying stand in the open, west of the kiosk (the man stands here, his table north of him) [x, z]
export const FRY_STAND = [4.6, -16.5];
export const ANGLER_PATH = [9, -26.4, -19.2];
export const LOG_TABLES = [[1.6, -15.3], [14.2, -15.3], [17.6, -15.1]];
// the fishing piers [x0, x1, z0, z1] (planks over the water) and the ferry's landing
export const PIERS = [[-63, -61.4, -34, -26], [-51, -49.4, -33, -26]];
// the angler on the bank (life4.js; the reeds leave a gap for him) [x, out from the bank]
export const BANK_ANGLER = [30, 0.6];
export const FERRY = { x0: 66, x1: 70, z0: -31, z1: -26, raft: { x: 68, z: -34.5 } };
// the lookout on the forest's edge (its stairs come down southwards)
export const LOOKOUT = { x: 84, z: -21 };
// the forest's side paths: straight from the dike's foot to the ferry's landing and to the lookout's stairs [x, z from, z to]
export const SIDE_PATHS = [[68, -26, -13], [84, -13.4, -13], [9, -26.4, -19.2]];   // (the last: the anglers' path, ANGLER_PATH)

// the pump track: an oval ring of mounds (centre, radii, the ring's half width); the big jump at the east end
export const PUMP = { x: 77, z: 7.5, rx: 13, rz: 3.6, w: 1.2 };
// the village edge: low houses with gardens (x, z, w, d) – on the camera's side, so one storey only
export const VILLAGE = { x0: 64, x1: 100, z0: 20, z1: 40 };
export const HOUSES = [[70, 28, 7, 5.5], [82, 27.5, 6, 5.5], [94, 28.5, 6, 6], [76, 36.5, 6, 5], [89, 36.5, 7, 5]];
// the storks' nest on a wooden pole at the village's edge (fauna4.js: a pair clattering in it) [x, z, the nest's height]
export const STORK_NEST = { x: 65.5, z: 23.5, h: 7 };
// dense reed beds along the bank, out into the shallows (world4.js buildReedBeds) [x from, x to, how far out (m)]
export const REED_BEDS = [[-93, -80, 3.4], [-76, -66, 2.6], [-46, -33, 3.2], [-23, -11, 2.8], [14, 25, 3], [36, 50, 3.4], [53, 63, 2.4], [73, 92, 3]];
