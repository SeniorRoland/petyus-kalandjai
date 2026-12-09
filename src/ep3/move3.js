// Petyus kalandjai – 3. rész: mozgás a túrapályán.
// Petyus jár a domborzaton (legfeljebb 0,5 m-es lépcső – terrain.js moveStep), fut (Shift), a vízben gázol (lassabban, csobbanva),
// a lépőkövek tetején szárazon áll; Szóköz – ugrás (1 m előre, ívben); E – mászás a via ferratán (fel: W / ↑, le: S / ↓ –
// a pálya mentén, kantárral a sodronykötélen, a tetején kilép a fennsíkra), leülés a rönkpadra, a büfé. A kilátóra egyszerűen
// felsétál: a lépcsők, a pihenő és a kilátószint járható deszka (HIKE.decks – a world3.js adja), a korlát és az oszlopok megfogják. Petya Petyus nyomában
// jár (a lépései nyomán – amit Petyus bejárt, azon ő is átjut), a via ferrata alján megáll és vár.
import { G } from '../state.js';
import { isTouch, keys, touch } from '../input.js';
import { CAM_FWD, CAM_RIGHT } from '../player.js';
import { collide, colliders } from '../world.js';
import { camTarget } from '../scene.js';
import { say } from '../ui.js';
import { setPrompt } from '../activities/drinking.js';
import { sStep, soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { V3, clamp, damp, dampAngle, lerp, pick } from '../util.js';
import * as THREE from 'three';
import { scene } from '../scene.js';
import * as L from './layout.js';
import { MAT, canStep, heightAt, jumpTarget, matAt, moveStep, waterAt } from './terrain.js';
import { HIKE, ferrataCable, keepOut, streamDist } from './world3.js';
import { setWet } from './outfit.js';
import { fp } from './fps3.js';
import { OUT, outhouseAction } from './outhouse3.js';
import { pee, peeTick } from '../ep2/pee.js';
import { FAUNA, frogNear } from './fauna3.js';
import { catchFrog, dropFrogHere } from './frogwc.js';
import { dadSceneAction, dadSceneOn, dadSceneTick, dadStepped, resetDadScenes } from './dadscenes.js';
import { spawnFx } from '../actors.js';
import { gagDadTick } from './gags3.js';
import { dadFartTick } from '../dadfart.js';
import { damAction } from './dam3.js';
import { kioskKick } from './kiosk3.js';
import { signAction } from './signs3.js';
import { booStep, leafAction, leafDadTick } from './leaves3.js';
import { echoAction, echoKidTick, resetEcho3 } from './echo3.js';
import { ferrataAction, ferrataDadTick, ferrataKidTick, ferrataOn, resetFerrata3 } from './ferrata3.js';
import { phoneAction, phoneDadTick, phoneKidTick, phoneOn, resetPhone3 } from './phone3.js';
import { scopeAction, scopeKidTick } from './telescope3.js';

export const me = { carry: null, y: 0, vx: 0, vz: 0, jump: null, rail: null, sit: null, stepN: 0, wet: 0, lineT: 4, place: '', hide: null };   // (hide: in a leaf pile – leaves3.js)
const STONE_R = 0.36;
// where his feet are: a stepping stone's top, else the ground (in water: the bed – he wades)
export function floorAt(x, z) { const T = HIKE.T; for (const s of HIKE.stones) if (Math.hypot(x - s.x, z - s.z) < STONE_R) return s.top; return heightAt(T, x, z); }
// the lookout's timber (HIKE.decks: { x0, x1, z0, z1, h(x, z) }): where it is under (x, z), the one nearest the height y
function deckAt(x, z, y) { let best = null; for (const d of HIKE.decks) if (x >= d.x0 && x <= d.x1 && z >= d.z0 && z <= d.z1) { const h = d.h(x, z); if (best === null || Math.abs(h - y) < Math.abs(best - y)) best = h; } return best; }
// where Petyus's feet are at (x, z), coming from the height y: the deck there, else the ground
export function levelAt(x, z, y) { const d = deckAt(x, z, y); return d === null ? floorAt(x, z) : d; }
const nearDecks = (x, z) => { const B = HIKE.deckBox; return B && x > B[0] - 1.5 && x < B[1] + 1.5 && z > B[2] - 1.5 && z < B[3] + 1.5; };
// a step by the lookout: like terrain.js moveStep, but the decks count – up and down the stairs, along the platform; the
// railing (the platform's edge: a 3.5 m drop) and the timber over his head (under the stairs, the platform) stop him
function deckStep(pos, dx, dz) {
  const x = pos.x, z = pos.z, y = levelAt(x, z, me.y), ok = (px, pz) => Math.abs(levelAt(px, pz, y) - y) <= 0.5 + 1e-6;
  if (ok(x + dx, z + dz)) return { x: x + dx, z: z + dz };
  if (Math.abs(dx) > 1e-9 && ok(x + dx, z)) return { x: x + dx, z };
  if (Math.abs(dz) > 1e-9 && ok(x, z + dz)) return { x, z: z + dz };
  return { x, z };
}
const moveKey = () => keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight || touch.active;

// ---------------------------------------------------------------- the rail: the via ferrata
// a path of [x, y, z] points; s: the distance along it; dir +1 up / −1 down by the keys
export function railLen(P) { let l = 0; for (let i = 1; i < P.length; i++) l += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]); return l; }
export function railAt(P, s) {
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (s <= d || i === P.length - 1) { const t = d ? clamp(s / d, 0, 1) : 1; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, b[1] - a[1] > 0.3 * d && Math.hypot(b[0] - a[0], b[2] - a[2]) < 0.6 * d]; }
    s -= d;
  }
  const p = P.at(-1); return [p[0], p[1], p[2], false];
}
function startRail(kind, P, fromTop) { me.rail = { kind, P, len: railLen(P), s: fromTop ? railLen(P) : 0, ph: 0 }; me.jump = null; sfx.climbStep(); }   // (the click: clipped to the cable)

// ---------------------------------------------------------------- what E / Space do here (the prompt)
export function action3() {
  const p = G.petike.pos, F = L.FERRATA.pts;
  if (me.rail) return { txt: 'W / ↑ – fel · S / ↓ – le' };
  if (me.hide) return leafAction(p);   // (in the leaf pile: out, or out with a roar)
  const dsa = phoneOn() ? null : dadSceneAction(p); if (dsa) return dsa;   // (dad on the phone: no squirrel, no mud now)
  const fa = ferrataAction();   // dad up the via ferrata (ferrata3.js): Space at the top – the taunt, the cheering   // dad's pranks (dadscenes.js): a shout at the right moment, crumbs into his backpack
  const oh = outhouseAction(p, me); if (oh) return oh;   // the outhouse (outhouse3.js): its door, sitting, peeing
  const dm = damAction(p); if (dm) return dm;   // the stream's rocks, the dam (dam3.js)
  if (me.sit) return { txt: 'E – felállás · mozgás – felállás', use: standUp };
  if (Math.hypot(p.x - F[0][0], p.z - F[0][2]) < 1.1 && Math.abs(me.y - F[0][1]) < 0.6) return { txt: 'E – mászás (via ferrata)', use: () => { startRail('ferrata', F, false); say(G.petike, pick(['Felmászok!', 'Fogom a kapaszkodót!', 'Ez nagyon magas…']), 1.6); } };
  const top = F.at(-1); if (Math.hypot(p.x - top[0], p.z - top[2]) < 1.1 && Math.abs(me.y - top[1]) < 0.6) return { txt: 'E – le a via ferratán' + (fa ? ' · ' + fa.txt : ''), use: () => { if (!ferrataOn()) startRail('ferrata', F, true); }, ...(fa ? { kick: fa.kick, kickLabel: fa.kickLabel } : {}) };
  if (fa) return fa;
  const lookTop = HIKE.lookoutY != null && me.y > HIKE.lookoutY + 3.2 && deckAt(p.x, p.z, me.y) !== null;
  const sc = scopeAction(lookTop, p), ec0 = sc && echoAction(lookTop); if (sc) return ec0 ? { ...sc, txt: sc.txt + ' · ' + ec0.txt, kick: ec0.kick, kickLabel: ec0.kickLabel } : sc;   // the telescope (telescope3.js) – the shout still works beside it
  const pa = phoneAction(lookTop); if (pa) return pa;   // dad on the phone: a wave from the lookout (phone3.js)
  const ec = echoAction(lookTop); if (ec) return ec;   // the lookout's top: a shout into the gorge (echo3.js)
  for (const b of HIKE.benches) if (!b.taken && Math.hypot(p.x - b.x, p.z - b.z) < 0.9) return { txt: 'E – leülés a rönkpadra', use: () => sitDown(b) };
  const lv = leafAction(p); if (lv) return lv;
  const sg = signAction(p); if (sg) return sg;   // the trail sign's arrow (signs3.js)   // a leaf pile: hide in it (leaves3.js)
  const K = HIKE.kiosk; if (K && Math.abs(p.x - K.x) < 2.1 && Math.abs(p.z - K.z) < 1.0) { const kk = kioskKick(); return { txt: 'E – a büféhez' + (kk ? kk.extra : ''), use: kiosk, ...(kk ? { kick: kk.kick, kickLabel: kk.kickLabel } : {}) }; }   // (Space: a pogácsa stolen – kiosk3.js)
  if (!me.carry) { const f = frogNear(p.x, p.z); if (f) return { txt: 'E – béka elkapása', use: () => catchFrog(f) }; }   // (creep up slowly: running scares it)
  if (me.carry) return { txt: me.carry.kind === 'pogacsa' ? 'F – pogácsa megevése' : 'F – a béka elengedése', drop: dropFrogHere };
  if (streamDist(p.x, p.z) < 3.2) return { txt: 'Szóköz – ugrás (kőről kőre) · a vízben gázolhatsz is' };
  return null;
}
export function sitDown(b) { me.sit = b; b.taken = true; const a = G.petike; a.place(b.x, b.z, b.h); a.seatH = b.seatH; a.seatBase = b.base; a.sitTarget = 1; me.y = b.base; sfx.sitDown(true); }
export function standUp() { const a = G.petike; if (me.sit) { me.sit.taken = false; if (me.sit.onStand) me.sit.onStand(); } me.sit = null; a.sitTarget = 0; sfx.sitDown(false); }
function kiosk() {
  const v = HIKE.vendor;
  if (!me.carry) {   // a pogácsa (in his hand: F – eat it, or behind dad: crumbs into his backpack)
    me.carry = { kind: 'pogacsa' }; sfx.pickup();
    say(G.petike, pick(['Kérek egy pogácsát!', 'Csókolom! Egy pogácsát szeretnék.']), 1.8);
    setTimeout(() => say(v, pick(['Tessék, egy friss pogácsa!', 'Ma reggel sült, kincsem!', 'Apukád majd fizet. Tessék!']), 2.4), 1200);
    return;
  }
  say(G.petike, pick(['Csókolom! Van forró tea?', 'Kérek egy pogácsát!', 'Mennyibe kerül a kakaó?']), 1.8);
  setTimeout(() => say(v, pick(['Szia! Forró tea, pogácsa, zsíros kenyér – mit kérsz?', 'Van forró csoki is, kincsem!', 'A pogácsa ma reggel sült!']), 2.6), 1300);
}

// a jump's way: blocked by anything taller than he can jump over (the colliders: walls, trees, the kiosk, the car…)
function jumpBlocked(x0, z0, x1, z1) {
  for (let k = 1; k <= 6; k++) {
    const u = k / 6, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u, r = 0.18;
    for (const c of colliders) {
      if (c.h < 0.7) continue;
      if (c.box ? (x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) : Math.hypot(x - c.x, z - c.z) < c.r + r) return true;
    }
  }
  return false;
}
// ---------------------------------------------------------------- Petyus
export function movePetyus3(dt) {
  const a = G.petike;
  if (pee.on) { setPrompt(isTouch ? 'Célozz a botkormánnyal!' : 'A / D – célzás · Szóköz – kész'); peeTick(dt); me.y = a.rig.root.position.y; return; }   // (at the outhouse: pee.js)
  if (echoKidTick(dt)) { setPrompt(''); G.kickPressed = false; G.usePressed = false; return; }   // (shouting: hands round his mouth)
  if (ferrataKidTick(dt)) { setPrompt(''); G.kickPressed = false; G.usePressed = false; return; }   // (cheering dad on: the beats – ferrata3.js)
  if (scopeKidTick(dt)) { setPrompt(isTouch ? 'HASZNÁL – vissza · húzás: a távcső fordítása' : 'E – vissza · A / D, W / S – a távcső fordítása'); return; }   // (looking through the lookout's telescope)
  if (phoneKidTick(dt)) { setPrompt(''); G.kickPressed = false; G.usePressed = false; return; }   // (waving to dad from the lookout – phone3.js)
  const act = action3();
  // telefon: there is no F – the HASZNÁL button lets go of what he carries (the frog, the pogácsa) where F would
  const touchDrop = isTouch && act && act.drop && me.carry;
  setPrompt(touchDrop ? ((act.txt.match(/F – [^·]+/) || ['F – elengedés'])[0]).replace('F –', 'HASZNÁL –').trim() : act ? act.txt : '');
  if (touchDrop && G.usePressed) { act.drop(); G.usePressed = false; }
  if (G.usePressed && act && act.use) act.use();
  if (G.invPressed && act && act.drop) { act.drop(); G.invPressed = false; }   // F: let go of what he carries (the frog)
  if (G.kickPressed && act && act.kick) { act.kick(); G.kickPressed = false; return; }   // (Space has a job here: not a jump)
  if (me.rail) { railStep(dt); return; }
  if (me.hide) { if (moveKey()) act.use(); else { a.sync(); return; } }   // (in the leaves: still – a move key brings him out)
  if (booStep(dt)) return;   // (the roar: arms up for a moment)
  if (me.sit) { if (moveKey() && a.sit > 0.95) standUp(); else { a.animate(dt, false, 0); a.sync(); return; } }
  // Space: a jump – 1 m ahead in an arc (onto the next stone, over a puddle, up a small ledge)
  if (G.kickPressed && !me.jump) {
    let t = jumpTarget(HIKE.T, a.pos.x, a.pos.z, a.heading);
    if (t && jumpBlocked(a.pos.x, a.pos.z, t.x, t.z)) t = null;
    if (t && (deckAt(a.pos.x, a.pos.z, me.y) !== null || deckAt(t.x, t.z, me.y) !== null || deckAt((a.pos.x + t.x) / 2, (a.pos.z + t.z) / 2, me.y) !== null)) t = null;   // (on the lookout: no jumping over the railing)   // (not over / into a wall, a tree, the kiosk: only over low things)
    if (t) for (const st of HIKE.stones) if (Math.hypot(st.x - t.x, st.z - t.z) < 0.6 && Math.hypot(st.x - a.pos.x, st.z - a.pos.z) > 0.3) { t.x = st.x; t.z = st.z; break; }   // (aimed near a stone: onto it)
    if (t) { me.jump = { x0: a.pos.x, z0: a.pos.z, y0: me.y, x1: t.x, z1: t.z, y1: floorAt(t.x, t.z), t: 0 }; sfx.jump(); }
    else { me.jump = { x0: a.pos.x, z0: a.pos.z, y0: me.y, x1: a.pos.x, z1: a.pos.z, y1: me.y, t: 0, small: true }; sfx.jump(); }   // (blocked: a hop on the spot)
  }
  if (me.jump) {
    const j = me.jump; j.t = Math.min(1, j.t + dt / (j.small ? 0.3 : 0.45)); const u = j.t;
    a.pos.x = lerp(j.x0, j.x1, u); a.pos.z = lerp(j.z0, j.z1, u); me.y = lerp(j.y0, j.y1, u) + Math.sin(u * Math.PI) * (j.small ? 0.25 : 0.6);
    a.animate(dt, false, 0); const r = a.rig; for (let i = 0; i < 2; i++) { r.sh[i].rotation.x = -1.6; r.knee[i].rotation.x = 0.9; r.hip[i].rotation.x = -0.5; }
    a.sync(); a.rig.root.position.y = me.y;
    if (u >= 1) { me.jump = null; landSound(a.pos.x, a.pos.z); }
    return;
  }
  // walking
  let ix = 0, iy = 0, wx, wz;
  if (fp.on) {   // first person (fps3.js): forward / sideways where he looks, ← → turn
    if (keys.KeyA) ix -= 1; if (keys.KeyD) ix += 1;
    if (keys.KeyW || keys.ArrowUp) iy += 1; if (keys.KeyS || keys.ArrowDown) iy -= 1;
    if (keys.ArrowLeft) fp.yaw += 2.2 * dt; if (keys.ArrowRight) fp.yaw -= 2.2 * dt;
    if (touch.active) { ix = touch.x; iy = touch.y; }
    const fx = Math.sin(fp.yaw), fz = Math.cos(fp.yaw); wx = fx * iy - fz * ix; wz = fz * iy + fx * ix;
  } else {
    if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
    if (keys.KeyW || keys.ArrowUp) iy += 1; if (keys.KeyS || keys.ArrowDown) iy -= 1;
    if (touch.active) { ix = touch.x; iy = touch.y; }
    wx = CAM_RIGHT.x * ix + CAM_FWD.x * iy; wz = CAM_RIGHT.z * ix + CAM_FWD.z * iy;
  }
  const il = Math.hypot(wx, wz); if (il > 1) { wx /= il; wz /= il; }
  const wading = waterAt(HIKE.T, a.pos.x, a.pos.z) > floorAt(a.pos.x, a.pos.z);
  const muddy = matAt(HIKE.T, a.pos.x, a.pos.z) === MAT.MUD;
  const maxSp = (keys.ShiftLeft || keys.ShiftRight || touch.run ? 4.2 : 2.5) * (wading ? 0.55 : muddy ? 0.8 : 1);
  // wet boots: in the water they soak, then dry slowly (about 2½ minutes)
  if (wading) me.wet = 1; else if (me.wet > 0) me.wet = Math.max(0, me.wet - dt / 150);
  setWet(a.rig, me.wet);
  me.vx = damp(me.vx, wx * maxSp, 10, dt); me.vz = damp(me.vz, wz * maxSp, 10, dt);
  const decks = nearDecks(a.pos.x, a.pos.z), y0 = decks ? levelAt(a.pos.x, a.pos.z, me.y) : 0;
  const n = decks ? deckStep(a.pos, me.vx * dt, me.vz * dt) : moveStep(HIKE.T, a.pos, me.vx * dt, me.vz * dt); a.pos.x = n.x; a.pos.z = n.z;
  collide(a.pos, 0.22, 0, null);
  if (decks ? Math.abs(levelAt(a.pos.x, a.pos.z, y0) - y0) > 0.5 : Math.abs(heightAt(HIKE.T, a.pos.x, a.pos.z) - heightAt(HIKE.T, n.x, n.z)) > 0.5) { a.pos.x = n.x; a.pos.z = n.z; }   // (pushed off a collider onto a ledge: back)
  for (const o of [G.petya, HIKE.vendor, ...(HIKE.people || [])]) { if (!o) continue; const dx = a.pos.x - o.pos.x, dz = a.pos.z - o.pos.z, d = Math.hypot(dx, dz); if (d < 0.5 && d > 1e-4) { a.pos.x = o.pos.x + dx / d * 0.5; a.pos.z = o.pos.z + dz / d * 0.5; } }
  const spd = Math.hypot(me.vx, me.vz), moving = spd > 0.15;
  if (fp.on) a.heading = a.targetHeading = fp.yaw;   // (first person: he faces where he looks – the jump goes that way too)
  else { if (moving) a.targetHeading = Math.atan2(me.vx, me.vz); a.heading = dampAngle(a.heading, a.targetHeading, 10, dt); }
  me.y = damp(me.y, decks ? levelAt(a.pos.x, a.pos.z, y0) : floorAt(a.pos.x, a.pos.z), 14, dt);   // (the 0.25 m steps: eased)
  lookoutTick(dt, decks);
  a.animate(dt, moving, spd); a.sync(); a.rig.root.position.y = me.y;
  // footsteps by the ground (in the water: a splash)
  const sn = Math.floor(a.phase / Math.PI);
  if (moving && sn !== me.stepN) {
    me.stepN = sn;
    if (wading) soundAt(a.pos.x, a.pos.z, () => sfx.wade(), 1);
    else if (muddy) soundAt(a.pos.x, a.pos.z, () => sfx.mud(), 1);
    else if (me.wet > 0.25) { soundAt(a.pos.x, a.pos.z, () => sfx.squelch(), me.wet); if (Math.random() < me.wet * 0.6) spawnFx(new V3(a.pos.x, me.y + 0.05, a.pos.z), new V3(0, 0.3, 0), 0x9cc8e8, 0.03, 0.5, 6); }   // (cupp – and a drip)
    else if (decks && me.y > levelAt(a.pos.x, a.pos.z, me.y) - 0.3 && deckAt(a.pos.x, a.pos.z, me.y) !== null) sStep('wood', spd > 3 ? 1 : 0);
    else { const m = matAt(HIKE.T, a.pos.x, a.pos.z); sStep(m === MAT.ROCK ? 'stone' : m === MAT.PATH ? 'wood' : m === MAT.GRAVEL ? 'stone' : 'grass', spd > 3 ? 1 : 0); }
  }
}
function landSound(x, z) { if (waterAt(HIKE.T, x, z) > floorAt(x, z)) soundAt(x, z, () => sfx.splash(0.5), 1); else soundAt(x, z, () => sfx.tap(), 1); }
// climbing the via ferrata: along the rail, keys up and down; at the ends he steps off. He is clipped to the cable (two
// lanyards from his harness: one a little ahead, one a little behind on the cable)
// a pair of lanyards (red and yellow lines) from a climber's harness (hip: its height above the feet) to the cable
export function makeLanyards(hip = 0.72) {
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array([0.9, 0.2, 0.15, 0.9, 0.2, 0.15, 0.95, 0.75, 0.1, 0.95, 0.75, 0.1]), 3));
  const ln = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true })); ln.frustumCulled = false; ln.visible = false; scene.add(ln);
  return {
    line: ln,
    show(on, x, y, z, vert) {
      ln.visible = on; if (!on) return;
      const W = L.FERRATA_WALL, C = ferrataCable, ledgeY = L.FERRATA.ledge ? L.FERRATA.ledge.y : 0;
      const sx = vert ? (y < ledgeY ? C.side : -C.side) : 0, cx = x + W.nx * C.off + W.ux * sx, cy = y + C.up, cz = z + W.nz * C.off + W.uz * sx;
      const hx = x + W.nx * -0.12, hy = y + hip, hz = z + W.nz * -0.12, p = geo.attributes.position;
      const ax = vert ? 0 : W.ux * 0.28, ay = vert ? 0.28 : 0, az = vert ? 0 : W.uz * 0.28;
      p.setXYZ(0, hx, hy, hz); p.setXYZ(1, cx + ax, cy + ay, cz + az); p.setXYZ(2, hx, hy, hz); p.setXYZ(3, cx - ax, cy - ay * 0.5, cz - az); p.needsUpdate = true;
    },
  };
}
let lanyards = null;
const showLanyards = (on, x, y, z, vert) => { if (!lanyards) lanyards = makeLanyards(0.72); lanyards.show(on, x, y, z, vert); };
// the climbing pose: hands over hands, a foot up, a foot up (on the ledge: side steps, a hand on the cable)
export function climbPose(r, ph0, ledge, vert) {
  for (let i = 0; i < 2; i++) {
    const ph = Math.sin(ph0 + i * Math.PI);
    if (ledge) { r.sh[i].rotation.x = i ? -2.3 : -0.3; r.sh[i].rotation.z = (i ? -1 : 1) * 0.2; r.hip[i].rotation.x = ph * 0.2; r.knee[i].rotation.x = 0.1 + Math.max(0, ph) * 0.3; }
    else { r.sh[i].rotation.x = vert ? -2.6 + ph * 0.35 : -1.6 + ph * 0.3; r.sh[i].rotation.z = (i ? -1 : 1) * 0.25; r.hip[i].rotation.x = -0.5 - ph * 0.35; r.knee[i].rotation.x = 0.7 + ph * 0.3; }
  }
}
function railStep(dt) {
  const a = G.petike, R = me.rail;
  let dir = 0;
  if (keys.KeyW || keys.ArrowUp || (touch.active && touch.y > 0.3)) dir = 1; else if (keys.KeyS || keys.ArrowDown || (touch.active && touch.y < -0.3)) dir = -1;
  R.s = clamp(R.s + dir * 0.8 * dt, 0, R.len);
  const [x, y, z, vert] = railAt(R.P, R.s);
  a.pos.x = x; a.pos.z = z; me.y = y;
  a.heading = a.targetHeading = L.FERRATA.wallHeading;
  if (dir) R.ph += dt * 5;
  a.animate(dt, false, 0);
  const ledge = L.FERRATA.ledge && Math.abs(y - L.FERRATA.ledge.y) < 0.02;
  climbPose(a.rig, R.ph, ledge, vert);
  if (dir && Math.floor(R.ph / Math.PI) !== Math.floor((R.ph - dt * 5) / Math.PI)) soundAt(x, z, () => sfx.climbStep(), 0.9);
  if (ledge && !R.restSaid) { R.restSaid = true; say(G.petike, pick(['Itt egy kicsit megpihenek…', 'Hűha, innen látni a patakot!', 'Apa, integetek! …Nem, mégse engedem el!']), 2.2); }
  showLanyards(true, x, y, z, vert);
  a.sync(); a.rig.root.position.y = y;
  // the ends: off the rail (unclipped)
  if ((R.s <= 0 && dir < 0) || (R.s >= R.len && dir > 0)) {
    me.rail = null; showLanyards(false); sfx.climbStep();
    if (R.s >= R.len) say(G.petike, pick(['Fent vagyok!', 'Hűha, de magasan!', 'Apa, nézd, felértem!']), 1.8);
  }
}
// the lookout: its roof fades while Petyus is up on it (it would hide him from the camera); once, a word from the top
const look = { said: false };
function lookoutTick(dt, near) {
  const roof = HIKE.lookoutRoof; if (!roof) return;
  const up = near && me.y > (HIKE.lookoutY ?? 0) + 1.2 && deckAt(G.petike.pos.x, G.petike.pos.z, me.y) !== null;
  const m = roof.material, op = damp(m.opacity, up && !fp.on ? 0.18 : 1, 6, dt);
  if (Math.abs(op - m.opacity) > 1e-3) { m.opacity = op; m.depthWrite = op > 0.98; }
  if (up && me.y > HIKE.lookoutY + 3.2 && !look.said) { look.said = true; say(G.petike, pick(['Innen mindent látni!', 'Ott a patak! És a büfé!', 'APAAA! Látlak!']), 2.2); }
  if (!near) look.said = false;
}

// ---------------------------------------------------------------- Petya: in Petyus's footsteps
const crumbs = [];
// dad's way to Petyus: straight, if the ground lets him (no wall, no water, no ledge on the way); else along Petyus's own
// trail – from the latest crumb near dad (not an old one: then he would walk Petyus's earlier loops again) to the one 2.5 m
// behind Petyus
function straightOk(ax, az, bx, bz) {
  const T = HIKE.T, n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25);
  // (only the colliders near the segment: the furniture too – a bench, a table is in his way as much as a tree)
  const x0 = Math.min(ax, bx) - 1.5, x1 = Math.max(ax, bx) + 1.5, z0 = Math.min(az, bz) - 1.5, z1 = Math.max(az, bz) + 1.5;
  const near = colliders.filter((c) => c.h >= 0.25 && !c.soft && (c.box ? c.x1 > x0 && c.x0 < x1 && c.z1 > z0 && c.z0 < z1 : c.x + c.r > x0 && c.x - c.r < x1 && c.z + c.r > z0 && c.z - c.r < z1));
  let px = ax, pz = az;
  for (let i = 1; i <= n; i++) {
    const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
    if (!canStep(T, px, pz, x, z) || waterAt(T, x, z) !== -Infinity) return false;
    for (const c of near) { const m = c.h < 1.2 ? 0.3 : 0.35; if (c.box ? (x > c.x0 - m && x < c.x1 + m && z > c.z0 - m && z < c.z1 + m) : Math.hypot(x - c.x, z - c.z) < c.r + m) return false; }
    px = x; pz = z;
  }
  return true;
}
// round something in the way from a to b: a point out to the side (or two: along a long table) – null if none
function detourDad(ax, az, bx, bz) {
  const d = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / d, nz = (bx - ax) / d, mx = (ax + bx) / 2, mz = (az + bz) / 2;
  for (const k of [1.2, -1.2, 2, -2, 3, -3]) { const w = [mx + nx * k, mz + nz * k]; if (straightOk(ax, az, ...w) && straightOk(...w, bx, bz)) return [w, [bx, bz]]; }
  for (const k of [1.5, -1.5, 2.5, -2.5]) { const w1 = [ax + nx * k, az + nz * k], w2 = [bx + nx * k, bz + nz * k]; if (straightOk(ax, az, ...w1) && straightOk(...w1, ...w2) && straightOk(...w2, bx, bz)) return [w1, w2, [bx, bz]]; }
  return null;
}
// the way round when there is no simple one (a table Petyus jumped over, a row of benches): A* on a 0.5 m grid round a and b –
// the furniture, the trees, the water and the steps closed – then the corners cut (straightOk). null: no way within reach
function gridRoute(ax, az, bx, bz) {
  const T = HIKE.T, S = 0.5, pad = 8, x0 = Math.min(ax, bx) - pad, z0 = Math.min(az, bz) - pad, W = Math.ceil((Math.max(ax, bx) + pad - x0) / S), H = Math.ceil((Math.max(az, bz) + pad - z0) / S);
  if (W * H > 12000) return null;
  const near = colliders.filter((c) => c.h >= 0.25 && !c.soft && (c.box ? c.x1 > x0 - 1 && c.x0 < x0 + W * S + 1 && c.z1 > z0 - 1 && c.z0 < z0 + H * S + 1 : c.x + c.r > x0 - 1 && c.x - c.r < x0 + W * S + 1 && c.z + c.r > z0 - 1 && c.z - c.r < z0 + H * S + 1));
  const cx = (i) => x0 + (i + 0.5) * S, cz = (j) => z0 + (j + 0.5) * S, id = (i, j) => j * W + i;
  const free = new Int8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = cx(i), z = cz(j); let ok = waterAt(T, x, z) === -Infinity && x > L.BOUNDS.x0 + 0.5 && x < L.BOUNDS.x1 - 0.5 && z > L.BOUNDS.z0 + 0.5 && z < L.BOUNDS.z1 - 0.5;
    if (ok) for (const c of near) { const m = c.h < 1.2 ? 0.3 : 0.35; if (c.box ? (x > c.x0 - m && x < c.x1 + m && z > c.z0 - m && z < c.z1 + m) : Math.hypot(x - c.x, z - c.z) < c.r + m) { ok = false; break; } }
    free[id(i, j)] = ok ? 1 : 0;
  }
  const cell = (x, z) => [Math.max(0, Math.min(W - 1, Math.floor((x - x0) / S))), Math.max(0, Math.min(H - 1, Math.floor((z - z0) / S)))];
  const [si, sj] = cell(ax, az), [ti, tj] = cell(bx, bz), start = id(si, sj), goal = id(ti, tj);
  free[start] = 1; free[goal] = 1;   // (he stands right by a bench: his own cell is fine)
  const g = new Float32Array(W * H).fill(Infinity), from = new Int32Array(W * H).fill(-1), done = new Uint8Array(W * H), open = [start]; g[start] = 0;
  const hh = (n) => Math.hypot((n % W) - ti, Math.floor(n / W) - tj);
  let found = false;
  for (let it = 0; open.length && it < 20000; it++) {
    let bi = 0; for (let q = 1; q < open.length; q++) if (g[open[q]] + hh(open[q]) < g[open[bi]] + hh(open[bi])) bi = q;
    const n = open[bi]; open[bi] = open[open.length - 1]; open.pop();
    if (done[n]) continue; done[n] = 1; if (n === goal) { found = true; break; }
    const i = n % W, j = Math.floor(n / W);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= W || nj >= H) continue;
      const m = id(ni, nj); if (!free[m] || done[m]) continue;
      if (di && dj && (!free[id(i + di, j)] || !free[id(i, j + dj)])) continue;   // (no corner cutting past a bench's edge)
      if (!canStep(T, cx(i), cz(j), cx(ni), cz(nj))) continue;
      const ng = g[n] + (di && dj ? 1.414 : 1); if (ng < g[m]) { g[m] = ng; from[m] = n; open.push(m); }
    }
  }
  if (!found) return null;
  const pts = []; for (let n = goal; n !== start && n >= 0; n = from[n]) pts.push([cx(n % W), cz(Math.floor(n / W))]);
  pts.reverse(); pts[pts.length - 1] = [bx, bz];
  const out = []; let px = ax, pz = az, i = 0;   // (the corners cut)
  while (i < pts.length) { let m = i; for (let q = pts.length - 1; q > i; q--) if (straightOk(px, pz, pts[q][0], pts[q][1])) { m = q; break; } out.push(pts[m]); [px, pz] = pts[m]; i = m + 1; }
  return out;
}
const roundTo = (ax, az, bx, bz) => detourDad(ax, az, bx, bz) || gridRoute(ax, az, bx, bz);
// a walkable way from a to b for anybody (signs3.js: the hikers gone astray): straight, round a thing, or on the grid – null: none
export const findWay = (ax, az, bx, bz) => (straightOk(ax, az, bx, bz) ? [[bx, bz]] : roundTo(ax, az, bx, bz));
function dadRoute() {
  const d = G.petya, p = G.petike.pos, dist = Math.hypot(p.x - d.pos.x, p.z - d.pos.z);
  if (dist < 16) { const k = Math.max(0, dist - 2.2) / dist, tx = d.pos.x + (p.x - d.pos.x) * k, tz = d.pos.z + (p.z - d.pos.z) * k; if (straightOk(d.pos.x, d.pos.z, tx, tz)) return [[tx, tz]]; const w = roundTo(d.pos.x, d.pos.z, tx, tz); if (w) return w; }
  let k = crumbs.length - 1; while (k > 0 && Math.hypot(crumbs[k][0] - p.x, crumbs[k][1] - p.z) < 2.5) k--;
  let j = -1; for (let i = k; i >= 0; i--) if (Math.hypot(crumbs[i][0] - d.pos.x, crumbs[i][1] - d.pos.z) < 2.0) { j = i; break; }
  if (j < 0) { let best = 1e9; for (let i = 0; i <= k; i++) { const dd = Math.hypot(crumbs[i][0] - d.pos.x, crumbs[i][1] - d.pos.z); if (dd < best) { best = dd; j = i; } } }
  const trail = crumbs.slice(Math.max(0, j), k + 1);
  // Petyus's trail, the corners cut: from where dad is, on to the farthest crumb he can walk to straight (not every loop
  // Petyus made); where even the next one can't be reached straight (a bench Petyus jumped over), round it
  const out = []; let cx = d.pos.x, cz = d.pos.z, i = 0;
  while (i < trail.length) {
    let m = -1;
    for (let q = Math.min(trail.length - 1, i + 80); q >= i; q -= q - i > 6 ? 3 : 1) { if (Math.hypot(trail[q][0] - cx, trail[q][1] - cz) > 30) continue; if (straightOk(cx, cz, trail[q][0], trail[q][1])) { m = q; break; } }
    if (m >= 0) { out.push(trail[m]); [cx, cz] = trail[m]; i = m + 1; continue; }
    const w = roundTo(cx, cz, trail[i][0], trail[i][1]);
    if (w) out.push(...w); else out.push(trail[i]);
    [cx, cz] = trail[i]; i++;
  }
  // the trail's end is 2.5 m behind Petyus – over a table he jumped, maybe: on to him from there, round it
  if (Math.hypot(p.x - cx, p.z - cz) > 3) { const w = straightOk(cx, cz, p.x, p.z) ? null : roundTo(cx, cz, p.x, p.z); if (w) { w.pop(); out.push(...w); } }
  return out;
}
// B (and the 👋 APA button): Petyus calls dad – he hurries over (far and out of sight: he just turns up behind Petyus)
export function callDad() {
  const d = G.petya, p = G.petike.pos, F = L.FERRATA.pts;
  if (G.mode !== 'play' || dadSceneOn() || ferrataOn()) return;
  if (phoneOn()) { say(G.petike, 'Apa!', 1); setTimeout(() => say(G.petya, 'Psszt! Anyáddal beszélek!', 1.8), 700); return; }
  say(G.petike, pick(['Apa! Gyere ide!', 'APAAA! Gyere már!', 'Apa, erre!']), 1.6);
  const onTop = me.y > F[0][1] + 3 || (me.rail && me.rail.kind === 'ferrata');
  if (onTop) { setTimeout(() => say(d, pick(['Én nem mászok fel! Gyere le te!', 'Innen lentről is látlak, Petyus!']), 2.2), 900); return; }
  const dist = Math.hypot(p.x - d.pos.x, p.z - d.pos.z);
  if (dist < 3) { setTimeout(() => say(d, 'Itt vagyok, nem látod?', 1.8), 800); return; }
  setTimeout(() => say(d, pick(['Jövök, jövök!', 'Megyek már!', 'Jól van, ott vagyok!']), 1.8), 800);
  if (dadSt.bench) { d.sitTarget = 0; d.sit = 0; dadSt.bench.taken = false; dadSt.bench = null; }
  const offScreen = Math.hypot(d.pos.x - camTarget.x, d.pos.z - camTarget.z) > 24 * Math.max(1, G.zoom || 1);
  if (dist > 25 && offScreen) {   // (out of sight, far behind: he catches up off-screen – appears on the trail behind Petyus)
    let k = crumbs.length - 1; while (k > 0 && Math.hypot(crumbs[k][0] - p.x, crumbs[k][1] - p.z) < 4) k--;
    if (k >= 0 && crumbs[k]) { d.path = null; d.place(crumbs[k][0], crumbs[k][1], Math.atan2(p.x - crumbs[k][0], p.z - crumbs[k][1])); return; }
  }
  dadSt.called = true; d.path = null;
  const path = dadRoute(); if (path.length) d.walkTo(path, 3.6);
}
export const dadSt = { waiting: false, said: false, lineT: 8, bench: null, front: null, route: () => dadRoute(), straight: (...a) => straightOk(...a), crumbs };   // (route, straight, crumbs: debugging)
export function resetHikers() { if (lanyards) lanyards.line.visible = false; crumbs.length = 0; me.carry = null; me.hide = null; resetDadScenes(); resetFerrata3(); resetEcho3(); resetPhone3(); dadSt.bench = null; dadSt.front = null; me.wet = 0; me.rail = null; me.jump = null; me.sit = null; me.vx = me.vz = 0; dadSt.waiting = false; dadSt.said = false; }
export function followDad(dt) {
  const d = G.petya, p = G.petike.pos, F = L.FERRATA.pts;
  // Petyus's trail (only where he walked: not the jumps' arcs, not the climb)
  if (!me.rail && !me.jump) { const last = crumbs.at(-1); if (!last || Math.hypot(p.x - last[0], p.z - last[1]) > 0.5) { crumbs.push([p.x, p.z]); if (crumbs.length > 400) crumbs.shift(); } }
  if (ferrataDadTick(dt) || phoneDadTick(dt) || dadSceneTick(dt) || gagDadTick(dt) || leafDadTick(dt)) return;   // (… the bird got him: gags3.js)   // (stuck in the mud, a squirrel in his backpack: the scene moves him)
  // the fart gag (dadfart.js): he blames Petyus, a hiker, a squirrel, a frog …
  dadFartTick(dt, () => !G.paused, () => [{ kind: 'petyus', x: p.x, z: p.z, actor: G.petike },
    ...HIKE.people.map((a) => ({ kind: 'person', x: a.pos.x, z: a.pos.z, actor: a })),
    ...FAUNA.squirrels.map((q) => ({ kind: 'squirrel', x: q.x, z: q.z })), ...FAUNA.frogs.map((f) => ({ kind: 'frog', x: f.x, z: f.z }))], 'hike');
  const onTop = me.y > F[0][1] + 3 || (me.rail && me.rail.kind === 'ferrata');
  if (onTop) {   // up the via ferrata / on the plateau: he waits at the foot (and says so, once)
    const bx = F[0][0] + L.FERRATA_WALL.nx * 1.6, bz = F[0][2] + L.FERRATA_WALL.nz * 1.6;
    if (Math.hypot(d.pos.x - bx, d.pos.z - bz) > 0.3 && !dadSt.waiting) d.walkTo([[bx, bz]], 2.6);
    else { dadSt.waiting = true; d.targetHeading = Math.atan2(p.x - d.pos.x, p.z - d.pos.z); }
    if (!dadSt.said && Math.hypot(d.pos.x - bx, d.pos.z - bz) < 3) { dadSt.said = true; say(d, pick(['Óvatosan, fogd a kapaszkodót! Én itt lent várlak.', 'Két kézzel fogódzkodj! Én innen figyellek.']), 3); }
  } else if (OUT.inside || (OUT.root && Math.hypot(p.x - OUT.x, p.z - OUT.z) < OUT.W + 0.6)) {   // Petyus in the outhouse: dad waits outside, by the door
    const wx = OUT.x + OUT.W + 1.0, wz = OUT.z + OUT.W + 1.6;
    if (dadSt.bench) { d.sitTarget = 0; if (d.sit < 0.05) { dadSt.bench.taken = false; dadSt.bench = null; } }
    else if (!d.path && Math.hypot(d.pos.x - wx, d.pos.z - wz) > 0.4) d.walkTo([[wx, wz]], 2.0);
    else if (!d.path) d.targetHeading = Math.atan2(OUT.x - d.pos.x, OUT.z - d.pos.z);
    if (!dadSt.wcSaid && OUT.inside) { dadSt.wcSaid = true; say(d, pick(['Megvárlak itt kint.', 'Siess, Petyus!', 'Ne ess bele!']), 2); }
  } else {
    dadSt.wcSaid = false;
    dadSt.waiting = false; dadSt.said = me.y > F[0][1] + 1 ? dadSt.said : false;
    const dist = Math.hypot(p.x - d.pos.x, p.z - d.pos.z);
    if (dist > 3.0 && !d.path && dadSt.bench) {   // seated (the intro ends at the log table): up first, then out from the table
      d.sitTarget = 0;
      if (d.sit < 0.05) { const b = dadSt.bench; b.taken = false; dadSt.bench = null; dadSt.front = [b.x - Math.sin(b.h) * 0.75, b.z - Math.cos(b.h) * 0.75]; }   // (out over the back of the bench, not through the table)
    } else if (dist > 3.0 && !d.path) {
      const path = dadSt.front ? [dadSt.front] : dadRoute(); dadSt.front = null;   // (up from the bench: first out behind it – the way on from there)
      if (path.length) d.walkTo(path, dadSt.called || dist > 8 ? 3.6 : 2.3);
    } else if (dist < 2.0) { d.path = null; if (dadSt.called) { dadSt.called = false; } }
    if (!d.path && !dadSt.bench && dist > 1.6) d.targetHeading = Math.atan2(p.x - d.pos.x, p.z - d.pos.z);   // (close by he doesn't turn after him: Petyus can sneak up behind)
  }
  const ox = d.pos.x, oz = d.pos.z;
  d.update(dt);
  if (d.sit < 0.05 && !dadSt.bench) {   // benches, tables, the fire pit: round them, not through
    const mx = d.pos.x, mz = d.pos.z; keepOut(d.pos, 0.32);
    if (d.path && (mx !== d.pos.x || mz !== d.pos.z)) {   // (pushed: a point of his way too close to the furniture – the next one; stuck – a new way)
      if (Math.hypot(d.path[0].x - d.pos.x, d.path[0].z - d.pos.z) < 0.5) { d.path.shift(); if (!d.path.length) d.path = null; }
      dadSt.stuckT = Math.hypot(d.pos.x - ox, d.pos.z - oz) < d.speed * dt * 0.25 ? (dadSt.stuckT || 0) + dt : 0;
      if (dadSt.stuckT > 0.6) {   // pressed against a bench, a table: round it to the same point (or a new way, if there is no way round)
        dadSt.stuckT = 0; const t = d.path[0], w = roundTo(d.pos.x, d.pos.z, t.x, t.z), rest = d.path.slice(1).map((v) => [v.x, v.z]);
        if (w) d.walkTo([...w, ...rest], d.speed); else d.path = null;
      }
    }
  }
  dadStepped(d);   // (into the mud? – dadscenes.js)
  // his feet on the ground (stones too); in the water he wades
  const fy = floorAt(d.pos.x, d.pos.z); d.rig.root.position.y = d.sit > 0 ? d.seatBase : fy;
  // now and then a word (not while Petyus is climbing)
  if ((dadSt.lineT -= dt) <= 0) {
    dadSt.lineT = 14 + Math.random() * 10;
    if (!onTop && me.wet > 0.3) say(d, pick(['Cuppog a cipőd, hallom innen is.', 'Ha megfázol, ne nekem panaszkodj!', 'Ne a pocsolyába, legalább most!', 'Van nálad száraz zokni? Nincs. Persze, hogy nincs.', 'Anyád ezt nem fogja szeretni…', 'Mondtam, hogy a lábad elé nézz!']), 2.8);
    else if (!onTop) say(d, pick(['Nézd, milyen szépek a színes levelek!', 'Vigyázz, csúszik a kő!', 'Hallod a patakot?', 'Mindjárt a tisztásnál vagyunk.', 'A büfében van forró tea…', 'Ne a vízbe, Petyus! …Na, mindegy.']), 2.6);
  }
}
