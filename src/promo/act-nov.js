// A promóvideó novemberi képei (4. rész – biciklitúra a Duna-parton): a kombi a biciklikkel, a gáton, a sétahajó,
// a gólyák, a traktor, a kukoricacsövek.
import { G } from '../state.js';
import { skipIntro } from '../intro.js';
import { clearClouds } from '../clouds.js';

const E = () => window.__game.ep4;
const wait = (fn) => new Promise((res) => { const k = () => (fn() ? res() : setTimeout(k, 50)); k(); });
const K = () => G.petike;
function putKid(x, z, h = 0) { const a = K(), me = E().me; a.place(x, z, h); a.path = null; me.vx = me.vz = 0; }
// the family on the dike, riding east
function rideEast(D, x) {
  const L = E().L, z = (L.DIKE.path0 + L.DIKE.path1) / 2;
  for (const [a, dx] of [[G.petike, 0], [G.petya, -3.4], [G.angi, -6.5]]) { a.pos.x = x + dx; a.pos.z = z; a.heading = a.targetHeading = Math.PI / 2; a.path = null; }
  if (!K().onBike) G.usePressed = true;
  D.steer(1, 0, true);
}

export async function prepare() {
  await wait(() => window.__game && window.__game.ep4 && G.episode === 4 && G.mode === 'intro');
  clearClouds();
}

export const shots = [
  { name: '(a kombi jön)', dur: 4.2 },
  { name: 'a kombi', pic: 'kombi', dur: 0.1 },
  { name: '(kiszállás)', until: (D) => D.heard('Először anyáé'), dur: 40 },
  { name: '(leveszi)', dur: 1.6 },
  { name: 'biciklik le', pic: 'biciklik', close: { 'biciklik-k': (D) => D.face(G.petya, 1.65) }, dur: 0.1, cam(D) { D.iso(() => D.body(G.petya, 1.5), 2.0); } },
  { name: '(nyitány vége)', setup(D) { D.free(); skipIntro(); }, until: () => G.mode === 'play', dur: 30 },
  // ---------------------------------------------------------------- on the dike
  { name: '(a gáton)', dur: 3.0, setup(D) { rideEast(D, -30); }, tick(D) { D.steer(1, 0, true); } },
  {
    name: 'gát', pic: 'gat', dur: 0.1,
    setup(D) { const P = K().pos, y = E().me.y; D.persp(() => [P.x + 3.2, y + 1.0, P.z + 4.0], () => [P.x - 0.6, y + 0.9, P.z], 38); },
    tick(D) { D.steer(1, 0, true); },
  },
  {
    name: '(sétahajó)', dur: 1.5,
    setup(D) { const S = E().RIVER4.ship; S.x = K().pos.x - 4; S.dir = 1; S.h = Math.PI / 2; S.st = 'go'; D.free(); },
    tick(D) { D.steer(1, 0, true); },
  },
  {
    name: 'sétahajó', pic: 'hajo', dur: 0.1,
    setup(D) { const S = E().RIVER4.ship; D.persp(() => [S.x - 8, 4.6, -21.5], () => [S.x + 2, 1.8, S.z], 40); },
    end(D) { D.keysOff(); },
  },
  // ---------------------------------------------------------------- the storks take off
  {
    name: '(gólyák)', dur: 0.6,
    setup(D) {
      D.free(); const st = E().FAUNA.birds.filter((b) => b.kind === 'stork' && !b.shore && b.st === 'walk').slice(0, 4);
      D._storks = st; const s0 = st[0];
      st.forEach((s, i) => { s.x = s0.x + (i % 2) * 1.6 - 0.8; s.z = s0.z + Math.floor(i / 2) * 1.4; s.t = 9; });
      putKid(s0.x - 12, s0.z + 2, Math.PI / 2);
    },
  },
  { name: '(felszállnak)', dur: 0.9, tick(D) { const s0 = D._storks[0]; D.steer(s0.x - K().pos.x, s0.z - K().pos.z, true); } },
  {
    name: 'gólyák', pic: 'golyak', dur: 0.1,
    setup(D) { const s0 = D._storks[0], x = s0.x, z = s0.z; D.persp(() => [x - 7, 1.6, z + 6], () => [x + 1, 2.6, z], 46); },
    end(D) { D.keysOff(); },
  },
  // ---------------------------------------------------------------- the tractor
  { name: '(traktor)', dur: 0.6, setup(D) { D.free(); const t = E().FARM.tractor; putKid(t.x + Math.sin(t.h) * 2.6, t.z + Math.cos(t.h) * 2.6, t.h + Math.PI); } },
  {
    name: 'traktor', pic: 'traktor', dur: 0.1,
    setup(D) { const t = E().FARM.tractor; D.persp(() => [t.x + Math.sin(t.h) * 7 + Math.cos(t.h) * 2, 4.2, t.z + Math.cos(t.h) * 7 - Math.sin(t.h) * 2], () => [t.x + Math.sin(t.h) * 1.5, 1.2, t.z + Math.cos(t.h) * 1.5], 42); },
  },
  { name: '(kukorica)', dur: 1.2, setup(D) { D.free(); const tr = E().FARM.trailer; putKid(tr.x + 12, tr.z + 6); } },
  {
    name: 'kukoricacsövek', pic: 'kukorica', dur: 0.1,
    setup(D) { const tr = E().FARM.trailer; D.persp(() => [tr.x - 3.5, 3.2, tr.z + 5], () => [tr.x, 1.6, tr.z], 40); },
  },
];
