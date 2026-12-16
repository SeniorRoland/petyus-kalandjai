// Petyus kalandjai – 3. rész: belső nézet (V vagy a 👁 gomb) – Petyus szemével, mint a 2. részben.
// Perspektív kamera a szeme magasságában (követi a domborzatot, az ugrást, a mászást, és lejjebb van, ha ül); a saját modellje
// rejtve. W / S előre-hátra, A / D oldalra, ← → fordul; egérrel (kattintás után: mozgatás, Esc: egér vissza) vagy egy ujjal
// húzva körülnéz. A távolban köd (a pálya széle ne látsszon); felülnézetben a köd nincs.
// A pálya szélén mindkét nézetben köd: a talaj és az erdő a határon túl is folytatódik, és fokozatosan beleolvad (edgeFog).
import * as THREE from 'three';
import { camera, scene, view } from '../scene.js';
import { G } from '../state.js';
import { isTouch, stickLook } from '../input.js';
import { toast } from '../ui.js';
import { $, clamp } from '../util.js';

// whose eyes: the part sets them (3. rész: ep3.js – move3.js me, world3.js HIKE; 4. rész: ep4.js) – so this file needs neither
const src = { y: () => 0, hide: () => null, T: () => null };   // (+ body: true – his body seen in first person; eye(): the eyes' height)
export function setFpsSource(o) { Object.assign(src, o); }

const fpsCam = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 130);   // (beyond the fog: not drawn)
export const fp = { on: false, yaw: 0, pitch: -0.08, mx: null, my: null, tid: null };
let FOG_FAR = [400, 500], FOG_NEAR = [45, 125];

// the edge fog: three's fog chunks, patched – besides the distance fog (the first-person view), the further a point is out over
// the map's edge (x0…x1, z0…z1), the deeper in the fog (from `from` m inside to `to` m outside: the fog colour = the background)
function edgeFog(B, from, to) {
  const f = (v) => v.toFixed(2);
  THREE.ShaderChunk.fog_pars_vertex = `#ifdef USE_FOG
 varying float vFogDepth;
 varying vec2 vFogXZ;
#endif
`;
  // (the view matrix is a rotation and a shift: its inverse without inverse() – the point's world x, z)
  THREE.ShaderChunk.fog_vertex = `#ifdef USE_FOG
 vFogDepth = - mvPosition.z;
 vFogXZ = (transpose(mat3(viewMatrix)) * (mvPosition.xyz - viewMatrix[3].xyz)).xz;
#endif
`;
  THREE.ShaderChunk.fog_pars_fragment = THREE.ShaderChunk.fog_pars_fragment.replace('varying float vFogDepth;', `varying float vFogDepth;
 varying vec2 vFogXZ;`);
  THREE.ShaderChunk.fog_fragment = THREE.ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix(',
    `vec2 fogOut2 = max(vec2(${f(B.x0)}, ${f(B.z0)}) - vFogXZ, vFogXZ - vec2(${f(B.x1)}, ${f(B.z1)}));
 fogFactor = max(fogFactor, smoothstep(${f(-from)}, ${f(to)}, max(fogOut2.x, fogOut2.y)));
 gl_FragColor.rgb = mix(`);
}
// o: the edge fog's from / to, the distance fog in the top view (far) and in first person (near) – part 4: a foggy November
export function initFps3(bg, bounds, o = {}) {
  fp.on = false; G.fps = false;
  FOG_FAR = o.far || [400, 500]; FOG_NEAR = o.near || [45, 125];
  if (bounds) edgeFog(bounds, o.from ?? 1.5, o.to ?? 17);
  scene.fog = new THREE.Fog(bg, FOG_FAR[0], FOG_FAR[1]);   // (always there: turning it on later would recompile every material)
}
export function toggleFps3(on = !fp.on, quiet = false) {
  if (G.mode !== 'play') return;
  fp.on = on; G.fps = on;
  let xh = $('xhair'); if (!xh) { xh = document.createElement('div'); xh.id = 'xhair'; xh.style.cssText = 'position:fixed;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:#fff;box-shadow:0 0 0 1.5px rgba(0,0,0,.65);z-index:14;pointer-events:none;'; document.body.appendChild(xh); }
  xh.style.display = on ? 'block' : 'none';
  G.petike.rig.root.visible = (!on || !!src.body) && !src.hide();
  { const hb = G.petike.rig.headBone; if (hb) hb.scale.setScalar(on && src.body ? 0.001 : 1); }   // (his body seen: the head – and the helmet on it – shrunk away, else its inside fills the view)   // (in a leaf pile: hidden either way – leaves3.js; part 4: his own body stays – the eyes are inside his head, its faces turn away from them)
  if (scene.fog) [scene.fog.near, scene.fog.far] = on ? FOG_NEAR : FOG_FAR;
  if (on) {
    fp.yaw = G.petike.heading; fp.pitch = -0.08;
    fpsCam.aspect = window.innerWidth / window.innerHeight; fpsCam.updateProjectionMatrix(); view.cam = fpsCam;
    if (!quiet) toast(isTouch ? 'Belső nézet – a jobb oldali 👁 joystickkal (vagy húzással) nézel körül' : 'Belső nézet – <b>kattints a képre</b>, és az egérrel nézel körül · Esc: egér vissza · <b>V</b>: felülnézet', 4);
  } else { view.cam = camera; if (document.pointerLockElement) document.exitPointerLock(); }
}
// mouse look (as in part 2): gentle, one event's jump capped
const LOOK_X = 0.0022, LOOK_Y = 0.0018;
const look = (dx, dy) => { dx = clamp(dx, -60, 60); dy = clamp(dy, -60, 60); fp.yaw -= dx * LOOK_X; fp.pitch = clamp(fp.pitch - dy * LOOK_Y, -1.35, 1.3); };
{
  const app = $('app');
  app.addEventListener('mousedown', (e) => {
    if (!fp.on || G.episode < 3) return;
    fp.mx = e.clientX; fp.my = e.clientY;
    if (!document.pointerLockElement && app.requestPointerLock) { try { const r = app.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (err) { /* not allowed here */ } }
  });
  window.addEventListener('mousemove', (e) => {
    if (!fp.on || G.episode < 3 || G.paused) return;
    if (document.pointerLockElement) { look(e.movementX || 0, e.movementY || 0); return; }
    if (fp.mx === null) return; look(e.clientX - fp.mx, e.clientY - fp.my); fp.mx = e.clientX; fp.my = e.clientY;
  });
  window.addEventListener('mouseup', () => { fp.mx = null; });
  app.addEventListener('touchstart', (e) => { if (fp.on && e.touches.length === 1) { const t = e.touches[0]; fp.tid = t.identifier; fp.mx = t.clientX; fp.my = t.clientY; } }, { passive: true });
  app.addEventListener('touchmove', (e) => { if (!fp.on) return; for (const t of e.changedTouches) if (t.identifier === fp.tid) { look((t.clientX - fp.mx) * 2, (t.clientY - fp.my) * 2); fp.mx = t.clientX; fp.my = t.clientY; } }, { passive: true });
  app.addEventListener('touchend', () => { fp.tid = null; fp.mx = null; });
  window.addEventListener('keydown', (e) => { if (G.episode >= 3 && G.mode === 'play' && !G.paused && !e.repeat && e.code === 'KeyV') toggleFps3(); });
}
// every frame: the eyes (his feet + 1.4 m; lower when he sits), looking where the yaw and the pitch say
// the eyes never go into the rock: a ground column that reaches up to them (the cliffs: by the via ferrata, at the foot of a wall)
// pushes the camera out, CLEAR m off its side – else the near plane cuts into the wall, and it is seen through
const CLEAR = 0.24;
function keepOutOfRock(c) {
  const T = src.T(); if (!T) return;
  for (let pass = 0; pass < 2; pass++) {
    const i0 = Math.floor((c.x - T.x0) / T.cell), j0 = Math.floor((c.z - T.z0) / T.cell);
    for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) {
      if (i < 0 || j < 0 || i >= T.cols || j >= T.rows || T.h[j * T.cols + i] < c.y - 0.12) continue;
      const x0 = T.x0 + i * T.cell, z0 = T.z0 + j * T.cell, qx = clamp(c.x, x0, x0 + T.cell), qz = clamp(c.z, z0, z0 + T.cell), dx = c.x - qx, dz = c.z - qz, d = Math.hypot(dx, dz);
      if (d >= CLEAR) continue;
      if (d > 1e-5) { c.x = qx + dx / d * CLEAR; c.z = qz + dz / d * CLEAR; }
      else { const pen = [c.x - x0, x0 + T.cell - c.x, c.z - z0, z0 + T.cell - c.z], k = pen.indexOf(Math.min(...pen)); if (k === 0) c.x = x0 - CLEAR; else if (k === 1) c.x = x0 + T.cell + CLEAR; else if (k === 2) c.z = z0 - CLEAR; else c.z = z0 + T.cell + CLEAR; }
    }
  }
}
export function updateFpsCam3() {
  if (!fp.on) return;
  stickLook(fp);   // (the right-hand look stick – touch)
  const a = G.petike, fx = Math.sin(fp.yaw), fz = Math.cos(fp.yaw), cp = Math.cos(fp.pitch);
  // (his eyes: the model is 1.5 m tall, the big voxel head from 1.1 m; in the leaf pile: low, at the mound's edge, looking out between the leaves)
  const hid = src.hide(), y = src.y(), eye = hid ? y + 0.6 : src.eye ? src.eye() : y + 1.4 - (a.sit || 0) * 0.42, ex = hid ? 0.62 : src.body ? 0.34 : 0.1;   // (his body seen: the eyes at his face's front, past the chest – looking down: his knees, the bike)
  fpsCam.position.set(a.pos.x + fx * ex, eye, a.pos.z + fz * ex);
  keepOutOfRock(fpsCam.position);
  fpsCam.lookAt(fpsCam.position.x + fx * cp, eye + Math.sin(fp.pitch), fpsCam.position.z + fz * cp);
}
