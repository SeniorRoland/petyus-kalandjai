// A promóvideó szeptemberi estéjének képei (2. rész, otthon este): „A lepedős kísértet” – BÚÚÚ! a sötét előszobában –
// és „A fogkrémcsere”: apa chilikrémmel mos fogat.
import { G } from '../state.js';
import { ep2 } from '../ep2/ep2.js';
import { FY, switches, toggleSwitch } from '../ep2/home.js';
import { booReady, gh, toggleSheet } from '../ep2/ghost.js';
import { tp } from '../ep2/toothpaste.js';
import { moveItem } from '../ep2/inventory.js';

const wait = (fn) => new Promise((res) => { const k = () => (fn() ? res() : setTimeout(k, 50)); k(); });
const dark = () => { const sw = switches.find((s) => s.room === 'eloter'); if (sw && sw.on) toggleSwitch(sw); };

export async function prepare() {
  await wait(() => G.episode === 2 && G.mode === 'play' && ep2.phase === 'evening');
  moveItem('toothpaste', 'cabinet'); moveItem('chili', 'paste');   // the swap is done
  tp.momDone = true;                                                 // (the chili is for dad)
  G.petike.place(12.22, 2.6, Math.PI); G.petike.pos.y = FY;          // by his bed: the sheet
  toggleSheet(); dark();
  ep2.min = 20 * 60 + 59.8;
}

export const shots = [
  { name: '(apa kiviszi a szemetet)', until: () => gh.st === 'out', dur: 60 },
  { name: '(lesben)', dur: 0.5, setup() { G.petike.place(3.5, 3.9, -Math.PI / 2); G.petike.pos.y = FY; dark(); } },
  { name: '(apa jön vissza)', until: () => booReady(), dur: 40 },
  { name: '(BÚÚÚ)', dur: 0.9, setup() { G.kickPressed = true; } },
  { name: 'BÚÚÚ', pic: 'buuu', dur: 0.1, cam(D) { D.iso(() => D.mid(G.petya, G.petike, 0.8), 2.4); } },
  // ---------------------------------------------------------------- the chili toothpaste
  { name: '(vissza a fotelbe)', until: () => gh.st === 'done', dur: 60, setup(D) { D.free(); } },
  { name: '(fogmosás)', until: () => tp.st === 'brushHot', dur: 90, setup() { ep2.min = 21 * 60 + 29.8; G.petike.place(8, 6, 0); G.petike.pos.y = FY; } },
  { name: '(Petyus a fürdő ajtajában)', dur: 0.6, setup() { G.petike.place(0.8, 1.9, Math.PI / 2); G.petike.pos.y = FY; } },
  { name: 'chilis fogkrém', pic: 'chili', close: { 'chili-k': (D) => D.face(G.petya, 1.65, 0.9, 0.5, 50) }, dur: 0.4, cam(D) { D.iso(() => D.body(G.petya, 1.2), 1.7); } },
  { name: '(rohan a csaphoz)', dur: 1.6 },
  { name: 'rohan', pic: 'chili2', dur: 0.1, cam(D) { D.iso(() => D.body(G.petya, 1.0), 2.4); } },
];
