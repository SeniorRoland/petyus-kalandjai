// A promóvideó októberi képei (3. rész – túra a szurdokban): légifelvétel, Petyus a patakban, az avarszörny, a varjú,
// apa a via ferratán, visszhang a kilátóról.
import { G } from '../state.js';
import { HIKE } from '../ep3/world3.js';
import * as L from '../ep3/layout.js';
import { callDad, floorAt, levelAt, me, standUp } from '../ep3/move3.js';
import { leafAction } from '../ep3/leaves3.js';
import { GAGS } from '../ep3/gags3.js';
import { FERRATA3 } from '../ep3/ferrata3.js';
import { ECHO } from '../ep3/echo3.js';
import { skipIntro } from '../intro.js';

const wait = (fn) => new Promise((res) => { const k = () => (fn() ? res() : setTimeout(k, 50)); k(); });
const K = () => G.petike, P = () => G.petya;
const dist = (a, b) => Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z);
function putKid(x, z, h = 0, y = null) { if (me.sit) standUp(); const a = K(); a.sit = 0; a.sitTarget = 0; a.place(x, z, h); me.y = y ?? floorAt(x, z); me.vx = me.vz = 0; a.rig.root.position.y = me.y; a.sync(); }
function putDad(x, z, h = 0) { const d = P(); d.sit = 0; d.sitTarget = 0; d.path = null; d.place(x, z, h); d.rig.root.position.y = floorAt(x, z); d.sync(); }
const W = L.FERRATA_WALL;
let pile = null;

export async function prepare() { await wait(() => G.episode === 3 && G.mode === 'intro'); }

export const shots = [
  { name: '(nyitány)', until: (D) => D.heard('Óvatosan menj át a köveken'), dur: 120 },
  { name: 'szurdok', pic: 'szurdok', dur: 0.3, setup(D) { D.persp(() => [-8, 25, 50], () => [20, 4, -20], 44); } },
  { name: '(a köveken)', until: (D) => D.heard('Nem, dehogy'), dur: 12, setup(D) { D.free(); } },
  { name: 'patak', pic: 'patak', close: { 'patak-k': (D) => D.face(K(), 1.3, 1.6) }, dur: 0.6, cam(D) { D.iso(() => D.body(K(), 0.6), 2.0); } },
  { name: '(beleesik)', dur: 1.4, cam(D) { D.iso(() => D.mid(K(), P(), 0.8), 2.6); } },
  { name: 'patak 2', pic: 'patak2', dur: 0.1, cam(D) { D.iso(() => D.mid(K(), P(), 0.8), 2.6); } },
  { name: '(nyitány vége)', setup(D) { D.free(); skipIntro(); }, until: () => G.mode === 'play', dur: 20 },
  // ---------------------------------------------------------------- the leaf monster
  {
    name: '(avarkupac)', dur: 1.0,
    setup() {
      const C = L.CLEARING; pile = HIKE.leafPiles.reduce((b, p) => (!b || Math.hypot(p[0] - C.x, p[1] - C.z) < Math.hypot(b[0] - C.x, b[1] - C.z) ? p : b), null);
      putKid(pile[0], pile[1]); const a = leafAction(K().pos); if (a && a.use) a.use();
      putDad(pile[0] + 6, pile[1] - 3, -Math.PI / 2); callDad();
    },
  },
  { name: '(apa közeledik)', until: () => dist(P(), K()) < 2.7, dur: 25, tick(D, t) { if (t > 3 && !P().path) callDad(); } },
  { name: 'pislogó szemek', pic: 'avar-szemek', dur: 0.1, cam(D) { D.iso(() => D.mid(K(), P(), 0.6), 2.0); } },
  { name: '(kiugrik)', dur: 0.7, setup() { const a = leafAction(K().pos); if (a && a.kick) a.kick(); } },
  { name: 'avarszörny', pic: 'avarszorny', close: { 'avarszorny-k': (D) => D.face(P(), 1.65) }, dur: 0.1, cam(D) { D.iso(() => D.mid(K(), P(), 1.0), 1.9); } },
  // ---------------------------------------------------------------- the crow
  { name: '(a varjú)', dur: 4, setup(D) { D.free(); putDad(L.CLEARING.x + 3, L.CLEARING.z + 2, 0.8); putKid(L.CLEARING.x + 4.5, L.CLEARING.z + 3, -2); } },
  { name: '(varjú indul)', dur: 0.8, setup() { GAGS.bird('dad'); } },
  { name: '(varjú érkezik)', until: () => { const b = GAGS.B.bird && GAGS.B.bird.root; return b && Math.hypot(b.position.x - P().pos.x, b.position.z - P().pos.z) < 3; }, dur: 15 },
  { name: 'varjú', dur: 0.1, cam(D) { const b = GAGS.B.bird && GAGS.B.bird.root; D.iso(() => (b ? D.pt((b.position.x + P().pos.x) / 2, (b.position.y + P().rig.root.position.y + 1.5) / 2, (b.position.z + P().pos.z) / 2) : D.body(P(), 1.5)), 2.2); } },
  { name: '(telitalálat)', dur: 2.2 },
  { name: 'telitalálat', pic: 'telitalalat', close: { 'telitalalat-k': (D) => D.iso(() => D.body(P(), 1.6), 0.7) }, dur: 0.1, cam(D) { D.iso(() => D.body(P(), 1.3), 1.6); } },
  // ---------------------------------------------------------------- dad on the via ferrata
  {
    name: '(via ferrata)', dur: 1.0,
    setup(D) { D.free(); const F = L.FERRATA.pts, top = F[F.length - 1], foot = F[0]; putKid(top[0] - W.nx * 0.8, top[2] - W.nz * 0.8, 0, top[1]); putDad(foot[0] + 2.5, foot[2] + 1.5); FERRATA3.start(); },
  },
  { name: '(apa mászik)', until: () => FERRATA3.FE.st === 'freeze', dur: 90 },
  { name: '(megdermed)', dur: 0.8 },
  {
    name: 'apa a sziklafalon', pic: 'ferrata', dur: 0.1,
    setup(D) { const d = P(), y = d.rig.root.position.y; D.persp(() => [d.pos.x + W.nx * 6 + W.ux * 2, y - 2.0, d.pos.z + W.nz * 6 + W.uz * 2], () => [d.pos.x, y + 1.0, d.pos.z], 40); },
  },
  // ---------------------------------------------------------------- the echo from the lookout
  { name: '(kilátó)', dur: 1.0, setup(D) { D.free(); const x = L.LOOKOUT.x, z = L.LOOKOUT.z; putKid(x, z, Math.PI, levelAt(x, z, 99)); putDad(x + 1, z + 10); } },
  { name: '(kiált)', dur: 1.4, setup() { ECHO.shout(); } },
  { name: 'visszhang', pic: 'visszhang', dur: 0.1, cam(D) { D.iso(() => D.body(K(), 1.2), 3.2); } },
];
