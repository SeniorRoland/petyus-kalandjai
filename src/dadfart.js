// Petyus kalandjai – a puki-geg minden részben: Petya (apa) véletlen időközönként elereszt egyet (hang, „PRRRT!”, zöld
// szagfelhő a háta mögül), majd rögtön másra keni – a legközelebbi gyanúsítottra (Petyus, Angi, kutya, galamb, járókelő,
// túrázó, mókus, béka, Karcsi …); aki tud, tiltakozik. Ha senki sincs a közelben, a környéket hibáztatja.
// Használat: a rész fő ciklusa minden képkockán hívja: dadFartTick(dt, ok, suspects, env)
//   ok()        – apa most szabad-e (nincs jelenetben, átvezetőben)
//   suspects()  – [{ kind, x, z, actor? }] a jelölt „tettesek” (az apát ne tartalmazza)
//   env         – 'park' | 'home' | 'hike': a kifogás, ha senki sincs a közelben
import { spawnFx } from './actors.js';
import { sFart, soundAt } from './audio.js';
import { G } from './state.js';
import { say } from './ui.js';
import { V3, pick } from './util.js';

const FARTS = [['PRRRT!', 0.45, 1.1], ['PFFFRRR!', 0.9, 0.95], ['BRÖTTYH!', 0.35, 0.7], ['PRRRRRRT!', 1.2, 1.0], ['PUFF!', 0.25, 1.3], ['PFFT…', 0.3, 1.5]];
const STINK = [0x8fbf3a, 0x9ccc4a, 0x7aa83a, 0xa8c85a];

// a vád (apa) és a tiltakozás (ha a gyanúsított beszél) fajtánként
const BLAME = {
  petyus: ['Petyus! Ezt te voltál?!', 'Fúj, Petyus! Legközelebb szólj előre!', 'Petyus, mit ettél reggelire?!', 'Hű, Petyus… ez erős volt!', 'Petyus! Ilyet nem csinálunk emberek között!'],
  angi: ['Angi… ez nem volt szép tőled.', 'Drágám, ezt hallottam ám!', 'Angi! Mi volt a babfőzelékben?'],
  dog: ['Rossz kutya! Fúj!', 'Ez a kutya… micsoda szag!', 'Hé, kutyus! Fúj, menj innen!'],
  pigeon: ['Ezek a galambok… mit esznek ezek?!', 'Fúj, büdös galamb!'],
  person: ['Bocsánat, de… ön volt az?', 'Hű, ez a bácsi… legalább szólhatna!', 'Ez nem én voltam! Ő volt!'],
  squirrel: ['Ez a mókus mit evett?!', 'Fúj, büdös mókus!'],
  frog: ['Ez a béka volt! Esküszöm!', 'Fúj, ezek a mocsári békák…'],
  bird: ['Ez a madár volt! Fentről jött!'],
  cat: ['Ez a macska volt! Láttam!', 'Fúj, büdös macska!'],
  karcsi: ['Karcsi! Megint a répát zabáltad?!', 'Ez Karcsi volt! A tengerimalacok ilyenek.'],
};
const REPLY = {
  petyus: ['Nem én voltam, apa!', 'Aki mondja, az volt!', 'Apa! Ezt te voltál!', 'Aki először szól, az volt!', 'Fúj, apa!'],
  angi: ['Petya, ugyan már! Te voltál!', 'Ne kend rám, Petya!', 'Ezt most komolyan rám fogod?'],
  person: ['Tessék?! Én?!', 'Hát ez hallatlan!', 'Uram, ez nem én voltam!'],
};
const EXCUSE = {
  park: ['Hű, ez a csatorna… büdös ez a város.', 'Biztos a kukásautó ment el.', 'Ki volt az?! …Senki? Na ugye.'],
  home: ['Ez a lefolyó szaga… ki kéne pucolni.', 'Valami odaégett? …Nem? Akkor a szomszéd.', 'Ki volt az?! …Senki? Na ugye.'],
  hike: ['Ez a mocsár szaga… kénes víz.', 'Biztos egy vaddisznó járt erre.', 'Ki volt az?! …Senki? Na ugye.'],
};

const st = { t: 45 + Math.random() * 45, phase: 'idle', k: 0, sus: null, puffN: 0, puffT: 0, pos: new V3() };
const _o = new V3(), _b = new V3();
if (import.meta.env.DEV) window.__fart = st;   // for testing (dev server only)

function butt(d, out) {   // a háta mögött, a csípőízület magasságában (állva és ülve is)
  d.rig.root.updateMatrixWorld(true); d.rig.hip[0].getWorldPosition(out); d.rig.hip[1].getWorldPosition(_b);
  out.add(_b).multiplyScalar(0.5); out.y += 0.05;
  out.x -= Math.sin(d.heading) * 0.2; out.z -= Math.cos(d.heading) * 0.2;
  return out;
}
function puff(d, n, strong = 1) {
  for (let i = 0; i < n; i++) {
    butt(d, _o); _o.x += (Math.random() - 0.5) * 0.2; _o.z += (Math.random() - 0.5) * 0.2;
    const v = new V3(-Math.sin(d.heading) * 0.15 + (Math.random() - 0.5) * 0.3, 0.1 + Math.random() * 0.15, -Math.cos(d.heading) * 0.15 + (Math.random() - 0.5) * 0.3);
    spawnFx(_o.clone(), v, pick(STINK), (0.12 + Math.random() * 0.14) * strong, 3 + Math.random() * 2, 0, true);
  }
}
function nearest(d, list) {
  let best = null, bd = 6.5;
  for (const s of list) {
    if (!s) continue;
    const dist = Math.hypot(s.x - d.pos.x, s.z - d.pos.z);
    // Petyus a „kedvenc” gyanúsított, de ha más is van a közelben, néha inkább azt
    const w = s.kind === 'petyus' ? dist * (Math.random() < 0.5 ? 0.6 : 1.6) : dist;
    if (w < bd) { bd = w; best = s; }
  }
  return best;
}


export function dadFartTick(dt, ok, suspects, env) {
  const d = G.petya; if (!d || G.paused) return;
  if (st.phase === 'idle') {
    if ((st.t -= dt) > 0) return;
    if (!ok()) { st.t = 4; return; }
    // PRRRT!
    const [txt, len, pitch] = pick(FARTS);
    butt(d, st.pos);
    soundAt(d.pos.x, d.pos.z, () => sFart(len, pitch, 0.9));
    const at = st.pos.clone();
    say({ headWorld: (o) => o.copy(at) }, txt, 1.3);
    puff(d, 8, 1.2); st.puffN = 10; st.puffT = 0;
    st.phase = 'fart'; st.k = 0; st.sus = null;
    return;
  }
  st.k += dt;
  if (st.puffN > 0 && (st.puffT -= dt) <= 0) { st.puffT = 0.15; st.puffN--; puff(d, 1); }
  if (st.phase === 'fart' && st.k > 1.3) {   // gyorsan másra keni
    const s = nearest(d, suspects());
    st.sus = s; st.phase = 'blame'; st.k = 0;
    if (s && BLAME[s.kind]) { say(d, pick(BLAME[s.kind]), 2.8); d.point = 1.4; }
    else say(d, pick(EXCUSE[env] || EXCUSE.park), 2.8);
  } else if (st.phase === 'blame' && st.k > 2.2) {   // a megvádolt tiltakozik (ha tud beszélni)
    const s = st.sus;
    if (s && s.actor && REPLY[s.kind]) say(s.actor, pick(REPLY[s.kind]), 2.4);
    st.phase = 'idle'; st.t = 70 + Math.random() * 90;
  }
}
