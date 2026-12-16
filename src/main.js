// Petyus kalandjai – main: Belépési pont: fő ciklus (step) és betöltés.
import * as THREE from 'three';
import './lightmask.js';   // (first: it adds the lamps' room limit to the shader chunks before anything is compiled)
// comic lettering for the speech bubbles (bundled, latin-ext → ő/ű work offline too)
import '@fontsource/patrick-hand/index.css';
import '@fontsource/bangers/index.css';
// load them up front (incl. the latin-ext part with ő/ű) so the first bubble doesn't swap fonts while it is shown
if (document.fonts) for (const f of ['19px "Patrick Hand"', '20px Bangers']) document.fonts.load(f, 'aáőű').catch(() => {});
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { cev } from './activities/cat.js';
import { ftn } from './activities/fountain.js';
import { jug, jugPress } from './activities/juggle.js';
import { Actor, updateFx } from './actors.js';
import { updateAmbience } from './ambience.js';
import { audioWaiting, initAudio, setListener, setSpace } from './audio.js';
import { setBaseMusic, setMusicCue } from './music.js';
import { pro } from './prologue.js';
import { pig } from './activities/pigeons.js';
import { makeBall, updateBall } from './ball.js';
import { updateCamera } from './camera.js';
import { cine, tickCine } from './cine.js';
import { updateDad } from './dad.js';
import { keys } from './input.js';
import { mountRider, runIntro, skipIntro, tickCutscene } from './intro.js';
import { buildPeople, updateAnimals, updateFountain, updateNPCs } from './npcs.js';
import { updatePlayer } from './player.js';
import { CFG, rigFromGLTF } from './rigs.js';
import { rollerRide } from './roller.js';
import { camTarget, camera, renderer, scene, updateProjection, view } from './scene.js';
import { EPISODE, G, ROLLER_SCALE, SERIES, animals, ball, npcs, pigeons, rigs, roller } from './state.js';
import { dadFartTick } from './dadfart.js';
import { buildEpisodeMenu, setStartLabel, showVersion } from './menu.js';
import { say, toast, updateBubbles } from './ui.js';
import { $, V3 } from './util.js';
import { GX0, GX1, GZ0, GZ1, TREES, buildWorld, collide } from './world.js';

// every module once, in the original order (some only register listeners / build DOM state)
import './util.js';
import './scene.js';
import './world.js';
import './rigs.js';
import './actors.js';
import './audio.js';
import './ui.js';
import './input.js';
import './state.js';
import './ball.js';
import './player.js';
import './roller.js';
import './npcs.js';
import './intro.js';
import './activities/drinking.js';
import './activities/fountain.js';
import './activities/cat.js';
import './activities/juggle.js';
import './activities/scooter.js';
import './dad.js';
import './cine.js';
import './camera.js';
import './ambience.js';
import { initMischief } from './mischief.js';
import { initGuide } from './guide.js';
import { initSettings } from './settings.js';
import { MOBILE, watchFrame } from './quality.js';
import { updateTouchUI } from './touchui.js';
import { IS_TOUCH } from './util.js';
import { setupInstall } from './install.js';
import { setupWakeLock } from './wakelock.js';
import { updateOcclusion } from './occlude.js';
import { buildClouds, updateClouds } from './clouds.js';
import { ep2DevStart, ep2HasSave, ep2Unlocked, takeEp2Next } from './ep2/meta.js';
import { devPlace as devPlace5, savedPlace as savedPlace5, showPlaceCard, takeEp5Next } from './ep5/meta.js';
// part 2 is downloaded only when it starts (its code is a separate file: the park never needs it)
let EP2 = null;
const loadEp2 = () => (EP2 ? Promise.resolve(EP2) : import('./ep2/ep2.js').then((m) => (EP2 = m)));
// → true when it is built and running (the start screen / the card can go), false if it could not load
const startEp2 = () => loadEp2().then((m) => m.startEp2()).then(() => true).catch((e) => { console.error(e); toast('Nem sikerült betölteni a 2. részt – ellenőrizd az internetkapcsolatot!', 5); return false; });
// part 3 (October, the hike): the same – its own file, downloaded when its tile is clicked (or pointed at)
let EP3 = null;
const loadEp3 = () => (EP3 ? Promise.resolve(EP3) : import('./ep3/ep3.js').then((m) => (EP3 = m)));
const startEp3 = () => loadEp3().then((m) => m.startEp3()).then(() => true).catch((e) => { console.error(e); toast('Nem sikerült betölteni a 3. részt – ellenőrizd az internetkapcsolatot!', 5); return false; });
// part 4 (November, the bike tour): the same – its own file
let EP4 = null;
const loadEp4 = () => (EP4 ? Promise.resolve(EP4) : import('./ep4/ep4.js').then((m) => (EP4 = m)));
const startEp4 = () => loadEp4().then((m) => m.startEp4()).then(() => true).catch((e) => { console.error(e); toast('Nem sikerült betölteni a 4. részt – ellenőrizd az internetkapcsolatot!', 5); return false; });
// part 5 (December, the sledding hill – and later the Advent market): the same – its own file
// part 5 has two places, each its own download (the sledding hill: ep5.js, the Advent market: market/market5.js) – only one per page
let EP5 = null, EP5_AT = null;
const loadEp5 = (place = 'domb') => (EP5 && EP5_AT === place ? Promise.resolve(EP5) : (place === 'vasar' ? import('./ep5/market/market5.js') : import('./ep5/ep5.js')).then((m) => { EP5 = m; EP5_AT = place; return m; }));
const startEp5 = (place = 'domb', o = {}) => loadEp5(place).then((m) => m.startEp5(o)).then(() => true).catch((e) => { console.error(e); toast('Nem sikerült betölteni az 5. részt – ellenőrizd az internetkapcsolatot!', 5); return false; });
const stepFn = () => (G.episode === 2 ? EP2.stepEp2 : G.episode === 3 ? EP3.stepEp3 : G.episode === 4 ? EP4.stepEp4 : G.episode === 5 ? EP5.stepEp5 : step);
import { setupBackToMenu, updateBackButton } from './backmenu.js';
import { setupTurnButtons, updateViewTurn } from './viewturn.js';

// ---------------------------------------------------------------- main loop
let last = performance.now();
const TIME_SCALE = Math.max(1, Math.min(8, +(new URLSearchParams(location.search).get('speed') || 1)));
function frame(now) {
  const raw = (now - last) / 1000, dt0 = Math.min(0.05, raw); last = now;
  // phones: held upright during the game → a „turn your phone” notice and the game waits
  const upright = MOBILE && window.innerHeight > window.innerWidth && (G.mode === 'intro' || G.mode === 'play');
  document.body.classList.toggle('upright', upright);
  watchFrame(Math.min(raw, 0.25), !upright && !document.hidden && (G.mode === 'intro' || G.mode === 'play'), () => toast('Egyszerűbb grafika – hogy gördülékenyebb legyen a játék.', 3));
  if (!G.paused && !upright) {   // paused while the mischief journal is open (still rendered)
    tickCine(dt0);
    for (let i = 0; i < TIME_SCALE; i++) stepFn()(dt0 * cine.slow);
    updateClouds(dt0 * TIME_SCALE);   // the clouds drift (the park; part 2: the school)
  }
  updateBackButton();
  if (G.preRender) G.preRender(dt0);   // (dev: the promo stills – src/promo – place their camera here)
  if ((parkBuilt || G.episode >= 2) && !G.skipRender) renderer.render(scene, view.cam);   // (the start screen hides the 3D view: nothing to draw before a part starts; skipRender: the promo stills between pictures)
  requestAnimationFrame(frame);
}
// the fart gag (dadfart.js): dad is free on the bench, walking back, following the scooter; the suspects around him
const FART_MODES = ['bench', 'follow', 'return', 'seat', 'standing', 'leaving'];
const parkFartOk = () => !cine.on && FART_MODES.includes(G.petyaMode);
const parkSuspects = () => [
  { kind: 'petyus', x: G.petike.pos.x, z: G.petike.pos.z, actor: G.petike },
  { kind: 'angi', x: G.angi.pos.x, z: G.angi.pos.z, actor: G.angi },
  ...animals.map((an) => ({ kind: an.type === 'cat' ? 'cat' : 'dog', x: an.pos.x, z: an.pos.z })),
  ...pigeons.map((pg) => ({ kind: 'pigeon', x: pg.pos.x, z: pg.pos.z })),
  ...npcs.map((n) => ({ kind: 'person', x: n.actor.pos.x, z: n.actor.pos.z, actor: n.actor })),
];
function step(dt) {
  G.clockT += dt;
  if (!parkBuilt) { if (G.toastT > 0 && (G.toastT -= dt) <= 0) $('toast').classList.remove('show'); return; }   // (the start screen: no park yet)
  tickCutscene(dt);
  if (G.mode === 'intro' || G.mode === 'play') {
    G.petya.update(dt); G.angi.update(dt);
    if (G.mode === 'play') { updatePlayer(dt); if (IS_TOUCH) updateTouchUI(); } else G.petike.update(dt);
    if ((roller.rider || roller.path) && G.pstate !== 'riding') rollerRide(dt);
    if (G.mode === 'play') { updateDad(dt); if (['follow', 'return', 'ftnRun', 'ftnChase', 'catRun', 'catCarry', 'hideSeek', 'balloon'].includes(G.petyaMode)) { collide(G.petya.pos, 0.3, 0, null, true); G.petya.sync(); } }
    if (G.mode === 'play') dadFartTick(dt, parkFartOk, parkSuspects, 'park');   // the fart gag (dadfart.js)
    updateBall(dt);
    G.usePressed = false; G.qPressed = false;
  }
  updateNPCs(dt); updateAnimals(dt); updateFountain(dt); updateFx(dt);
  updateViewTurn(dt); updateCamera(dt); updateOcclusion(dt); updateBubbles(dt);
  if (G.toastT > 0) { G.toastT -= dt; if (G.toastT <= 0) $('toast').classList.remove('show'); }
  if (G.bigT > 0) { G.bigT -= dt; if (G.bigT <= 0) $('big').classList.remove('show'); }
  updateAmbience(dt);
  parkMusic();
}
// the park's music (music.js): its own theme, and the scenes' music over it – the opening film, a chase, a race, sneaking, the mini games
const CUE = { catScared: 'chase', catChased: 'chase', caught: 'chase', chased: 'chase', race: 'race', sled: 'race', hide: 'sneak', tower: 'sneak',
  squirt: 'game', fish: 'game', photo: 'game', balloon: 'game', juggle: 'game', coach: 'game' };
function parkMusic() {
  if (G.mode !== 'intro' && G.mode !== 'play') return;
  setBaseMusic('park'); setSpace('park');
  setMusicCue(pro.on ? 'film' : CUE[G.pstate] || (pig.active && !pig.done ? 'game' : null));
}

// ---------------------------------------------------------------- the park (part 1): built only when it starts
let parkBuilt = false;
function buildPark() {
  if (parkBuilt) return; parkBuilt = true;
  buildWorld();
  buildClouds({ x0: GX0, z0: GZ0, x1: GX1, z1: GZ1 });   // clouds over the park
  makeBall(); scene.add(roller.group);
  buildPeople();
  G.petya.place(-4, -5.6, Math.PI / 2); G.angi.place(-4, -6.4, Math.PI / 2);
  roller.base = new V3(-8.6, 0, -6); roller.pos.copy(roller.base); roller.dir = new V3(1, 0, 0); roller.heading = Math.PI / 2; mountRider(); rollerRide(0.016);
  camTarget.set(-6, 0, -6);
}

// ---------------------------------------------------------------- boot
async function boot() {
  setListener(camTarget);   // the sounds are placed (panned, faded) round the point the camera looks at
  if (MOBILE) document.body.classList.add('mobile');   // quality.js: phone / tablet
  buildEpisodeMenu(); showVersion(); setupInstall(); setupWakeLock(); setupBackToMenu(); setupTurnButtons();   // the 12 monthly episodes on the start screen (August playable once loaded) + the version
  initMischief();       // stars, ⭐ totals, the mischief journal
  initGuide();          // the levels' descriptions (📖, L)
  initSettings();       // the settings: the music's and the effects' volume (⚙️, O)
  // straight into part 2 (it moved on to its next part of the day: ep2.js goPhase; dev: ?resz=2) – the park is not built at all,
  // and Petyus's scooter-riding model is not downloaded (the flat only shows the scooter itself, parked)
  const next2 = ep2Unlocked() ? takeEp2Next() : null, direct2 = !!next2 || ep2DevStart();
  if (direct2) loadEp2();   // (its code downloads meanwhile)
  const loader = new GLTFLoader();
  const files = ['petya.glb', 'angi.glb', 'petike_foci.glb', 'roller_kicsi.glb', ...(direct2 ? [] : ['petike_roller.glb'])];   // (Petyus's sister, part 2: ep2.js loads her)
  let done = 0; const bar = $('loadbar').firstElementChild;
  let res;
  try {
    res = await Promise.all(files.map((f) => loader.loadAsync(import.meta.env.BASE_URL + f).then((g) => { done++; bar.style.width = (done / files.length * 100) + '%'; return g; })));
  } catch (e) {
    $('err').innerHTML = 'Nem sikerült betölteni a modelleket (' + (e.message || e) + ').<br>Ellenőrizd, hogy a <code>public/</code> mappában valódi .glb fájlok vannak.';
    setStartLabel('Hiba'); console.error(e); return;
  }
  const [gPetya, gAngi, gFoci, gScooter, gRoller] = res;
  rigs.petya = rigFromGLTF(gPetya, CFG.petya);
  rigs.angi = rigFromGLTF(gAngi, CFG.angi);
  if (gRoller) rigs.roller = rigFromGLTF(gRoller, CFG.roller);
  rigs.foci = rigFromGLTF(gFoci, CFG.foci);
  // scooter
  G.rollerModel = gScooter.scene; G.rollerModel.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const sc = new THREE.Group(); sc.add(G.rollerModel); G.rollerModel.scale.setScalar(ROLLER_SCALE); G.rollerModel.rotation.y = Math.PI / 2; G.rollerModel.position.x = 0.07 * ROLLER_SCALE;
  roller.group.add(sc);

  G.petya = new Actor(rigs.petya, 'Petya'); G.petya.stride = 4.2;
  G.angi = new Actor(rigs.angi, 'Angi'); G.angi.stride = 4.5;
  G.petike = new Actor(rigs.roller || rigs.foci, 'Petyus'); G.petike.stride = 6.5;
  G.mode = 'title';
  // tab title from the episode data; the August tile becomes clickable
  document.title = `${SERIES} – ${EPISODE.n}. rész: ${EPISODE.month}`;
  $('loadbar').classList.add('done');
  const btn = $('startBtn'); btn.disabled = false; setStartLabel('Indítás ▶'); btn.focus({ preventScroll: true });
  btn.onclick = () => { initAudio(); if (MOBILE) goFullscreen(); buildPark(); $('overlay').classList.add('hide'); runIntro(); };
  // 2. rész: Szeptember – its tile opens once part 1 has 15 ⭐ (always on the dev server); the park is swapped for the flat
  const b2 = $('ep2Btn');
  if (b2 && ep2Unlocked()) {
    const label = ep2HasSave() ? 'Folytatás ▶' : 'Indítás ▶';
    b2.disabled = false; setStartLabel(label, b2);
    b2.addEventListener('pointerenter', () => loadEp2().catch(() => {}), { once: true });   // (pointing at it: its code starts downloading)
    b2.onclick = () => {
      initAudio(); if (MOBILE) goFullscreen(); b2.disabled = true; setStartLabel('Betöltés…', b2);
      startEp2().then((ok) => { if (ok) $('overlay').classList.add('hide'); else { b2.disabled = false; setStartLabel(label, b2); } });
    };
  }
  // 3. rész: Október – a túra: its tile opens with 25 ⭐ from parts 1–2 together (menu.js epUnlocked; locked: no button)
  const b3 = $('ep3Btn');
  if (b3) {
    b3.disabled = false; setStartLabel('Indítás ▶', b3);
    b3.addEventListener('pointerenter', () => loadEp3().catch(() => {}), { once: true });
    b3.onclick = () => {
      initAudio(); if (MOBILE) goFullscreen(); b3.disabled = true; setStartLabel('Betöltés…', b3);
      startEp3().then((ok) => { if (ok) $('overlay').classList.add('hide'); else { b3.disabled = false; setStartLabel('Indítás ▶', b3); } });
    };
  }
  // 4. rész: November – a biciklitúra: opens with 35 ⭐ from parts 1–3 together
  const b4 = $('ep4Btn');
  if (b4) {
    b4.disabled = false; setStartLabel('Indítás ▶', b4);
    b4.addEventListener('pointerenter', () => loadEp4().catch(() => {}), { once: true });
    b4.onclick = () => {
      initAudio(); if (MOBILE) goFullscreen(); b4.disabled = true; setStartLabel('Betöltés…', b4);
      startEp4().then((ok) => { if (ok) $('overlay').classList.add('hide'); else { b4.disabled = false; setStartLabel('Indítás ▶', b4); } });
    };
  }
  // 5. rész: December – a szánkódomb: opens with 45 ⭐ from parts 1–4 together
  const b5 = $('ep5Btn');
  if (b5) {
    const at5 = savedPlace5() || 'domb', label5 = savedPlace5() ? 'Folytatás ▶' : 'Indítás ▶';   // (where the player left off: the hill or the market)
    b5.disabled = false; setStartLabel(label5, b5);
    b5.addEventListener('pointerenter', () => loadEp5(at5).catch(() => {}), { once: true });
    b5.onclick = () => {
      initAudio(); if (MOBILE) goFullscreen(); b5.disabled = true; setStartLabel('Betöltés…', b5);
      startEp5(at5).then((ok) => { if (ok) $('overlay').classList.add('hide'); else { b5.disabled = false; setStartLabel(label5, b5); } });
    };
  }
  // the car drove to the other place (ep5/travel5.js goPlace): its card, then that place – the family getting out of the car
  const next5 = takeEp5Next();
  if (next5) { $('overlay').classList.add('hide'); loadEp5(next5.place).catch(() => {}); showPlaceCard(next5, () => { initAudio(); if (MOBILE) goFullscreen(); return startEp5(next5.place, { arrive: true }); }); }
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('promo')) import('./promo/stills.js');   // dev: the promo video's pictures (tools/promo)
  if (import.meta.env.DEV && new URLSearchParams(location.search).get('resz') === '5') { initAudio(); startEp5(devPlace5() || 'domb').then(() => $('overlay').classList.add('hide')); }   // dev: ?resz=5 (&hely=vasar: the market)
  if (import.meta.env.DEV && new URLSearchParams(location.search).get('resz') === '4') { initAudio(); startEp4().then(() => $('overlay').classList.add('hide')); }   // dev: ?resz=4
  if (import.meta.env.DEV && new URLSearchParams(location.search).get('resz') === '3') { initAudio(); startEp3().then(() => $('overlay').classList.add('hide')); }   // dev: ?resz=3
  if (next2) { $('overlay').classList.add('hide'); loadEp2().then((m) => m.showPhaseCard(next2, () => { initAudio(); if (MOBILE) goFullscreen(); return startEp2(); })); }   // the next part of the day: its card, then that place
  else if (direct2) {   // dev only: ?resz=2 – no click before it, so the sound starts with the first click / key
    initAudio(); startEp2().then(() => $('overlay').classList.add('hide'));
    if (audioWaiting()) toast('🔊 A hanghoz kattints vagy nyomj meg egy billentyűt!', 4);
  }
  requestAnimationFrame(frame);
  window.__game = { THREE, scene, camera, renderer, petike: () => G.petike, petya: () => G.petya, angi: () => G.angi, ball, roller, keys, skipIntro, get mode() { return G.mode; }, get pstate() { return G.pstate; }, get petyaMode() { return G.petyaMode; }, use: () => { G.usePressed = true; }, roller, setZoom: (z) => { G.zoomOverride = z; G.viewSizeTarget = z; G.viewSize = z; updateProjection(); }, camTarget, setKick: (p) => { G.kickPressed = true; setTimeout(() => { G.kickReleased = true; }, p); },
    // manual stepping (works even when the tab is hidden and rAF is paused): __game.tick(seconds)
    tick: (sec, dt = 1 / 60) => { for (let i = 0; i < Math.round(sec / dt); i++) { tickCine(dt); stepFn()(dt * cine.slow); } updateBackButton(); renderer.render(scene, view.cam); }, cine, ftn, cev, TREES, jug, jugPress, juggle: () => { G.qPressed = true; }, say };
}
boot();

// phones: full screen + landscape lock when the game starts (where the browser allows it – Android Chrome; iOS: add to home screen)
function goFullscreen() {
  const el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!req || document.fullscreenElement) return;
  try {
    const p = req.call(el, { navigationUI: 'hide' });
    const lock = () => { try { const o = screen.orientation; if (o && o.lock) o.lock('landscape').catch(() => {}); } catch (e) { /* not supported */ } };
    if (p && p.then) p.then(lock).catch(() => {}); else lock();
  } catch (e) { /* not allowed */ }
}
// installable web app: works offline after the first visit (only in the built version – the dev server would cache stale files)
// updateViaCache 'none' + update(): a new sw.js (a new release) is picked up at once, not after the HTTP cache expires
// after the first load, the files already downloaded (JS, CSS, fonts, models, images) are handed to the service worker to keep –
// otherwise the first visit (before the worker was running) would leave nothing for an offline / slow-network app launch
if ('serviceWorker' in navigator && import.meta.env.PROD) window.addEventListener('load', () => {
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((r) => r.update()).catch(() => {});
  navigator.serviceWorker.ready.then((reg) => setTimeout(() => {
    const urls = [location.href.split('#')[0], ...performance.getEntriesByType('resource').map((e) => e.name)].filter((u) => u.startsWith(location.origin));
    if (reg.active) reg.active.postMessage({ keep: urls });
  }, 4000)).catch(() => {});
});

