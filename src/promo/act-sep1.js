// A promóvideó szeptemberi reggelének képei (2. rész, a filmes nyitánnyal): ébresztő, lufidurrantás, Karcsi szabadon,
// Angi a széken, apa négykézláb.
import { G } from '../state.js';
import { FY } from '../ep2/home.js';
import { rw } from '../ep2/runaway.js';
import { karcsiPos, releaseKarcsi } from '../ep2/karcsi.js';
import { invHooks } from '../ep2/inventory.js';
import { skipIntro } from '../intro.js';

const wait = (fn) => new Promise((res) => { const k = () => (fn() ? res() : setTimeout(k, 50)); k(); });
const kar = (D) => () => { const k = karcsiPos(); return D.pt(k.x, FY + 0.2, k.z); };

export async function prepare() { await wait(() => G.episode === 2 && G.mode === 'intro'); }

export const shots = [
  { name: '(nyitány)', until: (D) => D.heard('BÍP-BÍP'), dur: 60 },
  { name: 'ébresztő', pic: 'ebreszto', dur: 0.8 },
  { name: '(apa felkel)', until: (D) => D.heard('Hehe'), dur: 60, },
  { name: 'lufi', pic: 'lufi', until: (D) => D.heard('Jó reggelt, bajnok'), dur: 6 },
  { name: '(nyitány vége)', setup(D) { D.free(); skipIntro(); }, until: () => G.mode === 'play', dur: 20 },
  // ---------------------------------------------------------------- Karcsi out on the kitchen floor
  { name: '(konyha)', dur: 1.5, setup() { const m = G.angi; G.petike.place(m.pos.x + 1.6, m.pos.z + 1.3, Math.PI); G.petike.pos.y = FY; } },
  { name: '(Karcsi kint)', dur: 0.8, setup() { const m = G.angi; releaseKarcsi(m.pos.x + 1.9, m.pos.z + 0.5); invHooks.karcsiFree?.(); } },
  { name: 'Karcsi szabad', dur: 0.2, cam(D) { D.iso(kar(D), 1.4); } },
  { name: '(Angi észreveszi)', until: () => rw.mom === 'onChair', dur: 15, cam(D) { D.iso(() => D.body(G.angi, 1.0), 2.0); } },
  { name: 'Angi a széken', pic: 'angi-szek', close: { 'angi-szek-k': (D) => D.iso(() => D.body(G.angi, 1.5), 0.8) }, dur: 0.8, cam(D) { D.iso(() => D.body(G.angi, 1.2), 1.9); } },
  { name: '(apa négykézláb)', until: () => rw.dad === 'crawl', dur: 20, cam(D) { D.iso(() => D.body(G.angi, 1.2), 2.4); } },
  { name: 'apa négykézláb', dur: 1.6, cam(D) { D.iso(() => D.pt((G.petya.pos.x + karcsiPos().x) / 2, FY + 0.4, (G.petya.pos.z + karcsiPos().z) / 2), 2.3); } },
];
