// Petyus kalandjai – viewturn: a nézet forgatása minden pályán – 90°-onként (⟲ ⟳ jobb felül, Q / R, , és .) vagy finoman,
// folyamatosan (egér középső gombjával húzva, érintőn két ujjal csavarva, a ⟲ ⟳ gombot nyomva tartva).
// CAM_OFF (scene.js) and the screen-relative walking directions CAM_FWD / CAM_RIGHT (player.js) turn together, to any angle; the
// camera, cine.js, the fading props (occlude.js), dragging the view (input.js), part 2's walls, the huts read them every frame.
// The 90° steps go to the next "corner" view (45° + k·90°: the default south-east one and its turns); from a free angle the first
// step snaps to the nearest corner in that direction.
import { CAM_OFF } from './scene.js';
import { CAM_FWD, CAM_RIGHT } from './player.js';
import { G } from './state.js';
import { $, damp } from './util.js';

const CAM_R = Math.hypot(CAM_OFF.x, CAM_OFF.z), CAM_Y = CAM_OFF.y, Q = Math.PI / 2;
const BASE = Math.atan2(CAM_OFF.x, CAM_OFF.z);   // (45°: the default, south-east view)
export const viewTurn = { yaw: BASE, want: BASE };
function applyYaw(y) {
  const sy = Math.sin(y), cy = Math.cos(y);
  CAM_OFF.set(sy * CAM_R, CAM_Y, cy * CAM_R); CAM_FWD.set(-sy, 0, -cy); CAM_RIGHT.set(cy, 0, -sy);
}
// may the view turn now? only while playing: not in first-person view, not in a cutscene (the film bars), not paused
export function canTurn() {
  const b = document.body.classList;
  return G.mode === 'play' && !G.fps && !G.paused && !b.contains('cine') && !b.contains('film');
}
// dir +1: the view turns left (⟲), −1: right (⟳) – to the next corner view (from a free angle: the nearest one that way)
export function turnView(dir) {
  if (!canTurn()) return;
  const k = (viewTurn.want - BASE) / Q, r = Math.round(k);
  const onCorner = Math.abs(k - r) < 0.02;
  viewTurn.want = BASE + Q * (onCorner ? r + dir : (dir > 0 ? Math.ceil(k) : Math.floor(k)));
}
// a free turn by `rad` (+ = like ⟲): follows the hand at once (no easing)
export function rotateView(rad) {
  if (!canTurn() || !rad) return;
  viewTurn.want += rad; viewTurn.yaw = viewTurn.want; applyYaw(viewTurn.yaw);
}
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Comma' || e.code === 'KeyQ') turnView(1);   // (Q / R and , . – the same on every level)
  if (e.code === 'Period' || e.code === 'KeyR') turnView(-1);
});
// the two buttons (top right, before 🏠); shown while playing. A tap: a 90° step; held down: turns smoothly while held.
const HOLD = 0.28, HOLD_SPEED = 1.5;   // (s before a press counts as holding · rad/s while held)
let held = null;   // { dir, t, turned }
export function setupTurnButtons() {
  const before = $('menuBtn');
  for (const [id, t, ttl, d] of [['turnL', '⟲', 'Nézet forgatása balra ( , ) – nyomva tartva folyamatosan', 1], ['turnR', '⟳', 'Nézet forgatása jobbra ( . ) – nyomva tartva folyamatosan', -1]]) {
    const b = document.createElement('button'); b.className = 'btn'; b.id = id; b.textContent = t; b.title = ttl; b.style.display = 'none';
    b.style.touchAction = 'none';
    b.addEventListener('pointerdown', (e) => { if (e.button > 0) return; held = { dir: d, t: 0, turned: false }; try { b.setPointerCapture(e.pointerId); } catch { /* (no capture: fine) */ } e.preventDefault(); e.stopPropagation(); });
    b.addEventListener('pointerup', () => { if (held && held.dir === d && !held.turned) turnView(d); held = null; b.blur(); });
    b.addEventListener('pointercancel', () => { held = null; });
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    before.parentNode.insertBefore(b, before);
  }
}
let shown = null;
// every step: ease the camera to the wanted side (the 90° steps); a held button turns smoothly; show the buttons only while playing
export function updateViewTurn(dt) {
  if (held) {
    held.t += dt;
    if (held.t > HOLD && canTurn()) { held.turned = true; rotateView(held.dir * HOLD_SPEED * dt); }
  }
  if (Math.abs(viewTurn.yaw - viewTurn.want) > 1e-4) { viewTurn.yaw = damp(viewTurn.yaw, viewTurn.want, 7, dt); applyYaw(viewTurn.yaw); }
  const on = G.mode === 'play';
  if (on !== shown) { shown = on; for (const id of ['turnL', 'turnR']) { const b = $(id); if (b) b.style.display = on ? 'inline-block' : 'none'; } }
}
