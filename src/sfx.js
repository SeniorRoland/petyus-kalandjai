// Petyus kalandjai – sfx: a játék elnevezett hangeffektjei (szintetizálva) és a katalógusuk (a hangterv oldal is ebből játszik).
// Each sound is a small recipe over audio.js's building blocks: layered like a foley artist would – the body (a thump, a pitch),
// the texture (filtered noise: wood, water, cloth, air), the detail (a click, a ring, a squeak). Called inside soundAt() they
// come from that point of the world (pan + distance); otherwise straight to the effects bus.
import { fm, noise, pluck, sBark, sBell, sBird, sBounce, sCheer, sFart, sFlap, sGrowl, sHorn, sKick, sMeow, sPoof, sPop, sScreech, sSnore, sSting, sStep, sThunk, sWhistle, sweep, tone, trill } from './audio.js';

const R = (a, b) => a + Math.random() * (b - a);

// ---------------------------------------------------------------- UI / the game itself
export const pickup = () => { fm(660, 2, 0.8, 0.12, 0.05); fm(990, 2, 0.6, 0.14, 0.045, 0.06); };            // a thing in the hand (bloop-blip up)
export const putDown = () => { noise(0.04, 700, 1.4, 0.08); tone('sine', 520, 360, 0.09, 0.04); };            // set down (a soft tap)
export const denied = () => { tone('triangle', 260, 230, 0.08, 0.05); tone('triangle', 196, 180, 0.12, 0.05, 0.09); };   // can't (bonk-bonk)
export const click = () => { noise(0.006, 4200, 0.7, 0.16, 0, 'highpass'); tone('square', 1500, 900, 0.018, 0.025); };   // a switch, a button
export const beep = (f = 2300, n = 1, gap = 0.16) => { for (let i = 0; i < n; i++) tone('square', f, f, 0.075, 0.035, i * gap); };   // an appliance's beep
export const ding = () => { fm(1760, 2.01, 1.4, 1.1, 0.08); fm(3520, 1.5, 0.4, 0.5, 0.02); };                   // the microwave's bell
export const star = (i = 0) => { const f = 880 * Math.pow(1.26, i); fm(f, 3.5, 1, 0.5, 0.08); fm(f * 2, 2, 0.4, 0.3, 0.03, 0.03); };   // a star in the award
export const countdown = (go = false) => { if (go) { tone('square', 1320, 1320, 0.32, 0.05); fm(1320, 2, 1, 0.5, 0.06); } else { tone('square', 880, 880, 0.12, 0.045); fm(880, 2, 0.6, 0.2, 0.04); } };
export const boing = (up = true) => { const f0 = up ? 260 : 520, f1 = up ? 620 : 240; tone('sine', f0, f1, 0.16, 0.06); tone('triangle', f0 * 2, f1 * 2, 0.12, 0.02); };   // a jump
export const whoosh = (dur = 0.35, vol = 0.12) => sweep(dur, 500, 2400, 1.2, vol, 0, 'bandpass', 'pink', dur * 0.6);   // something rushing past
export const thud = (v = 1) => { tone('sine', 120, 50, 0.14, 0.12 * v); noise(0.1, 260, 0.9, 0.35 * v, 0, 'lowpass', 'brown'); noise(0.03, 1400, 1, 0.08 * v); };   // a body against a wall
export const tap = () => { tone('sine', 190, 120, 0.04, 0.035); noise(0.02, 900, 1.2, 0.03); };              // a little landing step
export const shove = () => { noise(0.12, 420, 1, 0.18, 0, 'bandpass', 'pink'); tone('sine', 140, 90, 0.08, 0.05); };   // pushed aside
export const whistleTune = () => { [784, 880, 988, 880, 784].forEach((f, i) => { tone('sine', f, f * 1.01, 0.15, 0.04, i * 0.18); noise(0.15, f, 6, 0.006, i * 0.18); }); };   // Petyus whistles innocently
export const sneeze = () => { sweep(0.35, 900, 2600, 1, 0.1, 0, 'bandpass', 'pink', 0.3); noise(0.18, 2200, 0.8, 0.3, 0.35); tone('sine', 720, 300, 0.2, 0.06, 0.35); };   // „haaa… PCHI!”
export const gulp = (low = 0) => { tone('sine', 270 - low * 20, 130, 0.08, 0.1); noise(0.05, 500, 2, 0.04, 0.02); };   // a swallow
export const crumb = () => { tone('sine', 1500, 1900, 0.045, 0.03); tone('sine', 1700, 2100, 0.04, 0.025, 0.06); noise(0.06, 5000, 1, 0.02); };   // crumbs scattered
export const coin = () => { fm(1320, 2.4, 1.2, 0.35, 0.06); fm(1760, 2.4, 1, 0.45, 0.05, 0.08); };          // a coin fished out
export const shutter = () => { noise(0.02, 3500, 1, 0.25); tone('square', 400, 300, 0.02, 0.03); noise(0.03, 1800, 1.2, 0.15, 0.07); };   // a camera (click-clack)
export const camBeep = () => { fm(1320, 2, 0.4, 0.07, 0.04); };                                                // the camera's countdown blip
export const scold = () => { tone('square', 220, 180, 0.12, 0.03); };                                         // „hey!” (a mistake noticed)
export const success = () => { fm(880, 2, 0.8, 0.18, 0.07); fm(1320, 2, 0.8, 0.25, 0.06, 0.08); };            // got it!
export const balloonGet = () => { sFlap(); tone('sine', 520, 780, 0.2, 0.05); fm(1040, 1.5, 0.5, 0.3, 0.02, 0.05); };   // a bunch of balloons in the hand
export const deflate = () => sweep(0.45, 900, 380, 3, 0.1, 0, 'bandpass', 'pink', 0.05);                    // pfff… (a balloon letting go)
export const bigPop = () => { noise(0.3, 1800, 0.4, 0.8); noise(0.15, 300, 0.8, 0.6, 0, 'lowpass', 'brown'); tone('square', 160, 60, 0.15, 0.15); };   // a big balloon bursting
export const gasp = () => sweep(0.3, 1200, 2600, 1, 0.06, 0, 'bandpass', 'pink', 0.25);                     // a sharp in-breath
export const hiss = () => { noise(0.55, 3400, 0.7, 0.18, 0, 'bandpass', 'pink'); noise(0.45, 5600, 1.2, 0.09, 0.05); };   // a cat hissing
export const rustleBush = () => { for (let i = 0; i < 5; i++) noise(R(0.08, 0.16), R(1500, 3200), 0.8, 0.07, i * 0.06, 'bandpass', 'pink'); };   // leaves (a bush, a tree)
export const landing = () => { noise(0.35, 1500, 0.8, 0.18, 0, 'bandpass', 'pink'); tone('sine', 140, 70, 0.1, 0.06); };   // landing in the grass
export const flock = () => { for (let i = 0; i < 6; i++) noise(0.25, R(600, 1100), 0.8, 0.09, i * 0.05, 'bandpass', 'pink'); for (let i = 0; i < 5; i++) sBird(R(0, 0.8)); };   // birds taking off
export const ouch = () => { thud(1.2); tone('square', 140, 70, 0.12, 0.05); };                               // kicked something hard
export const kickMiss = () => tone('sine', 300, 200, 0.06, 0.04);                                             // a swing at nothing
export const header = () => { tone('sine', 240, 160, 0.08, 0.2); noise(0.04, 900, 1, 0.08); };                    // the ball on the head
export const kidKick = () => sKick(0.3);
export const stack = (n = 0) => { fm(520 + n * 60, 2, 0.6, 0.15, 0.08); noise(0.03, 1200, 1, 0.05); };        // one more thing on dad's tower
export const tumble = () => { for (let i = 0; i < 5; i++) { tone('sine', R(180, 320), R(90, 140), 0.1, 0.06, i * 0.09); noise(0.06, R(600, 1400), 1, 0.08, i * 0.09); } tone('square', 300, 90, 0.4, 0.03); };   // the tower falls
export const kidsGoal = () => { noise(0.8, 900, 0.5, 0.12, 0, 'bandpass', 'pink'); for (let i = 0; i < 4; i++) tone('triangle', R(450, 700), R(600, 900), 0.2, 0.025, R(0, 0.4)); };   // the children's „GÓÓÓL!”
export const catMeow = () => sMeow();
export const carPass = () => sweep(1.4, 200, 420, 0.7, 0.07, 0, 'lowpass', 'brown', 0.6);                    // a car going by
export const spray = () => sweep(0.45, 3000, 5000, 0.6, 0.08, 0, 'highpass', 'white', 0.02);                  // whipped cream from the can
export const drawerInOut = () => { noise(0.15, 800, 1, 0.12, 0, 'bandpass', 'pink'); noise(0.12, 600, 1, 0.12, 0.35, 'bandpass', 'pink'); noise(0.03, 1500, 1, 0.06, 0.45); };
// ---------------------------------------------------------------- water
export const splash = (big = 1) => { sweep(0.45 * big, 2600, 600, 0.8, 0.22 * big, 0, 'bandpass', 'white', 0.01); noise(0.3 * big, 400, 0.8, 0.18 * big, 0, 'lowpass', 'brown'); for (let i = 0; i < 4 * big; i++) tone('sine', R(800, 1800), R(1600, 2600), 0.04, 0.03, R(0.05, 0.4 * big)); };
export const bigSplash = () => { splash(2); noise(1.2, 2200, 0.6, 0.18, 0.1, 'bandpass', 'pink'); };
export const plip = () => { tone('sine', R(900, 1400), R(1800, 2600), 0.05, 0.05); };                         // a drop
export const squirt = () => noise(0.18, 2600, 0.6, 0.05, 0, 'bandpass', 'white');                            // the jet out of the drinking fountain
export const tapRun = (v = 1) => { noise(0.42, 1800, 0.6, 0.035 * v, 0, 'bandpass', 'pink'); if (Math.random() < 0.4) plip(); };   // a tap running (repeated)
export const shower = () => noise(0.36, 3000, 0.5, 0.03, 0, 'bandpass', 'white');
export const flush = () => { tone('square', 900, 700, 0.05, 0.04); sweep(1.8, 700, 400, 0.5, 0.28, 0.1, 'bandpass', 'pink', 0.25); noise(1.2, 1600, 0.7, 0.1, 0.3); tone('sine', 260, 110, 1.3, 0.04, 0.2); noise(1.8, 2800, 1.2, 0.035, 1.6, 'bandpass', 'pink'); };
export const pee = (water = true) => (water ? noise(0.16, R(2200, 3000), 2.5, 0.07) : noise(0.16, R(600, 900), 1, 0.06));
export const pour = () => sweep(0.6, 500, 900, 0.6, 0.08, 0, 'bandpass', 'pink', 0.1);                       // a mug emptied
export const rinse = () => { noise(1.1, 1800, 0.6, 0.08, 0, 'bandpass', 'pink'); noise(0.6, 900, 0.8, 0.05, 0.4); };   // rinsing (a mug, a sponge)
export const spit = () => noise(0.25, 900, 0.8, 0.12, 0, 'bandpass', 'pink');
export const brush = () => noise(0.12, 3500, 1.5, 0.04);                                                       // toothbrushing (repeated)
export const coffee = () => { tone('square', 200, 180, 0.6, 0.015); sweep(0.6, 400, 800, 0.8, 0.05, 0, 'bandpass', 'pink', 0.1); };   // the coffee machine filling a mug
// ---------------------------------------------------------------- doors, furniture, the home
export const doorOpen = (size = 1) => { const f = 210 / size; tone('sawtooth', f, f * 1.25, 0.3, 0.012); noise(0.3, 600 / size, 4, 0.04); noise(0.015, 3000, 1, 0.08); };   // the latch, a little creak
export const doorClose = (size = 1) => { tone('sine', 110 / size, 60, 0.12, 0.09); noise(0.1, 380 / size, 1, 0.16, 0, 'lowpass', 'brown'); noise(0.015, 2600, 1, 0.1, 0.07); };   // the thud, the latch
export const door = (open, size = 1) => (open ? doorOpen(size) : doorClose(size));
export const slam = () => { thud(2); noise(0.04, 2200, 1, 0.2, 0.05); };                                       // a door slammed
export const cabinet = (open) => (open ? doorOpen(0.6) : doorClose(0.6));
export const fridge = (open) => { if (open) { noise(0.12, 300, 1, 0.08, 0, 'lowpass', 'pink'); tone('sine', 220, 180, 0.12, 0.04); } else { tone('sine', 130, 70, 0.1, 0.08); noise(0.08, 400, 1, 0.12, 0, 'lowpass', 'brown'); } };   // the seal sucks · the door bumps
export const drawer = (open = true) => { noise(open ? 0.18 : 0.12, open ? 800 : 600, 1, 0.12, 0, 'bandpass', 'pink'); noise(0.03, 1500, 1, 0.06, open ? 0.17 : 0.11); };
export const chairDrag = () => { trill('sawtooth', 95, 38, 0.8, 0.45, 0.04, 0, 700); noise(0.45, 900, 1.2, 0.06, 0, 'bandpass', 'pink'); };   // a chair scraping the floor
export const chairUp = () => { tone('triangle', 200, 140, 0.1, 0.07); noise(0.05, 700, 1, 0.06); };            // stepping onto a chair
export const chairDown = () => noise(0.12, 600, 1, 0.12, 0, 'bandpass', 'pink');
export const sitDown = (down = true) => { tone('sine', down ? 180 : 240, down ? 120 : 300, 0.15, 0.04); noise(0.12, 500, 1, 0.04, 0, 'bandpass', 'pink'); };
export const cloth = (long = false) => { noise(long ? 1.4 : 0.5, 1300, 0.5, 0.07, 0, 'bandpass', 'pink'); noise(long ? 1.1 : 0.4, 650, 0.7, 0.05, long ? 0.6 : 0.35, 'bandpass', 'pink'); };   // clothes, a blanket, a sheet
export const rummage = () => noise(R(0.12, 0.2), R(1800, 3300), 1, 0.05, 0, 'bandpass', 'pink');            // searching in things (repeated)
export const keys = () => { for (let i = 0; i < 4; i++) fm(R(2800, 4200), 1.41, 0.6, 0.1, 0.025, i * 0.05); };   // a bunch of keys
export const toiletSeat = (up) => { tone('sine', up ? 700 : 500, up ? 500 : 340, 0.05, 0.05); noise(0.03, 1200, 1, 0.06, 0.04); };
export const lampHum = () => { tone('sine', 100, 100, 0.5, 0.008); tone('sine', 200, 200, 0.5, 0.004); };
// ---------------------------------------------------------------- appliances
export const mwHum = () => { noise(0.55, 150, 0.9, 0.08, 0, 'bandpass', 'brown'); tone('sawtooth', 100, 100, 0.52, 0.014); tone('sine', 200, 200, 0.52, 0.016); };   // the microwave running (repeated)
export const mwDone = () => { for (let i = 0; i < 3; i++) { fm(1760, 2.01, 1, 0.3, 0.06, i * 0.35); tone('square', 1760, 1760, 0.06, 0.015, i * 0.35); } };
export const kettle = (k = 0) => { noise(0.3, 160 + k * 500, 0.8, 0.03 + k * 0.08, 0, 'bandpass', 'pink'); if (k > 0.55) tone('sine', 280 + Math.random() * 500, 200, 0.06, 0.03 * k); };   // heating, then bubbling (repeated, k 0 … 1)
export const kettleClick = () => { click(); noise(0.05, 2500, 1, 0.15); };
export const steam = (k = 1) => noise(0.2, 300 + k * 400, 0.7, 0.02, 0, 'bandpass', 'pink');
export const fryer = () => noise(1.2, 3000, 0.6, 0.05);                                                         // something burning in the pan
export const pcOn = () => { click(); fm(523, 2, 0.6, 0.5, 0.04, 0.2); fm(784, 2, 0.6, 0.6, 0.035, 0.35); };   // the computer's start-up chime
export const gameBlip = () => tone('square', 660, 990, 0.06, 0.02);                                            // a jump in the game on screen
export const fan = () => noise(0.45, 140, 0.9, 0.04, 0, 'bandpass', 'brown');                                   // a machine humming (washing machine …)
export const tvOn = () => { for (const [f, d] of [[392, 0], [523, 0.12], [659, 0.24], [784, 0.36]]) fm(f, 2, 0.5, 0.6, 0.035, d); };
export const tvChannel = () => { click(); noise(0.08, 3000, 0.5, 0.05, 0.02); };
export const tvCrowd = () => noise(0.7, 700 + Math.random() * 300, 0.4, 0.025, 0, 'bandpass', 'pink');           // the crowd on the TV (repeated)
export const tvGoal = (big = 1) => { noise(2.4 * big, 800, 0.3, 0.1 * big, 0, 'bandpass', 'pink'); noise(1.6, 1600, 0.5, 0.045, 0.3, 'bandpass', 'pink'); };
export const tvWhistle = () => trill('sine', 2800, 30, 0.7, 0.25, 0.02);
export const tvViolin = () => { const f = [523, 587, 659, 698, 784][Math.floor(Math.random() * 5)]; trill('sawtooth', f, 5.5, 0.15, 0.9, 0.012); };   // the series' violins
export const remote = () => { click(); tone('square', 1500, 1500, 0.03, 0.02, 0.02); };
export const alarm = () => { tone('square', 2350, 2350, 0.08, 0.1); tone('square', 1760, 1760, 0.08, 0.06); };   // the alarm clock (repeated)
// ---------------------------------------------------------------- people
export const scream = () => { trill('sawtooth', 1250, 9, 0.3, 0.5, 0.03, 0, 1800); tone('sine', 1200, 1700, 0.5, 0.05); tone('sine', 1500, 2000, 0.6, 0.04, 0.4); };   // „ÁÁÁÁ!” (mum on the chair)
export const gag = () => { noise(0.4, 300, 0.7, 0.28, 0, 'bandpass', 'brown'); tone('sawtooth', 160, 90, 0.35, 0.06); };   // „ŐŐKH!”
export const gagSmall = () => noise(0.3, 350, 0.7, 0.18, 0, 'bandpass', 'brown');
export const hot = () => { tone('sawtooth', 300, 700, 0.4, 0.06); sweep(0.6, 1500, 4000, 1, 0.05, 0.1, 'highpass', 'pink', 0.2); };   // chili! (the steam out of the ears)
export const pant = () => tone('sine', 320, 160, 0.14, 0.05);                                                   // panting (repeated)
export const bonk = () => { fm(220, 1.4, 2, 0.35, 0.1); noise(0.08, 800, 1, 0.16); };                           // KONG! (a head under the table)
export const boo = () => { tone('sawtooth', 110, 70, 0.5, 0.08); sweep(0.6, 300, 900, 0.6, 0.2, 0, 'bandpass', 'pink', 0.1); };   // the ghost's „BÚÚÚ!”
export const noooo = () => tone('sawtooth', 320, 120, 0.8, 0.1);                                                // dad's „NEEE!”
export const stomachRumble = () => { noise(0.35, 700, 1.2, 0.07, 0, 'bandpass', 'pink'); tone('sine', 300, 180, 0.2, 0.025, 0.2); };
export const giggle = () => { for (let k = 0; k < 10; k++) tone('triangle', R(400, 700), R(300, 650), 0.12, 0.028, k * 0.11); };   // the class laughing
export const chatter = (loud = true) => { noise(R(0.08, 0.22), R(700, 1900), 2.2, loud ? 0.05 : 0.018); if (Math.random() < 0.3) tone('triangle', R(380, 620), R(340, 700), 0.12, loud ? 0.03 : 0.01); };   // children's voices (repeated)
export const hooo = () => { noise(0.4, 600, 0.7, 0.18, 0, 'bandpass', 'pink'); tone('sine', 900, 1400, 0.3, 0.08); };   // „HŰŰŰ!” (sat on a wet sponge)
export const squish = () => { sweep(0.5, 600, 1800, 1.2, 0.08, 0, 'bandpass', 'pink', 0.1); for (let i = 0; i < 3; i++) plip(); };   // a wet sponge
// ---------------------------------------------------------------- animals
export const frogCroak = () => { trill('square', 140, 28, 0.8, 0.18, 0.1, 0, 600); trill('square', 120, 26, 0.8, 0.18, 0.08, 0.25, 500); };   // BREKK
export const guineaPig = () => { tone('triangle', 1400, 2200, 0.1, 0.04); tone('triangle', 1600, 2400, 0.12, 0.04, 0.12); };   // Karcsi's wheek
export const catPurr = () => trill('sawtooth', 70, 24, 0.9, 1.2, 0.03, 0, 300);
// ---------------------------------------------------------------- school
export const schoolBell = () => { trill('square', 1480, 22, 0.9, 2.2, 0.06, 0, 2200); fm(2960, 1.5, 0.3, 2.2, 0.012); };   // the electric bell
export const chalk = () => { for (let k = 0; k < 4; k++) tone('sine', R(2600, 3400), R(2800, 3600), 0.06, 0.02, k * 0.12); noise(0.4, 3000, 3, 0.018); };   // chalk on the board (repeated)
export const clockTick = (n = 6) => { for (let k = 0; k < n; k++) { tone('square', 2400, 2400, 0.015, 0.025, 0.1 + k * 0.09); noise(0.01, 3500, 2, 0.02, 0.1 + k * 0.09); } };   // the clock's hand turned
export const peWhistle = () => trill('sine', 2900, 31, 0.8, 0.35, 0.07);
export const pingpong = () => { tone('sine', 1900, 1700, 0.025, 0.04); noise(0.01, 4000, 1, 0.03); };
export const hoopBall = () => { tone('sine', 140, 90, 0.08, 0.07); noise(0.05, 500, 1, 0.05); };
// ---------------------------------------------------------------- park / race
export const engine = () => { tone('sawtooth', 70, 90, 0.6, 0.04); noise(0.6, 180, 1, 0.04, 0, 'bandpass', 'brown'); };   // the moped starting
export const turboUp = () => { tone('sawtooth', 90, 220, 0.9, 0.06); sweep(0.9, 400, 2000, 1, 0.05, 0, 'bandpass', 'pink', 0.6); };
export const turboDead = () => { noise(0.6, 200, 0.6, 0.22, 0, 'bandpass', 'brown'); tone('sawtooth', 120, 40, 0.8, 0.06); noise(0.3, 2000, 1, 0.05, 0.4); };   // sputter, pff
export const raceStart = () => { countdown(true); noise(0.5, 300, 0.5, 0.15, 0, 'bandpass', 'brown'); };
export const keeperHmm = () => tone('sine', 520, 420, 0.25, 0.05);
export const coneGet = () => fm(880, 2, 0.6, 0.15, 0.05);
export const plaff = () => { splash(0.6); };                                                                   // PLACCS (a coin back in the water)

// ---------------------------------------------------------------- the catalogue (hangterv.html): every sound with its name
// (the ones defined in audio.js too)
// ---------------------------------------------------------------- the hike (part 3)
export const jump = () => { noise(0.08, 900, 0.9, 0.06, 0, 'bandpass', 'pink'); tone('sine', 220, 330, 0.1, 0.03); };   // a push off the ground
export const wade = () => { noise(R(0.12, 0.2), R(700, 1100), 0.7, 0.09, 0, 'bandpass', 'white'); for (let i = 0; i < 2; i++) tone('sine', R(700, 1200), R(1500, 2300), 0.04, 0.025, R(0.02, 0.12)); };   // a foot in the stream
export const climbStep = () => { tone('triangle', R(1300, 1500), R(1100, 1300), 0.05, 0.025); noise(0.04, 1800, 2, 0.04); };   // a hand on the cable, a boot on the rung
export const squirrel = () => { for (let i = 0; i < 7; i++) tone('square', R(1700, 2300), R(1300, 1700), 0.035, 0.018, i * 0.055); noise(0.3, 5200, 1.5, 0.015, 0, 'bandpass', 'white'); };   // a squirrel's chatter (chk-chk-chk)
export const scamper = () => { for (let i = 0; i < 4; i++) noise(0.03, R(2500, 4000), 1.2, 0.03, i * 0.06, 'bandpass', 'pink'); };   // little claws on bark / leaves
export const plop = () => { tone('sine', 520, 1400, 0.06, 0.05); noise(0.12, 900, 0.8, 0.05, 0.02, 'bandpass', 'white'); };   // a frog into the water
export const squelch = () => { noise(R(0.1, 0.16), R(500, 800), 1.6, 0.07, 0, 'bandpass', 'pink'); tone('sine', R(300, 420), R(160, 220), 0.09, 0.03); tone('sine', R(900, 1300), R(500, 700), 0.04, 0.015, 0.05); };   // a soaked boot (cupp)
export const mud = () => { noise(0.18, 300, 1.2, 0.09, 0, 'lowpass', 'brown'); tone('sine', 140, 90, 0.12, 0.04); noise(0.06, 1200, 2, 0.03, 0.08); };   // a step in the mud (a sucking plop)
export const knock = () => { for (let i = 0; i < 3; i++) { tone('sine', 190, 120, 0.07, 0.12, i * 0.18); noise(0.05, 900, 1.2, 0.1, i * 0.18, 'bandpass', 'pink'); } };   // knuckles on a wooden door (kopp-kopp-kopp)
export const creak = () => { tone('sawtooth', R(140, 190), R(90, 120), 0.6, 0.02); noise(0.5, R(300, 500), 5, 0.05, 0, 'bandpass', 'pink'); };   // old planks groaning
export const crash = () => { thud(2.2); for (let i = 0; i < 6; i++) { noise(R(0.08, 0.2), R(300, 900), 1.2, 0.18, i * R(0.05, 0.12), 'bandpass', 'pink'); tone('sine', R(90, 140), 50, 0.12, 0.08, i * 0.08); } noise(1.2, 220, 0.7, 0.12, 0.1, 'lowpass', 'brown'); };   // walls falling: thuds, cracks, the dust
export const hammer = () => { tone('square', R(1500, 1900), R(900, 1200), 0.04, 0.03); noise(0.03, 3200, 1.5, 0.08); tone('sine', 220, 140, 0.06, 0.05); };   // a hammer on a nail
export const strain = () => { tone('sawtooth', R(95, 120), R(80, 95), 0.7, 0.035); tone('sine', R(190, 230), R(170, 190), 0.7, 0.02, 0.05); noise(0.6, 400, 3, 0.02, 0.05, 'bandpass', 'brown'); };   // „Nnnngh…” (behind the bush)
export const caw = () => { for (let i = 0; i < 2; i++) { tone('sawtooth', R(620, 700), R(430, 480), 0.22, 0.05, i * 0.3); noise(0.2, 1400, 2, 0.04, i * 0.3, 'bandpass', 'pink'); } };   // a crow: KRÁ-KRÁ
export const stoneClack = () => { tone('square', R(900, 1200), R(500, 700), 0.04, 0.05); noise(0.05, 2400, 2, 0.08, 0, 'bandpass', 'white'); noise(0.08, 300, 1, 0.08, 0.02, 'lowpass', 'brown'); };   // a stone onto a stone (the dam)
export const stonePlunk = () => { tone('sine', 260, 120, 0.12, 0.08); noise(0.2, 700, 0.9, 0.1, 0.02, 'bandpass', 'brown'); tone('sine', R(700, 900), R(1300, 1600), 0.05, 0.03, 0.08); };   // a stone into the water
export const waterRise = () => { for (let i = 0; i < 10; i++) { tone('sine', R(300, 600), R(700, 1100), 0.08, 0.025, i * R(0.15, 0.3)); noise(0.3, R(500, 900), 0.8, 0.03, i * 0.25, 'bandpass', 'pink'); } noise(3, 400, 0.6, 0.06, 0, 'lowpass', 'brown'); };   // the water rising behind the dam: gurgles
export const damBreak = () => { noise(2.2, 600, 0.6, 0.2, 0, 'lowpass', 'pink'); sweep(1.6, 1800, 400, 0.8, 0.12, 0.1, 'bandpass', 'white', 0.05); for (let i = 0; i < 4; i++) tone('square', R(700, 1000), R(400, 600), 0.04, 0.04, 0.1 + i * 0.15); };   // the dam gives way: the rush, the stones rolling
export const leafBurst = () => { for (let i = 0; i < 9; i++) noise(R(0.08, 0.2), R(1800, 4200), 0.7, 0.1, i * 0.035, 'bandpass', 'pink'); noise(0.3, 700, 0.8, 0.08, 0, 'lowpass', 'brown'); };   // out of the leaf pile: a crackling burst
export const leafRustle = () => { for (let i = 0; i < 3; i++) noise(R(0.1, 0.18), R(1400, 2600), 0.8, 0.045, i * 0.09, 'bandpass', 'pink'); };   // into the leaves, a shuffle in there
export const splat = () => { noise(0.12, 700, 1.4, 0.12, 0, 'bandpass', 'pink'); tone('sine', 300, 140, 0.08, 0.05); noise(0.06, 2500, 2, 0.04, 0.05); };   // PACCS (a bird's dropping)
export const applause = (n = 30, dur = 2.6) => { for (let i = 0; i < n; i++) { const d = Math.random() * dur * (0.4 + 0.6 * Math.random()); noise(0.035, R(1100, 2600), 1.1, R(0.05, 0.11), d, 'bandpass', 'white'); } };   // a few people clapping (from afar)
export const wolfWhistle = () => { tone('sine', 1500, 2700, 0.22, 0.07); tone('sine', 2200, 1200, 0.45, 0.07, 0.32); noise(0.6, 2400, 4, 0.012, 0.05); };   // fiü-fiúúú (two fingers in the mouth)
export const shiver = () => { for (let i = 0; i < 6; i++) tone('triangle', 150, 140, 0.04, 0.025, i * 0.05); };   // chattering knees on the iron
export const echoCall = () => { sweep(1.1, 400, 2200, 2.5, 0.05, 0.05, 'bandpass', 'pink', 0.15); sweep(1.4, 1800, 500, 3, 0.03, 0.35, 'bandpass', 'white', 0.3); };   // the shout flies off into the gorge (a whoosh out)
export const echoBack = (i = 0) => { const k = 1 - i * 0.28, f = 880 - i * 110; sweep(0.9, 300, 1300, 3, 0.04 * k, 0, 'bandpass', 'pink', 0.3); fm(f, 1.5, 0.5, 1.2, 0.035 * k, 0.05); fm(f * 1.5, 2, 0.3, 0.9, 0.02 * k, 0.12); tone('sine', f * 0.5, f * 0.47, 1.0, 0.03 * k, 0.05); };   // the gorge answering (an airy, ringing swell; fainter each time)
export const phoneRing = () => { const n = [1319, 1568, 2093, 1568, 1319, 1568, 2093, 2637]; for (let r = 0; r < 2; r++) { n.forEach((f, i) => { const d = r * 1.25 + i * 0.12; tone('sine', f, f, 0.11, 0.05, d); tone('triangle', f * 2, f * 2, 0.06, 0.012, d); }); trill('sawtooth', 160, 28, 0.9, 0.5, 0.012, r * 1.25 + 0.05, 400); } };   // dad's phone ringing in his pocket (a little marimba tune, the buzz)
export const babble = (k = 1) => { noise(R(0.5, 0.9), R(500, 900), 0.6, 0.05 * k, 0, 'bandpass', 'pink'); noise(R(0.4, 0.7), R(1800, 2600), 1.2, 0.025 * k, R(0, 0.2), 'bandpass', 'white'); for (let i = 0; i < 3; i++) tone('sine', R(700, 1300), R(1400, 2400), 0.035, 0.022 * k, R(0, 0.6)); };   // the stream gurgling over the stones

// ---------------------------------------------------------------- part 4: the Danube bank (the fish fryer, the car, the bikes)
export const deepFry = (k = 1) => { noise(1.1, 3400, 0.5, 0.035 * k, 0, 'highpass', 'white'); for (let i = 0; i < 7; i++) tone('sine', R(900, 1600), R(500, 900), 0.03, 0.012 * k, R(0, 1)); };   // a basket of chips in the hot oil (a hiss, popping bubbles)
export const sizzle = () => { sweep(0.7, 5200, 2600, 0.7, 0.03, 0, 'bandpass', 'white', 0.02); noise(0.5, 2400, 0.8, 0.02, 0.1, 'highpass', 'pink'); };   // a fish turned on the hot plate
export const basketShake = () => { for (let i = 0; i < 3; i++) { noise(0.04, 2600, 2, 0.05, i * 0.1); tone('square', 1800, 1500, 0.02, 0.012, i * 0.1); } };   // the fry basket shaken (wire on metal)
export const fishFlop = () => { noise(0.05, 900, 1.5, 0.07, 0, 'bandpass', 'pink'); noise(0.05, 700, 1.5, 0.05, 0.12, 'bandpass', 'pink'); };   // a wet fish slapping in the hand
export const carArrive = () => { tone('sawtooth', 58, 52, 2.2, 0.035); noise(2.2, 160, 1, 0.05, 0, 'lowpass', 'brown'); noise(2.0, 900, 0.8, 0.025, 0.2, 'bandpass', 'pink'); };   // the car rolling in on gravel (the engine, the crunch)
export const engineOff = () => { tone('sawtooth', 55, 30, 0.5, 0.04); noise(0.3, 150, 1, 0.04, 0, 'lowpass', 'brown'); };
export const rackClack = () => { noise(0.03, 2200, 2, 0.08); tone('square', 900, 700, 0.05, 0.02); noise(0.08, 600, 1.5, 0.04, 0.05, 'bandpass', 'pink'); };   // a bike unstrapped from the roof rack (a buckle, a clank)
export const tyreHiss = () => { sweep(1.3, 5200, 2600, 1.2, 0.07, 0, 'bandpass', 'white', 0.05); noise(0.05, 900, 1, 0.05, 0, 'lowpass', 'brown'); };   // the valve out: the air hisses away
export const tyrePump = () => { sweep(0.28, 1400, 3400, 1.4, 0.05, 0, 'bandpass', 'white', 0.02); tone('sine', 180, 120, 0.06, 0.05, 0.22); };   // a stroke of the hand pump: whoosh, a clunk
export const bikeDown = () => { noise(0.06, 500, 1.4, 0.08, 0, 'lowpass', 'brown'); tone('square', 1400, 1200, 0.04, 0.012, 0.03); for (let i = 0; i < 4; i++) noise(0.02, 4000, 3, 0.02, 0.08 + i * 0.05); };   // set down on its wheels (a bump, a spoke's ping, the freewheel ticking)
// the river's birds (fauna4.js): a gull's cry (kee-ow, kee-ow – falling), a stork clattering its bill, a mallard's quack
export const windGust = () => { noise(2.6, 420, 0.5, 0.05, 0, 'lowpass', 'brown'); noise(2.2, 900, 0.7, 0.025, 0.3, 'bandpass', 'pink'); for (let i = 0; i < 6; i++) noise(R(0.08, 0.16), R(1600, 3200), 0.8, 0.02, 0.4 + i * R(0.15, 0.3), 'bandpass', 'pink'); };   // a gust through the autumn trees: a whoosh, leaves rattling
export const gullCry = () => { const n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { const d = i * R(0.22, 0.3), f = R(1500, 1750); tone('sawtooth', f, f * 0.62, 0.2, 0.03, d); tone('square', f * 1.01, f * 0.6, 0.18, 0.012, d); noise(0.15, f, 3, 0.015, d); } };
export const storkClatter = () => { const n = 14 + Math.floor(Math.random() * 10); for (let i = 0; i < n; i++) { const d = i * 0.055 * (1 + i * 0.01); noise(0.025, R(1100, 1500), 2.5, 0.09, d); tone('square', 260, 200, 0.02, 0.02, d); } };
export const quack = () => { const n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { const d = i * 0.2; tone('sawtooth', 330, 260, 0.14, 0.05, d); noise(0.13, 900, 2, 0.04, d); } };
// the little cruise ship: its horn (two low blasts), the engine's chug
export const shipHorn = () => { for (let i = 0; i < 2; i++) { const d = i * 0.9; tone('sawtooth', 146, 140, 0.7, 0.07, d); tone('sawtooth', 220, 212, 0.7, 0.04, d); noise(0.7, 300, 1, 0.02, d, 'lowpass'); } };
export const tractor = () => { for (let i = 0; i < 4; i++) { noise(0.06, 220, 1.4, 0.07, i * 0.13, 'lowpass', 'brown'); tone('square', 48, 44, 0.05, 0.025, i * 0.13); } };   // a diesel tractor's putter
export const shipEngine = () => { for (let i = 0; i < 6; i++) noise(0.08, 160, 1.2, 0.05, i * 0.13, 'lowpass', 'brown'); };
// part 5: the sledding hill and its snack stall
export const fireCrackle = () => { const n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) { const d = R(0, 0.5); noise(0.012, R(1800, 4200), 3, R(0.03, 0.07), d, 'bandpass', 'white'); if (Math.random() < 0.3) noise(0.03, 500, 1.5, 0.03, d, 'lowpass', 'brown'); } noise(0.6, 380, 0.6, 0.012, 0, 'lowpass', 'brown'); };   // a fire popping and crackling
export const sledRun = (k = 1) => { noise(0.45, 1100 + k * 500, 0.5, 0.018 + k * 0.02, 0, 'bandpass', 'pink'); noise(0.45, 260, 0.8, 0.012 * k, 0, 'lowpass', 'brown'); };   // a sled hissing down the packed snow (played again and again while it runs)
export const snowThump = (v = 1) => { noise(0.18, 320, 0.8, 0.12 * v, 0, 'lowpass', 'brown'); noise(0.12, 1400, 0.9, 0.04 * v, 0.02, 'bandpass', 'pink'); };   // landing in the snow
export const chestnutShake = () => { for (let i = 0; i < 4; i++) { noise(0.05, R(900, 1500), 2, 0.05, i * 0.09); tone('square', 420, 380, 0.02, 0.01, i * 0.09); } };   // the chestnuts tossed in the iron pan
export const ladle = () => { noise(0.5, 700, 0.9, 0.04, 0, 'bandpass', 'pink'); tone('sine', 520, 760, 0.45, 0.012, 0.05); };   // mulled wine ladled into a cup
export const crunch = () => { noise(0.07, 2200, 1.4, 0.05, 0, 'bandpass', 'white'); noise(0.05, 700, 1, 0.03, 0.03, 'bandpass', 'pink'); };   // biting into a chimney cake

export const CATALOG = [
  ['Játék és felület', [['pickup', 'Felvétel', pickup], ['putDown', 'Letétel', putDown], ['denied', 'Nem lehet', denied], ['click', 'Kapcsoló, gomb', click], ['success', 'Sikerült', success],
    ['star', 'Csillag (×3)', () => { star(0); setTimeout(() => star(1), 350); setTimeout(() => star(2), 700); }], ['countdown', 'Visszaszámlálás · rajt', () => { countdown(); setTimeout(() => countdown(), 600); setTimeout(() => countdown(true), 1200); }],
    ['boing', 'Ugrás', boing], ['whoosh', 'Suhanás', () => whoosh()], ['camBeep', 'Fényképező: számolás', camBeep], ['shutter', 'Fényképező: kattanás', shutter], ['scold', 'Rászólás', scold]]],
  ['Labda, park', [['kick', 'Rúgás', () => sKick(0.7)], ['bounce', 'Pattanás', () => sBounce(3)], ['thunk', 'Kapufa / kerítés', () => sThunk(4)], ['ouch', 'Rúgás falba', ouch], ['kickMiss', 'Mellérúgás', kickMiss],
    ['gulp', 'Kortyolás', gulp], ['crumb', 'Morzsa', crumb], ['coin', 'Érme', coin], ['coneGet', 'Fagyi', coneGet], ['whistleRef', 'Bírói síp', sWhistle], ['cheer', 'Tömeg ujjong', sCheer],
    ['balloonGet', 'Lufik a kézben', balloonGet], ['pop', 'Lufi kipukkad', sPop], ['poof', 'Porfelhő', sPoof], ['landing', 'Landolás a fűben', landing], ['sneeze', 'Tüsszentés (bújócska)', sneeze],
    ['engine', 'Moped indul', engine], ['raceStart', 'Rajt', raceStart], ['turboUp', 'Turbó', turboUp], ['turboDead', 'Turbó lefullad', turboDead], ['keeperHmm', 'Parkőr: „Hmm?”', keeperHmm]]],
  ['Víz', [['splash', 'Csobbanás', () => splash()], ['bigSplash', 'Nagy csobbanás (szökőkút)', bigSplash], ['plip', 'Csepp', plip], ['squirt', 'Vízsugár', squirt], ['tapRun', 'Folyó csap', () => tapRun()],
    ['shower', 'Zuhany', shower], ['flush', 'Vécélehúzás', flush], ['pee', 'Pisilés (víz / padló)', () => { pee(true); setTimeout(() => pee(false), 300); }], ['pour', 'Kiöntés', pour], ['rinse', 'Öblítés', rinse], ['spit', 'Köpés', spit], ['brush', 'Fogmosás', () => { for (let i = 0; i < 6; i++) setTimeout(brush, i * 160); }]]],
  ['Lakás', [['doorOpen', 'Ajtó nyílik', () => doorOpen()], ['doorClose', 'Ajtó csukódik', () => doorClose()], ['slam', 'Ajtócsapás', slam], ['cabinet', 'Szekrény', () => { cabinet(true); setTimeout(() => cabinet(false), 600); }],
    ['fridge', 'Hűtő', () => { fridge(true); setTimeout(() => fridge(false), 700); }], ['drawer', 'Fiók', () => { drawer(true); setTimeout(() => drawer(false), 350); }], ['chairDrag', 'Széktolás', chairDrag], ['chairUp', 'Fel a székre', chairUp], ['chairDown', 'Le a székről', chairDown],
    ['sitDown', 'Leülés', () => sitDown()], ['cloth', 'Ruha, takaró, lepedő', () => cloth(true)], ['rummage', 'Kotorászás', () => { for (let i = 0; i < 4; i++) setTimeout(rummage, i * 250); }], ['keys', 'Kulcscsomó', keys], ['toiletSeat', 'WC-ülőke', () => toiletSeat(true)],
    ['coffee', 'Kávéfőző', coffee], ['step', 'Lépés (fa / csempe / kő)', () => { sStep('wood'); setTimeout(() => sStep('tile'), 250); setTimeout(() => sStep('stone', 1), 500); }]]],
  ['Gépek', [['beep', 'Sípolás', () => beep(2300, 2)], ['ding', 'Csengő (mikró kész)', ding], ['mwHum', 'Mikró zúg', mwHum], ['kettle', 'Vízforraló (melegszik → forr)', () => { for (let i = 0; i < 12; i++) setTimeout(() => kettle(i / 11), i * 220); }], ['kettleClick', 'Vízforraló: kattan', kettleClick],
    ['fryer', 'Odaég a reggeli', fryer], ['pcOn', 'Számítógép bekapcsol', pcOn], ['gameBlip', 'Játék a képernyőn', gameBlip], ['fan', 'Gép zúg', fan], ['tvOn', 'Tévé bekapcsol', tvOn], ['tvChannel', 'Csatornaváltás', tvChannel], ['remote', 'Távirányító', remote],
    ['tvCrowd', 'Tévé: szurkolók', tvCrowd], ['tvGoal', 'Tévé: GÓÓÓL', () => tvGoal()], ['tvWhistle', 'Tévé: síp', tvWhistle], ['tvViolin', 'Tévé: sorozat hegedűi', tvViolin], ['alarm', 'Ébresztőóra', () => { for (let i = 0; i < 8; i++) setTimeout(alarm, i * 125); }]]],
  ['Emberek', [['scream', 'Sikítás (anya a széken)', scream], ['gag', 'Öklendezés', gag], ['hot', 'Csípős! (chili)', hot], ['pant', 'Lihegés', pant], ['bonk', 'KONG (fej az asztalba)', bonk], ['boo', 'BÚÚÚ (kísértet)', boo], ['noooo', 'NEEE! (apa)', noooo],
    ['growl', 'Gyomorkorgás', () => sGrowl()], ['fart', 'Puki', () => sFart(0.8)], ['snore', 'Horkolás', () => sSnore()], ['snoreBig', 'Nagy horkantás', () => sSnore(true)], ['stomach', 'Morgó gyomor', stomachRumble], ['giggle', 'Az osztály nevet', giggle], ['hooo', 'HŰŰŰ! (vizes szivacs)', hooo],
    ['squish', 'Vizes szivacs', squish], ['whistleTune', 'Petyus fütyörészik', whistleTune], ['gasp', 'Levegő után kap', gasp], ['shove', 'Félrelökés', shove], ['thud', 'Puffanás', () => thud()]]],
  ['Állatok', [['bark', 'Kutya', sBark], ['meow', 'Macska', sMeow], ['hiss', 'Macska fúj', hiss], ['purr', 'Dorombolás', catPurr], ['bird', 'Madár', () => sBird()], ['flap', 'Szárnycsapás', sFlap], ['flock', 'Felrebbenő madarak', flock],
    ['frog', 'Béka: BREKK', frogCroak], ['guineaPig', 'Karcsi (tengerimalac)', guineaPig], ['bush', 'Bokor zizeg', rustleBush]]],
  ['Túra', [['jump', 'Elrugaszkodás', jump], ['wade', 'Gázolás a patakban', () => { for (let i = 0; i < 4; i++) setTimeout(wade, i * 330); }], ['climbStep', 'Mászás (kötél, fok)', () => { for (let i = 0; i < 4; i++) setTimeout(climbStep, i * 300); }], ['squirrel', 'Mókus cserreg', squirrel], ['scamper', 'Mókus kaparászik', scamper], ['plop', 'Béka a vízbe', plop], ['knock', 'Kopogás (fa ajtó)', knock], ['creak', 'Recsegő deszkák', creak], ['crash', 'Összedőlő budi', crash], ['hammer', 'Kalapálás', () => { for (let i = 0; i < 5; i++) setTimeout(hammer, i * 300); }], ['squelch', 'Vizes bakancs (cupp)', () => { for (let i = 0; i < 4; i++) setTimeout(squelch, i * 340); }], ['mud', 'Lépés a sárban', () => { for (let i = 0; i < 3; i++) setTimeout(mud, i * 380); }], ['strain', 'Nyögés a bokor mögött', strain], ['caw', 'Varjú károg', caw], ['splat', 'Madárpiszok – paccs', splat], ['applause', 'Taps (túrázók)', () => applause()], ['wolfWhistle', 'Füttyentés (büfés néni)', wolfWhistle], ['shiver', 'Vacogó térd (a falon)', shiver], ['echoCall', 'Kiáltás a szurdokba (suhanás)', echoCall], ['phoneRing', 'Apa telefonja csörög', phoneRing], ['echoBack', 'Visszhang (háromszor)', () => { for (let i = 0; i < 3; i++) setTimeout(() => echoBack(i), i * 750); }], ['stoneClack', 'Kő a kőre (gát)', stoneClack], ['stonePlunk', 'Kő a vízbe', stonePlunk], ['waterRise', 'Emelkedő víz', waterRise], ['damBreak', 'Átszakad a gát', damBreak], ['leafBurst', 'Kiugrás az avarból', leafBurst], ['leafRustle', 'Zörgő avar', leafRustle], ['babble', 'Csobogó patak', () => { for (let i = 0; i < 5; i++) setTimeout(babble, i * 500); }]]],
  ['Duna-part, bicikli', [['gullCry', 'Sirály', gullCry], ['windGust', 'Széllökés (zörgő levelek)', windGust], ['tyreHiss', 'Szelep – kiszökő levegő', tyreHiss], ['tyrePump', 'Pumpálás', () => { for (let i = 0; i < 4; i++) setTimeout(tyrePump, i * 550); }], ['storkClatter', 'Gólya kelepel', storkClatter], ['quack', 'Kacsa hápog', quack], ['shipHorn', 'Sétahajó kürtje', shipHorn], ['shipEngine', 'Hajómotor', shipEngine], ['tractor', 'Traktor (dízel)', tractor], ['deepFry', 'Olajsütő (sült krumpli)', () => deepFry()], ['sizzle', 'Hal a sütőlapon', sizzle], ['basketShake', 'Sütőkosár rázása', basketShake], ['fishFlop', 'Csapkodó hal', fishFlop], ['carArrive', 'Az autó begurul', carArrive], ['engineOff', 'Motor leáll', engineOff], ['rackClack', 'Bicikli le a tetőről', rackClack], ['bikeDown', 'Bicikli a földre', bikeDown]]],
  ['Szánkódomb, büfé', [['fireCrackle', 'Pattogó tűz', fireCrackle], ['sledRun', 'Szánkó a havon', () => { for (let i = 0; i < 6; i++) setTimeout(() => sledRun(1), i * 400); }], ['snowThump', 'Huppanás a hóban', () => snowThump()], ['chestnutShake', 'Gesztenye a serpenyőben', chestnutShake], ['ladle', 'Forralt bor a pohárba', ladle], ['crunch', 'Ropogós kürtőskalács', crunch]]],
  ['Iskola', [['schoolBell', 'Csengő', schoolBell], ['chalk', 'Kréta a táblán', chalk], ['clockTick', 'A mutató tekerése', () => clockTick()], ['peWhistle', 'Tornatanár sípja', peWhistle], ['pingpong', 'Pingponglabda', () => { for (let i = 0; i < 4; i++) setTimeout(pingpong, i * 420); }],
    ['hoopBall', 'Kosárlabda', hoopBall], ['chatter', 'Gyerekzsivaj', () => { for (let i = 0; i < 10; i++) setTimeout(() => chatter(true), i * 120); }]]],
  ['Utca, környezet', [['bikeBell', 'Biciklicsengő', sBell], ['horn', 'Autóduda', () => sHorn(false)], ['horn2', 'Dudálás kétszer', () => sHorn(true)], ['screech', 'Fékcsikorgás', sScreech], ['sting', 'Drámai ütés (film)', () => sSting()], ['deflate', 'Lufi leereszt', deflate], ['bigPop', 'Nagy durranás', bigPop]]],
];
