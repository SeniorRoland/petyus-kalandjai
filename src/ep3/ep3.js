// Petyus kalandjai – 3. rész: Október – túra a szurdokban. Indítás (a park / a lakás helyett a túrapálya), fő lépés (stepEp3).
// Egyelőre csak a helyszín: Petyus és Petya végigjárhatja az ösvényt (patak, lépőkövek, tisztás a büfével, via ferrata, kilátó).
import { updateFx } from '../actors.js';
import { updateCamera } from '../camera.js';
import { isTouch } from '../input.js';
import { buildClouds, clearClouds } from '../clouds.js';
import { updateOcclusion } from '../occlude.js';
import { updateViewTurn } from '../viewturn.js';
import { EPISODES, G, SERIES, ball, rigs, roller } from '../state.js';
import { SUN_OFF, camTarget, camera, renderer, scene, sun } from '../scene.js';
import { say, updateBubbles } from '../ui.js';
import { $, damp, pick } from '../util.js';
import { INSTANCES, colliders } from '../world.js';
import { setMasterVol, setOutdoor, setSpace, soundAt } from '../audio.js';
import { setBaseMusic, setMusicCue } from '../music.js';
import * as sfx from '../sfx.js';
import * as L from './layout.js';
import { heightAt } from './terrain.js';
import { waterTime } from './terrainMesh.js';
import { HIKE, buildHike, streamDist } from './world3.js';
import { action3, callDad, dadSt, followDad, me, movePetyus3, resetHikers } from './move3.js';
import { dressHike } from './outfit.js';
import { FAUNA, buildFauna, updateFauna } from './fauna3.js';
import { HIKERS, buildHikers, updateHikers } from './hikers3.js';
import { GAGS, buildGags, gagsTick } from './gags3.js';
import { DAM, buildDam, damTick } from './dam3.js';
import { LEAVES, buildLeaves, leafCam, leavesTick } from './leaves3.js';
import { KIOSK, buildKiosk3, kioskTick } from './kiosk3.js';
import { SIGN, buildSigns, signsTick } from './signs3.js';
import { FERRATA3 } from './ferrata3.js';
import { ECHO } from './echo3.js';
import { PHONE3 } from './phone3.js';
import { introTick, startIntro } from './intro3.js';
import { updateCar } from './car3.js';
import { OUT, updateOuthouse } from './outhouse3.js';
import { initFrogWc, updateFrogWc, vendorBusy } from './frogwc.js';
import { episodeStars } from '../mischief.js';
import { initFps3, setFpsSource, toggleFps3, updateFpsCam3 } from './fps3.js';
import { SCOPE, updateScopeCam } from './telescope3.js';
import * as THREE from 'three';

const ep3 = { place: '', babbleT: 0 };

export async function startEp3() {
  G.episode = 3;
  G.guidePage = '3-tura';   // the 📖 description (guide.js)
  setMasterVol(1);
  clearClouds();
  for (const o of [...scene.children]) if (!o.isLight && o !== sun.target) scene.remove(o);   // whatever was built before
  colliders.length = 0; INSTANCES.length = 0;
  ball.active = false; roller.rider = null; roller.path = null;
  // a clear October afternoon: the sun lower in the south-west, warm; the sky light's ground colour: the leaf litter
  scene.background.set(0xbcd9ee); setFpsSource({ y: () => me.y, hide: () => me.hide, T: () => HIKE.T, body: true });   // (first person: his own body seen, looking down) initFps3(0xbcd9ee, L.BOUNDS); SUN_OFF.set(-26, 34, 22); sun.color.set(0xffe7c4); sun.intensity = 2.3;
  scene.traverse((o) => { if (o.isHemisphereLight) { o.intensity = 0.9; o.color.set(0xdfe8f2); o.groundColor.set(0x9c7a4e); } });
  sun.shadow.camera.layers.enableAll();   // (the trees' light shadow stand-ins are on layer 1: world3.js)
  buildHike();   // the terrain (setGround), the water, the forest, the clearing, the via ferrata, the lookout
  const B = L.BOUNDS; buildClouds({ x0: B.x0, z0: B.z0, x1: B.x1, z1: B.z1 }, 8, [24, 30]);   // (higher: the plateau is 9 m up)
  // Petyus in his walking clothes (the football kit's model), dad beside him
  G.petike.riding = false; G.petike.setRig(rigs.foci); G.petike.stride = 6.5; G.petike.swing = 0.7;
  scene.add(G.petya.rig.root);
  resetHikers();
  buildHikers(); buildGags(); buildDam(); buildLeaves(); buildFauna(); initFrogWc(); buildKiosk3(); buildSigns();   // the other hikers (they need the benches), the birds, frogs and squirrels
  const S = L.START;
  G.petike.place(S.x, S.z, S.h); me.y = heightAt(HIKE.T, S.x, S.z);
  G.petya.path = null; G.petya.sit = G.petya.sitTarget = 0; G.petya.place(S.x - 1.4, S.z + 0.9, S.h);
  dressHike(rigs.foci, 'petyus'); dressHike(rigs.petya, 'petya');   // hiking clothes: long trousers, boots, a jacket, a beanie, a backpack
  G.pstate = 'hike'; G.petyaMode = 'hike'; G.saveHook = null;
  G.ballHereHook = callDad;   // B (elsewhere: the ball here) – here: call dad over
  G.viewSizeTarget = G.viewSize = 9; G.zoom = 1; G.zoomMax = 2.6;
  camTarget.set(S.x, me.y, S.z);
  // HUD, help, tab title
  const ep = EPISODES[2];
  document.title = `${SERIES} – ${ep.n}. rész: ${ep.month}`;
  $('hud').innerHTML = '<span class="chip">🍂 Október · túra</span> <span class="chip">⭐ <span id="e3Stars">0</span>/30</span> <span class="chip">📍 <span id="e3Place"></span></span> <span class="chip" id="e3Carry" style="display:none"></span>';
  $('help').innerHTML = '<dl><dt>WASD / nyilak</dt><dd>mozgás (a patakban gázolhatsz is)</dd><dt>Shift</dt><dd>futás</dd><dt>Szóköz</dt><dd>ugrás (kőről kőre, kis peremre); az avarból: kiugrás; a büfé pultjánál: pogácsa elcsenése</dd><dt>E</dt><dd>használat: mászás a via ferratán, leülés a rönkpadra, a büfé, kő felvétele, elbújás az avarkupacban, a túratábla nyila (a kilátóra csak felsétálsz)</dd><dt>W / S mászáskor</dt><dd>fel / le</dd><dt>Q / R  ·  , .</dt><dd>nézet forgatása 90°-kal (⟲ ⟳; nyomva tartva folyamatosan)</dd><dt>Középső gombbal húzva</dt><dd>nézet forgatása finoman</dd><dt>V</dt><dd>belső nézet (Petyus szemével); kattintás után egérrel nézel, Esc: egér vissza · ← → fordul</dd><dt>F</dt><dd>a kézben lévő dolog (béka, pogácsa, kő) elengedése / megevése / lerakása</dd><dt>B</dt><dd>„Apa, gyere ide!” – apa odasiet</dd><dt>N · L · O</dt><dd>csibészség-napló · a pálya leírása · beállítások</dd><dt>Görgő / + −</dt><dd>zoom (0: alap)</dd><dt>Bal gombbal húzva</dt><dd>körülnézés</dd><dt>M</dt><dd>hang: minden · zene nélkül · néma</dd><dt>H</dt><dd>súgó elrejtése</dd></dl>';
  for (const id of ['skipBtn', 'ballBtn']) { const el = $(id); if (el) el.style.display = 'none'; }
  { const b = document.createElement('button'); b.className = 'btn'; b.textContent = '👁'; b.title = 'Belső nézet (V)'; b.onclick = (e) => { toggleFps3(); e.currentTarget.blur(); }; $('topright').insertBefore(b, $('menuBtn')); }   // ⟲ ⟳ 👁 🏠
  buildSmoke();
  $('hud').style.display = 'block'; $('help').style.display = isTouch ? 'none' : 'block';
  if (isTouch) $('touch').style.display = 'block';
  // compile the materials now (no hitch later)
  try { renderer.compile(scene, camera); } catch (e) { /* best effort */ }
  // the opening film: out of the car in the car park, along the trail, into the stream, on to the clearing (intro3.js)
  startIntro(() => setTimeout(() => say(G.petike, 'Most már mehetünk tovább? A kilátóba!', 2.6), 900));
  ep3.place = '';
  if (window.__game) window.__game.ep3 = { me, dadSt, HIKE, L, FAUNA, HIKERS, OUT, GAGS, DAM, LEAVES, KIOSK, SIGN, FERRATA3, ECHO, PHONE3, SCOPE };   // (debugging, tests)
  return true;
}

// where he is (the HUD's 📍)
function placeName(x, z) {
  const C = L.CLEARING;
  if (me.rail && me.rail.kind === 'ferrata') return 'Via ferrata';
  if (Math.hypot(x - L.LOOKOUT.x, z - L.LOOKOUT.z - 3) < 7) return 'A kilátó';
  if (Math.abs(x - L.OUTHOUSE.x) < 0.65 && Math.abs(z - L.OUTHOUSE.z) < 0.65) return 'A fa WC';
  if (heightAt(HIKE.T, x, z) > heightAt(HIKE.T, C.x, C.z) + 6) return 'A sziklás fennsík';
  if (Math.hypot(x - C.x, z - C.z) < C.r) return 'A tisztás';
  if (streamDist(x, z) < 3) return 'A patak';
  if (Math.hypot(x - L.TRAILHEAD.x, z - L.TRAILHEAD.z) < 8) return 'A túra kezdete';
  return 'Az erdei ösvény';
}

export function stepEp3(dt) {
  G.clockT += dt;
  setBaseMusic('hike'); setMusicCue(null); setSpace('park'); setOutdoor(1);
  waterTime.value += dt;
  updateCar(HIKE.car, dt); updateOuthouse(dt);
  if (G.mode === 'intro') { introTick(dt); updateHikers(dt); gagsTick(dt); updateFauna(dt); HIKE.vendor && HIKE.vendor.update(dt); G.usePressed = false; G.kickPressed = G.kickReleased = false; }
  if (G.mode === 'play') {
    movePetyus3(dt);
    G.petike.pos.y = me.y;   // (occlude.js reads it: on the plateau he is 9 m up)
    followDad(dt);
    updateHikers(dt); gagsTick(dt); damTick(dt); leavesTick(dt); signsTick(dt); updateFauna(dt);
    if (HIKE.vendor && !vendorBusy() && !kioskTick(dt)) { HIKE.vendor.update(dt); HIKE.vendor.targetHeading = Math.atan2(G.petike.pos.x - HIKE.vendor.pos.x, G.petike.pos.z - HIKE.vendor.pos.z); }
    updateFrogWc(dt);
    if ((ep3.starT = (ep3.starT || 0) - dt) <= 0) { ep3.starT = 1; const el = $('e3Stars'); if (el) el.textContent = episodeStars(3); }
    // the touch buttons: Space = jump, E = use (when there is something)
    if (isTouch) {
      const kb = $('kickBtn'), act = action3(); if (kb) { const lbl = act && act.kick ? act.kickLabel : 'UGRÁS'; kb.style.display = me.rail || me.sit ? 'none' : 'block'; if (kb.textContent !== lbl) kb.textContent = lbl; }
      const ub = $('useBtn'); if (ub) ub.style.display = act && (act.use || (act.drop && me.carry)) ? 'block' : 'none';
      const bb = $('ballBtn'); if (bb) { const far = Math.hypot(G.petya.pos.x - G.petike.pos.x, G.petya.pos.z - G.petike.pos.z) > 8; bb.style.display = far ? 'block' : 'none'; if (bb.textContent !== '👋 APA') bb.textContent = '👋 APA'; }   // (touch: call dad)
    }
    // what he carries: on the HUD (🥐 pogácsa / 🐸 béka – and what F does with it)
    { const k = me.carry ? me.carry.kind : ''; if (k !== ep3.carry) { ep3.carry = k; const el = $('e3Carry'); if (el) { el.style.display = k ? '' : 'none'; const F = isTouch ? 'HASZNÁL' : 'F'; el.innerHTML = k === 'pogacsa' ? `🥐 Pogácsa a kézben <small>· ${F}: megeszi · apa háta mögött: morzsa a zsákba</small>` : k === 'frog' ? `🐸 Béka a kézben <small>· ${F}: elengedés</small>` : k === 'rock' ? `🪨 Kő a kézben <small>· ${F}: lerakás · a lépőkövek alatt: gát</small>` : ''; } } }
    const P = G.petike.pos, pl = placeName(P.x, P.z);
    if (pl !== ep3.place) { ep3.place = pl; const el = $('e3Place'); if (el) el.textContent = pl; }
    G.usePressed = false; G.qPressed = false; G.kickPressed = G.kickReleased = false; G.invPressed = false;
  }
  // the stream gurgles: from the nearest point of it, louder the closer he is (heard within ~14 m)
  if ((ep3.babbleT -= dt) <= 0) {
    ep3.babbleT = 0.45 + Math.random() * 0.3;
    const P = G.petike.pos, n = nearestStream(P.x, P.z), d = Math.hypot(n[0] - P.x, n[1] - P.z);
    if (d < 14) soundAt(n[0], n[1], () => sfx.babble(1 - d / 16), 1);
  }
  // the camera follows him up and down (the plateau is 9 m up)
  camTarget.y = damp(camTarget.y, me.y, 3, dt);
  updateViewTurn(dt);
  smokeTick(dt);
  updateFx(dt); updateCamera(dt); leafCam(dt); updateFpsCam3(); updateScopeCam(); updateOcclusion(dt); updateBubbles(dt);
  if (G.toastT > 0) { G.toastT -= dt; if (G.toastT <= 0) $('toast').classList.remove('show'); }
  if (G.bigT > 0) { G.bigT -= dt; if (G.bigT <= 0) $('big').classList.remove('show'); }
}
function nearestStream(x, z) {
  const P = L.STREAM.pts; let best = Infinity, bx = 0, bz = 0;
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], [cx, cz] = P[i], dx = cx - ax, dz = cz - az, l2 = dx * dx + dz * dz, t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz); if (d < best) { best = d; bx = px; bz = pz; }
  }
  return [bx, bz];
}
export { dadSt };

// ---------------------------------------------------------------- the kiosk's chimney: a thin trail of smoke
// grey puffs, recycled: each one rises, drifts with the wind, grows and fades (about 4 s)
const smoke = { puffs: [], t: 0, n: 0 };
function buildSmoke() {
  smoke.puffs.length = 0; const geo = new THREE.BoxGeometry(1, 1, 1);
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0xc9c6c2, transparent: true, opacity: 0, depthWrite: false }));
    m.visible = false; m.castShadow = false; scene.add(m); smoke.puffs.push({ m, age: 9, life: 4, vx: 0, vz: 0, r: 0 });
  }
}
function smokeTick(dt) {
  const C = HIKE.chimney; if (!C || !smoke.puffs.length) return;
  if ((smoke.t -= dt) <= 0) {
    smoke.t = 0.28 + Math.random() * 0.12;
    const p = smoke.puffs[smoke.n++ % smoke.puffs.length];
    p.age = 0; p.life = 3.6 + Math.random() * 1.2; p.vx = 0.18 + Math.random() * 0.12; p.vz = 0.06 + Math.random() * 0.08; p.r = Math.random() * 3;
    p.m.position.set(C[0] + (Math.random() - 0.5) * 0.12, C[1], C[2] + (Math.random() - 0.5) * 0.12); p.m.visible = true;
  }
  for (const p of smoke.puffs) {
    if (p.age >= p.life) { if (p.m.visible) p.m.visible = false; continue; }
    p.age += dt; const u = p.age / p.life;
    p.m.position.x += p.vx * u * dt * 2.2; p.m.position.z += p.vz * u * dt * 2; p.m.position.y += (0.55 - 0.25 * u) * dt;   // up, then away with the wind
    p.m.scale.setScalar(0.18 + u * 0.75); p.m.rotation.set(p.r + u, p.r * 0.7 + u * 0.5, 0);
    p.m.material.opacity = 0.5 * Math.min(1, u * 6) * (1 - u);
  }
}

// F: let go of what he carries (as in part 2)
window.addEventListener('keydown', (e) => { if (G.episode === 3 && G.mode === 'play' && !G.paused && !e.repeat && e.code === 'KeyF') G.invPressed = true; });
