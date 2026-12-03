// Petyus kalandjai – camera: Kamerakövetés.
import { cine, shakeNow } from './cine.js';
import { CAM_OFF, SUN_OFF, camTarget, camera, sun, updateProjection } from './scene.js';
import { G, ball, roller } from './state.js';
import { damp } from './util.js';

// ---------------------------------------------------------------- camera
export function updateCamera(dt) {
  let tx, tz;
  if (cine.on && cine.focus) {
    const f = cine.focus(); tx = f.x; tz = f.z; G.viewSizeTarget = cine.zoom;
  } else if (G.mode === 'intro') {
    const rp = roller.rider ? roller.pos : G.petike.pos;
    tx = (G.petya.pos.x + G.angi.pos.x + rp.x) / 3; tz = (G.petya.pos.z + G.angi.pos.z + rp.z) / 3;
    G.viewSizeTarget = G.zoomOverride || 7.5;
  } else if (G.mode === 'play') {
    const bw = G.pstate === 'free' || G.pstate === 'autoBall' ? 0.25 * Math.min(1, G.zoom) : 0;   // lean towards the ball only while playing football (close up: less)
    tx = G.petike.pos.x + (ball.active ? (ball.pos.x - G.petike.pos.x) * bw : 0); tz = G.petike.pos.z + (ball.active ? (ball.pos.z - G.petike.pos.z) * bw : 0);
    const fy = G.petike.flyY || 0; if (fy > 0) { tx -= fy * 0.7 * CAM_OFF.x / CAM_OFF.y; tz -= fy * 0.7 * CAM_OFF.z / CAM_OFF.y; }   // up with the balloons: keep him in the picture
  } else { tx = 0; tz = -4; }
  // looking around (input.js panBy): the dragged offset; it glides back a few seconds after letting go (not in cutscenes)
  G.pan.t += dt;
  if (G.pan.t > 3) { G.pan.x = damp(G.pan.x, 0, 1.6, dt); G.pan.z = damp(G.pan.z, 0, 1.6, dt); }
  if (!cine.on && G.mode === 'play') { tx += G.pan.x; tz += G.pan.z; }
  const panning = G.pan.t < 0.2 && !cine.on;
  const ck = cine.on ? 3.5 / Math.max(0.3, cine.slow) : panning ? 30 : 3;   // the cutscene camera keeps up even in slow motion; dragging moves it at once
  camTarget.x = damp(camTarget.x, tx, ck, dt); camTarget.z = damp(camTarget.z, tz, ck, dt);
  camera.position.copy(camTarget).add(CAM_OFF); camera.lookAt(camTarget);
  const s = shakeNow(); if (s > 0) { camera.position.x += (Math.random() - 0.5) * s; camera.position.y += (Math.random() - 0.5) * s * 0.6; camera.position.z += (Math.random() - 0.5) * s; }   // not the seeded rand: keeps the world deterministic
  // the scene sets the base framing (viewSizeTarget); the player's zoom (G.zoom: wheel, +/−, pinch) multiplies it – except in cutscenes
  const want = cine.on ? G.viewSizeTarget : G.viewSizeTarget * G.zoom;
  if (Math.abs(G.viewSize - want) > 0.001) { G.viewSize = damp(G.viewSize, want, 6, dt); updateProjection(); }
  // shadow camera follows (snapped to texels to avoid shimmering)
  const step = 64 / 2048; const sx = Math.round(camTarget.x / step) * step, sz = Math.round(camTarget.z / step) * step;
  sun.position.set(sx + SUN_OFF.x, SUN_OFF.y, sz + SUN_OFF.z); sun.target.position.set(sx, 0, sz); sun.target.updateMatrixWorld();
}

