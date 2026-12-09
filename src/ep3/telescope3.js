// Petyus kalandjai – 3. rész: a kilátó távcsöve (geg, nincs érte csillag).
// A kilátó tetején, a távcső mellett E – belenézés: kerek távcsőkép, messze lent a tisztás bal (délnyugati) széle, ahol egy
// bokor előtt egy bácsi guggol letolt nadrággal (gags3.js: a „bokor mögött” geg különleges embere – csak most bukkan fel, és utána egy
// darabig ott marad, ha Petyus le akarna menni megnézni). A–D / ← →: a távcső fordítása, W–S / ↑ ↓: fel-le; E vagy Szóköz:
// vissza. A hely olyan, hogy semmi nincs a távcső és a bácsi között (nem kell semmit eltüntetni).
import * as THREE from 'three';
import { camera, view } from '../scene.js';
import { G } from '../state.js';
import { keys, isTouch, touch } from '../input.js';
import { say } from '../ui.js';
import { $, clamp, pick } from '../util.js';
import * as sfx from '../sfx.js';
import * as L from './layout.js';
import { HIKE } from './world3.js';
import { heightAt } from './terrain.js';
import { fp, toggleFps3 } from './fps3.js';
import { wcManOn, wcManOff, wcManTurn } from './gags3.js';

const cam = new THREE.PerspectiveCamera(4.5, window.innerWidth / window.innerHeight, 3, 260);   // (near 3 m: the lookout's own railing is not in the way)
export const SCOPE = { on: false, t: 0, yaw: 0, pitch: 0, yaw0: 0, pitch0: 0, man: null, wasFps: false, said: {} };

// where the telescope is (the lookout's south-east corner: voxels-hike.js lookout(), 0.1 m voxels: x, z 13–15, the head
// 1.1–1.3 m over the platform at 3.5 m)
function scopeAt() { const K = L.LOOKOUT, y = HIKE.lookoutY ?? 0; return new THREE.Vector3(K.x + 1.38, y + 3.5 + 1.22, K.z + 1.38); }
// what it looks at: the man by the bush (layout.js POOP_SPOT)
function targetAt() { const [mx, mz] = L.POOP_SPOT; return new THREE.Vector3(mx, heightAt(HIKE.T, mx, mz), mz); }   // (the man at the clearing's south-west edge: nothing in the way)

// E on the lookout's top, beside the telescope
export function scopeAction(onTop, p) {
  if (!onTop || SCOPE.on || G.mode !== 'play') return null;
  const s = scopeAt(); if (Math.hypot(p.x - s.x, p.z - s.z) > 1.3) return null;
  return { txt: 'E – belenézés a távcsőbe', use: startScope };
}

function startScope() {
  SCOPE.on = true; SCOPE.t = 0; SCOPE.said = {};
  SCOPE.wasFps = fp.on; if (fp.on) toggleFps3(false, true);
  SCOPE.man = wcManOn();
  const s = scopeAt(), tg = targetAt(); tg.y = (SCOPE.man ? SCOPE.man.rig.root.position.y : tg.y) + 0.9;
  SCOPE.yaw = SCOPE.yaw0 = Math.atan2(tg.x - s.x, tg.z - s.z);
  SCOPE.pitch = SCOPE.pitch0 = Math.atan2(tg.y - s.y, Math.hypot(tg.x - s.x, tg.z - s.z));
  HIKE.viewAt = { x: tg.x, z: tg.z };   // (the hikers there are drawn – hikers3.js)
  if (SCOPE.man) SCOPE.man.rig.root.visible = true;
  cam.aspect = window.innerWidth / window.innerHeight; cam.updateProjectionMatrix(); view.cam = cam;
  G.petike.rig.root.visible = false;   // (we look through his eyes)
  mask(true); sfx.pickup();
  say(G.petike, pick(['Mit látok?…', 'Nézzük csak…', 'Hű, de messzire látni!']), 1.6);
}
function endScope() {
  SCOPE.on = false; mask(false);
  view.cam = camera; G.petike.rig.root.visible = true; HIKE.viewAt = null;
  if (SCOPE.wasFps) toggleFps3(true, true);
  wcManTurn(null); wcManOff(30);
  if (SCOPE.said.laugh) setTimeout(() => say(G.petike, pick(['Hihi… ezt elmesélem anyának!', 'Fúj… de vicces volt!']), 2), 400);
}

// the round telescope picture: black all round a circle, a thin rim, a faint cross
function mask(on) {
  let m = $('scopeMask');
  if (!m) {
    m = document.createElement('div'); m.id = 'scopeMask';
    m.style.cssText = 'position:fixed;inset:0;z-index:13;pointer-events:none;display:none;background:radial-gradient(circle at 50% 50%, transparent 0, transparent 38vmin, rgba(20,20,18,.55) 39vmin, #0d0d0c 40.5vmin);';
    m.innerHTML = '<div style="position:absolute;left:50%;top:50%;width:79vmin;height:79vmin;transform:translate(-50%,-50%);border-radius:50%;box-shadow:inset 0 0 6vmin rgba(0,0,0,.55);border:.6vmin solid #1d2a22"></div><div style="position:absolute;left:50%;top:50%;width:6vmin;height:1px;margin-left:-3vmin;background:rgba(0,0,0,.35)"></div><div style="position:absolute;left:50%;top:50%;height:6vmin;width:1px;margin-top:-3vmin;background:rgba(0,0,0,.35)"></div>';
    document.body.appendChild(m);
  }
  m.style.display = on ? 'block' : 'none';
}

// while looking: aim a little (the arrows, A–D, W–S; the stick on a phone), E / Space: back; the little story below
export function scopeKidTick(dt) {
  if (!SCOPE.on) return false;
  SCOPE.t += dt;
  let ix = 0, iy = 0;
  if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
  if (keys.KeyW || keys.ArrowUp) iy += 1; if (keys.KeyS || keys.ArrowDown) iy -= 1;
  if (isTouch && touch.active) { ix = touch.x; iy = touch.y; }
  SCOPE.yaw = clamp(SCOPE.yaw - ix * 0.12 * dt, SCOPE.yaw0 - 0.12, SCOPE.yaw0 + 0.12);
  SCOPE.pitch = clamp(SCOPE.pitch + iy * 0.08 * dt, SCOPE.pitch0 - 0.06, SCOPE.pitch0 + 0.06);
  const m = SCOPE.man, t = SCOPE.t, S = SCOPE.said;
  if (m) {
    if (t > 1.0 && !S.a) { S.a = true; sfx.strain(); say(m, 'Hmmm… mmmh…', 2); }
    if (t > 3.2 && !S.b) { S.b = true; say(G.petike, pick(['Hihi… az a bácsi a bokorban kakil!', 'Fúj! Ott egy bácsi… a bokorban!']), 2.4); S.laugh = true; }
    if (t > 6.0 && !S.c) { S.c = true; sfx.strain(); say(m, pick(['Foglalt volt a budi… Mit csináljak…', 'Ez a fránya pörkölt…']), 2.6); }
    if (t > 9.5 && !S.d) { S.d = true; wcManTurn(Math.atan2(scopeAt().x - m.pos.x, scopeAt().z - m.pos.z)); say(m, 'Valaki figyel?…', 2); }
    if (t > 12.5 && !S.e) { S.e = true; say(G.petike, 'Nem lát… Hihihi!', 1.8); }
    if (t > 15 && !S.f) { S.f = true; wcManTurn(null); sfx.strain(); say(m, 'Na még egy kicsit…', 2); }
    if (t > 15 && (t % 6) < dt) sfx.strain();
    if (t > 8 && !S.dad && Math.hypot(G.petya.pos.x - G.petike.pos.x, G.petya.pos.z - G.petike.pos.z) < 10) { S.dad = true; say(G.petya, 'Mit kuncogsz ott, Petyus? Mit látsz?', 2.2); }
  } else if (t > 1.2 && !S.a) { S.a = true; say(G.petike, 'Csak a tisztás… meg a fák.', 1.8); }
  const back = G.usePressed || G.kickPressed;
  G.usePressed = false; G.kickPressed = false;
  if (back && t > 0.4) endScope();
  return true;
}
export function updateScopeCam() {
  if (!SCOPE.on) return;
  const s = scopeAt(), cp = Math.cos(SCOPE.pitch);
  cam.position.copy(s);
  cam.lookAt(s.x + Math.sin(SCOPE.yaw) * cp, s.y + Math.sin(SCOPE.pitch), s.z + Math.cos(SCOPE.yaw) * cp);
}
export const scopeOn = () => SCOPE.on;
