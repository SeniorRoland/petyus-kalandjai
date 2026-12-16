// Petyus kalandjai – 5. rész: December – az adventi vásár (este, Tököl főtere). Indítás (startEp5 – ugyanazzal a névvel, mint a
// dombé: a main.js a helytől függően tölti be ezt vagy az ep5.js-t), fő lépés (stepEp5). Petyus gyalog bejárja a teret, apa és
// anya lazán a nyomában (common5.js); a parkolóban a kombival vissza a szánkódombra (travel5.js). A vásár 5 csibészsége a
// következő lépés: docs/terv-5-resz-december.md.
import { isTouch } from '../../input.js';
import { clearClouds } from '../../clouds.js';
import { EPISODES, G, SERIES, ball, rigs, roller } from '../../state.js';
import { SUN_OFF, camTarget, camera, renderer, scene, sun } from '../../scene.js';
import { say } from '../../ui.js';
import { setPrompt } from '../../activities/drinking.js';
import { $ } from '../../util.js';
import { INSTANCES, colliders } from '../../world.js';
import { setMasterVol, setOutdoor, setSpace } from '../../audio.js';
import { setBaseMusic, setMusicCue } from '../../music.js';
import { episodeStars } from '../../mischief.js';
import { dressHike } from '../../ep3/outfit.js';
import { initFps3, setFpsSource, toggleFps3 } from '../../ep3/fps3.js';
import { W5, callParents, crumbs, followParents5, me, resetWalk5, stepView5, walkPetyus5 } from '../common5.js';
import { TR, arrive5, initTravel5, travelPrompt, travelTick } from '../travel5.js';
import { savePlace } from '../meta.js';
import { SNOW, buildSnow5, updateSnow5 } from '../snow5.js';
import * as L from './mlayout.js';
import { MKT, buildMarket, updateMarketLights } from './mworld5.js';
import { MLIFE, buildMarketLife, marketBodies, updateMarketLife } from './mlife5.js';

const inR = (B, x, z, m = 0) => x >= B.x0 - m && x <= B.x1 + m && z >= B.z0 - m && z <= B.z1 + m;
export async function startEp5(o = {}) {
  G.episode = 5; savePlace('vasar');
  G.guidePage = '5-vasar';
  setMasterVol(1);
  clearClouds();
  for (const c of [...scene.children]) if (!c.isLight && c !== sun.target) scene.remove(c);
  for (const c of [...scene.children]) if (c.isPointLight) scene.remove(c);
  colliders.length = 0; INSTANCES.length = 0;
  ball.active = false; roller.rider = null; roller.path = null;
  // a December evening: a deep blue sky, the moon low in the south-east (its light faint and cold, the only shadows); the
  // light is the market's own – the glowing bulbs, windows, lamps, and a few real lights (mworld5.js)
  const BG = 0x0d1430;
  setFpsSource({ y: () => me.y, hide: () => null, T: () => MKT.T, body: true, eye: () => me.y + 1.4 });
  scene.background.set(BG); initFps3(BG, L.BOUNDS, { from: 3, to: 12, far: [70, 160], near: [26, 80] });
  SUN_OFF.set(22, 34, 30); sun.color.set(0x9fb4ff); sun.intensity = 0.42;
  scene.traverse((c) => { if (c.isHemisphereLight) { c.intensity = 0.42; c.color.set(0x5a6a9a); c.groundColor.set(0x2a2a3a); } });
  sun.shadow.camera.layers.enableAll();
  buildMarket();
  G.petike.riding = false; G.petike.setRig(rigs.foci); G.petike.stride = 6.5; G.petike.swing = 0.7;
  scene.add(G.petya.rig.root); scene.add(G.angi.rig.root);
  dressHike(rigs.foci, 'petyus'); dressHike(rigs.petya, 'petya'); dressHike(rigs.angi, 'angi');
  buildMarketLife(); buildSnow5(MKT.T);
  SNOW.denseTo = 0.5;   // (a lighter snowfall here)
  const S = L.START;
  setupW5();
  G.petike.place(S.x, S.z, S.h);
  for (const [a, dx, dz] of [[G.petya, -1.2, -1.0], [G.angi, 0.4, 1.3]]) { a.path = null; a.sit = a.sitTarget = 0; a.place(S.x + dx, S.z + dz, S.h); }
  for (const a of [G.petike, G.petya, G.angi]) a.rig.root.visible = true;
  // the car: back to the hill (the next morning) – out of the car park westwards
  initTravel5({ car: MKT.car, to: 'domb', exit: L.EXIT, busy: () => false, fade: null });
  arrive5(o.arrive ? [G.angi, 'Jaj, de szép! Nézd, Petyus, a karácsonyfa!'] : null);
  resetWalk5(G.petike.pos.x, G.petike.pos.z);
  G.pstate = 'market'; G.petyaMode = 'market'; G.saveHook = null; G.mode = 'play';
  G.ballHereHook = callParents;
  G.viewSizeTarget = G.viewSize = 10; G.zoom = 1; G.zoomMax = 2.6;
  camTarget.set(G.petike.pos.x, 0, G.petike.pos.z);
  const ep = EPISODES[4];
  document.title = `${SERIES} – ${ep.n}. rész: ${ep.month}`;
  $('hud').innerHTML = '<span class="chip">🎄 December · adventi vásár</span> <span class="chip">⭐ <span id="e5Stars">0</span>/30</span> <span class="chip">📍 <span id="e5Place"></span></span>';
  $('help').innerHTML = '<dl><dt>WASD / nyilak</dt><dd>mozgás</dd><dt>Shift</dt><dd>futás</dd><dt>E</dt><dd>az autónál: vissza a szánkódombra</dd><dt>V · 👁</dt><dd>belső nézet (← → fordul)</dd><dt>B</dt><dd>„Apa, anya, gyertek!” – odasietnek</dd><dt>Q / R  ·  , .</dt><dd>nézet forgatása 90°-kal (⟲ ⟳; nyomva tartva folyamatosan)</dd><dt>Középső gombbal húzva</dt><dd>nézet forgatása finoman</dd><dt>N · L · O</dt><dd>csibészség-napló · a pálya leírása · beállítások</dd><dt>Görgő / + −</dt><dd>zoom (0: alap)</dd><dt>Bal gombbal húzva</dt><dd>körülnézés</dd><dt>M</dt><dd>hang: minden · zene nélkül · néma</dd><dt>H</dt><dd>súgó elrejtése</dd></dl>';
  { const b = document.createElement('button'); b.className = 'btn'; b.id = 'fpsBtn5'; b.textContent = '👁'; b.title = 'Belső nézet (V)'; b.onclick = (e) => { toggleFps3(); e.currentTarget.blur(); }; $('topright').insertBefore(b, $('menuBtn')); }
  for (const id of ['skipBtn', 'ballBtn']) { const el = $(id); if (el) el.style.display = 'none'; }
  $('hud').style.display = 'block'; $('help').style.display = isTouch ? 'none' : 'block';
  if (isTouch) $('touch').style.display = 'block';
  try { renderer.compile(scene, camera); } catch (e) { /* best effort */ }
  if (window.__game) window.__game.ep5 = { me, MKT, L, crumbs, MLIFE, SNOW, TR };   // (debugging, tests)
  if (!o.arrive) setTimeout(() => say(G.angi, 'Nézd, milyen szép a vásár!', 2.6), 1200);
  return true;
}

// ---------------------------------------------------------------- the market's parts of the shared walk and follow (common5.js)
function setupW5() {
  Object.assign(W5, {
    T: MKT.T, floor: () => 0,
    bodies: marketBodies, others: () => [],
    // standing about they look at the sights: the tree, the stage, the stalls, the rink
    lookAt: (a, toP) => {
      const sights = [[L.TREE.x, L.TREE.z], [L.STAGE.x, L.STAGE.z], [L.CHURCH.x, L.CHURCH.z], [(L.RINK.x0 + L.RINK.x1) / 2, (L.RINK.z0 + L.RINK.z1) / 2], ...MKT.stalls.map((s) => [s.x, s.z])];
      const near = sights.filter(([x, z]) => { const d = Math.hypot(x - a.pos.x, z - a.pos.z); return d > 3 && d < 25 && Math.cos(Math.atan2(x - a.pos.x, z - a.pos.z) - toP) < 0.4; });
      if (!near.length) return null; const [x, z] = near[Math.floor(Math.random() * near.length)]; return Math.atan2(x - a.pos.x, z - a.pos.z);
    },
    lookLine: ['Nézd, milyen szép a karácsonyfa!', 'Hm, lángosillat…', 'Ez a kórus egész jól énekel.', 'Na, ott a forralt boros bódé…'],
    dadBusy: () => null,
    lines: {
      'A karácsonyfa': ['Hű, de nagy ez a fa!', 'Nézd, mennyi ajándék van alatta!', 'Ne nyúlj a díszekhez, Petyus!'],
      'A bódék': ['Csak nézünk, nem veszünk, rendben?', 'Egy lángos belefér…', 'Nézd, mézeskalács!', 'Ne fogdosd az árut, Petyus!'],
      'A korcsolyapálya': ['Fiatalkoromban én is jól korcsolyáztam!', 'Vigyázz, csúszik!'],
      'A Mikulás': ['Nézd, ott a Mikulás!', 'Elmondod neki a versedet?'],
      'Az élő betlehem': ['Nézd, egy igazi szamár!', 'Ne etesd a szamarat, Petyus!'],
      'A színpad': ['Milyen szépen énekelnek!', 'Ezt a dalt én is ismerem.'],
      'A templom előtt': ['Milyen szép így kivilágítva a templom!'],
      'A parkoló': ['Na, merre menjünk először?', 'Ha elfáradtál, holnap visszamehetünk szánkózni.'],
    },
  });
}
function placeName(x, z) {
  if (inR(L.PARKING, x, z, 1)) return 'A parkoló';
  if (inR(L.RINK, x, z, 0.5)) return 'A korcsolyapálya';
  if (Math.hypot(x - L.SANTA.x, z - L.SANTA.z) < 5) return 'A Mikulás';
  if (inR(L.PEN, x, z, 2) || Math.hypot(x - L.NATIVITY.x, z - L.NATIVITY.z) < 6) return 'Az élő betlehem';
  if (Math.hypot(x - L.TREE.x, z - L.TREE.z) < 8) return 'A karácsonyfa';
  if (Math.abs(x - L.STAGE.x) < 8 && z < L.STAGE.z + 5 && z > L.CHURCH.z) return z < L.STAGE.z - 2 ? 'A templom előtt' : 'A színpad';
  if (MKT.stalls.some((s) => Math.hypot(s.x - x, s.z - z) < 4.5)) return 'A bódék';
  return 'A főtér';
}

// ---------------------------------------------------------------- the step
function movePetyusM(dt) {
  setPrompt('');
  walkPetyus5(dt, {});
  travelPrompt();   // (by the car: E – back to the hill – travel5.js)
}
export function stepEp5(dt) {
  G.clockT += dt;
  setBaseMusic('evening'); setMusicCue(null); setSpace('park'); setOutdoor(1);
  const driving = travelTick(dt);
  if (G.mode === 'play' && !driving) {
    movePetyusM(dt);
    G.petike.pos.y = me.y;
    followParents5(dt);
    if ((me.starT = (me.starT || 0) - dt) <= 0) { me.starT = 1; const el = $('e5Stars'); if (el) el.textContent = episodeStars(5); }
  }
  updateMarketLife(dt); updateSnow5(dt); updateMarketLights(dt);
  G.usePressed = false; G.qPressed = false; G.kickPressed = G.kickReleased = false; G.invPressed = false;
  stepView5(dt, placeName);
}
