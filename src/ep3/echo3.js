// Petyus kalandjai – 3. rész: „Visszhang” (7. csibészség).
//
// A kilátó tetején Szóköz – Petyus tölcsért formál a kezével, és kiált („HAHÓÓÓ!”, „APA HORKOL!” …); a szurdok visszhangja
// háromszor felel, egyre halkabban és egyre furcsábban („…horkol… orrrrkol…”). A kiáltástól a környék madarai felrebbennek.
// Ha egymás után (25 mp-en belül) harmadszor is kiált, lentről mindenki visszakiabál: a túrázók felnéznek és öklüket rázzák
// („CSEND LEGYEN!”), a büfés néni a pult mögül („Ki kiabál?!”), apa: „Petyus, ne szégyeníts meg!”.
// ★ felel a visszhang · ★★ legalább 5 madár rebben fel egy kiáltásra · ★★★ lentről mindenki visszakiabál.
import { G } from '../state.js';
import { say } from '../ui.js';
import { soundAt, sVoice } from '../audio.js';
import { pick } from '../util.js';
import { CAM_FWD, CAM_RIGHT } from '../player.js';
import { award } from '../mischief.js';
import * as L from './layout.js';
import { HIKE } from './world3.js';
import { me } from './move3.js';
import { scareBirds } from './fauna3.js';
import { applaud } from './hikers3.js';

const SHOUTS = [
  ['HAHÓÓÓ!', ['…hahóóó!', '…ahóóó…', '…óóó…']],
  ['APA HORKOL!', ['…apa horkol!', '…horkol…', '…orrrrkol…']],
  ['ITT VAGYOOOK!', ['…itt vagyok!', '…vagyok…', '…agyok…']],
  ['KI A LEGJOBB?', ['…a legjobb?', '…Petyus!', '…tyus…']],
  ['APA FÉL A VIA FERRATÁN!', ['…fél a via ferratán!', '…ferratán…', '…atán…']],
  ['PALACSINTÁT KÉREK!', ['…palacsintát kérek!', '…kérek…', '…érek…']],
];
const SERIES = 25, POSE = 1.0, BUSY = 3.2;
const EC = { k: 0, n: 0, lastT: -99, busyT: 0, poseT: 0 };
export const ECHO = { EC, shout: () => shout() };   // (debugging, tests)
export function resetEcho3() { EC.n = 0; EC.lastT = -99; EC.busyT = 0; EC.poseT = 0; }

// Space on the lookout's top (move3.js action3 asks; onTop: he stands up there)
export function echoAction(onTop) {
  if (!onTop || G.mode !== 'play') return null;
  if (EC.busyT > 0) return { txt: '…', kick: () => {}, kickLabel: 'KIÁLTÁS' };   // (the echo is still answering)
  return { txt: 'Szóköz – kiáltás a szurdokba', kick: shout, kickLabel: 'KIÁLTÁS' };
}
function shout() {
  const a = G.petike, p = a.pos, now = G.clockT;
  if (now - EC.lastT > SERIES) EC.n = 0;
  EC.n++; EC.lastT = now; EC.busyT = BUSY; EC.poseT = POSE;
  const [txt, echoes] = SHOUTS[EC.k++ % SHOUTS.length];
  say(a, txt, 1.4);
  // the echo: three times from the gorge (ahead, away from the camera), fainter and stranger each time
  echoes.forEach((e, i) => setTimeout(() => {
    if (G.mode !== 'play') return;
    const d = 6 + i * 3, sd = (i - 1) * 3, ex = p.x + CAM_FWD.x * d + CAM_RIGHT.x * sd, ez = p.z + CAM_FWD.z * d + CAM_RIGHT.z * sd, ey = me.y + 1.6 + i * 0.6;
    say({ headWorld: (v) => v.set(ex, ey, ez) }, e, 1.3, '');
    soundAt(ex, ez, () => sVoice('Petyus', e, i ? 'mutter' : 'shout', 1.2), 0.7 - i * 0.2);
  }, 900 + i * 750));
  // the birds round about: up they go
  const nb = scareBirds(p.x, p.z, 30);
  if (nb >= 5) setTimeout(() => say(a, pick(['Hű, mennyi madár!', 'Nézd, felrepültek!']), 1.6), 1200);
  // the third one in a row: everyone below shouts back (★★★); else the stars once the echo is done (one award per shout)
  if (EC.n >= 3) { EC.n = 0; setTimeout(everyoneBack, 3000); }
  else setTimeout(() => { if (G.mode === 'play') award('r3-visszhang', nb >= 5 ? 2 : 1); }, 3000);
}
function everyoneBack() {
  if (G.mode !== 'play') return;
  const K = L.LOOKOUT, v = HIKE.vendor, d = G.petya;
  applaud(K.x, K.z, 60, 'shout');
  if (v) setTimeout(() => say(v, pick(['Ki kiabál?!', 'Hé! Ez itt nem a vásártér!', 'Elijeszted a vevőimet!']), 2.2), 500);
  setTimeout(() => say(d, pick(['Petyus, ne szégyeníts meg!', 'PETYUS! Elég legyen!', 'Bocsánat… az enyém. Nem ismerem.']), 2.4), 1300);
  setTimeout(() => say(G.petike, pick(['Hihi… mindenki engem hall!', 'Upsz.', 'Csak a visszhangot próbáltam…']), 1.8), 3400);
  award('r3-visszhang', 3);
}
// while he shouts: hands round his mouth, a moment still (move3.js asks first)
export function echoKidTick(dt) {
  if (EC.busyT > 0) EC.busyT -= dt;
  if (EC.poseT <= 0) return false;
  EC.poseT -= dt;
  const a = G.petike, r = a.rig, k = Math.sin(Math.min(1, (POSE - EC.poseT) / 0.2) * Math.PI / 2);
  a.animate(dt, false, 0);
  r.sh[0].rotation.x = r.sh[1].rotation.x = -2.25 * k; r.sh[0].rotation.z = 0.75 * k; r.sh[1].rotation.z = -0.75 * k;
  a.sync(); a.rig.root.position.y = me.y;
  return true;
}
