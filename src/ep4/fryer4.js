// Petyus kalandjai – 4. rész: a halsütő. A büfé mellett, a szabad ég alatt a sütőpultnál a büfés bácsi (nagy pocak, szakáll, baseballsapka, kötény) – felváltva a
// sütőlapon halat forgat (sistereg) és az olajsütőben sült krumplit ráz (gőz, buborékok); néha kiszól a pult fölött. A büfé
// mellett nagy haltartó teknő: benne úszkálnak a halak, néha felugranak (csobbanás). A horgászok minden második fogással
// odaviszik a halat: a stégről a parton, az erdei csapáson át a teknőhöz; a bácsi kijön az oldalajtón, átveszi, a teknőbe
// teszi – a horgász visszamegy a helyére.
// The kiosk faces north (rot π): its local (lx, lz) is the world's (K.x − lx, K.z − lz).
import * as THREE from 'three';
import { Actor, spawnFx } from '../actors.js';
import { makePerson } from '../rigs.js';
import { G } from '../state.js';
import { scene } from '../scene.js';
import { say } from '../ui.js';
import { addBoxCol, partMesh } from '../world.js';
import { V3, dampAngle, pick } from '../util.js';
import { soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { heightAt } from '../ep3/terrain.js';
import * as L from './layout.js';
import { fishModel } from './river4.js';
import { BIKE } from './world4.js';
import { LIFE } from './life4.js';

const R = (a, b) => a + Math.random() * (b - a);
const K = L.KIOSK, KW = (lx, lz) => [K.x - lx, K.z - lz];   // (the kiosk's local → world: turned by π)
// the frying stand out in the open beside the kiosk (west of it, by the counter): a steel table with the deep fryer and the hot
// plate, the man behind it facing north – seen from every side (inside the hut, under the roof and the awning, he would not be)
const ST = L.FRY_STAND, SW = (lx, lz) => [ST[0] - lx, ST[1] - lz];
export const FRY = { man: null, st: 'grill', t: 6, tub: null, fish: [], grill: [], basket: null, deliver: null, smokeT: 0, callT: 12, y: 0 };

// ---------------------------------------------------------------- the kiosk man: a big belly, a beard, a baseball cap, an apron
function makeFryMan() {
  const rig = makePerson({ scale: 1.04, shirt: 0x3d5a80, pants: 0x3a3a3a, shoe: 0x2a2a2a, hair: 0x4a3222, skin: 0xe0b08e, hat: false, dress: false, longHair: false });
  rig.S.add(partMesh((b) => {
    b.bx(0, 0.62, 0.06, 0.52, 0.6, 0.38, 0x3d5a80, 0, 0);       // the belly (the shirt over it)…
    b.bx(0, 0.72, 0.24, 0.44, 0.4, 0.08, 0x3d5a80, 0, 0);        // …round at the front
    b.bx(0, 0.5, 0.29, 0.42, 0.72, 0.02, 0xf2efe6, 0, 0);        // the apron
    b.bx(0, 1.1, 0.29, 0.26, 0.16, 0.02, 0xf2efe6, 0, 0);        // its bib
    b.bx(0, 0.86, 0.3, 0.08, 0.05, 0.01, 0xd9a45a, 0, 0);        // a grease stain
    b.bx(0, 1.25, 0.12, 0.34, 0.24, 0.1, 0x5a3a24, 0, 0);        // the beard: the chin…
    for (const s of [-1, 1]) b.bx(s * 0.155, 1.33, 0.03, 0.04, 0.22, 0.24, 0x5a3a24, 0, 0);   // …the cheeks
    b.bx(0, 1.48, 0.158, 0.18, 0.045, 0.02, 0x5a3a24, 0, 0);     // the moustache
    b.bx(0, 1.67, -0.01, 0.36, 0.14, 0.34, 0xc0392b, 0, 0);      // the baseball cap: the crown…
    b.bx(0, 1.69, 0.23, 0.3, 0.03, 0.2, 0x9a2a20, 0, 0);         // …the peak
    b.bx(0, 1.72, 0.168, 0.1, 0.07, 0.01, 0xf2f2f2, 0, 0);        // …a white badge
    b.bx(0, 1.81, -0.01, 0.05, 0.02, 0.05, 0x9a2a20, 0, 0);       // …the button on top
  }));
  return rig;
}
// a fish (a little body with a tail): the tub's, the grill's, the one carried
// the fish: the detailed model of river4.js (raw: a carp, a bream, a hake…; on the hot plate: breaded, golden brown)
export function fishMesh(kind = 'hake', len = 0.26) { return fishModel(kind, len); }

// ---------------------------------------------------------------- build: the man, the fryer and the hot plate inside, the tub
export function buildFryer4() {
  const T = BIKE.T, y = heightAt(T, K.x, K.z); FRY.y = y;
  Object.assign(FRY, { st: 'grill', t: 6, fish: [], grill: [], deliver: null, smokeT: 0, callT: 12 });
  // the frying stand: a steel table (the fryer left, the hot plate right), a gas bottle under it; chips and fish out on the counter
  const [wx, wz] = SW(0, 0.48);
  scene.add(partMesh((b) => {
    b.bx(wx, y, wz, 1.7, 0.88, 0.48, 0xa8adb3, 0, 0.02);                               // the steel table
    for (const s of [-1, 1]) b.bx(wx + s * 0.8, y + 0.88, wz, 0.06, 0.3, 0.48, 0x8a8f96, 0, 0);   // its splash guards
    const [fx, fz] = SW(-0.42, 0.48); b.bx(fx, y + 0.88, fz, 0.5, 0.26, 0.36, 0xc9ced4, 0, 0.02); b.bx(fx, y + 1.13, fz, 0.42, 0.02, 0.28, 0xc9a04a, 0, 0.02);   // the fryer, its oil
    const [gx, gz] = SW(0.38, 0.48); b.bx(gx, y + 0.88, gz, 0.66, 0.06, 0.38, 0x2a2a2a, 0, 0);   // the hot plate
    const [bx, bz] = SW(0.65, -0.45); b.bx(bx, y, bz, 0.3, 0.6, 0.3, 0xc0392b, 0, 0.02); b.bx(bx, y + 0.6, bz, 0.12, 0.08, 0.12, 0x5a5f66, 0, 0);   // the gas bottle (behind, by his feet)
    const [cx, cz] = KW(-0.2, 1.9);                                                     // on the counter: a paper cone of chips, a tray of fish
    b.bx(cx, y + 1.0, cz, 0.12, 0.16, 0.12, 0xf2ead8, 0, 0); b.bx(cx, y + 1.16, cz, 0.1, 0.05, 0.1, 0xe6c35c, 0, 0.03);
    const [tx, tz] = KW(0.45, 1.9); b.bx(tx, y + 1.0, tz, 0.34, 0.03, 0.2, 0xf2ead8, 0, 0); b.bx(tx, y + 1.03, tz, 0.24, 0.05, 0.08, 0xc98a3a, 0, 0.03);
    const [sx, sz] = KW(0.95, 1.9); b.bx(sx, y + 1.0, sz, 0.08, 0.14, 0.08, 0xe9e2c9, 0, 0); b.bx(sx + 0.1, y + 1.0, sz, 0.07, 0.12, 0.07, 0xc0392b, 0, 0);   // salt, paprika
  }));
  addBoxCol(wx - 0.85, wz - 0.24, wx + 0.85, wz + 0.24, 1.1);
  // the fry basket (lifted, shaken) and the fish on the plate (turned over)
  const [fx, fz] = SW(-0.42, 0.48);
  FRY.basket = partMesh((b) => { b.bx(0, 0, 0, 0.3, 0.14, 0.2, 0x8a8f96, 0, 0); b.bx(0, 0.1, -0.18, 0.04, 0.04, 0.22, 0x1a1a1a, 0, 0); b.bx(0, 0.12, 0, 0.26, 0.04, 0.16, 0xe6c35c, 0, 0.03); });
  FRY.basket.position.set(fx, y + 1.0, fz); FRY.basket.rotation.y = Math.PI; scene.add(FRY.basket);
  for (let i = 0; i < 3; i++) { const [gx, gz] = SW(0.16 + i * 0.22, 0.48), f = fishMesh('fried', 0.24); f.position.set(gx, y + 0.98, gz); f.rotation.set(0, Math.PI / 2, Math.PI / 2); scene.add(f); FRY.grill.push(f); }
  // the man: behind his table, facing north (the counter's side)
  const man = new Actor(makeFryMan(), 'Halsütő bácsi'); man.stride = 3.8;
  const [mx, mz] = SW(0, 0); man.place(mx, mz, Math.PI); scene.add(man.rig.root); FRY.man = man;
  // the sign over the counter: „HALSÜTŐ”
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const g = cv.getContext('2d');
  g.fillStyle = '#f3f1ec'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#1f4e79'; g.font = 'bold 40px Bangers, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HALSÜTŐ', 128, 34);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.48), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(cv) }));
  const [nx, nz] = KW(0, 1.97); sign.position.set(nx, y + 3.15, nz); sign.rotation.y = Math.PI; scene.add(sign);   // (just in front of the model's white board)
  // the fish tub: a big zinc tub on the east side, in front of the side door; fish swimming in it
  const [ux, uz] = L.FISH_TUB, uy = heightAt(T, ux, uz);
  scene.add(partMesh((b) => {
    b.bx(ux, uy, uz, 1.9, 0.08, 1.05, 0x8d969e, 0, 0.02);                              // the bottom
    for (const s of [-1, 1]) { b.bx(ux, uy, uz + s * 0.5, 1.9, 0.58, 0.06, 0x9aa3ab, 0, 0.03); b.bx(ux + s * 0.92, uy, uz, 0.06, 0.58, 1.05, 0x9aa3ab, 0, 0.03); }   // the sides
    for (const s of [-1, 1]) b.bx(ux + s * 0.98, uy + 0.4, uz, 0.06, 0.06, 0.3, 0x6f777e, 0, 0);   // the handles
    b.bx(ux - 0.3, uy, uz + 0.75, 0.32, 0.3, 0.32, 0x3a6aa0, 0, 0.02);                  // a bucket beside it
  }));
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 0.94), new THREE.MeshLambertMaterial({ color: 0x5a7f8c, transparent: true, opacity: 0.5, depthWrite: false }));
  water.rotation.x = -Math.PI / 2; water.position.set(ux, uy + 0.46, uz); water.renderOrder = 2; scene.add(water);
  addBoxCol(ux - 0.98, uz - 0.56, ux + 0.98, uz + 0.56, 0.6);
  FRY.tub = { x: ux, z: uz, y: uy + 0.4 };
  for (let i = 0; i < 4; i++) addTubFish();
}
function addTubFish() {
  if (FRY.fish.length >= 9) { const old = FRY.fish.shift(); old.m.removeFromParent(); }   // (the oldest went to the hot plate)
  const m = fishMesh(pick(['carp', 'bream', 'hake', 'carp', 'pike']), R(0.22, 0.32)); scene.add(m);
  const f = { m, x: R(-0.6, 0.6), z: R(-0.3, 0.3), h: R(0, 6.28), sp: R(0.15, 0.3), turn: 0, jump: null };
  FRY.fish.push(f); return f;
}
function tubTick(dt) {
  const U = FRY.tub; if (!U) return;
  for (const f of FRY.fish) {
    if (f.jump) {   // up out of the water in an arc, wriggling, back in with a splash
      f.jump.t += dt / 0.7; const u = Math.min(1, f.jump.t);
      f.m.position.set(U.x + f.x, U.y + Math.sin(u * Math.PI) * 0.55, U.z + f.z); f.m.rotation.set(Math.sin(u * 30) * 0.5, f.h, -0.9 + u * 1.8);
      if (u >= 1) { f.jump = null; f.m.rotation.set(0, f.h, 0); soundAt(U.x, U.z, () => sfx.plop(), 0.8); for (let i = 0; i < 6; i++) spawnFx(new V3(U.x + f.x, U.y + 0.08, U.z + f.z), new V3(R(-0.8, 0.8), R(1, 2), R(-0.8, 0.8)), 0xcfe3ea, 0.04, 0.5, 9.8); }
      continue;
    }
    // swimming round: wander, turn back off the sides
    f.turn += R(-2, 2) * dt; f.turn *= 0.97; f.h += f.turn * dt;
    const nx = f.x + Math.sin(f.h) * f.sp * dt, nz = f.z + Math.cos(f.h) * f.sp * dt;
    if (Math.abs(nx) > 0.72 || Math.abs(nz) > 0.33) f.h += Math.PI * 0.6 + R(0, 0.6); else { f.x = nx; f.z = nz; }
    f.m.position.set(U.x + f.x, U.y + 0.035 + Math.sin(G.clockT * 3 + f.x * 9) * 0.01, U.z + f.z);
    f.m.rotation.set(0, f.h + Math.sin(G.clockT * 9 + f.z * 20) * 0.25, 0);   // (the tail wags)
  }
  if (Math.random() < dt / 7 && FRY.fish.length) { const f = pick(FRY.fish); if (!f.jump) { f.jump = { t: 0 }; soundAt(U.x, U.z, () => sfx.fishFlop(), 0.7); } }
}

// ---------------------------------------------------------------- the man at work: the hot plate ↔ the fryer
function workTick(dt) {
  const m = FRY.man, y = FRY.y; FRY.t -= dt;
  const at = (lx) => SW(lx, 0);
  if (FRY.st === 'toGrill' || FRY.st === 'toFryer') { m.update(dt); if (!m.path) { FRY.st = FRY.st === 'toGrill' ? 'grill' : 'fryer'; FRY.t = R(6, 10); m.targetHeading = Math.PI; } return; }
  if (FRY.st === 'grill' || FRY.st === 'fryer') {
    m.heading = dampAngle(m.heading, Math.PI, 8, dt);
    m.animate(dt, false, 0); const r = m.rig, k = G.clockT;
    if (FRY.st === 'grill') {   // turning the fish with the spatula: the right hand flips, now and then
      const ph = (k * 0.7) % 1, flip = ph < 0.18 ? Math.sin(ph / 0.18 * Math.PI) : 0;
      r.sh[0].rotation.x = -0.95 - flip * 0.6; r.sh[1].rotation.x = -0.7;
      FRY.grill.forEach((f, i) => { f.rotation.z = Math.PI / 2 + (i === Math.floor(k * 0.7) % 3 ? flip * Math.PI : 0); });
      if (ph < dt * 0.7 + 1e-3) soundAt(m.pos.x, m.pos.z, () => sfx.sizzle(), 0.7);
    } else {   // the basket: shaken in the oil, lifted out to drip, back in
      const ph = (k * 0.5) % 1, lift = ph > 0.7 ? Math.sin((ph - 0.7) / 0.3 * Math.PI) : 0, shake = ph < 0.3 ? Math.sin(k * 40) * 0.03 : 0;
      r.sh[0].rotation.x = -0.9 - lift * 0.5; r.sh[1].rotation.x = -0.65;
      const [fx, fz] = SW(-0.42, 0.48); FRY.basket.position.set(fx + shake, y + 1.0 + lift * 0.3, fz);
      if (ph < dt * 0.5 + 1e-3) soundAt(fx, fz, () => { sfx.deepFry(); sfx.basketShake(); }, 0.7);
      if (Math.random() < dt * 6) spawnFx(new V3(fx + R(-0.15, 0.15), y + 1.2, fz + R(-0.1, 0.1)), new V3(R(-0.1, 0.1), R(0.4, 0.8), R(-0.1, 0.1)), 0xe8e8e4, R(0.05, 0.09), 1.4, -0.3);   // the steam
    }
    m.sync(); m.rig.root.position.y = y;
    if (FRY.t <= 0) { const toFryer = FRY.st === 'grill'; FRY.st = toFryer ? 'toFryer' : 'toGrill'; m.walkTo([at(toFryer ? -0.3 : 0.3)], 0.9); }
  }
}
// the smoke out of the chimney (the fryer's fumes): a few grey puffs drifting off
function smokeTick(dt) {
  if ((FRY.smokeT -= dt) > 0) return; FRY.smokeT = 0.45;
  const [cx, cz] = KW(1.1, -0.6);
  spawnFx(new V3(cx + R(-0.08, 0.08), FRY.y + 4.6, cz + R(-0.08, 0.08)), new V3(R(0.1, 0.35), R(0.4, 0.6), R(-0.1, 0.15)), pick([0xb9bcbf, 0xa6a9ac, 0xcfd1d3]), R(0.14, 0.24), 3.2, -0.08);
}
// calling out over the counter when Petyus comes near
function callTick(dt) {
  const m = FRY.man, P = G.petike.pos, d = Math.min(Math.hypot(P.x - K.x, P.z - (K.z - 2.5)), Math.hypot(P.x - ST[0], P.z - ST[1]));
  FRY.callT -= dt;
  if (d < 6 && FRY.callT <= 0 && (FRY.st === 'grill' || FRY.st === 'fryer')) {
    FRY.callT = R(14, 22);
    say(m, pick(['Friss hekk, ropogós sült krumpli!', 'Szia, öcsi! Kérsz egy kis sült krumplit?', 'Ma reggel fogták a halat, itt a teknőben!', 'Sóval vagy paprikával?', 'Még két perc, és kész a ponty!']), 2.6);
  }
}

// ---------------------------------------------------------------- the anglers bring their catch (life4.js asks: requestDelivery)
// the man's way from his stand to the tub: out from behind his table, along the front of the kiosk (past its counter)
const manWay = () => { const [ux, uz] = L.FISH_TUB; return [[ST[0] + 1.1, ST[1] + 0.2], [ST[0] + 1.4, -18.4], [ux - 1.6, -18.4], [ux - 1.3, uz + 0.1]]; };
// their way: off the pier (or up from the bank), along the bank to the anglers' path, up it to the tub
function routeTo(h) {
  const [ux, uz] = L.FISH_TUB, bank = L.RIVER.bankZ + 0.9, px = L.ANGLER_PATH[0];
  const out = [];
  if (h.s.z < L.RIVER.bankZ) out.push([h.s.x, h.s.z + 0.8], [h.s.x, bank]); else out.push([h.s.x, bank]);
  out.push([px, bank], [px, L.ANGLER_PATH[2]], [ux + 0.3, uz - 1.2]);
  return out;
}
export function requestDelivery(h) {
  if (FRY.deliver || !FRY.man) return false;
  const a = h.a; a.sitTarget = 0; a.sit = 0;
  h.deliver = { st: 'go', t: 0, route: routeTo(h) };
  h.carry = fishMesh(pick(['carp', 'bream', 'pike']), 0.3); a.rig.sh[0].add(h.carry); h.carry.position.set(0, -0.62, 0.08); h.carry.rotation.set(Math.PI / 2, 0, 0);
  FRY.deliver = h;
  setTimeout(() => a.walkTo(h.deliver.route, 1.25), 600);
  return true;
}
function deliverTick(dt) {
  const h = FRY.deliver; if (!h) return;
  const a = h.a, d = h.deliver, m = FRY.man, [ux, uz] = L.FISH_TUB;
  d.t += dt;
  if (d.st !== 'back') { a.update(dt); a.rig.sh[0].rotation.x = -0.45; a.rig.sh[0].rotation.z = -0.15; a.sync(); }   // (the fish dangling from his hand)
  if (d.st === 'go') {
    // the man comes out when he is near: out of the side door, round to the tub
    if (!d.manOut && Math.hypot(a.pos.x - ux, a.pos.z - uz) < 9 && (FRY.st === 'grill' || FRY.st === 'fryer')) {
      d.manOut = true; FRY.st = 'out';
      m.walkTo(manWay(), 1.1);   // (round the front of the kiosk to the tub)
      say(m, pick(['Na, mit hoztál?', 'Jövök már!', 'Ez az, kell a hal!']), 1.8);
    }
    if (!a.path && d.manOut && !m.path) { d.st = 'hand'; d.t = 0; a.targetHeading = Math.atan2(m.pos.x - a.pos.x, m.pos.z - a.pos.z); m.targetHeading = Math.atan2(a.pos.x - m.pos.x, a.pos.z - m.pos.z); say(a, pick(['Hoztam egy szép pontyot!', 'Itt egy friss keszeg, Laci bácsi!', 'Ma ez harapott a legjobban.']), 2.2); }
  } else if (d.st === 'hand') {   // the fish goes over: from his hand to the man's; the man drops it into the tub
    if (d.t > 1.6 && h.carry && h.carry.parent === a.rig.sh[0]) { m.rig.sh[0].add(h.carry); soundAt(ux, uz, () => sfx.fishFlop(), 0.8); say(m, pick(['Gyönyörű! Mehet a teknőbe!', 'No, ez még úszik egy kicsit!', 'Köszönöm, holnap is várlak!']), 2.2); }
    if (d.t > 2.2) m.targetHeading = Math.atan2(ux - m.pos.x, uz - m.pos.z);
    if (d.t > 3.0 && h.carry && h.carry.parent === m.rig.sh[0]) {
      h.carry.removeFromParent(); h.carry = null;
      const f = addTubFish(); f.x = -0.5; f.z = 0; f.jump = { t: 0.5 }; soundAt(ux, uz, () => sfx.splash(0.6), 0.9);
      for (let i = 0; i < 10; i++) spawnFx(new V3(ux - 0.5, FRY.tub.y + 0.1, uz), new V3(R(-1, 1), R(1.2, 2.4), R(-1, 1)), 0xcfe3ea, 0.045, 0.6, 9.8);
    }
    m.animate(dt, false, 0); m.rig.sh[0].rotation.x = d.t < 3 ? -1.1 : -0.3; m.sync(); m.rig.root.position.y = heightAt(BIKE.T, m.pos.x, m.pos.z);
    if (d.t > 3.8) { d.st = 'back'; a.walkTo([...d.route].reverse().slice(1).concat([[h.s.x, h.s.z]]), 1.25); m.walkTo(manWay().reverse().slice(1).concat([SW(0, 0)]), 1.0); }
    return;
  }
  if (d.st === 'back') {
    a.update(dt);
    if (!a.path) { a.place(h.s.x, h.s.z, Math.PI); a.sit = a.sitTarget = 1; a.seatBase = h.base; h.deliver = null; FRY.deliver = null; h.t = R(30, 70); h.st = 'wait'; }
  }
  if (FRY.st === 'out') { m.update(dt); if (d.st === 'back' && !m.path) { FRY.st = 'grill'; FRY.t = R(6, 10); } }
}

// ---------------------------------------------------------------- every frame (ep4.js)
export function updateFryer4(dt) {
  if (!FRY.man) return;
  workTick(dt); tubTick(dt); smokeTick(dt); callTick(dt); deliverTick(dt);
  if (FRY.st === 'out' && !FRY.deliver) { FRY.man.update(dt); if (!FRY.man.path) { FRY.st = 'grill'; FRY.t = 6; } }
}
export const fryBodies = () => (FRY.man ? [FRY.man] : []);
export { LIFE };
