// Petyus kalandjai – 5. rész: December – a szánkódomb (délelőtt). Indítás (a park / az előző részek helyett a havas domb), fő
// lépés (stepEp5). Egyelőre a helyszín váza: Petyus gyalog bejárja a dombot, a szánkópályákat, a fenyvest, a befagyott tavat, a
// büfét és a parkolót; apa és anya a nyomában jön (B: odasietnek), Lili a meredek pálya tetején vár a szánkójával.
// A szánkózás, a nyitány, a csibészségek és az esti adventi vásár a következő lépések: docs/terv-5-resz-december.md.
import { Actor, updateFx } from '../actors.js';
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
import { makePerson } from '../rigs.js';
import { $, clamp, damp, dampAngle, pick } from '../util.js';
import { INSTANCES, collide, colliders, partMesh } from '../world.js';
import { sStep, setMasterVol, setOutdoor, setSpace } from '../audio.js';
import { setBaseMusic, setMusicCue } from '../music.js';
import { MAT, heightAt, matAt, moveStep } from '../ep3/terrain.js';
import { dressHike } from '../ep3/outfit.js';
import { fp, initFps3, setFpsSource, toggleFps3, updateFpsCam3 } from '../ep3/fps3.js';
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

const me = { y: 0, vx: 0, vz: 0, spd: 0, stepN: 0, place: '', lineT: 8, slip: 0, fall: 0, wob: 0 };
const crumbs = [];   // Petyus's trail (the parents follow it)
const lili = { a: null, sled: null, met: false, lineT: 0 };

export async function startEp5() {
  G.episode = 5;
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
  buildHut5(); buildPrints5(); buildLili(); buildSkate5(); resetSnowballs(); buildPine5(); buildSled5(lili); buildSnowman5(); buildFires5(); buildStall5(); buildLife5(); buildFauna5(); buildSnow5();
  const S = L.START;
  G.petike.place(S.x, S.z, S.h); me.y = heightAt(HILL.T, S.x, S.z);
  for (const [a, dx, dz] of [[G.petya, -1.4, 1.2], [G.angi, 0.2, 2.2]]) { a.path = null; a.sit = a.sitTarget = 0; a.place(S.x + dx, S.z + dz, S.h); }
  crumbs.length = 0; crumbs.push([S.x, S.z]);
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
  me.place = ''; me.lineT = 8;
  if (window.__game) window.__game.ep5 = { me, HILL, L, crumbs, lili, FIRES, STALL, LIFE5, FAUNA5, SNOW, HUT, SKATE, SB, PN, PS, SM };   // (debugging, tests)
  setTimeout(() => say(G.angi, 'Húzd fel a sapkád, Petyus, hideg van!', 2.8), 1200);
  setTimeout(() => say(G.petya, 'Na, fel a dombra! Ki ér fel elsőnek?', 2.6), 4400);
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

// ---------------------------------------------------------------- Petyus on foot (as in part 4: camera-relative, the 0.25 m steps)
function movePetyus5(dt) {
  const a = G.petike, T = HILL.T;
  setPrompt('');
  if (sledTakeover(dt, me)) return;   // (on his sled: sled5.js moves him)
  const throwing = me.fall <= 0 && !PS.scene && !SM.roll && (snowballInput(dt, me) || (!SB.throw && pineInput(dt, me)));   // (Space: a snowball – snowball5.js; E at a pine: shake it – pine5.js)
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
  const m = matAt(T, a.pos.x, a.pos.z), ice = m === MAT.ICE, deep = m === MAT.SNOW;
  if (me.fall > 0) { me.fall -= dt; wx = wz = 0; }
  if (throwing) wx = wz = 0;   // (sitting on the ice after a fall: no control)
  const il = Math.hypot(wx, wz); if (il > 1) { wx /= il; wz /= il; }
  // fresh snow is slower than the trodden; on the ice (in boots, no skates) he slides: hardly gets going, hardly stops, hardly
  // turns – the old speed carries on –, his feet wander off sideways; a sharp turn or a stop at speed: down he goes
  const maxSp = (keys.ShiftLeft || keys.ShiftRight || touch.run ? 4.0 : 2.4) * (deep ? 0.85 : 1) * snowmanSlow();   // (pushing a big snowball: slow)
  const grip = ice ? (me.fall > 0 ? 0.9 : 0.45) : 10;
  if (ice && me.fall <= 0) {
    const sp0 = Math.hypot(me.vx, me.vz), turn = sp0 > 1e-3 && il > 0.1 ? (me.vx * wx + me.vz * wz) / (sp0 * Math.hypot(wx, wz)) : 1;
    if (sp0 > 1.9 && turn < -0.2 && Math.random() < dt * 2.5) { me.fall = 1.6; say(a, pick(['Hoppá!', 'Aúú, a fenekem!', 'Bumm!', 'Ez csúszik!']), 1.4); }
    me.wob += dt * 1.9; const w = 0.55 * Math.min(1, sp0 / 1.5 + 0.3);   // (the feet wander)
    me.vx += Math.sin(me.wob) * w * dt; me.vz += Math.cos(me.wob * 1.3) * w * dt;
  }
  me.vx = damp(me.vx, wx * maxSp, grip, dt); me.vz = damp(me.vz, wz * maxSp, grip, dt);
  const n = moveStep(T, a.pos, me.vx * dt, me.vz * dt);
  a.pos.x = n.x; a.pos.z = n.z;
  collide(a.pos, 0.22, 0, null);
  if (Math.abs(heightAt(T, a.pos.x, a.pos.z) - heightAt(T, n.x, n.z)) > 0.5) { a.pos.x = n.x; a.pos.z = n.z; }   // (pushed off a collider onto a step: back)
  for (const o of [...lifeBodies5(), ...stallBodies(), ...skateBodies(), ...ladyBodies()]) { const dx = a.pos.x - o.pos.x, dz = a.pos.z - o.pos.z, d = Math.hypot(dx, dz); if (d < 0.5 && d > 1e-4) { a.pos.x = o.pos.x + dx / d * 0.5; a.pos.z = o.pos.z + dz / d * 0.5; } }   // (the people about)
  for (const o of [G.petya, G.angi, lili.a]) { if (!o) continue; const dx = a.pos.x - o.pos.x, dz = a.pos.z - o.pos.z, d = Math.hypot(dx, dz); if (d < 0.5 && d > 1e-4) { a.pos.x = o.pos.x + dx / d * 0.5; a.pos.z = o.pos.z + dz / d * 0.5; } }
  const spd = Math.hypot(me.vx, me.vz), moving = spd > 0.15;
  me.spd = spd;
  if (moving && (!ice || il > 0.1)) a.targetHeading = Math.atan2(me.vx, me.vz);
  a.heading = dampAngle(a.heading, a.targetHeading, 10, dt);
  if (fp.on) a.heading = a.targetHeading = fp.yaw;
  me.y = damp(me.y, heightAt(T, a.pos.x, a.pos.z) + hutFloor(a.pos.x, a.pos.z), 14, dt);
  // the hut's door (E: open / shut)
  if (doorNear(a.pos.x, a.pos.z)) { setPrompt(HUT.door.want ? 'E – becsukod az ajtót' : 'E – kinyitod a büfé ajtaját'); if (G.usePressed) { G.usePressed = false; toggleDoor(); } }
  let snowBusy = false;
  if (doorNear(a.pos.x, a.pos.z)) {} else if (!PS.scene && (PS.st === 'tow' || (PS.st === 'left' && Math.hypot(a.pos.x - PS.sled.position.x, a.pos.z - PS.sled.position.z) > 1.5))) snowBusy = snowmanInput(dt, me);   // (E in the fresh snow: rolling a snowman; dad's things – snowman5.js)
  a.seatH = 0.02; a.sitTarget = me.fall > 0.5 ? 1 : 0;   // (a fall: sat down on the ice)
  a.animate(dt, moving && !(ice && il < 0.1) && a.sit < 0.05, spd);
  if (ice && a.sit < 0.05 && me.fall <= 0) { const w = Math.sin(G.clockT * 7) * 0.5; a.rig.sh[0].rotation.z = -0.7 + w * 0.3; a.rig.sh[1].rotation.z = 0.7 + w * 0.3; }   // (arms out for balance)
  if (SB.throw) throwPose(a.rig, SB.throw.t);
  if (PN.shake) shakePose(a.rig, PN.shake.t);
  a.sync(); a.rig.root.position.y = me.y;
  if (ice && spd > 2.2 && (me.slip -= dt) <= 0) { me.slip = 8; say(a, pick(['Hűű, de csúszik!', 'Wiii!', 'Vigyááázz!']), 1.4); }
  // footsteps: the snow crunches (the trodden softer)
  if (moving && !ice) {
    const k = Math.floor(a.phase / Math.PI);
    if (k !== me.stepN) { me.stepN = k; sStep('grass', spd > 3 ? 1 : 0); }
  }
  sledPrompts(dt, snowBusy && !!(SM.roll || (SM.clo && SM.clo.st === 'carry')));   // (his sled in tow; E: sit on it · race Lili · dad on the sled)
  const last = crumbs.at(-1); if (!last || Math.hypot(a.pos.x - last[0], a.pos.z - last[1]) > 0.5) { crumbs.push([a.pos.x, a.pos.z]); if (crumbs.length > 600) crumbs.shift(); }
}

// ---------------------------------------------------------------- mum and dad: on his trail (dad 2.2 m behind, mum 3.8 m)
// they let him roam: they watch from a few metres off, and set off after him only when he is well away (slack) –
// so he can get far enough (and behind dad) for a snowball; B (called) brings them right up to him
const FOLLOW = [{ who: 'petya', gap: 7, near: 1.3 }, { who: 'angi', gap: 8.5, near: 2.0 }], SLACK = 3;
let called = 0;
function callParents() { called = 6; say(G.petike, pick(['Apa, anya, gyertek!', 'Gyertek már!', 'Ide nézzetek!']), 1.8); }
function routeFor(a, gap) {
  const p = G.petike.pos;
  let k = crumbs.length - 1; while (k > 0 && Math.hypot(crumbs[k][0] - p.x, crumbs[k][1] - p.z) < gap) k--;
  let j = -1, best = 1e9; for (let i = 0; i <= k; i++) { const d = Math.hypot(crumbs[i][0] - a.pos.x, crumbs[i][1] - a.pos.z); if (d < best - 0.3 || (d < 1.5 && i > j)) { best = Math.min(best, d); j = i; } }
  const out = []; for (let i = Math.max(0, j); i <= k; i += 2) out.push(crumbs[i]); if (out.length && out.at(-1) !== crumbs[k]) out.push(crumbs[k]);
  return out;
}
// standing about, now and then they look away – at the children sledding, at the hill, the trees – for a few seconds
// (that's when a snowball can catch dad unawares: snowball5.js `dadSees`)
function lookAround(F, a, dt) {
  if (called) { F.look = 0; return false; }
  if (F.look > 0) { F.look -= dt; a.targetHeading = F.lookH; if (F.look <= 0) F.lookCd = 4 + Math.random() * 6; return true; }
  if ((F.lookCd = (F.lookCd ?? 3) - dt) > 0) return false;
  const p = G.petike.pos, toP = Math.atan2(p.x - a.pos.x, p.z - a.pos.z);
  let h = toP + Math.PI + (Math.random() - 0.5) * 2.2, best = 1e9;   // (by default: away from him)
  for (const k of LIFE5.kids) {   // or at a sledding child, if one is in sight away from Petyus
    if (k.st !== 'slide') continue;
    const d = Math.hypot(k.a.pos.x - a.pos.x, k.a.pos.z - a.pos.z), kh = Math.atan2(k.a.pos.x - a.pos.x, k.a.pos.z - a.pos.z);
    if (d < 30 && d < best && Math.cos(kh - toP) < 0.3) { best = d; h = kh; }
  }
  F.look = 4 + Math.random() * 5; F.lookH = h;
  if (F.who === 'petya' && Math.random() < 0.35) say(a, pick(['Nézd, az a gyerek milyen gyorsan megy!', 'Szép ez a havas táj…', 'Hm, a büfénél van forralt bor…']), 2.2);
  return true;
}
function followParents(dt) {
  const p = G.petike.pos; called = Math.max(0, called - dt);
  for (const F of FOLLOW) {
    if (F.who === 'petya' && (dadBusy() || dadSledBusy() || snowDadBusy())) continue;   // (a snowball hit him: snowball5.js has him)
    if (F.who === 'petya' && pineDadBusy()) { G.petya.update(dt); continue; }   // (snow down his collar: hopping – pine5.js)
    const a = G[F.who], dist = Math.hypot(p.x - a.pos.x, p.z - a.pos.z), gap = called ? F.near : F.gap;   // (called: they come right up to him)
    if (dist > 40) { const c = crumbs[Math.max(0, crumbs.length - 12)]; a.place(c[0], c[1]); a.path = null; }   // (left far behind: catch up off-screen)
    if (dist > gap + (called ? 0.9 : SLACK) && !a.path) { const r = routeFor(a, gap); if (r.length) a.walkTo(r, 2.4); }
    else if (a.path && dist < gap) a.path = null;
    if (a.path) a.speed = called || dist > gap + 6 ? 4.2 : dist > gap + 2.5 ? 3.4 : 2.4;   // (falling behind: they hurry)
    if (!a.path && !lookAround(F, a, dt)) a.targetHeading = Math.atan2(p.x - a.pos.x, p.z - a.pos.z);
    a.update(dt);
  }
  const d = G.petya, m = G.angi, dx = m.pos.x - d.pos.x, dz = m.pos.z - d.pos.z, dd = Math.hypot(dx, dz);
  if (dd < 0.7 && dd > 1e-4) { m.pos.x = d.pos.x + dx / dd * 0.7; m.pos.z = d.pos.z + dz / dd * 0.7; }
  // now and then a line (the place he is at)
  if ((me.lineT -= dt) <= 0) {
    me.lineT = 14 + Math.random() * 10;
    const who = Math.random() < 0.55 ? G.petya : G.angi;
    const LINES = {
      'A domb teteje': ['Innen aztán messzire látni!', 'Fújj egyet, kifulladtál!', 'Majd lefelé szánkóval jövünk.'],
      'A meredek szánkópálya': ['Ez a meredek pálya, Petyus! Óvatosan!', 'Ne a pálya közepén menj, jöhet szánkó!'],
      'A szelíd szánkópálya': ['Ez a kicsiknek való pálya.', 'Ne a pálya közepén menj, jöhet szánkó!'],
      'A fenyves': ['Milyen szépek a havas fenyők!', 'Ne menj be nagyon az erdőbe!'],
      'A befagyott tó': ['Csak a szélén, Petyus! Vékony lehet a jég!', 'Vigyázz, csúszik!'],
      'A büfé': ['Iszunk egy forró teát?', 'Kürtőskalácsot kérsz?', 'Egy forralt bor most jólesne…'],
      'A parkoló': ['Na, merre menjünk?'],
      'A domboldal': ['Hú, de meredek!', 'Lassan, Petyus, ne fuss annyira!'],
    }[me.place];
    if (LINES) say(who, pick(LINES), 2.6);
  }
}

window.addEventListener('keydown', (e) => { if (G.episode === 5 && G.mode === 'play' && !G.paused && !e.repeat && e.code === 'KeyF') G.invPressed = true; });   // (F: putting the sled down – sled5.js)
export function stepEp5(dt) {
  G.clockT += dt;
  setBaseMusic('hike'); setMusicCue(null); setSpace('park'); setOutdoor(1);
  if (G.mode === 'play') {
    movePetyus5(dt);
    G.petike.pos.y = me.y;   // (occlude.js reads it)
    followParents(dt);
    liliTick(dt);
    updateLife5(dt); updateStall5(dt); updateFires5(dt); updateFauna5(dt); updateSnow5(dt); updateHut5(dt); updatePrints5(dt); updateSkate5(dt); updateSnowballs(dt); updatePine5(dt); updateSled5(dt); updateSnowman5(dt);
    if ((me.starT = (me.starT || 0) - dt) <= 0) { me.starT = 1; const el = $('e5Stars'); if (el) el.textContent = episodeStars(5); }
    const P = G.petike.pos, pl = placeName(P.x, P.z);
    if (pl !== me.place) { me.place = pl; const el = $('e5Place'); if (el) el.textContent = pl; }
    G.usePressed = false; G.qPressed = false; G.kickPressed = G.kickReleased = false; G.invPressed = false;
  }
  camTarget.y = damp(camTarget.y, me.y, 3, dt);
  updateViewTurn(dt);
  updateFx(dt); updateCamera(dt); updateFpsCam3(); updateOcclusion(dt); updateBubbles(dt);
  if (G.toastT > 0) { G.toastT -= dt; if (G.toastT <= 0) $('toast').classList.remove('show'); }
  if (G.bigT > 0) { G.bigT -= dt; if (G.bigT <= 0) $('big').classList.remove('show'); }
}
