// Petyus kalandjai – 5. rész: a büfé faháza, belül berendezve.
// A gerendaház (a 3. rész 'kiosk' voxelmodellje) három hálóra bontva: az alja és a hátsó (északi, nyugati) falak · a kamera felőli
// (déli, keleti) falak felső része a ponyvával · a tető a kéménnyel és a táblával. Ha Petyus bent van, a tető és a kamera felőli
// falak eltűnnek (belátni); ha a ház takarja (mögötte áll), az egész áttetsző. A nyugati falon nyitható ajtó (E), bent
// konyhabútor (alsó és felső szekrények, munkalap, mosogató csappal, szárító), hűtő, munkapad a pultablak alatt, kályha – benne
// lobog a tűz, a füstcső a kéménybe megy, a kéményből füst száll –, mennyezeti lámpa, tűzifa.
import * as THREE from 'three';
import { CAM_OFF, camTarget, scene } from '../scene.js';
import { G } from '../state.js';
import { addBoxCol, addCircleCol, colliders, partMesh } from '../world.js';
import { spawnFx } from '../actors.js';
import { CATALOG } from '../voxels.js';
import '../voxels-hike.js';
import { Q } from '../quality.js';
import { soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { pick } from '../util.js';
import { heightAt } from '../ep3/terrain.js';
import * as L from './layout.js';
import { HILL } from './world5.js';

const R = (a, b) => a + Math.random() * (b - a);
export const HUT = { parts: null, mat: null, door: null, fire: null, light: null, smokeT: 0, fade: 1, inside: false, ky: 0 };

// the log hut's voxels split three ways (H: the wall top, D: the south wall, W: the east wall – voxels of 0.1 m)
const H = 26, D = 15, W = 20;
function splitKiosk() {
  const g = CATALOG.find((d) => d.id === 'kiosk').build(1), G3 = g.constructor;
  const parts = { base: new G3(g.s, 1), cam: new G3(g.s, 1), roof: new G3(g.s, 1) };
  for (let i = -26; i <= 26; i++) for (let j = 0; j <= 50; j++) for (let k = -22; k <= 30; k++) {
    const c = g.get(i, j, k); if (c === undefined) continue;
    const p = j >= H && !(i >= 9 && i <= 13 && k >= -8 && k <= -4 && j <= H) ? parts.roof : j > 10 && (k >= D || i >= W) ? parts.cam : parts.base;
    p.set(i, j, k, c);
  }
  return parts;
}

export function buildHut5() {
  const K = L.KIOSK, ky = heightAt(HILL.T, K.x, K.z), F = ky + 0.1;   // (F: the floor boards' top)
  HUT.ky = ky; HUT.fade = 1; HUT.inside = false;
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }); HUT.mat = mat;
  const p = splitKiosk(); HUT.parts = {};
  for (const n of ['base', 'cam', 'roof']) {
    const m = new THREE.Mesh(p[n].toGeometry(), mat); m.position.set(K.x, ky, K.z); m.castShadow = m.receiveShadow = true; scene.add(m); HUT.parts[n] = m;
  }
  // the sign over the counter (with the camera-side walls: hidden with them)
  const sign = partMesh((b) => { b.bx(K.x, ky + 2.55, K.z + 1.62, 2.4, 0.42, 0.06, 0xb0302a, 0, 0); b.bx(K.x, ky + 2.6, K.z + 1.66, 2.0, 0.16, 0.02, 0xf4e9d0, 0, 0); });
  scene.add(sign); HUT.parts.sign = sign;
  // the walls (the door's opening on the west wall: z K.z − 0.95 … − 0.05)
  const x0 = K.x - 2.05, x1 = K.x + 2.05, z0 = K.z - 1.55, z1 = K.z + 1.55;
  addBoxCol(x0, z0, x1, z0 + 0.1, 2.8); addBoxCol(x0, z1 - 0.1, x1, z1, 2.8); addBoxCol(x1 - 0.1, z0, x1, z1, 2.8);
  addBoxCol(x0, z0, x0 + 0.1, K.z - 0.95, 2.8); addBoxCol(x0, K.z - 0.05, x0 + 0.1, z1, 2.8);
  addBoxCol(x0, K.z - 0.95, x0 + 0.1, K.z - 0.05, 2.0); const doorCol = colliders[colliders.length - 1];
  buildDoor(K, ky, doorCol);
  buildKitchen(K, F);
  buildStove(K, F);
}

// ---------------------------------------------------------------- the door: planks on a hinge at its south edge, opening outwards
function buildDoor(K, ky, col) {
  const pv = new THREE.Group(); pv.position.set(K.x - 2.02, ky + 0.1, K.z - 0.07); scene.add(pv);
  pv.add(partMesh((b) => {
    for (let i = 0; i < 4; i++) b.bx(-0.02, 0, -0.1 - i * 0.2, 0.05, 1.8, 0.19, i % 2 ? 0xa87a4a : 0x8a6440, 0, 0.04);
    for (const y of [0.25, 1.45]) b.bx(-0.02, y, -0.4, 0.06, 0.1, 0.72, 0x6a4a2a, 0, 0);   // the battens
    for (const x of [-0.07, 0.03]) b.bx(x, 0.95, -0.72, 0.03, 0.1, 0.05, 0x2a2a2a, 0, 0);   // the handle (both sides)
  }));
  HUT.door = { pivot: pv, open: 0, want: 0, col, x: K.x - 2.0, z: K.z - 0.5 };
}
export function doorNear(x, z, r = 1.3) { const d = HUT.door; return d && Math.hypot(x - d.x, z - d.z) < r; }
export function toggleDoor() {
  const d = HUT.door; d.want = d.want ? 0 : 1; d.col.h = d.want ? -1 : 2.0;
  soundAt(d.x, d.z, () => sfx.door(!!d.want), 0.8);
}

// ---------------------------------------------------------------- the kitchen: cupboards, the worktop and the sink, the fridge, the work bench
function buildKitchen(K, F) {
  const x = K.x, z = K.z;
  const CREAM = 0xe8dcc0, FRONT = 0xd9c7a0, STEEL = 0xc8d0d8, TOP = 0x7a8088;
  const kx0 = x - 1.9, kx1 = x + 0.5, kz = z - 1.17, kw = kx1 - kx0, kc = (kx0 + kx1) / 2;
  const tx0 = x - 1.6, tx1 = x + 0.95, tz = z + 1.15, tc = (tx0 + tx1) / 2, tw = tx1 - tx0;   // (the work bench)
  scene.add(partMesh((b) => {
    // the floor's rug by the door, a mat at the sink
    b.bx(x - 1.2, F, z - 0.5, 1.0, 0.01, 0.6, 0x8a3a3a, 0, 0); b.bx(x - 0.9, F, z - 0.65, 0.9, 0.01, 0.35, 0x3a5a7a, 0, 0);
    // the base cupboards along the north wall, a toe kick, four doors with handles
    b.bx(kc, F, kz, kw, 0.84, 0.56, CREAM, 0, 0); b.bx(kc, F, kz + 0.25, kw, 0.08, 0.08, 0x4a3a2a, 0, 0);
    for (let i = 0; i < 4; i++) { const dx = kx0 + kw * (i + 0.5) / 4; b.bx(dx, F + 0.11, kz + 0.285, kw / 4 - 0.03, 0.68, 0.01, FRONT, 0, 0.03); b.bx(dx + (i % 2 ? -0.2 : 0.2), F + 0.62, kz + 0.295, 0.02, 0.14, 0.02, STEEL, 0, 0); }
    b.bx(kc, F + 0.84, kz + 0.02, kw + 0.04, 0.05, 0.6, TOP, 0, 0.04);   // the worktop (grey stone)
    // the sink: a steel basin let into the worktop, a swan-neck tap; a dish rack beside it with plates and mugs
    const sx = x - 0.9;
    b.bx(sx, F + 0.86, kz, 0.52, 0.04, 0.42, STEEL, 0, 0); b.bx(sx, F + 0.87, kz, 0.42, 0.035, 0.32, 0x5a6068, 0, 0);
    b.bx(sx, F + 0.89, kz - 0.22, 0.05, 0.24, 0.05, 0xd8e0e8, 0, 0); b.bx(sx, F + 1.1, kz - 0.14, 0.04, 0.04, 0.18, 0xd8e0e8, 0, 0); b.bx(sx + 0.08, F + 0.92, kz - 0.22, 0.04, 0.04, 0.06, 0xc0392b, 0, 0);
    b.bx(sx + 0.5, F + 0.89, kz, 0.34, 0.03, 0.3, STEEL, 0, 0);
    for (let i = 0; i < 4; i++) b.bx(sx + 0.38 + i * 0.07, F + 0.92, kz - 0.04, 0.015, 0.18, 0.18, 0xf2f2ee, 0, 0);   // plates on edge
    for (let i = 0; i < 2; i++) b.bx(sx + 0.62, F + 0.92, kz - 0.08 + i * 0.13, 0.08, 0.09, 0.08, i ? 0xb8282a : 0xf6f4ee, 0, 0);   // mugs drying
    // on the worktop: a cutting board, flour and sugar jars, a kettle, the dough's big bowl
    b.bx(x - 1.55, F + 0.89, kz + 0.02, 0.34, 0.02, 0.24, 0xc49a68, 0, 0);
    [[x - 1.75, 0xf2efe6], [x - 1.62, 0xf2efe6], [x - 1.49, 0xc98a4a]].forEach(([jx, c]) => { b.bx(jx, F + 0.89, kz - 0.2, 0.1, 0.16, 0.1, 0xd8e6ee, 0, 0); b.bx(jx, F + 0.9, kz - 0.2, 0.08, 0.11, 0.08, c, 0, 0.05); b.bx(jx, F + 1.05, kz - 0.2, 0.11, 0.025, 0.11, 0xc0392b, 0, 0); });
    b.bx(x - 0.25, F + 0.89, kz, 0.38, 0.14, 0.38, 0xe8e4dc, 0, 0); b.bx(x - 0.25, F + 0.99, kz, 0.32, 0.05, 0.32, 0xead2a0, 0, 0.05);   // the dough rising in its bowl
    b.bx(x + 0.25, F + 0.89, kz - 0.05, 0.16, 0.2, 0.16, 0x3a6a9a, 0, 0); b.bx(x + 0.25, F + 1.09, kz - 0.05, 0.06, 0.03, 0.06, 0x1a1a1a, 0, 0); b.bx(x + 0.35, F + 1.0, kz - 0.05, 0.05, 0.08, 0.03, 0x1a1a1a, 0, 0);
    // the wall cupboards above, with doors and handles; a shelf of spices under them
    b.bx(kc, F + 1.45, z - 1.27, kw, 0.62, 0.32, CREAM, 0, 0);
    for (let i = 0; i < 4; i++) { const dx = kx0 + kw * (i + 0.5) / 4; b.bx(dx, F + 1.48, z - 1.105, kw / 4 - 0.03, 0.56, 0.01, FRONT, 0, 0.03); b.bx(dx + (i % 2 ? -0.2 : 0.2), F + 1.5, z - 1.095, 0.02, 0.12, 0.02, STEEL, 0, 0); }
    b.bx(kc, F + 1.25, z - 1.33, kw, 0.02, 0.2, 0x8a6440, 0, 0);
    for (let i = 0; i < 9; i++) b.bx(kx0 + 0.15 + i * 0.26, F + 1.27, z - 1.33, 0.06, 0.12, 0.06, pick([0xc0392b, 0x3aa35a, 0xe0a82e, 0x6b3e26, 0xf2efe6]), 0, 0.05);
    // the fridge (east wall, south end): two doors, a long handle, a magnet or two
    const fx = x + 1.6, fz = z + 1.05;
    b.bx(fx, F, fz, 0.6, 1.75, 0.66, 0xeef0f2, 0, 0.02); b.bx(fx - 0.31, F + 1.17, fz, 0.01, 0.02, 0.62, 0xb8bcc0, 0, 0);
    b.bx(fx - 0.315, F + 0.5, fz - 0.22, 0.03, 0.55, 0.04, 0xa8acb0, 0, 0); b.bx(fx - 0.315, F + 1.25, fz - 0.22, 0.03, 0.3, 0.04, 0xa8acb0, 0, 0);
    for (const [my, mz, c] of [[1.45, 0.1, 0xe63946], [1.0, 0.15, 0xf2c14e], [0.85, -0.05, 0x3a86ff]]) b.bx(fx - 0.315, F + my, fz + mz, 0.01, 0.07, 0.07, c, 0, 0);
    b.bx(fx - 0.318, F + 0.95, fz + 0.05, 0.005, 0.22, 0.16, 0xf6f6f2, 0, 0);   // a drawing on it
    // the work bench under the counter window: a thick wooden top on legs, a shelf of crates below; dough, a rolling pin, a
    // tray of chimney cakes, a stack of paper cups
    b.bx(tc, F + 0.84, tz, tw, 0.07, 0.56, 0xc49a68, 0, 0.04);
    for (const lx of [tx0 + 0.06, tx1 - 0.06]) for (const lz of [tz - 0.22, tz + 0.22]) b.bx(lx, F, lz, 0.07, 0.84, 0.07, 0x8a6440, 0, 0);
    b.bx(tc, F + 0.22, tz, tw - 0.1, 0.03, 0.5, 0x8a6440, 0, 0);
    for (let i = 0; i < 3; i++) { b.bx(tx0 + 0.45 + i * 0.75, F + 0.25, tz, 0.5, 0.26, 0.38, 0xb08850, 0, 0.05); b.bx(tx0 + 0.45 + i * 0.75, F + 0.45, tz, 0.4, 0.06, 0.3, [0xc98634, 0x6b3e26, 0xe0a82e][i], 0, 0.1); }   // crates: chestnuts, potatoes… flour bags
    b.bx(x - 1.2, F + 0.91, tz - 0.05, 0.5, 0.03, 0.34, 0xead2a0, 0, 0.05); b.bx(x - 1.2, F + 0.94, tz - 0.12, 0.42, 0.04, 0.04, 0xa8784a, 0, 0);   // rolled-out dough, the rolling pin
    b.bx(x - 0.45, F + 0.91, tz, 0.5, 0.02, 0.34, 0x8a8f96, 0, 0); for (let i = 0; i < 3; i++) b.bx(x - 0.6 + i * 0.15, F + 0.93, tz, 0.09, 0.09, 0.28, 0xc98634, 0, 0.05);
    for (let i = 0; i < 6; i++) b.bx(x + 0.35, F + 0.91 + i * 0.025, tz + 0.05, 0.09, 0.025, 0.09, 0xf6f4ee, 0, 0);
    b.bx(x + 0.6, F + 0.91, tz - 0.05, 0.2, 0.12, 0.2, 0xb8282a, 0, 0);
    // the ceiling lamp: a cord, an enamel shade, a warm bulb (lit: it does not take the scene's light)
    b.bx(x - 0.2, F + 2.05, z, 0.02, 0.45, 0.02, 0x2a2a2a, 0, 0); b.bx(x - 0.2, F + 1.95, z, 0.34, 0.1, 0.34, 0x3a6a5a, 0, 0);
    // firewood by the stove
    for (let i = 0; i < 7; i++) b.bx(x + 1.72, F + 0.02 + (i % 3) * 0.1, z - 0.15 - Math.floor(i / 3) * 0.12 + (i % 2) * 0.03, 0.34, 0.09, 0.09, pick([0x8a5a32, 0x7a4a2a, 0x9a6a3a]), 0, 0.08);
  }));
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.12), new THREE.MeshBasicMaterial({ color: 0xfff0c0 })); bulb.position.set(x - 0.2, F + 1.9, z); scene.add(bulb);
  // what stands in the way inside
  addBoxCol(kx0, z - 1.45, kx1, z - 0.88, 0.95); addBoxCol(x + 1.29, z + 0.71, x + 1.92, z + 1.42, 1.8);
  addBoxCol(tx0, tz - 0.28, tx1, tz + 0.28, 0.95); addBoxCol(x + 1.54, z - 0.45, x + 1.9, z + 0.05, 0.4);
}

// ---------------------------------------------------------------- the stove: under the chimney, the fire behind its glass door, the pipe up
function buildStove(K, F) {
  const sx = K.x + 1.1, sz = K.z - 0.6;   // (right under the chimney's stub: kiosk voxels i 9…13, k −8…−4)
  scene.add(partMesh((b) => {
    b.bx(sx, F, sz + 0.12, 0.8, 0.012, 0.8, 0x4a4a4e, 0, 0);   // the steel plate on the floor
    for (const lx of [-0.22, 0.22]) for (const lz of [-0.18, 0.18]) b.bx(sx + lx, F, sz + lz, 0.06, 0.12, 0.06, 0x1c1c20, 0, 0);
    b.bx(sx, F + 0.12, sz, 0.56, 0.6, 0.5, 0x2a2a2e, 0, 0.03);   // the cast-iron body
    b.bx(sx, F + 0.72, sz, 0.62, 0.05, 0.56, 0x1c1c20, 0, 0);    // the top plate
    b.bx(sx, F + 0.2, sz + 0.255, 0.4, 0.36, 0.02, 0x3a3a3e, 0, 0);   // the door's frame (the glass: the fire mesh)
    b.bx(sx + 0.17, F + 0.36, sz + 0.275, 0.04, 0.08, 0.03, 0x8a8a8e, 0, 0);   // its latch
    b.bx(sx, F + 0.14, sz + 0.256, 0.3, 0.04, 0.02, 0x1a1a1a, 0, 0);   // the ash slot
    b.bx(sx, F + 0.77, sz - 0.05, 0.15, 2.2 - 0.77 - 0.1 + 0.05, 0.15, 0x1a1a1e, 0, 0);   // the stove pipe up into the chimney
    b.bx(sx, F + 1.3, sz - 0.05, 0.17, 0.04, 0.17, 0x3a3a3e, 0, 0);   // its collar
    b.bx(sx - 0.15, F + 0.77, sz + 0.08, 0.2, 0.14, 0.2, 0x8a8f96, 0, 0); b.bx(sx - 0.15, F + 0.91, sz + 0.08, 0.04, 0.03, 0.04, 0x1a1a1a, 0, 0);   // a kettle on the plate
  }));
  // the fire behind the glass: flames (unlit colours: they glow), flickering
  const fire = new THREE.Group(); fire.position.set(sx, F + 0.24, sz + 0.24); scene.add(fire);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.01), new THREE.MeshBasicMaterial({ color: 0x3a1a08 })); glass.position.set(0, 0.13, 0.015); fire.add(glass);
  const flames = [];
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.01), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffb030 : 0xff6a1a }));
    m.position.set(-0.11 + i * 0.055, 0.08, 0.022); fire.add(m); flames.push(m);
  }
  const embers = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.01), new THREE.MeshBasicMaterial({ color: 0xff3a10 })); embers.position.set(0, 0.03, 0.023); fire.add(embers);
  HUT.fire = { flames, embers, x: sx, z: sz };
  if (Q.level >= 1) { const l = new THREE.PointLight(0xff8a3a, 1.2, 3.2, 1.6); l.position.set(sx, F + 0.45, sz + 0.55); scene.add(l); HUT.light = l; }
  HUT.chimney = [K.x + 1.1, HUT.ky + 4.65, K.z - 0.6];
}

// ---------------------------------------------------------------- every frame
const inHut = (x, z) => Math.abs(x - L.KIOSK.x) < 1.98 && Math.abs(z - L.KIOSK.z) < 1.48;
export const hutFloor = (x, z) => (inHut(x, z) ? 0.1 : 0);   // (the floor boards: 10 cm above the snow – ep5.js)
// is the hut between the camera and Petyus? (then it goes see-through; the camera may be turned to any side: along CAM_OFF)
function hutHides(x, z) {
  const hl = Math.hypot(CAM_OFF.x, CAM_OFF.z), dx = CAM_OFF.x / hl, dz = CAM_OFF.z / hl;
  for (let t = 0.4; t < 9; t += 0.4) { const px = x + t * dx, pz = z + t * dz; if (Math.abs(px - L.KIOSK.x) < 2.3 && Math.abs(pz - L.KIOSK.z) < 1.8) return true; }
  return false;
}
// inside, the always-standing part holds the north and west walls: with the view turned away from the south-east they come
// between the camera and Petyus – then that part goes see-through too
const backWallsFront = () => CAM_OFF.x < -4 || CAM_OFF.z < -4;
export function updateHut5(dt) {
  if (!HUT.parts) return;
  const P = G.petike.pos, inside = inHut(P.x, P.z), cut = inside && !G.fps;
  HUT.inside = inside;
  HUT.parts.roof.visible = HUT.parts.cam.visible = HUT.parts.sign.visible = !cut;
  const want = !G.fps && (inside ? backWallsFront() : hutHides(P.x, P.z)) ? 0.35 : 1;
  HUT.fade += (want - HUT.fade) * Math.min(1, dt * 6);
  const tr = HUT.fade < 0.99; if (HUT.mat.transparent !== tr) { HUT.mat.transparent = tr; HUT.mat.depthWrite = !tr; HUT.mat.needsUpdate = true; }
  HUT.mat.opacity = HUT.fade;
  // the door swings
  const d = HUT.door; if (d) { d.open += (d.want - d.open) * Math.min(1, dt * 5); d.pivot.rotation.y = 1.45 * d.open; }
  // the fire flickers (the flames' heights, the light), the chimney smokes
  const f = HUT.fire, t = G.clockT;
  if (f) {
    f.flames.forEach((m, i) => { const s = 0.6 + 0.4 * Math.abs(Math.sin(t * (7 + i * 1.7) + i * 2)); m.scale.y = s; m.position.y = 0.06 + s * 0.07; });
    f.embers.material.color.setHex(Math.sin(t * 3) > 0 ? 0xff3a10 : 0xe8300c);
    if (HUT.light) HUT.light.intensity = 1.0 + Math.sin(t * 11) * 0.15 + Math.sin(t * 17.3) * 0.1;
  }
  if ((HUT.smokeT -= dt) <= 0 && HUT.chimney) {
    HUT.smokeT = 0.16 + Math.random() * 0.1;
    const [cx, cy, cz] = HUT.chimney;
    if (Math.abs(cx - camTarget.x) < 45 && Math.abs(cz - camTarget.z) < 45) spawnFx(new THREE.Vector3(cx + R(-0.1, 0.1), cy, cz + R(-0.1, 0.1)), new THREE.Vector3(R(0.1, 0.35), R(0.55, 0.85), R(0.05, 0.25)), pick([0x9a9a9e, 0xb4b4b8, 0x8a8a8e, 0xc8c8cc]), R(0.16, 0.28), R(3, 4.2), -0.04);
  }
  if (inside && f && Math.random() < dt * 0.6) soundAt(f.x, f.z, () => sfx.fireCrackle(0.5), 0.6);
}
