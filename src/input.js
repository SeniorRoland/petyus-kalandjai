// Petyus kalandjai – input: Billentyűzet, egér, érintéses vezérlők.
import { JUG, jugPress } from './activities/juggle.js';
import { MUTE_ICON, cycleSoundMode, soundMode } from './audio.js';
import { resetBallToPlayer } from './ball.js';
import { skipIntro } from './intro.js';
import { G } from './state.js';
import { $, clamp } from './util.js';
import { toast } from './ui.js';
import { journalOpen, toggleJournal } from './mischief.js';
import { guideOpen, toggleGuide } from './guide.js';
import { settingsOpen, toggleSettings } from './settings.js';
import { CAM_FWD, CAM_RIGHT } from './player.js';
import { rotateView } from './viewturn.js';

// ---------------------------------------------------------------- input
// the ball back to Petyus (B, the ⚽ IDE button): the park's ball, or at school the field's (G.ballHereHook – school.js)
function ballHere() { if (G.pstate === 'juggle') return; if (!G.episode || G.episode === 1) resetBallToPlayer(); else if (G.ballHereHook) G.ballHereHook(); }
export const keys = {};
export const touch = { active: false, x: 0, y: 0, run: false };
export let kickHeld = false;
window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'KeyN') { toggleJournal(); return; }
  if (journalOpen()) { if (e.code === 'Escape') toggleJournal(false); return; }   // the journal is open: keys don't reach the game
  if (e.code === 'KeyO') { toggleSettings(); return; }   // the settings: the volumes (settings.js)
  if (settingsOpen()) { if (e.code === 'Escape') toggleSettings(false); return; }
  if (e.code === 'KeyL') { toggleGuide(); return; }   // the level's description (guide.js)
  if (guideOpen()) { if (e.code === 'Escape') toggleGuide(false); return; }
  keys[e.code] = true;
  if ((G.pstate === 'juggle' || G.jugAlt) && !(G.jugAlt && e.repeat)) { for (const k in JUG) if (JUG[k].codes.includes(e.code)) jugPress(k); }
  if (e.code === 'Space') { kickHeld = true; G.kickPressed = true; }
  if (e.code === 'Enter' || e.code === 'Escape') skipIntro();
  if (e.code === 'KeyM') toggleMute();
  if (e.code === 'Equal' || e.code === 'NumpadAdd' || e.key === '+') zoomBy(0.85);
  if (e.code === 'Minus' || e.code === 'NumpadSubtract' || e.key === '-') zoomBy(1 / 0.85);
  if (e.code === 'Digit0' || e.code === 'Numpad0') G.zoom = 1;
  if (e.code === 'KeyB') ballHere();   // the ball here (the park; at school: the field's ball)
  if (e.code === 'KeyE') G.usePressed = true;
  if (e.code === 'KeyH') { const h = $('help'); h.style.display = h.style.display === 'none' ? 'block' : 'none'; }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; if (e.code === 'Space') { kickHeld = false; G.kickReleased = true; } });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
// zoom: wheel, + / − (0 = back to normal), two-finger pinch on touch screens. Range ≈ 3× closer … 2.6× further than normal.
export const ZOOM_MIN = 0.3, ZOOM_MAX = 2.6;
// G.zoomMax: a scene may forbid zooming out past its own framing (part 2: 1 = the overview is the furthest)
export function zoomBy(f) { G.zoom = clamp(G.zoom * f, ZOOM_MIN, G.zoomMax || ZOOM_MAX); }
window.addEventListener('wheel', (e) => { if (journalOpen() || guideOpen() || settingsOpen()) return; zoomBy(Math.pow(1.0015, clamp(e.deltaY, -240, 240))); }, { passive: true });
// sound: all → effects only (no music) → none → all (M / the button; remembered – audio.js)
const MUTE_TITLE = { all: 'Hang: minden (M)', sfx: 'Hang: csak effektek, zene nélkül (M)', none: 'Hang: némítva (M)' };
function showMute() { const b = $('muteBtn'), m = soundMode(); b.textContent = MUTE_ICON[m]; b.title = MUTE_TITLE[m]; }
function toggleMute() { cycleSoundMode(); showMute(); toast(MUTE_TITLE[soundMode()].replace(' (M)', ''), 1.4); }
showMute();
$('muteBtn').onclick = toggleMute;
$('skipBtn').onclick = () => skipIntro();
// touch joystick
// looking around (panning): drag the game view with the mouse (desktop) or one finger (touch – not on the joystick / buttons).
// Screen pixels → ground metres: the orthographic view is 2·viewSize tall; the ground is seen at an angle (CAM_OFF: sin ≈ 0.52).
// screen right / forward on the ground: CAM_RIGHT / CAM_FWD (player.js – they turn with the camera, to any angle: viewturn.js)
const PAN_SIN = 34 / Math.hypot(40, 34, 40), PAN_MAX = 28, TURN_PX = 0.008;   // (TURN_PX: rad per pixel of a middle-button drag)
function panBy(dx, dy) {
  const u = 2 * G.viewSize / window.innerHeight;
  let x = G.pan.x - (CAM_RIGHT.x * dx - CAM_FWD.x * dy / PAN_SIN) * u, z = G.pan.z - (CAM_RIGHT.z * dx - CAM_FWD.z * dy / PAN_SIN) * u;
  const l = Math.hypot(x, z); if (l > PAN_MAX) { x *= PAN_MAX / l; z *= PAN_MAX / l; }
  G.pan.x = x; G.pan.z = z; G.pan.t = 0;
}
{
  // left button: panning · middle button: turning the view smoothly (a horizontal drag – viewturn.js; grabbing the near ground)
  const app = $('app'); let mx = null, my = null, mb = 0, tid = null, tx = 0, ty = 0;
  app.addEventListener('mousedown', (e) => {
    if (e.button !== 0 && e.button !== 1) return;
    if (e.button === 1) e.preventDefault();   // (no auto-scroll)
    mx = e.clientX; my = e.clientY; mb = e.button; app.classList.add(mb === 1 ? 'turning' : 'panning');
  });
  window.addEventListener('mousemove', (e) => {
    if (mx === null || G.fps) return;
    if (mb === 1) rotateView(-(e.clientX - mx) * TURN_PX); else panBy(e.clientX - mx, e.clientY - my);
    mx = e.clientX; my = e.clientY;
  });
  window.addEventListener('mouseup', () => { mx = null; app.classList.remove('panning', 'turning'); });
  app.addEventListener('auxclick', (e) => { if (e.button === 1) e.preventDefault(); });
  app.addEventListener('touchstart', (e) => { if (e.touches.length === 1) { const t = e.touches[0]; tid = t.identifier; tx = t.clientX; ty = t.clientY; } else tid = null; }, { passive: true });
  app.addEventListener('touchmove', (e) => { if (e.touches.length !== 1 || tid === null) return; const t = e.touches[0]; if (t.identifier !== tid || G.fps) return; panBy(t.clientX - tx, t.clientY - ty); tx = t.clientX; ty = t.clientY; }, { passive: true });
  app.addEventListener('touchend', () => { tid = null; });
}
// two fingers on the game view: pinch – zoom; twist – turning the view smoothly (viewturn.js). Both at once; the twist only starts
// after the fingers have turned TWIST_DEAD (so a plain pinch doesn't turn the view), then follows the fingers exactly.
{
  let d0 = 0, z0 = 1, a0 = 0, twisting = false;
  const TWIST_DEAD = 0.14;
  const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const ang = (t) => Math.atan2(t[1].clientY - t[0].clientY, t[1].clientX - t[0].clientX);
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const app = $('app');
  app.addEventListener('touchstart', (e) => { if (e.touches.length === 2) { d0 = dist(e.touches); z0 = G.zoom; a0 = ang(e.touches); twisting = false; } }, { passive: true });
  app.addEventListener('touchmove', (e) => {
    if (e.touches.length !== 2 || d0 <= 0) return;
    G.zoom = clamp(z0 * d0 / Math.max(10, dist(e.touches)), ZOOM_MIN, G.zoomMax || ZOOM_MAX);
    const a = ang(e.touches), da = wrap(a - a0);
    if (!twisting && Math.abs(da) > TWIST_DEAD) { twisting = true; a0 = a; }
    else if (twisting) { rotateView(da); a0 = a; }   // (clockwise fingers: the picture turns clockwise with them)
    e.preventDefault();
  }, { passive: false });
  app.addEventListener('touchend', (e) => { if (e.touches.length < 2) { d0 = 0; twisting = false; } });
}
export const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
// the right-hand stick (touch, first-person view only): looking round. x: right, y: up (−1 … 1); the first-person cameras
// (ep2.js updateFpsCam, ep3/fps3.js updateFpsCam3) turn by it every frame – `stickLook`
export const lookStick = { x: 0, y: 0, active: false, t: 0 };
const LOOK_YAW = 2.4, LOOK_PITCH = 1.5;   // (rad/s at full tilt; squared response: small tilts turn slowly, for aiming)
export function stickLook(fp, lo = -1.35, hi = 1.3) {
  const now = performance.now(), dt = Math.min(0.1, (now - (lookStick.t || now)) / 1000); lookStick.t = now;
  if (!lookStick.active) return;
  const sx = lookStick.x * Math.abs(lookStick.x), sy = lookStick.y * Math.abs(lookStick.y);
  fp.yaw -= sx * LOOK_YAW * dt; fp.pitch = clamp(fp.pitch + sy * LOOK_PITCH * dt, lo, hi);
}
if (isTouch) {
  // the stick: centre and travel come from its actual size (the phone layout makes it smaller – index.html), not fixed pixels
  const joy = $('joy'), knob = $('joyKnob'); let jid = null, jcx = 0, jcy = 0, home = 45, travel = 45, reach = 55;
  const measure = () => { const w = joy.clientWidth || 140, k = knob.offsetWidth || 50; home = (w - k) / 2; travel = home; reach = w * 0.4; };
  const release = () => { jid = null; touch.active = false; touch.x = touch.y = 0; knob.style.left = knob.style.top = ''; };   // the CSS centre (index.html) of whatever size the stick has
  joy.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; jid = t.identifier; measure(); const r = joy.getBoundingClientRect(); jcx = r.left + r.width / 2; jcy = r.top + r.height / 2; touch.active = true; e.preventDefault(); }, { passive: false });
  window.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) if (t.identifier === jid) { let dx = (t.clientX - jcx) / reach, dy = (t.clientY - jcy) / reach; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } touch.x = dx; touch.y = -dy; knob.style.left = (home + dx * travel) + 'px'; knob.style.top = (home - touch.y * travel) + 'px'; } }, { passive: false });
  for (const ev of ['touchend', 'touchcancel']) window.addEventListener(ev, (e) => { for (const t of e.changedTouches) if (t.identifier === jid) release(); });
  // turning the phone changes the layout (and the stick's size): back to the CSS centre of the new size
  window.addEventListener('resize', () => { if (jid === null) { knob.style.left = knob.style.top = ''; } if (lid === null) lknob.style.left = lknob.style.top = ''; });
  // the look stick (right hand): shown only in the first-person view (body.fps – kept in step with G.fps here)
  const ljoy = $('lookJoy'), lknob = $('lookKnob'); let lid = null, lcx = 0, lcy = 0, lhome = 45, ltravel = 45, lreach = 55;
  const lrelease = () => { lid = null; lookStick.active = false; lookStick.x = lookStick.y = 0; lknob.style.left = lknob.style.top = ''; };
  ljoy.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; lid = t.identifier; const w = ljoy.clientWidth || 140, k = lknob.offsetWidth || 50; lhome = ltravel = (w - k) / 2; lreach = w * 0.4; const r = ljoy.getBoundingClientRect(); lcx = r.left + r.width / 2; lcy = r.top + r.height / 2; lookStick.active = true; e.preventDefault(); e.stopPropagation(); }, { passive: false });
  window.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) if (t.identifier === lid) { let dx = (t.clientX - lcx) / lreach, dy = (t.clientY - lcy) / lreach; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } lookStick.x = dx; lookStick.y = -dy; lknob.style.left = (lhome + dx * ltravel) + 'px'; lknob.style.top = (lhome + dy * ltravel) + 'px'; } }, { passive: false });
  for (const ev of ['touchend', 'touchcancel']) window.addEventListener(ev, (e) => { for (const t of e.changedTouches) if (t.identifier === lid) lrelease(); });
  let fpsShown = false;
  setInterval(() => { const on = !!G.fps; if (on !== fpsShown) { fpsShown = on; document.body.classList.toggle('fps', on); if (!on) lrelease(); } }, 150);
  $('kickBtn').addEventListener('touchstart', (e) => { kickHeld = true; G.kickPressed = true; e.preventDefault(); }, { passive: false });
  $('kickBtn').addEventListener('touchend', (e) => { kickHeld = false; G.kickReleased = true; e.preventDefault(); }, { passive: false });
  $('useBtn').addEventListener('touchstart', (e) => { G.usePressed = true; e.preventDefault(); }, { passive: false });
  $('ballBtn').addEventListener('touchstart', (e) => { ballHere(); e.preventDefault(); }, { passive: false });   // the R key on a keyboard
  for (const b of document.querySelectorAll('#jTouch button')) b.addEventListener('touchstart', (e) => { jugPress(b.dataset.k); e.preventDefault(); }, { passive: false });
  $('runBtn').addEventListener('touchstart', (e) => { G.runPressed = true; if (G.pstate === 'photo') { e.preventDefault(); return; }   // „Fotóbomba”: GRIMASZ
    touch.run = !touch.run; $('runBtn').style.background = touch.run ? 'rgba(255,122,61,.85)' : ''; e.preventDefault(); }, { passive: false });
}

