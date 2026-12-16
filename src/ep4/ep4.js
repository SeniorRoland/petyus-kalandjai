// Petyus kalandjai – 4. rész: November – biciklitúra a Duna-parton. Indítás (a park / a túra helyett a gát és környéke), fő
// lépés (stepEp4). Egyelőre a helyszín: Petyus bejárhatja a parkolót, a gátat, az ártéri erdőt, a stégeket, a büfét, a kompot,
// a kilátót, a pumpapályát; apa és anya a nyomában jön. (A biciklizés a következő lépés: docs/terv-4-resz-november.md.)
import { updateFx } from '../actors.js';
import { updateCamera } from '../camera.js';
import { isTouch, keys, touch } from '../input.js';
import { buildClouds, clearClouds } from '../clouds.js';
import { updateOcclusion } from '../occlude.js';
import { updateViewTurn } from '../viewturn.js';
import { CAM_FWD, CAM_RIGHT } from '../player.js';
import { EPISODES, G, SERIES, ball, rigs, roller } from '../state.js';
import { SUN_OFF, camTarget, camera, renderer, scene, sun } from '../scene.js';
import { say, updateBubbles } from '../ui.js';
import { setPrompt } from '../activities/drinking.js';
import { $, clamp, damp, dampAngle, pick } from '../util.js';
import { INSTANCES, collide, colliders } from '../world.js';
import { sStep, setMasterVol, setOutdoor, setSpace, soundAt } from '../audio.js';
import { setBaseMusic, setMusicCue } from '../music.js';
import * as sfx from '../sfx.js';
import { MAT, heightAt, matAt, moveStep, waterAt } from '../ep3/terrain.js';
import { waterTime } from '../ep3/terrainMesh.js';
import { dressHike } from '../ep3/outfit.js';
import { fp, initFps3, setFpsSource, toggleFps3, updateFpsCam3 } from '../ep3/fps3.js';
import { LIFE, buildLife4, lifeBodies, updateLife4 } from './life4.js';
import { FRY, buildFryer4, updateFryer4 } from './fryer4.js';
import { FAUNA, buildFauna4, updateFauna4 } from './fauna4.js';
import { RIVER4, buildRiver4, updateRiver4 } from './river4.js';
import { BIKES, finish4, holdBike, introTick4, it4, pushPose, startIntro4 } from './intro4.js';
import { dismountBike, mountBike, poseRide, ridePetyus } from './ride4.js';
import * as L from './layout.js';
import { LOOKOUT_DIM } from '../voxels-hike.js';
const LOOKOUT_FOOT = LOOKOUT_DIM.foot;
import { BIKE, buildBike, buildFogBanks, trailDist } from './world4.js';
import { SHORE, buildShore4, shoreBodies, updateShore4 } from './shore4.js';
import { FARM, buildFarm4, farmBodies, updateFarm4 } from './farm4.js';
import { footActions, parentPark, parkBike, takeBike, wetAt } from './park4.js';
import { PD, puddleTick } from './puddle4.js';
import { AS, anglersTick } from './anglers4.js';
import { FL, flatParent, flatTick } from './flat4.js';
import { RC, raceDad, raceTick } from './race4.js';
import { SH, shipTick4 } from './ship4.js';
import { DK, ducksTick } from './ducks4.js';
import { CN, chestnutParent, chestnutTick } from './chestnut4.js';
import { FY, ferryKid, ferryParent } from './ferry4.js';
import { PU, pumpDad, pumpTick } from './pump4.js';
import { KK, cornTick } from './corn4.js';
import { LEAVES, WIND, buildLeaves4, updateLeaves4 } from './leaves4.js';
import { episodeStars } from '../mischief.js';

const me = { wetSaid: 0, y: 0, vx: 0, vz: 0, stepN: 0, place: '', riverT: 0, lineT: 6, topSaid: false, bx: null, bz: null };
const crumbs = [];   // Petyus's trail (the parents follow it)

export async function startEp4() {
  G.episode = 4;
  G.guidePage = '4-bicikli';   // the 📖 description (guide.js)
  setMasterVol(1);
  clearClouds();
  for (const o of [...scene.children]) if (!o.isLight && o !== sun.target) scene.remove(o);   // whatever was built before
  colliders.length = 0; INSTANCES.length = 0;
  ball.active = false; roller.rider = null; roller.path = null;
  // a foggy November morning: a low, pale sun from the south-east, grey sky; the fog over the river and the map's edges
  const BG = 0xc4c9cc;
  // the fog: the map's edge sinks into it from 4 m inside to 12 m out (the land and the river go on under it); in the top view a
  // faint haze far off, in the first-person view a real November fog (fps3.js – the same as in part 3, only thicker)
  setFpsSource({ y: () => me.y, hide: () => null, T: () => BIKE.T, body: true, eye: () => me.y + (G.petike.onBike ? 1.5 : 1.4) });   // (first person: his body and his bike stay seen – looking down)
  scene.background.set(BG); initFps3(BG, L.BOUNDS, { from: 4, to: 12, far: [90, 220], near: [18, 75] });
  SUN_OFF.set(22, 26, 30); sun.color.set(0xf3e6d2); sun.intensity = 1.7;
  scene.traverse((o) => { if (o.isHemisphereLight) { o.intensity = 1.05; o.color.set(0xdfe4e8); o.groundColor.set(0x7a6a52); } });
  sun.shadow.camera.layers.enableAll();   // (the trees' light shadow stand-ins are on layer 1: world4.js)
  buildBike(); buildFogBanks(BG);
  buildClouds({ x0: L.BOUNDS.x0 - 20, z0: L.BOUNDS.z0 - 10, x1: L.BOUNDS.x1 + 20, z1: L.BOUNDS.z1 + 10 }, 24, [18, 26]);   // (November clouds over the river)
  // Petyus in his warm clothes (the football kit's model), mum and dad beside him
  G.petike.riding = false; G.petike.setRig(rigs.foci); G.petike.stride = 6.5; G.petike.swing = 0.7;
  scene.add(G.petya.rig.root); scene.add(G.angi.rig.root);
  dressHike(rigs.foci, 'petyus'); dressHike(rigs.petya, 'petya'); dressHike(rigs.angi, 'angi');
  buildLife4(); buildFryer4(); buildFauna4(); buildRiver4(); buildShore4(); buildFarm4(); buildLeaves4();
  const S = L.START;
  G.petike.place(S.x, S.z, S.h); me.y = heightAt(BIKE.T, S.x, S.z);
  for (const [a, dx, dz] of [[G.petya, -1.4, 1.2], [G.angi, 0.2, 2.2]]) { a.path = null; a.sit = a.sitTarget = 0; a.place(S.x + dx, S.z + dz, S.h); }
  crumbs.length = 0; crumbs.push([S.x, S.z]);
  G.pstate = 'bike'; G.petyaMode = 'bike'; G.saveHook = null; G.mode = 'play';
  G.ballHereHook = callParents;   // B (elsewhere: the ball here) – here: call mum and dad over
  G.viewSizeTarget = G.viewSize = 10; G.zoom = 1; G.zoomMax = 2.6;
  camTarget.set(S.x, me.y, S.z);
  // HUD, help, tab title
  const ep = EPISODES[3];
  document.title = `${SERIES} – ${ep.n}. rész: ${ep.month}`;
  $('hud').innerHTML = '<span class="chip">🚲 November · biciklitúra</span> <span class="chip">⭐ <span id="e4Stars">0</span>/30</span> <span class="chip">📍 <span id="e4Place"></span></span>';
  $('help').innerHTML = '<dl><dt>WASD / nyilak</dt><dd>mozgás</dd><dt>Shift</dt><dd>futás · biciklin: gyorsabban</dd><dt>E</dt><dd>fel a biciklire / le róla · leülés a padra</dd><dt>F</dt><dd>a bicikli letámasztása (E: újra tolod)</dd><dt>Szóköz</dt><dd>csengő (biciklin)</dd><dt>V · 👁</dt><dd>belső nézet (← → fordul)</dd><dt>B</dt><dd>„Apa, anya, gyertek!” – odasietnek</dd><dt>Q / R  ·  , .</dt><dd>nézet forgatása 90°-kal (⟲ ⟳; nyomva tartva folyamatosan)</dd><dt>Középső gombbal húzva</dt><dd>nézet forgatása finoman</dd><dt>N · L · O</dt><dd>csibészség-napló · a pálya leírása · beállítások</dd><dt>Görgő / + −</dt><dd>zoom (0: alap)</dd><dt>Bal gombbal húzva</dt><dd>körülnézés</dd><dt>M</dt><dd>hang: minden · zene nélkül · néma</dd><dt>H</dt><dd>súgó elrejtése</dd></dl>';
  { const b = document.createElement('button'); b.className = 'btn'; b.id = 'fpsBtn4'; b.textContent = '👁'; b.title = 'Belső nézet (V)'; b.onclick = (e) => { toggleFps3(); e.currentTarget.blur(); }; $('topright').insertBefore(b, $('menuBtn')); }   // (V: fps3.js)
  for (const id of ['skipBtn', 'ballBtn']) { const el = $(id); if (el) el.style.display = 'none'; }
  $('hud').style.display = 'block'; $('help').style.display = isTouch ? 'none' : 'block';
  if (isTouch) $('touch').style.display = 'block';
  try { renderer.compile(scene, camera); } catch (e) { /* best effort */ }
  me.place = ''; me.y = 0;
  if (window.__game) window.__game.ep4 = { me, BIKE, L, crumbs, LIFE, FRY, BIKES, it4, finish4, FAUNA, RIVER4, SHORE, FARM, PD, LEAVES, WIND, AS, FL, RC, SH, DK, CN, FY, PU, KK };   // (debugging, tests)
  // the opening film (intro4.js): the car rolls in, dad lifts the bikes off the roof – then the game
  startIntro4(() => { const K = G.petike.pos; crumbs.length = 0; crumbs.push([K.x, K.z]); me.y = heightAt(BIKE.T, K.x, K.z); setTimeout(() => say(G.angi, 'Húzd fel a cipzárad, Petyus, hideg van!', 2.8), 1200); });
  return true;
}

// where he is (the HUD's 📍)
function placeName(x, z) {
  const D = L.DIKE;
  if (L.PIERS.some(([a, b, c, d]) => x >= a - 0.3 && x <= b + 0.3 && z >= c && z <= d + 0.5)) return 'A horgászstég';
  if (x >= L.FERRY.x0 - 1 && x <= L.FERRY.x1 + 1 && z < L.FERRY.z1 + 2 && z > L.FERRY.z0 - 1) return 'A komp';
  if (Math.hypot(x - L.LOOKOUT.x, z - L.LOOKOUT.z - 2) < 7) return 'A kilátó';
  if (Math.hypot(x - L.KIOSK.x, z - L.KIOSK.z + 1) < 6) return 'A halsütő';
  if (z < L.RIVER.bankZ + 0.5) return 'A Duna-part';
  if (z >= D.z0 - 1 && z <= D.z1 + 1) return 'A gát – kerékpárút';
  if (z < D.z0 - D.slope) return trailDist(x, z) < 2 ? 'Az erdei ösvény' : 'Az ártéri erdő';
  if (x >= L.PARKING.x0 && x <= L.PARKING.x1 + 2 && z >= L.PARKING.z0 - 2) return 'A parkoló';
  if (Math.hypot((x - L.PUMP.x) / (L.PUMP.rx + 3), (z - L.PUMP.z) / (L.PUMP.rz + 3)) < 1) return 'A pumpapálya';
  if (x >= L.VILLAGE.x0 && z >= L.VILLAGE.z0) return 'A faluszél';
  if (z >= L.TRACK.z0 - 0.5 && z <= L.TRACK.z1 + 0.5) return 'A dűlőút';
  return 'A szántóföld';
}

// ---------------------------------------------------------------- the lookout: its walkable timber (as in part 3: move3.js)
// BIKE.decks: { x0, x1, z0, z1, h(x, z) } – the deck under (x, z) nearest the height y; the ground elsewhere
function deckAt(x, z, y) { let best = null; for (const d of BIKE.decks) if (x >= d.x0 && x <= d.x1 && z >= d.z0 && z <= d.z1) { const h = d.h(x, z); if (best === null || Math.abs(h - y) < Math.abs(best - y)) best = h; } return best; }
function levelAt(x, z, y) { const d = deckAt(x, z, y); return d === null ? heightAt(BIKE.T, x, z) : d; }
const inDeckBox = (x, z, m) => { const B = BIKE.deckBox; return B && x > B[0] - m && x < B[1] + m && z > B[2] - m && z < B[3] + m; };
// a step by the lookout: up and down the stairs, along the platform; the railing (a 3.5 m drop) and the timber over his head stop him
function deckStep(pos, dx, dz) {
  const x = pos.x, z = pos.z, y = levelAt(x, z, me.y), ok = (px, pz) => Math.abs(levelAt(px, pz, y) - y) <= 0.5 + 1e-6;
  if (ok(x + dx, z + dz)) return { x: x + dx, z: z + dz };
  if (Math.abs(dx) > 1e-9 && ok(x + dx, z)) return { x: x + dx, z };
  if (Math.abs(dz) > 1e-9 && ok(x, z + dz)) return { x, z: z + dz };
  return { x, z };
}
const kidUp = () => inDeckBox(G.petike.pos.x, G.petike.pos.z, 0.2) && me.y > BIKE.lookoutY + 0.3;
// up there: the roof fades (not in first person), a line from the top
function lookoutTick(dt) {
  const roof = BIKE.lookoutRoof; if (!roof) return;
  const up = kidUp() && me.y > BIKE.lookoutY + 1.2;
  const m = roof.material, op = damp(m.opacity, up && !fp.on ? 0.18 : 1, 6, dt);
  if (Math.abs(op - m.opacity) > 1e-3) { m.opacity = op; m.depthWrite = op > 0.98; }
  if (up && me.y > BIKE.lookoutY + 3.2 && !me.topSaid) { me.topSaid = true; say(G.petike, pick(['Innen látni a Dunát!', 'Ott a komp! És a halsütő!', 'APAAA! ANYAAA! Itt vagyok fent!']), 2.4); setTimeout(() => say(G.angi, 'Kapaszkodj a korlátba!', 2), 1800); }
  if (!up) me.topSaid = me.topSaid && me.y > BIKE.lookoutY + 0.5;
}

// the tractor and its trailer: solid (two circles along each)
function pushOffFarm(p) {
  const t = FARM.tractor, tr = FARM.trailer; if (!t) return;
  for (const [x, z, h, r] of [[t.x, t.z, t.h, 1.0], [tr.x, tr.z, tr.h, 1.0]]) for (const o of [-0.7, 0.7]) {
    const cx = x + Math.sin(h) * o, cz = z + Math.cos(h) * o, dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
    if (d < r && d > 1e-4) { p.x = cx + dx / d * r; p.z = cz + dz / d * r; }
  }
}
// ---------------------------------------------------------------- Petyus on foot
function movePetyus4(dt) {
  const a = G.petike, T = BIKE.T;
  setPrompt('');
  if (ferryKid(dt, me)) return;   // (on the ferry, pulling the rope: ferry4.js)
  let ix = 0, iy = 0;
  if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
  if (keys.KeyW || keys.ArrowUp) iy += 1; if (keys.KeyS || keys.ArrowDown) iy -= 1;
  if (touch.active) { ix = touch.x; iy = touch.y; }
  let wx = CAM_RIGHT.x * ix + CAM_FWD.x * iy, wz = CAM_RIGHT.z * ix + CAM_FWD.z * iy;
  if (fp.on) {   // first person (fps3.js): forward / sideways where he looks, ← → turn
    if (keys.ArrowLeft) fp.yaw += 2.2 * dt; if (keys.ArrowRight) fp.yaw -= 2.2 * dt;
    if (keys.ArrowLeft || keys.ArrowRight) ix = (keys.KeyA ? -1 : 0) + (keys.KeyD ? 1 : 0);
    const fx = Math.sin(fp.yaw), fz = Math.cos(fp.yaw); wx = fx * iy - fz * ix; wz = fz * iy + fx * ix;
  }
  const il = Math.hypot(wx, wz); if (il > 1) { wx /= il; wz /= il; }
  // the bike: E – on / off (ride4.js); riding: steering, pedalling, Space – the bell. On foot: F – leaning the bike there, E by
  // it – taking it again, E by a bench – sitting down (park4.js)
  if (a.onBike) setPrompt('E – leszállás · Szóköz – csengő'); else setPrompt(footActions(a));
  if (a.seat) {   // sitting on a bench: until E
    a.animate(dt, false, 0); a.sync(); me.y = a.seatBase; a.rig.root.position.y = a.seatBase; me.vx = me.vz = 0; me.spd = 0;
    if (fp.on) a.heading = fp.yaw;
    return;
  }
  if (a.bike && G.usePressed) {
    G.usePressed = false;
    if (a.onBike) { dismountBike(a); me.vx = me.vz = 0; }
    else if (me.y > heightAt(T, a.pos.x, a.pos.z) + 0.2) say(a, 'Itt nem lehet biciklire ülni!', 1.4);
    else if (mountBike(a)) { say(a, pick(['Hajrá!', 'Indulás!', 'Tekerjünk!']), 1.2); for (const [o, t] of [[G.petya, 700], [G.angi, 1300]]) setTimeout(() => { if (a.onBike && o.bike) mountBike(o); }, t); }
  }
  if (a.onBike) {
    const run = keys.ShiftLeft || keys.ShiftRight || touch.run;
    ridePetyus(dt, T, { wx, wz, len: il, ix, iy, run, fps: fp.on ? fp : null, collide: (p) => { collide(p, 0.35, 0, null); for (const o of [...lifeBodies(), ...shoreBodies(), ...farmBodies()]) { const dx = p.x - o.pos.x, dz = p.z - o.pos.z, d = Math.hypot(dx, dz); if (d < 0.7 && d > 1e-4) { p.x = o.pos.x + dx / d * 0.7; p.z = o.pos.z + dz / d * 0.7; a.rideSp *= 0.5; } } pushOffFarm(p); } }, me);
    const px = a.pos.x, pz = a.pos.z;
    if (inDeckBox(px, pz, 0.45)) { a.pos.x = me.bx ?? px; a.pos.z = me.bz ?? pz; a.rideSp = 0; }   // (not up the lookout's stairs on the bike)
    me.bx = a.pos.x; me.bz = a.pos.z;
    me.y = damp(me.y, heightAt(T, a.pos.x, a.pos.z), 14, dt); a.rig.root.position.y = me.y;
    const last = crumbs.at(-1); if (!last || Math.hypot(a.pos.x - last[0], a.pos.z - last[1]) > 0.5) { crumbs.push([a.pos.x, a.pos.z]); if (crumbs.length > 600) crumbs.shift(); }
    return;
  }
  const m = matAt(T, a.pos.x, a.pos.z), wading = waterAt(T, a.pos.x, a.pos.z) > heightAt(T, a.pos.x, a.pos.z) + 0.1;
  const maxSp = (keys.ShiftLeft || keys.ShiftRight || touch.run ? 4.2 : 2.5) * (wading ? 0.5 : m === MAT.MUD ? 0.75 : m === MAT.FIELD || m === MAT.FIELD2 ? 0.85 : 1);
  me.vx = damp(me.vx, wx * maxSp, 10, dt); me.vz = damp(me.vz, wz * maxSp, 10, dt);
  const decks = inDeckBox(a.pos.x, a.pos.z, 1.5), y0 = decks ? levelAt(a.pos.x, a.pos.z, me.y) : 0;
  // up the lookout's stairs: the bike stays at their foot, leant there; coming back down he takes it again
  if (a.bike && decks && me.y > heightAt(T, a.pos.x, a.pos.z) + 0.15) {
    parkBike(a); me.lookBike = true;
  } else if (a.parkedBike && me.lookBike && me.y < heightAt(T, a.pos.x, a.pos.z) + 0.1 && Math.hypot(a.pos.x - a.parkedBike.position.x, a.pos.z - a.parkedBike.position.z) < 1.6) {
    takeBike(a); me.lookBike = false;
  }
  let n = decks ? deckStep(a.pos, me.vx * dt, me.vz * dt) : moveStep(T, a.pos, me.vx * dt, me.vz * dt);
  if (wetAt(n.x, n.z) && !wetAt(a.pos.x, a.pos.z)) {   // (not into the river: along its edge, or stop – "Hideg a víz!")
    n = wetAt(n.x, a.pos.z) ? (wetAt(a.pos.x, n.z) ? { x: a.pos.x, z: a.pos.z } : { x: a.pos.x, z: n.z }) : { x: n.x, z: a.pos.z };
    if ((me.wetSaid -= dt) < 0 && Math.hypot(me.vx, me.vz) > 1) { me.wetSaid = 6; say(a, pick(['Hű, de hideg a víz!', 'Ide nem megyek be…', 'A vízbe nem szabad!']), 1.6); }
  }
  a.pos.x = n.x; a.pos.z = n.z;
  collide(a.pos, 0.22, 0, null);
  if (decks && Math.abs(levelAt(a.pos.x, a.pos.z, y0) - y0) > 0.5) { a.pos.x = n.x; a.pos.z = n.z; }   // (pushed off a post onto a drop: back)
  for (const o of [...lifeBodies(), ...shoreBodies(), ...farmBodies()]) { const dx = a.pos.x - o.pos.x, dz = a.pos.z - o.pos.z, d = Math.hypot(dx, dz); if (d < 0.55 && d > 1e-4) { a.pos.x = o.pos.x + dx / d * 0.55; a.pos.z = o.pos.z + dz / d * 0.55; } }   // (the hikers, the cyclists)
  pushOffFarm(a.pos);
  if (!decks && Math.abs(heightAt(T, a.pos.x, a.pos.z) - heightAt(T, n.x, n.z)) > 0.5) { a.pos.x = n.x; a.pos.z = n.z; }   // (pushed off a collider onto a ledge: back)
  for (const o of [G.petya, G.angi]) { const dx = a.pos.x - o.pos.x, dz = a.pos.z - o.pos.z, d = Math.hypot(dx, dz); if (d < 0.5 && d > 1e-4) { a.pos.x = o.pos.x + dx / d * 0.5; a.pos.z = o.pos.z + dz / d * 0.5; } }
  const spd = Math.hypot(me.vx, me.vz), moving = spd > 0.15;
  me.spd = spd;
  if (moving) a.targetHeading = Math.atan2(me.vx, me.vz); a.heading = dampAngle(a.heading, a.targetHeading, 10, dt);
  if (fp.on) a.heading = a.targetHeading = fp.yaw;   // (first person: he faces where he looks)
  me.y = damp(me.y, decks ? levelAt(a.pos.x, a.pos.z, y0) : heightAt(T, a.pos.x, a.pos.z), 14, dt);   // (the 0.25 m steps: eased)
  lookoutTick(dt);
  a.animate(dt, moving, spd); a.sync(); pushPose(a, spd * dt); a.rig.root.position.y = me.y;   // (walking his bike: intro4.js)
  // footsteps by the ground
  if (moving) {
    const k = Math.floor(a.phase / Math.PI);
    if (k !== me.stepN) { me.stepN = k; if (wading) soundAt(a.pos.x, a.pos.z, () => sfx.wade(), 1); else if (m === MAT.MUD) soundAt(a.pos.x, a.pos.z, () => sfx.mud(), 1); else sStep(m === MAT.WOOD || (decks && me.y > heightAt(T, a.pos.x, a.pos.z) + 0.2) ? 'wood' : m === MAT.ASPHALT || m === MAT.GRAVEL ? 'stone' : 'grass', spd > 3 ? 1 : 0); }
  }
  const last = crumbs.at(-1); if (!last || Math.hypot(a.pos.x - last[0], a.pos.z - last[1]) > 0.5) { crumbs.push([a.pos.x, a.pos.z]); if (crumbs.length > 600) crumbs.shift(); }
}

// ---------------------------------------------------------------- mum and dad: on his trail (dad 2.2 m behind, mum 3.8 m)
const FOLLOW = [{ who: 'petya', gap: 2.2, bikeGap: 3.4 }, { who: 'angi', gap: 3.8, bikeGap: 6 }];
let called = 0;
function callParents() { called = 6; say(G.petike, pick(['Apa, anya, gyertek!', 'Gyertek már!', 'Ide nézzetek!']), 1.8); }
function routeFor(a, gap) {
  const p = G.petike.pos;
  let k = crumbs.length - 1; while (k > 0 && Math.hypot(crumbs[k][0] - p.x, crumbs[k][1] - p.z) < gap) k--;
  let j = -1, best = 1e9; for (let i = 0; i <= k; i++) { const d = Math.hypot(crumbs[i][0] - a.pos.x, crumbs[i][1] - a.pos.z); if (d < best - 0.3 || (d < 1.5 && i > j)) { best = Math.min(best, d); j = i; } }
  const out = []; for (let i = Math.max(0, j); i <= k; i += 2) out.push(crumbs[i]); if (out.length && out.at(-1) !== crumbs[k]) out.push(crumbs[k]);
  return out;
}
function followParents(dt) {
  const p = G.petike.pos; called = Math.max(0, called - dt);
  const kidSp = G.petike.onBike ? G.petike.rideSp || 0 : 0;
  for (const [k, F] of FOLLOW.entries()) {
    const a = G[F.who], dist = Math.hypot(p.x - a.pos.x, p.z - a.pos.z), gap = a.onBike ? F.bikeGap : F.gap;
    if (a.onBike && !G.petike.onBike && !a.path) dismountBike(a);   // (he got off: they too, once they have stopped)
    if (pumpDad(a, dt)) continue;   // (dad on the pump track, into the bush: pump4.js)
    if (ferryParent(a, dt)) continue;   // (the ferry: dad aboard, or waiting on the landing – ferry4.js)
    if (chestnutParent(a, dt)) continue;   // (dad hopping with the chestnut, mum filming: chestnut4.js)
    if (raceDad(a, dt)) continue;   // (dad's race down into the field: race4.js)
    if (!kidUp() && flatParent(a, dt)) continue;   // (the tea at the kiosk, a flat tyre: flat4.js)
    if (!kidUp() && parentPark(a, k)) {   // (his bike leant somewhere: theirs too; he sits: they sit by him – park4.js)
      const x0 = a.pos.x, z0 = a.pos.z; a.update(dt); pushPose(a, Math.hypot(a.pos.x - x0, a.pos.z - z0));
      if (a.seat) a.rig.root.position.y = a.seatBase;
      continue;
    }
    if (kidUp()) {   // he is up the lookout: they wait at the foot of its stairs, looking up at him
      const K = L.LOOKOUT, spot = [K.x + (F.who === 'petya' ? -1.4 : 1.4), K.z + LOOKOUT_FOOT + 1.2];
      if (!a.path && Math.hypot(a.pos.x - spot[0], a.pos.z - spot[1]) > 0.6) a.walkTo([spot], a.onBike ? 3 : 2.4);
      if (!a.path) a.targetHeading = Math.atan2(p.x - a.pos.x, p.z - a.pos.z);
      const x0 = a.pos.x, z0 = a.pos.z; a.update(dt); const mv = Math.hypot(a.pos.x - x0, a.pos.z - z0); if (a.onBike) poseRide(a, mv); else pushPose(a, mv);
      continue;
    }
    if (dist > 40) {   // left far behind (a jump down the dike's side…): catch up off-screen
      const c = crumbs[Math.max(0, crumbs.length - 12)]; a.place(c[0], c[1]); a.path = null;
    }
    if (dist > gap + 0.9 && !a.path) { const r = routeFor(a, gap); if (r.length) a.walkTo(r, 2.4); }
    else if (a.path && dist < gap) a.path = null;
    if (a.path) a.speed = a.onBike ? clamp(kidSp + (dist - gap) * 0.8, 2.5, 8.5) : called || dist > gap + 6 ? 4.2 : dist > gap + 2.5 ? 3.4 : 2.4;   // (falling behind: they hurry; on the bike: his pace)
    if (!a.path) a.targetHeading = Math.atan2(p.x - a.pos.x, p.z - a.pos.z);
    const x0 = a.pos.x, z0 = a.pos.z; a.update(dt); const mv = Math.hypot(a.pos.x - x0, a.pos.z - z0); if (a.onBike) poseRide(a, mv); else pushPose(a, mv);
  }
  // they keep out of each other's way
  const d = G.petya, m = G.angi, dx = m.pos.x - d.pos.x, dz = m.pos.z - d.pos.z, dd = Math.hypot(dx, dz);
  if (dd < 0.7 && dd > 1e-4) { m.pos.x = d.pos.x + dx / dd * 0.7; m.pos.z = d.pos.z + dz / dd * 0.7; }
  // now and then a line (the place he is at)
  if ((me.lineT -= dt) <= 0 && !(PD.quiet > 0) && !(FL.quiet > 0) && !FL.tea && !RC.dad && !RC.race) {   // (not over their outcry at the mud: puddle4.js)
    me.lineT = 14 + Math.random() * 10;
    const pl = me.place, who = Math.random() < 0.55 ? G.petya : G.angi;
    const LINES = {
      'A gát – kerékpárút': ['Itt fent jó sima az aszfalt.', 'Nézd, mennyire köd van a víz fölött!', 'Jobbra tarts, jöhetnek biciklisek!'],
      'Az erdei ösvény': ['Vigyázz, sáros!', 'Kerüld ki a tócsát!', 'Milyen szép sárgák a levelek…'],
      'Az ártéri erdő': ['Ne menj be nagyon az erdőbe!', 'Itt minden csupa sár…'],
      'A Duna-part': ['Ne menj közel a vízhez!', 'Hideg most a Duna, Petyus!'],
      'A horgászstég': ['Csendben, a bácsi horgászik!', 'Ne hajolj ki!'],
      'A halsütő': ['Iszunk egy forró teát?', 'Kérsz egy kis sült krumplit?', 'Nézd, hogy úszkálnak a halak a teknőben!'],
      'A komp': ['Ez a komp kézzel megy, kötélen.', 'Majd átmegyünk, ha kijön a révész.'],
      'A kilátó': ['Fentről messzire ellátni, ha felszáll a köd.'],
      'A pumpapálya': ['Ez a pumpapálya! Bicajjal kell rajta menni.'],
      'A szántóföld': ['Ne a szántáson, Petyus! Csupa sár leszel!'],
    }[pl];
    if (LINES) say(who, pick(LINES), 2.6);
  }
}

export function stepEp4(dt) {
  G.clockT += dt;
  setBaseMusic('hike'); setMusicCue(null); setSpace('park'); setOutdoor(1);
  waterTime.value += dt;
  if (BIKE.fogBanks) BIKE.fogBanks.forEach((m, i) => { m.material.opacity = (i % 2 ? 1 : 0.75) * (0.85 + 0.15 * Math.sin(G.clockT * 0.25 + i)); });   // (the fog breathes)
  if (BIKE.raft) BIKE.raft.position.y = L.RIVER.level + Math.sin(G.clockT * 1.3) * 0.03;   // (bobbing on the river)
  if (G.mode === 'intro') { introTick4(dt); updateLife4(dt, 0); updateFryer4(dt); updateFauna4(dt); updateRiver4(dt); updateShore4(dt); updateFarm4(dt); updateLeaves4(dt); G.usePressed = false; G.kickPressed = G.kickReleased = false; }
  if (G.mode === 'play') {
    movePetyus4(dt);
    G.petike.pos.y = me.y;   // (occlude.js reads it)
    followParents(dt);
    puddleTick(dt);   // Tócsafröccs (puddle4.js)
    anglersTick(dt);   // Csengőkoncert – a horgászijesztés (anglers4.js)
    flatTick(dt);   // Lapos gumi (flat4.js)
    raceTick(dt);   // Verseny a gáton (race4.js)
    shipTick4(dt, kidUp() && me.y > BIKE.lookoutY + 3.2);   // Dudálj, hajó! (ship4.js)
    cornTick(dt);   // Búú a kukoricásban (corn4.js – before the ducks: its Space wins)
    ducksTick(dt);   // Kacsakaraván (ducks4.js)
    chestnutTick(dt);   // Gesztenye a zsebben (chestnut4.js)
    pumpTick(dt, me);   // Pumpapálya-bajnok (pump4.js)
    if ((me.starT = (me.starT || 0) - dt) <= 0) { me.starT = 1; const el = $('e4Stars'); if (el) el.textContent = episodeStars(4); }
    updateLife4(dt, me.spd || 0); updateFryer4(dt); updateFauna4(dt); updateRiver4(dt); updateShore4(dt); updateFarm4(dt); updateLeaves4(dt);
    const P = G.petike.pos, pl = placeName(P.x, P.z);
    if (pl !== me.place) { me.place = pl; const el = $('e4Place'); if (el) el.textContent = pl; }
    G.usePressed = false; G.qPressed = false; G.kickPressed = G.kickReleased = false; G.invPressed = false;
  }
  // the river laps: from the bank in front of him, heard within ~18 m
  if ((me.riverT -= dt) <= 0) {
    me.riverT = 0.6 + Math.random() * 0.4;
    const P = G.petike.pos, d = P.z - L.RIVER.bankZ;
    if (d < 18) soundAt(P.x, L.RIVER.bankZ - 1, () => sfx.babble(0.6 * (1 - d / 20)), 1);
  }
  camTarget.y = damp(camTarget.y, me.y, 3, dt);
  updateViewTurn(dt);
  updateFx(dt); updateCamera(dt); updateFpsCam3(); updateOcclusion(dt); updateBubbles(dt);
  if (G.toastT > 0) { G.toastT -= dt; if (G.toastT <= 0) $('toast').classList.remove('show'); }
  if (G.bigT > 0) { G.bigT -= dt; if (G.bigT <= 0) $('big').classList.remove('show'); }
}

window.addEventListener('keydown', (e) => { if (G.episode === 4 && G.mode === 'play' && !G.paused && !e.repeat && e.code === 'KeyF') G.invPressed = true; });   // (F: leaning the bike – park4.js)
