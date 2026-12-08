// Petyus kalandjai – 3. rész: „Visszhang” (7. csibészség).
//
// A kilátó tetején Szóköz – Petyus tölcsért formál a kezével, és kiált („HAHÓÓÓ!”, „APA HORKOL!” …); a szurdok visszhangja
// háromszor felel, egyre halkabban és egyre furcsábban („…horkol… orrrrkol…”). A kiáltástól a környék madarai felrebbennek.
// Ha egymás után (25 mp-en belül) harmadszor is kiált, lentről mindenki visszakiabál: a túrázók felnéznek és öklüket rázzák
// („CSEND LEGYEN!”), a büfés néni a pult mögül („Ki kiabál?!”), apa: „Petyus, ne szégyeníts meg!”.
// ★ felel a visszhang · ★★ legalább 5 madár rebben fel egy kiáltásra · ★★★ lentről mindenki visszakiabál.
import * as THREE from 'three';
import { G } from '../state.js';
import { scene, view } from '../scene.js';
import * as sfx from '../sfx.js';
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
import { fp } from './fps3.js';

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
  soundAt(p.x, p.z, () => sfx.echoCall(), 1);
  // where the gorge is: ahead – away from the camera (in the first-person view: where he looks)
  const fx = fp.on ? Math.sin(fp.yaw) : CAM_FWD.x, fz = fp.on ? Math.cos(fp.yaw) : CAM_FWD.z, rx = fp.on ? -fz : CAM_RIGHT.x, rz = fp.on ? fx : CAM_RIGHT.z;
  // the shout flies off: rings of sound spreading out from him
  for (let r = 0; r < 3; r++) wave(p.x, me.y + 1.3, p.z, r * 0.22, 14, 1.6);
  // the echo: three times from the gorge, fainter and stranger each time – the words drifting in, wavering, fading
  echoes.forEach((e, i) => setTimeout(() => {
    if (G.mode !== 'play') return;
    const d = fp.on ? 7 + i * 3.5 : 2.2 + i * 1.2, sd = fp.on ? (i - 1) * 2.6 : (i === 1 ? -1 : 1) * (2.2 + i * 0.8), ex = p.x + fx * d + rx * sd, ez = p.z + fz * d + rz * sd, ey = me.y + (fp.on ? 1.8 + i * 0.7 : 0.6 + i * 0.5);
    echoText(e, ex, ey, ez, i);
    wave(ex, ey - 0.4, ez, 0, 5 - i, 1.2, 0.35 - i * 0.08);
    soundAt(ex, ez, () => { sfx.echoBack(i); sVoice('Petyus', e, i ? 'mutter' : 'shout', 1.2); }, 0.75 - i * 0.2);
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
// ---------------------------------------------------------------- the show: the echo's words, the rings of sound
// the words: big comic letters in the gorge, each one bobbing on its own; they drift up, spread out, blur and fade – the later
// echoes smaller and further
const floats = [], waves = [], P = new THREE.Vector3();
function echoText(text, x, y, z, i) {
  if (!document.getElementById('echoCss')) {
    const st = document.createElement('style'); st.id = 'echoCss';
    st.textContent = `.echoTxt{position:fixed;left:0;top:0;pointer-events:none;z-index:13;white-space:nowrap;font-family:Bangers,Impact,sans-serif;font-size:42px;color:#f4fbff;
      -webkit-text-stroke:1.5px #2a5d8c;text-shadow:0 0 14px rgba(140,205,255,.95),0 0 30px rgba(140,205,255,.6),3px 3px 0 #2a5d8c;will-change:transform,opacity}
      .echoTxt span{display:inline-block;animation:echoBob 1.1s ease-in-out infinite}
      @keyframes echoBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-0.18em)}}
      body.mobile .echoTxt{font-size:26px}`;
    document.head.appendChild(st);
  }
  const el = document.createElement('div'); el.className = 'echoTxt';
  [...text].forEach((ch, k) => { const sp = document.createElement('span'); sp.textContent = ch === ' ' ? ' ' : ch; sp.style.animationDelay = (k * 0.07) + 's'; el.appendChild(sp); });
  document.body.appendChild(el);
  floats.push({ el, x, y, z, t: 0, life: 2.4, i });
}
const waveGeo = new THREE.RingGeometry(0.9, 1, 56).rotateX(-Math.PI / 2);
function wave(x, y, z, delay, r1, life, op = 0.55) {
  const m = new THREE.Mesh(waveGeo, new THREE.MeshBasicMaterial({ color: 0xd8efff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.position.set(x, y, z); m.scale.setScalar(0.3); m.renderOrder = 3; scene.add(m);
  waves.push({ m, t: -delay, life, r1, op });
}
function showTick(dt) {
  for (let k = floats.length - 1; k >= 0; k--) {
    const f = floats[k]; f.t += dt; const u = f.t / f.life;
    if (u >= 1 || G.mode !== 'play') { f.el.remove(); floats.splice(k, 1); continue; }
    P.set(f.x, f.y + u * 0.9, f.z).project(view.cam);
    if (P.z > 1) { f.el.style.opacity = '0'; continue; }
    const sx = (P.x + 1) / 2 * innerWidth, sy = (1 - P.y) / 2 * innerHeight, sc = (1.25 - f.i * 0.25) * (0.85 + u * 0.3);
    const op = (u < 0.12 ? u / 0.12 : 1 - Math.pow((u - 0.12) / 0.88, 1.6)) * (1 - f.i * 0.18);
    f.el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%) scale(${sc.toFixed(3)})`;
    f.el.style.opacity = op.toFixed(3); f.el.style.letterSpacing = (0.04 + u * 0.35).toFixed(3) + 'em';
    f.el.style.filter = `blur(${(f.i * 0.5 + Math.max(0, u - 0.5) * 3).toFixed(2)}px)`;
  }
  for (let k = waves.length - 1; k >= 0; k--) {
    const w = waves[k]; w.t += dt; if (w.t < 0) continue;
    const u = w.t / w.life;
    if (u >= 1 || G.mode !== 'play') { scene.remove(w.m); w.m.material.dispose(); waves.splice(k, 1); continue; }
    w.m.scale.setScalar(0.3 + (w.r1 - 0.3) * (1 - Math.pow(1 - u, 2))); w.m.material.opacity = w.op * (u < 0.1 ? u / 0.1 : 1 - u);
  }
}

// while he shouts: hands round his mouth, a moment still (move3.js asks first)
export function echoKidTick(dt) {
  if (EC.busyT > 0) EC.busyT -= dt;
  if (floats.length || waves.length) showTick(dt);
  if (EC.poseT <= 0) return false;
  EC.poseT -= dt;
  const a = G.petike, r = a.rig, k = Math.sin(Math.min(1, (POSE - EC.poseT) / 0.2) * Math.PI / 2);
  a.animate(dt, false, 0);
  r.sh[0].rotation.x = r.sh[1].rotation.x = -2.25 * k; r.sh[0].rotation.z = 0.75 * k; r.sh[1].rotation.z = -0.75 * k;
  a.sync(); a.rig.root.position.y = me.y;
  return true;
}
