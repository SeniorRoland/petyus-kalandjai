// Petyus kalandjai – 5. rész: az adventi vásár (Tököl főtere, este) – a pálya adatai (tiszta adat).
// Északon a templom, előtte a színpad és a nagy adventi koszorú; középen a karácsonyfa padokkal; körülötte két sor faházas bódé;
// keleten a korcsolyapálya a Mikulással; nyugaton a parkoló (érkezés, indulás) és az élő betlehem. Dél (a kamera felé) nyitott.
// Koordináták: x kelet, z dél, méterben. Terv: docs/terv-5-resz-december.md
export const BOUNDS = { x0: -46, x1: 46, z0: -36, z1: 34 };
// the square's cobbles (inside it); round it trodden snow
export const SQUARE = { x0: -31, x1: 43, z0: -24, z1: 22 };
// the church (north): its front at z0's south side, the tower in the middle
export const CHURCH = { x: 0, z: -29, w: 16, d: 10, tower: 22 };
// the stage before the church, the big Advent wreath beside it (west)
export const STAGE = { x: 0, z: -20.5, w: 11, d: 5, h: 0.8 };
export const WREATH = { x: -10, z: -18.5 };
// the Christmas tree (12 m), benches round it facing it
export const TREE = { x: 0, z: -3, h: 12 };
export const TREE_BENCHES = [[-6.5, -3, Math.PI / 2], [6.5, -3, -Math.PI / 2], [0, 3.5, Math.PI], [-4.6, 1.6, Math.PI * 0.75], [4.6, 1.6, -Math.PI * 0.75]];
// the stalls: [x, z, facing (heading of the counter's side), what it sells] – the north row faces south (the camera), the south
// row north (their backs to the camera: low), the side ones face the middle
export const STALLS = [
  [-21, -12, 0, 'langos'], [-14, -12, 0, 'kurtos'], [-7.2, -12, 0, 'forralt'], [7.2, -12, 0, 'mezeskalacs'], [14, -12, 0, 'jatek'], [21, -12, 0, 'gesztenye'],
  [-21, 11, Math.PI, 'celbadobo'], [-14, 11, Math.PI, 'kezmuves'], [14, 11, Math.PI, 'gyertya'], [21, 11, Math.PI, 'vattacukor'],
  [-26.5, -3.5, Math.PI / 2, 'fagyongy'], [-26.5, 2.5, Math.PI / 2, 'sajt'],
];
export const STALL_W = 3.4, STALL_D = 2.2;
// the skating rink (east): ice inside, boards round it, its gate on the west side; Santa on his throne north of it
export const RINK = { x0: 26, x1: 42, z0: -8, z1: 5, gate: [-2.2, 0.2] };   // (gate: z-range on the west board)
export const SANTA = { x: 34, z: -12.2, h: 0 };
// the car park (west) and the family's car; START beside its doors (arriving)
export const PARKING = { x0: -45, x1: -33, z0: -6, z1: 18 };
export const CAR = { x: -39, z: 8, h: Math.PI / 2 };
export const START = { x: -37, z: 5.5, h: Math.PI / 2 };
export const EXIT = [-60, 40];   // (where the car drives off to)
// the live nativity scene (north-west): the stable facing south, the donkey's pen beside it
export const NATIVITY = { x: -27, z: -19, w: 7, d: 4 };
export const PEN = { x0: -36, x1: -31, z0: -22, z1: -16 };
// the street lamps
export const LAMPS = [[-30, -22], [-30, 18], [-10, 20], [10, 20], [25, 20], [42, 20], [42, -22], [18, -21], [-18, -21], [-31.5, 0], [22.5, 0]];
// the walkers' paths: points on the open cobbles and the edges between them (clear lines – no stall, bench or tree between)
export const WAYS = {
  p: [[-30, -6], [-30, 6], [-20, -7], [-10, -7], [0, -9.5], [10, -7], [20, -7], [-20, 6.5], [-10, 7], [0, 7.5], [10, 7], [20, 6.5],
    [-10, -0.5], [10, -0.5], [24, -7], [24, 6.5], [0, -16], [-10, -16], [10, -16], [-24, -16], [24, -15], [-10, 16], [10, 16], [0, 17], [-24, 16], [30, 16], [30, -16], [-34, 2]],
  e: [[0, 1], [0, 2], [1, 7], [2, 3], [3, 4], [4, 5], [5, 6], [7, 8], [8, 9], [9, 10], [10, 11], [3, 12], [8, 12], [5, 13], [10, 13], [6, 14], [11, 15], [14, 15],
    [4, 16], [16, 17], [16, 18], [17, 19], [18, 20], [0, 19], [14, 20], [8, 21], [10, 22], [21, 23], [22, 23], [21, 24], [1, 24], [22, 25], [15, 25], [14, 26], [20, 26], [0, 27], [1, 27], [17, 3], [18, 5]],
};
