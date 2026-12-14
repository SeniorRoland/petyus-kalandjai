// Petyus kalandjai – a promóvideó képei (csak fejlesztéskor: ?promo=<rész>; a fotózást a tools/promo/stills.js végzi).
// A rész „pillanatait” (shots) sorban lejátssza: beállítja a szereplőket, a kamerát (a játék izometrikus kamerája – `cine` –
// vagy egy perspektivikus „filmkamera”), és a pillanat csúcsán megállítja a játékot egy képre (`pic`): a fotós lefotózza,
// majd továbbengedi. Két kép között a játék nem rajzol (`G.skipRender`), így gyorsan halad.
// Forgatókönyv: docs/promo-forgatokonyv.md
import * as THREE from 'three';
import { G } from '../state.js';
import { CAM_OFF, camTarget, camera, updateProjection, view } from '../scene.js';
import { atHeight, cine } from '../cine.js';
import { keys, touch } from '../input.js';
import { CAM_FWD, CAM_RIGHT } from '../player.js';
import { say } from '../ui.js';

const ACT = new URLSearchParams(location.search).get('promo');
const log = (...a) => console.log('[promo]', ...a);

// no HUD, no buttons, no cutscene bars on the pictures (the cards and texts are added in the edit)
const css = document.createElement('style');
css.textContent = `
  body.promo #hud, body.promo #help, body.promo #topright, body.promo #prompt, body.promo #touch, body.promo #toast, body.promo #version,
  body.promo #mini, body.promo #xhair, body.promo #fpsBtn4, body.promo #cineCap, body.promo #filmTitle, body.promo #phaseCard,
  body.promo #big, body.promo #polaroids, body.promo #mAward, body.promo .starPop, body.promo #skipBtn, body.promo #backBtn,
  body.promo #journalBtn, body.promo #guideBtn, body.promo #settingsBtn, body.promo #turnL, body.promo #turnR { display:none !important; }
  body.promo.cine::before, body.promo.cine::after, body.promo.film::before, body.promo.film::after { display:none !important; }
  body.promo #overlay.hide, body.promo .cbar, body.promo #film { display:none !important; }
  body.promo #app canvas { filter:none !important; }`;
document.head.appendChild(css);

// everything said in a bubble (the shots wait for lines)
const heard = [];
new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.textContent) heard.push(n.textContent); })
  .observe(document.getElementById('bubbles') || document.body, { childList: true, subtree: true });

const pcam = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 600), _a = new THREE.Vector3();

// ---------------------------------------------------------------- the toolbox (D) for the shots
export const D = {
  t: 0, shotT: 0, G, keys,
  heard: (s) => heard.some((h) => h.includes(s)),
  say: (a, t, d = 2) => say(a, t, d),
  // a point at height y over (x, z), for the isometric camera (which looks at camTarget's height)
  pt: (x, y, z) => atHeight(x, y - camTarget.y, z),
  body: (a, h = 1) => D.pt(a.pos.x, a.rig.root.position.y + h, a.pos.z),
  mid: (a, b, h = 1) => D.pt((a.pos.x + b.pos.x) / 2, (a.rig.root.position.y + b.rig.root.position.y) / 2 + h, (a.pos.z + b.pos.z) / 2),
  // the game's camera on fn() → {x, z}, `zoom` = half the picture's height (m)
  iso(fn, zoom = 4) { D._persp = null; view.cam = camera; cine.on = true; cine.focus = fn; cine.zoom = zoom; G.viewSizeTarget = zoom; },
  // …at once there (no gliding)
  snap() {
    if (!cine.focus) return; const f = cine.focus();
    camTarget.x = f.x; camTarget.z = f.z; G.viewSize = cine.zoom; updateProjection();
    camera.position.copy(camTarget).add(CAM_OFF); camera.lookAt(camTarget);
  },
  // the film camera: from(t) / at(t) → [x, y, z]
  persp(from, at, fov = 40) { D._persp = { from, at }; pcam.fov = fov; pcam.aspect = innerWidth / innerHeight; pcam.updateProjectionMatrix(); cine.on = true; cine.focus = () => { const p = at(D.shotT); return { x: p[0], z: p[2] }; }; },
  // a close-up from in front of actor a (its face at height h), `dist` m away, a little to the side (side: −1 … 1)
  face(a, h = 1.6, dist = 1.8, side = 0.35, fov = 38) {
    const hx = Math.sin(a.heading), hz = Math.cos(a.heading), y = () => a.rig.root.position.y + h;
    D.persp(() => [a.pos.x + (hx + hz * side) * dist, y() + 0.2, a.pos.z + (hz - hx * side) * dist], () => [a.pos.x, y() - 0.05, a.pos.z], fov);
  },
  free() { D._persp = null; view.cam = camera; cine.on = false; cine.focus = null; },
  // Petyus's stick towards the world direction (dx, dz)
  steer(dx, dz, run = false) {
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    touch.active = true; touch.run = run; touch.x = dx * CAM_RIGHT.x + dz * CAM_RIGHT.z; touch.y = dx * CAM_FWD.x + dz * CAM_FWD.z;
  },
  keysOff() { touch.active = false; touch.x = touch.y = 0; touch.run = false; },
};

// ---------------------------------------------------------------- the run
// a shot: { name, setup(D), until(D, t), dur (s, at most), tick(D, t, dt), cam(D, t), pic: 'kép-neve', close, end(D) }
// with `pic` the game stops at the shot's end (until met / dur over) for the picture; the photographer calls __promo.took()
// `close: { 'kép-neve': (D) => D.iso(…) }` – more pictures of the same (stopped) moment, from other framings (close-ups)
const P = (window.__promo = { ready: false, done: false, want: null, status: () => `${P.name} ${D.t.toFixed(1)}s`, name: '', go: null, took: null, drawing: () => !G.skipRender });
let shots = [], i = -1, running = false;
function next() {
  const prev = shots[i]; if (prev && prev.end) prev.end(D);
  i++; D.shotT = 0;
  if (i >= shots.length) { P.done = true; running = false; G.skipRender = false; log('vége', D.t.toFixed(1)); return; }
  const s = shots[i]; P.name = s.name;
  if (!s.cam) D.free();
  G.skipRender = !s.pic; log('pillanat:', s.name, '@', D.t.toFixed(1));
  if (s.setup) s.setup(D);
  if (s.cam) { s.cam(D, 0); if (!D._persp) D.snap(); }
}
// the photographer took the picture: on we go
P.took = () => {
  const s = shots[i], more = s && s._close && s._close.shift();
  if (more) { more[1](D); if (D._persp) placePersp(); else D.snap(); P.want = ACT + '-' + more[0]; log('  kép:', P.want); return; }
  P.want = null; G.paused = false; next();
};
function placePersp() { const k = D.shotT; pcam.position.set(...D._persp.from(k)); pcam.lookAt(_a.set(...D._persp.at(k))); view.cam = pcam; }
function tick(dt) {
  document.body.classList.add('promo');
  if (!running || P.want) return;
  D.t += dt; D.shotT += dt;
  const s = shots[i]; if (!s) return;
  if (s.tick) s.tick(D, D.shotT, dt);
  if (s.cam) { s.cam(D, D.shotT); if (!D._persp) D.snap(); }   // (the pictures are framed exactly: no gliding)
  if (D._persp) placePersp();
  const over = s.until ? s.until(D, D.shotT) || D.shotT >= (s.dur ?? 60) : D.shotT >= (s.dur ?? 0);
  if (over) {
    if (s.until && D.shotT >= (s.dur ?? 60) && !s.until(D, D.shotT)) log('  (időtúllépés:', s.name + ')');
    if (s.pic) { s._close = Object.entries(s.close || {}); P.want = ACT + '-' + s.pic; G.paused = true; log('  kép:', P.want); } else next();
  }
}
G.preRender = tick;
(async () => {
  const mod = await import(`./act-${ACT}.js`);
  shots = mod.shots;
  if (mod.prepare) await mod.prepare(D);
  P.go = () => { running = true; next(); };
  P.ready = true; log('kész:', ACT, shots.length, 'pillanat');
})();
