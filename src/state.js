// Petyus kalandjai – state: Közös játékállapot (G) és a fő objektumok (labda, roller, listák).
import * as THREE from 'three';
import { V3 } from './util.js';

// the series: 12 episodes, one per month, starting with August. Only the `ready` ones can be played (for now: August).
// art = one panel of a 2×2 season image (public/evszak-nyar.webp: cycling · mountain hike / beach · scooters in the park;
// public/evszak-osz-tel.webp: autumn hike · autumn cycling / sledding · ice skating;
// public/evszak-tel-tavasz.webp: snowball fight · snowdrops / blossoms · picnic), or a whole picture of its own (art: { img }
// without col / row – public/evszak-szeptember.webp: the family on the way to school); without art: a month icon on a seasonal gradient.
// need + from: the episode opens with `need` ⭐ from parts 1 … `from` together (September: 15, October: 25, November: 35;
// on the dev server all open – menu.js epUnlocked).
// The start screen's background is the cover image (public/kezdokep.webp).
export const SERIES = 'Petyus kalandjai';
const NYAR = 'evszak-nyar.webp', OSZTEL = 'evszak-osz-tel.webp', TAVASZ = 'evszak-tel-tavasz.webp', SZEPT = 'evszak-szeptember.webp';
export const EPISODES = [
  { n: 1, month: 'Augusztus', day: 'Vasárnap', sub: 'Egy nap a parkban', art: { img: NYAR, col: 1, row: 1 }, ready: true },
  { n: 2, month: 'Szeptember', sub: 'Otthon és iskola', art: { img: SZEPT }, need: 15, from: 1 },   // opens with 15 ⭐ from part 1 (ep2/ep2.js); a whole picture of its own: the family on the way to school
  { n: 3, month: 'Október', sub: 'Túra a szurdokban', art: { img: OSZTEL, col: 0, row: 0 }, need: 25, from: 2 },   // opens with 25 ⭐ from parts 1–2 together (ep3/ep3.js)
  { n: 4, month: 'November', sub: 'Biciklitúra a Duna-parton', art: { img: OSZTEL, col: 1, row: 0 }, need: 35, from: 3 },   // opens with 35 ⭐ from parts 1–3 together (ep4/ep4.js)
  { n: 5, month: 'December', sub: 'Szánkódomb és adventi vásár', art: { img: OSZTEL, col: 0, row: 1 }, need: 45, from: 4 },   // opens with 45 ⭐ from parts 1–4 together (ep5/ep5.js)
  { n: 6, month: 'Január', art: { img: OSZTEL, col: 1, row: 1 } },
  { n: 7, month: 'Február', art: { img: TAVASZ, col: 0, row: 0 } },
  { n: 8, month: 'Március', art: { img: TAVASZ, col: 1, row: 0 } },
  { n: 9, month: 'Április', art: { img: TAVASZ, col: 0, row: 1 } },
  { n: 10, month: 'Május', art: { img: TAVASZ, col: 1, row: 1 } },
  { n: 11, month: 'Június', art: { img: NYAR, col: 1, row: 0 } },
  { n: 12, month: 'Július', art: { img: NYAR, col: 0, row: 1 } },
];
export const EPISODE = EPISODES[0];   // the one this build plays

// shared, reassigned-from-anywhere game state (was module-level 'let's in game.js)
export const G = {
  clockT: 0,   // util.js
  viewSize: 9,   // scene.js
  viewSizeTarget: 9,   // scene.js
  zoomOverride: 0,   // scene.js
  muted: false,   // audio.js
  toastT: 0,   // ui.js
  bigT: 0,   // ui.js
  kickPressed: false,   // input.js
  kickReleased: false,   // input.js
  petya: undefined,   // state.js
  angi: undefined,   // state.js
  petike: undefined,   // state.js
  rollerModel: undefined,   // state.js
  mode: 'loading',   // state.js – loading | title | intro | play
  score: 0,   // state.js
  goalLock: 0,   // state.js
  charging: false,   // player.js
  kickPower: 0,   // player.js
  kickDone: false,   // player.js
  pstate: 'free',   // activities/drinking.js
  usePressed: false,   // activities/drinking.js
  drinkT: 0,   // activities/drinking.js
  gulpT: 0,   // activities/drinking.js
  rollerCol: null,   // activities/drinking.js
  lastKick: null,   // activities/drinking.js
  qPressed: false,   // activities/juggle.js
  petyaMode: 'bench',   // dad.js
  pan: { x: 0, z: 0, t: 99 },   // input.js – looking around: camera offset dragged with the mouse / one finger; t = s since the last drag
  zoom: 1,   // input.js – the player's own zoom on top of what the scene asks for (smaller = closer)
  paused: false,   // mischief.js – the journal is open
};

// ---------------------------------------------------------------- game state
export let rigs = {};
// the scooter model's scale (roller_kicsi.glb); the rider's stance (RIDE_SKINNED in roller.js) is fitted to it
export const ROLLER_SCALE = 0.84;
export const roller = { group: new THREE.Group(), pos: new V3(), heading: 0, path: null, speed: 1.6, t: 0, rider: null, lean: 0, weaveAmp: 0 };
export const ball = { mesh: null, pos: new V3(0, -10, 0), vel: new V3(), r: 0.17, active: false, scale: 1, hitCd: 0 };

export const npcs = [], animals = [], pigeons = [], cars = [];

