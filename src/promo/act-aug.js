// A promóvideó augusztusi képei (1. rész – a park): a nyitány szlalomja és farolása, apa kiabál, a macska fújtat,
// apa fára dobja a macskát, lufis repülés, rollerverseny, kutyaszán.
import { G, animals, ball, npcs, roller } from '../state.js';
import { pro } from '../prologue.js';
import { cine } from '../cine.js';
import { cev } from '../activities/cat.js';
import { bl, startBalloon } from '../activities/balloon.js';
import { rc, startRace } from '../activities/race.js';
import { sl, startSled } from '../activities/sled.js';
import { mountScooter } from '../activities/scooter.js';
import { skipIntro } from '../intro.js';
import { PITCH, benchSpots } from '../world.js';
import { loopPoint, LOOP_LEN } from '../npcs.js';
import { clearClouds } from '../clouds.js';

const wait = (fn) => new Promise((res) => { const k = () => (fn() ? res() : setTimeout(k, 50)); k(); });
const $ = (id) => document.getElementById(id);
const evtCat = () => animals.find((an) => an.type === 'cat' && an.evt && an.evt !== 'tree' && an.evt !== 'sit');
const flying = () => animals.find((an) => an.type === 'cat' && an.evt === 'flying');
const oldie = () => npcs.find((n) => (n.type === 'sit' || n.type === 'race') && n.b === benchSpots[0]);
const K = () => G.petike, P = () => G.petya;
const dist = (a, b) => Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z);

export async function prepare() {
  await wait(() => $('startBtn') && !$('startBtn').disabled);
  $('startBtn').click();
  await wait(() => pro.on);
  clearClouds();
}

export const shots = [
  // ---------------------------------------------------------------- the opening film
  { name: '(a nyitány indul)', until: () => pro.t > 1.2, dur: 30 },
  { name: '(szlalom eleje)', dur: 1.6 },
  {
    name: 'szlalom 2', pic: 'szlalom2', dur: 1.4,
    cam(D) { D.iso(() => D.pt(roller.pos.x, 0.8, roller.pos.z), 2.4); },
  },
  { name: '(fékezés előtt)', until: () => cine.slow < 0.9, dur: 14 },
  {
    name: 'farolás', pic: 'farolas', close: { 'farolas-k': (D) => D.iso(() => D.body(K(), 1.25), 0.75) }, dur: 0.35,
    cam(D) { D.iso(() => D.pt(roller.pos.x, 0.7, roller.pos.z), 1.8); },
  },
  { name: '(apa kiabál)', until: (D) => D.heard('PETYUUUUS'), dur: 10, setup(D) { D.free(); } },
  { name: 'apa kiabál', pic: 'apa-kiabal', close: { 'apa-kiabal-k': (D) => D.iso(() => D.body(P(), 1.6), 0.75) }, dur: 0.5, cam(D) { D.iso(() => D.body(P(), 1.3), 2.2); } },
  { name: '(nyitány vége)', setup() { skipIntro(); }, until: () => G.mode === 'play', dur: 20 },
  // ---------------------------------------------------------------- the cat
  {
    name: '(macska)', dur: 0.3,
    setup(D) {
      D.free(); clearClouds();
      K().pos.set(PITCH.cx - 4, 0, 2); K().path = null; K().sync();
      ball.active = true; ball.pos.set(PITCH.cx - 3.4, 0.11, 2.2); ball.vel.set(0, 0, 0);
      G.petyaMode = 'bench'; cev.idleT = 99; cev.autoT = 0;
    },
  },
  { name: '(macska lopakodik)', until: () => { const c = evtCat(); return c && c.evt === 'hiss'; }, dur: 40, tick() { if (G.pstate === 'autoBall') cev.autoT = Math.max(cev.autoT, 3.4); } },
  {
    name: 'macska fújtat', pic: 'macska', dur: 0.6,
    cam(D) { const c = evtCat() || K(); D.iso(() => D.pt((c.pos.x + K().pos.x) / 2, 0.5, (c.pos.z + K().pos.z) / 2), 2.0); },
  },
  { name: 'üldözés', pic: 'uldozes', close: { 'uldozes-k': (D) => D.iso(() => D.body(K(), 1.15), 0.8) }, dur: 2.2, cam(D) { D.iso(() => D.body(K(), 0.6), 2.6); } },
  { name: '(apa jön)', until: () => G.petyaMode === 'catCarry', dur: 40, setup(D) { D.free(); } },
  { name: 'apa elkapja', pic: 'apa-macska', close: { 'apa-macska-k': (D) => D.iso(() => D.body(P(), 1.45), 0.9) }, dur: 0.9, cam(D) { D.iso(() => D.body(P(), 1.1), 2.2); } },
  { name: '(dobás)', until: () => !!flying(), dur: 15, cam(D) { D.iso(() => D.body(P(), 1.1), 2.6); } },
  {
    name: 'repül a macska', dur: 0.75,
    cam(D) { D.iso(() => { const c = flying(); return c ? D.pt(c.pos.x, c.y || 1.5, c.pos.z) : D.body(P(), 1.4); }, 3.4); },
  },
  { name: '(káromkodás)', until: () => G.petyaMode === 'catCurse', dur: 15 },
  { name: 'apa káromkodik', pic: 'apa-karomkodik', close: { 'apa-karomkodik-k': (D) => D.face(P(), 1.65) }, dur: 0.6, cam(D) { D.iso(() => D.body(P(), 1.2), 1.5); } },
  // ---------------------------------------------------------------- the balloons
  { name: '(vissza)', until: () => G.pstate === 'free' && G.petyaMode === 'bench', dur: 60, setup(D) { D.free(); } },
  { name: '(lufis bácsi)', until: () => bl.phase === 'fly', dur: 20, setup() { const s = bl.seller; K().pos.set(s.pos.x + 1.1, 0, s.pos.z + 0.4); K().sync(); startBalloon(); } },
  {
    name: 'lufi', pic: 'lufi', dur: 1.6,
    setup(D) { G.kickPressed = true; D.say(K(), 'Juhééé!', 1.6); },
    tick(D, t) { if (t > 0.9 && t < 1.0) G.kickPressed = true; if (bl.tree) D.steer(bl.tree.x - K().pos.x, bl.tree.z - K().pos.z); },
    cam(D) { D.iso(() => D.body(K(), 0.6), 2.6); },
    end(D) { D.keysOff(); },
  },
  { name: '(széllökés)', dur: 0.2, setup() { bl.dadRun = true; G.petyaMode = 'balloon'; P().sitTarget = 0; bl.phase = 'lift'; bl.liftT = 0; bl.liftV = 1.1; bl.caught = false; } },
  { name: '(apa fut)', until: () => dist(P(), K()) < 3.0, dur: 25, setup(D) { D.free(); } },
  {
    name: 'megvan a bokád', until: () => bl.caught, dur: 6,
    setup(D) { D.say(K(), 'APAAA!! Elvisz a szél!', 1.6); },
    cam(D) { D.iso(() => D.pt((K().pos.x + P().pos.x) / 2, 1.2 + bl.y * 0.6, (K().pos.z + P().pos.z) / 2), 2.7); },
  },
  // ---------------------------------------------------------------- the race
  { name: '(lufi vége)', until: () => !bl.on && G.pstate === 'free', dur: 40, setup(D) { D.free(); } },
  { name: '(rollerre)', dur: 0.8, setup() { const n = oldie(); const x = n.actor.pos.x + 1.4, z = n.actor.pos.z + 1.0; roller.pos.set(x, 0, z); K().pos.set(x, 0, z); mountScooter(); } },
  { name: '(verseny indul)', until: () => rc.phase === 'run', dur: 15, setup() { startRace(oldie()); } },
  { name: '(verseny)', dur: 3.5, tick(D) { const p = loopPoint((rc.ps + 4) % LOOP_LEN); D.steer(p.x - roller.pos.x, p.z - roller.pos.z, true); } },
  {
    name: 'verseny', pic: 'verseny', close: { 'verseny-k': (D) => D.iso(() => D.body(K(), 1.2), 0.9) }, dur: 0.8,
    tick(D) { const p = loopPoint((rc.ps + 4) % LOOP_LEN); D.steer(p.x - roller.pos.x, p.z - roller.pos.z, true); },
    cam(D) { D.iso(() => D.pt(roller.pos.x, 0.8, roller.pos.z), 2.6); },
  },
  { name: '(verseny vége)', until: () => !rc.on, dur: 120, setup(D) { D.free(); }, tick(D) { const p = loopPoint((rc.ps + 4) % LOOP_LEN); D.steer(p.x - roller.pos.x, p.z - roller.pos.z, true); }, end(D) { D.keysOff(); } },
  // ---------------------------------------------------------------- the dog sled
  {
    name: '(kutyaszán)', until: () => sl.phase === 'run', dur: 15,
    setup() { const dog = animals.find((an) => an.type === 'leashed'); const o = dog.owner.pos; roller.pos.set(o.x + 1.2, 0, o.z + 0.6); K().pos.copy(roller.pos); startSled(dog); },
  },
  { name: '(szán fut)', dur: 1.5 },
  { name: 'kutyaszán', pic: 'kutyaszan', dur: 0.8, cam(D) { D.iso(() => D.pt(roller.pos.x, 0.7, roller.pos.z), 2.8); } },
];
