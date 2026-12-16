// Petyus kalandjai – 5. rész: December – a szánkódomb (délelőtt). Indítás (a park / az előző részek helyett a havas domb), fő
// lépés (stepEp5). Egyelőre a helyszín váza: Petyus gyalog bejárja a dombot, a szánkópályákat, a fenyvest, a befagyott tavat, a
// büfét és a parkolót; apa és anya a nyomában jön (B: odasietnek), Lili a meredek pálya tetején vár a szánkójával.
// Petyus járása, a szülők követése: common5.js (a vásárban is az); a parkolóban a kombival a vásárba: travel5.js. Terv:
// docs/terv-5-resz-december.md.
import { Actor } from '../actors.js';
import { isTouch } from '../input.js';
import { buildClouds, clearClouds } from '../clouds.js';
import { EPISODES, G, SERIES, ball, rigs, roller } from '../state.js';
import { SUN_OFF, camTarget, camera, renderer, scene, sun } from '../scene.js';
import { say } from '../ui.js';
import { setPrompt } from '../activities/drinking.js';
import { makePerson } from '../rigs.js';
import { $, pick } from '../util.js';
import { INSTANCES, colliders, partMesh } from '../world.js';
import { setMasterVol, setOutdoor, setSpace } from '../audio.js';
import { setBaseMusic, setMusicCue } from '../music.js';
import { heightAt } from '../ep3/terrain.js';
import { dressHike } from '../ep3/outfit.js';
import { initFps3, setFpsSource, toggleFps3 } from '../ep3/fps3.js';
import { W5, callParents, crumbs, followParents5, me, resetWalk5, stepView5, walkPetyus5 } from './common5.js';
import { TR, arrive5, initTravel5, travelPrompt, travelTick } from './travel5.js';
import { savePlace } from './meta.js';
import * as L from './layout.js';
import { HILL, buildHill, makeSled } from './world5.js';
import { inPond, runAt } from './terrain5.js';
import { episodeStars } from '../mischief.js';
import { FIRES, buildFires5, updateFires5 } from './fire5.js';
import { STALL, buildStall5, stallBodies, updateStall5 } from './stall5.js';
import { LIFE5, buildLife5, lifeBodies5, updateLife5 } from './life5.js';
import { FAUNA5, buildFauna5, updateFauna5 } from './fauna5.js';
import { SNOW, buildSnow5, updateSnow5 } from './snow5.js';
import { buildPrints5, updatePrints5 } from './prints5.js';
import { SM, buildSnowman5, snowDadBusy, snowmanInput, snowmanSlow, updateSnowman5 } from './snowman5.js';
import { PS, buildSled5, dadSledBusy, sledPrompts, sledTakeover, updateSled5 } from './sled5.js';
import { PN, buildPine5, ladyBodies, pineDadBusy, pineInput, shakePose, updatePine5 } from './pine5.js';
import { SB, dadBusy, resetSnowballs, snowballInput, throwPose, updateSnowballs } from './snowball5.js';
import { SKATE, buildSkate5, skateBodies, updateSkate5 } from './skate5.js';
import { HUT, buildHut5, doorNear, hutFloor, toggleDoor, updateHut5 } from './hut5.js';

const lili = { a: null, sled: null, met: false, lineT: 0 };

export async function startEp5(o = {}) {
  G.episode = 5; savePlace('domb');
  G.guidePage = '5-domb';   // the 📖 description (guide.js)
  setMasterVol(1);
  clearClouds();
  for (const o of [...scene.children]) if (!o.isLight && o !== sun.target) scene.remove(o);   // whatever was built before
  colliders.length = 0; INSTANCES.length = 0;
  ball.active = false; roller.rider = null; roller.path = null;
  // a bright, cold December morning: a low white sun from the south-east, a pale blue sky; a light haze at the map's edges
  const BG = 0xcfe0ee;
  setFpsSource({ y: () => me.y, hide: () => null, T: () => HILL.T, body: true, eye: () => me.y + 1.4 });
  scene.background.set(BG); initFps3(BG, L.BOUNDS, { from: 4, to: 14, far: [110, 260], near: [30, 110] });
  SUN_OFF.set(26, 30, 34); sun.color.set(0xfff6ea); sun.intensity = 1.55;
  scene.traverse((o) => { if (o.isHemisphereLight) { o.intensity = 1.15; o.color.set(0xeaf2fa); o.groundColor.set(0xb8c4d0); } });
  sun.shadow.camera.layers.enableAll();
  buildHill();
  buildClouds({ x0: L.BOUNDS.x0 - 20, z0: L.BOUNDS.z0 - 10, x1: L.BOUNDS.x1 + 20, z1: L.BOUNDS.z1 + 10 }, 14, [32, 40]);   // (high: the hilltop is 9 m up)
  // Petyus in his warm clothes (the football kit's model, as on the hike), mum and dad beside him
  G.petike.riding = false; G.petike.setRig(rigs.foci); G.petike.stride = 6.5; G.petike.swing = 0.7;
  scene.add(G.petya.rig.root); scene.add(G.angi.rig.root);
  dressHike(rigs.foci, 'petyus'); dressHike(rigs.petya, 'petya'); dressHike(rigs.angi, 'angi');
  buildHut5(); buildPrints5(); buildLili(); buildSkate5(); resetSnowballs(); buildPine5(); buildSled5(lili); buildSnowman5(); buildFires5(); buildStall5(); buildLife5(); buildFauna5(); buildSnow5(HILL.T);
  const S = L.START;
  setupW5();
  G.petike.place(S.x, S.z, S.h);
  for (const [a, dx, dz] of [[G.petya, -1.4, 1.2], [G.angi, 0.2, 2.2]]) { a.path = null; a.sit = a.sitTarget = 0; a.place(S.x + dx, S.z + dz, S.h); }
  for (const a of [G.petike, G.petya, G.angi]) a.rig.root.visible = true;
  // the car: off to the market (travel5.js) – out of the car park's mouth (east), the light going to dusk on the way
  initTravel5({ car: HILL.car, to: 'vasar', exit: [L.PARKING.x1 + 30, 24], busy: () => !!(PS.scene || SM.dad || SB.throw), fade: duskFade });
  if (o.arrive) arrive5([G.angi, 'Hú, de sok friss hó esett éjjel! Jó szánkózást!']);
  resetWalk5(G.petike.pos.x, G.petike.pos.z);
  G.pstate = 'hill'; G.petyaMode = 'hill'; G.saveHook = null; G.mode = 'play';
  G.ballHereHook = callParents;   // B (elsewhere: the ball here) – here: call mum and dad over
  G.viewSizeTarget = G.viewSize = 10; G.zoom = 1; G.zoomMax = 2.6;
  camTarget.set(S.x, me.y, S.z);
  // HUD, help, tab title
  const ep = EPISODES[4];
  document.title = `${SERIES} – ${ep.n}. rész: ${ep.month}`;
  $('hud').innerHTML = '<span class="chip">❄️ December · szánkódomb</span> <span class="chip">⭐ <span id="e5Stars">0</span>/30</span> <span class="chip">📍 <span id="e5Place"></span></span>';
  $('help').innerHTML = '<dl><dt>WASD / nyilak</dt><dd>mozgás</dd><dt>Shift</dt><dd>futás</dd><dt>Szóköz</dt><dd>hógolyó (gyúrás, dobás)</dd><dt>E</dt><dd>ráülsz a szánkóra · fenyő rázása · ajtó · Lili: verseny · apa: szánkó</dd><dt>F</dt><dd>a szánkó letétele / felvétele</dd><dt>Szánkón: A / D · Shift · S · W</dt><dd>kormány · hason · fék · lökés</dd><dt>V · 👁</dt><dd>belső nézet (← → fordul)</dd><dt>B</dt><dd>„Apa, anya, gyertek!” – odasietnek</dd><dt>Q / R  ·  , .</dt><dd>nézet forgatása 90°-kal (⟲ ⟳; nyomva tartva folyamatosan)</dd><dt>Középső gombbal húzva</dt><dd>nézet forgatása finoman</dd><dt>N · L · O</dt><dd>csibészség-napló · a pálya leírása · beállítások</dd><dt>Görgő / + −</dt><dd>zoom (0: alap)</dd><dt>Bal gombbal húzva</dt><dd>körülnézés</dd><dt>M</dt><dd>hang: minden · zene nélkül · néma</dd><dt>H</dt><dd>súgó elrejtése</dd></dl>';
  { const b = document.createElement('button'); b.className = 'btn'; b.id = 'fpsBtn5'; b.textContent = '👁'; b.title = 'Belső nézet (V)'; b.onclick = (e) => { toggleFps3(); e.currentTarget.blur(); }; $('topright').insertBefore(b, $('menuBtn')); }   // (V: fps3.js)
  for (const id of ['skipBtn', 'ballBtn']) { const el = $(id); if (el) el.style.display = 'none'; }
  $('hud').style.display = 'block'; $('help').style.display = isTouch ? 'none' : 'block';
  if (isTouch) $('touch').style.display = 'block';
  try { renderer.compile(scene, camera); } catch (e) { /* best effort */ }
  if (window.__game) window.__game.ep5 = { me, HILL, L, crumbs, lili, FIRES, STALL, LIFE5, FAUNA5, SNOW, HUT, SKATE, SB, PN, PS, SM, TR };   // (debugging, tests)
  if (!o.arrive) {
    setTimeout(() => say(G.angi, 'Húzd fel a sapkád, Petyus, hideg van!', 2.8), 1200);
    setTimeout(() => say(G.petya, 'Na, fel a dombra! Ki ér fel elsőnek?', 2.6), 4400);
  }
  return true;
}

// ---------------------------------------------------------------- Lili: Petyus's classmate, at the top of the steep run with her sled
// (a box figure for now: makePerson, Petyus's height, blond plaits, a red coat, a white hat)
function buildLili() {
  const rig = makePerson({ scale: 0.82, dress: false, skin: 0xf3d2b8, hair: 0xe8c45a, shirt: 0xd63a3a, pants: 0x2f3a56, longHair: false, winter: true, hatColor: 0xf6f6f2, pom: 0xd63a3a, scarf: 0xf6f6f2, mitten: 0xf6f6f2, boot: 0xf2f0ea, zipColor: 0xf6f6f2 });
  // the plaits: two blond braids from behind her ears down to her shoulders, a red band at their ends
  rig.S.add(partMesh((b) => { for (const s of [-1, 1]) { b.bx(s * 0.2, 1.12, -0.06, 0.08, 0.36, 0.08, 0xe8c45a, 0, 0); b.bx(s * 0.2, 1.08, -0.06, 0.09, 0.05, 0.09, 0xd63a3a, 0, 0); } }));
  const a = new Actor(rig, 'Lili'); a.stride = 5.5;
  const P = L.LILI; a.place(P.x, P.z, P.h); scene.add(rig.root);
  const sled = makeSled(0x2f7fd6); sled.position.set(P.x - 1.2, heightAt(HILL.T, P.x - 1.2, P.z), P.z); sled.rotation.y = Math.PI; scene.add(sled);
  lili.a = a; lili.sled = sled; lili.met = false; lili.lineT = 0; LIFE5.extra.length = 0; LIFE5.extra.push(a);
}
function liliTick(dt) {
  const a = lili.a; if (!a || (PS.scene && PS.scene.kind === 'race')) return;   // (racing: sled5.js has her)
  const p = G.petike.pos, d = Math.hypot(p.x - a.pos.x, p.z - a.pos.z);
  if (d < 9) a.targetHeading = Math.atan2(p.x - a.pos.x, p.z - a.pos.z);   // (she turns to him)
  a.update(dt);
  if (d < 4 && !lili.met) {
    lili.met = true; lili.lineT = 20;
    say(a, 'Szia, Petyus! Te is szánkózni jöttél?', 2.6);
    setTimeout(() => say(G.petike, 'Ö… szia, Lili! Igen… vagyis… persze!', 2.4), 2600);
    setTimeout(() => say(G.angi, 'Nahát, Lili! Milyen csinos vagy ma!', 2.2), 5200);
  } else if (d < 5 && lili.met && (lili.lineT -= dt) <= 0) {
    lili.lineT = 18 + Math.random() * 10;
    say(a, pick(['Ez a meredek pálya a legjobb!', 'Láttad a buckát? Ott jól lehet ugratni!', 'Én vagyok a leggyorsabb szánkós a 6. b-ben!', 'Brr, de hideg van!']), 2.4);
  }
}

// where he is (the HUD's 📍)
function placeName(x, z) {
  if (inPond(L, x, z)) return 'A befagyott tó';
  if (Math.hypot(x - L.KIOSK.x, z - L.KIOSK.z - 1) < 7) return 'A büfé';
  const P = L.PARKING; if (x >= P.x0 - 1 && x <= P.x1 + 2 && z >= P.z0 - 1) return 'A parkoló';
  const r = runAt(L, x, z); if (r) return r.name === 'meredek' ? 'A meredek szánkópálya' : 'A szelíd szánkópálya';
  if (z < L.HILL.topZ + 2) return 'A domb teteje';
  if (Math.abs(x) > 30 && z < L.HILL.footZ) return 'A fenyves';
  if (z < L.HILL.footZ) return 'A domboldal';
  return 'A domb lába';
}

// ---------------------------------------------------------------- Petyus on foot (common5.js), the hill's own on top
function movePetyus5(dt) {
  const a = G.petike;
  setPrompt('');
  if (sledTakeover(dt, me)) return;   // (on his sled: sled5.js moves him)
  const throwing = me.fall <= 0 && !PS.scene && !SM.roll && (snowballInput(dt, me) || (!SB.throw && pineInput(dt, me)));   // (Space: a snowball – snowball5.js; E at a pine: shake it – pine5.js)
  walkPetyus5(dt, { frozen: throwing, slow: snowmanSlow(), pose: (r) => { if (SB.throw) throwPose(r.rig, SB.throw.t); if (PN.shake) shakePose(r.rig, PN.shake.t); } });   // (pushing a big snowball: slow)
  // the hut's door (E: open / shut)
  if (doorNear(a.pos.x, a.pos.z)) { setPrompt(HUT.door.want ? 'E – becsukod az ajtót' : 'E – kinyitod a büfé ajtaját'); if (G.usePressed) { G.usePressed = false; toggleDoor(); } }
  let snowBusy = false;
  if (doorNear(a.pos.x, a.pos.z)) {} else if (!PS.scene && (PS.st === 'tow' || (PS.st === 'left' && Math.hypot(a.pos.x - PS.sled.position.x, a.pos.z - PS.sled.position.z) > 1.5))) snowBusy = snowmanInput(dt, me);   // (E in the fresh snow: rolling a snowman; dad's things – snowman5.js)
  travelPrompt();   // (by the car: E – off to the market – travel5.js)
  sledPrompts(dt, snowBusy && !!(SM.roll || (SM.clo && SM.clo.st === 'carry')));   // (his sled in tow; E: sit on it · race Lili · dad on the sled)
}
// the hill's light going to dusk while the car drives off (travel5.js)
function duskFade(k) {
  scene.background.setRGB(0.81 - 0.6 * k, 0.88 - 0.68 * k, 0.93 - 0.6 * k);
  sun.intensity = 1.55 * (1 - 0.7 * k); sun.color.setRGB(1, 0.96 - 0.3 * k, 0.92 - 0.5 * k);
}

// ---------------------------------------------------------------- the hill's parts of the shared walk and follow (common5.js)
function setupW5() {
  Object.assign(W5, {
    T: HILL.T, floor: hutFloor,
    bodies: () => [...lifeBodies5(), ...stallBodies(), ...skateBodies(), ...ladyBodies()],
    others: () => [lili.a],
    // standing about they look at a sledding child (if one is in sight away from Petyus)
    lookAt: (a, toP) => {
      let h = null, best = 1e9;
      for (const k of LIFE5.kids) {
        if (k.st !== 'slide') continue;
        const d = Math.hypot(k.a.pos.x - a.pos.x, k.a.pos.z - a.pos.z), kh = Math.atan2(k.a.pos.x - a.pos.x, k.a.pos.z - a.pos.z);
        if (d < 30 && d < best && Math.cos(kh - toP) < 0.3) { best = d; h = kh; }
      }
      return h;
    },
    lookLine: ['Nézd, az a gyerek milyen gyorsan megy!', 'Szép ez a havas táj…', 'Hm, a büfénél van forralt bor…'],
    dadBusy: () => (dadBusy() || dadSledBusy() || snowDadBusy() ? 'skip' : pineDadBusy() ? 'update' : null),   // (snowball5.js, sled5.js, snowman5.js have him; pine5.js: hopping)
    lines: {
      'A domb teteje': ['Innen aztán messzire látni!', 'Fújj egyet, kifulladtál!', 'Majd lefelé szánkóval jövünk.'],
      'A meredek szánkópálya': ['Ez a meredek pálya, Petyus! Óvatosan!', 'Ne a pálya közepén menj, jöhet szánkó!'],
      'A szelíd szánkópálya': ['Ez a kicsiknek való pálya.', 'Ne a pálya közepén menj, jöhet szánkó!'],
      'A fenyves': ['Milyen szépek a havas fenyők!', 'Ne menj be nagyon az erdőbe!'],
      'A befagyott tó': ['Csak a szélén, Petyus! Vékony lehet a jég!', 'Vigyázz, csúszik!'],
      'A büfé': ['Iszunk egy forró teát?', 'Kürtőskalácsot kérsz?', 'Egy forralt bor most jólesne…'],
      'A parkoló': ['Na, merre menjünk?', 'Este megyünk a vásárba, ha akarod!'],
      'A domboldal': ['Hú, de meredek!', 'Lassan, Petyus, ne fuss annyira!'],
    },
  });
}

window.addEventListener('keydown', (e) => { if (G.episode === 5 && G.mode === 'play' && !G.paused && !e.repeat && e.code === 'KeyF') G.invPressed = true; });   // (F: putting the sled down – sled5.js)
export function stepEp5(dt) {
  G.clockT += dt;
  setBaseMusic('hike'); setMusicCue(null); setSpace('park'); setOutdoor(1);
  const driving = travelTick(dt);   // (the car: getting in, driving off – travel5.js)
  if (G.mode === 'play' && !driving) {
    movePetyus5(dt);
    G.petike.pos.y = me.y;   // (occlude.js reads it)
    followParents5(dt);
    liliTick(dt);
    updateLife5(dt); updateStall5(dt); updateFires5(dt); updateFauna5(dt); updateSnow5(dt); updateHut5(dt); updatePrints5(dt); updateSkate5(dt); updateSnowballs(dt); updatePine5(dt); updateSled5(dt); updateSnowman5(dt);
    if ((me.starT = (me.starT || 0) - dt) <= 0) { me.starT = 1; const el = $('e5Stars'); if (el) el.textContent = episodeStars(5); }
  } else if (driving) { updateLife5(dt); updateSnow5(dt); updateFires5(dt); }
  G.usePressed = false; G.qPressed = false; G.kickPressed = G.kickReleased = false; G.invPressed = false;
  stepView5(dt, placeName);
}
