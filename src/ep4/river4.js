// Petyus kalandjai – 4. rész: a folyó élete. A részletes halmodell (`fishModel`: ponty, keszeg, csuka, harcsa, hekk – és
// sütve, rántva: aranybarna) – ezt használja a haltartó teknő, a sütőlap és a horgászok fogása is (fryer4.js, life4.js);
// halak a folyóban: kis halak rajokban a part közelében (ha valaki a vízbe lép, szétrebbennek), nagy pontyok és harcsák
// lent, időnként egy nagy hal kiugrik (csobbanás, gyűrűző víz); egy csónak a horgászó bácsival (evez, megáll, pecázik, evez
// tovább) és egy kis sétahajó, a „Csepel” (fehér, kék csíkos, kabinnal, zászlóval, nyomában hab), lassan fel-alá jár.
import * as THREE from 'three';
import { handEnd, reachArm } from '../ik.js';
import { G } from '../state.js';
import { camTarget, scene } from '../scene.js';
import { Actor, spawnFx } from '../actors.js';
import { makePerson } from '../rigs.js';
import { partMesh } from '../world.js';
import { V3, clamp, damp, dampAngle } from '../util.js';
import { soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import * as L from './layout.js';

const R = (a, b) => a + Math.random() * (b - a);
const pickOf = (a) => a[Math.floor(Math.random() * a.length)];
export const RIVER4 = { schools: [], big: [], ripples: [], boat: null, ship: null };

// ---------------------------------------------------------------- the fish model (nose +z, length 1 → scaled to `len` m)
const KINDS = {
  //       body      back      belly     fins
  carp:  [0xb08a3a, 0x6a5a2a, 0xe0c890, 0xa0603a],   // ponty: bronze-gold
  bream: [0xc2c9cc, 0x7a8a90, 0xeef0f0, 0x9aa4a8],   // keszeg: silver, deep-bodied
  hake:  [0xb8c0c4, 0x6f7c84, 0xe8ecee, 0x8a949a],   // hekk
  pike:  [0x7a8a4a, 0x4a5a2a, 0xe0e0c0, 0x8a7a3a],   // csuka: green, spotted, long
  cat:   [0x4e4c3e, 0x2e2e26, 0xc8c0a8, 0x3a382e],   // harcsa: dark, flat head, whiskers
  fried: [0xc98a3a, 0xa86a28, 0xd9a04a, 0x8a5420],   // rántott hal: golden brown, crumbs
};
export function fishModel(kind = 'carp', len = 0.3) {
  const [body, back, belly, fin] = KINDS[kind] || KINDS.carp, fried = kind === 'fried';
  const tall = kind === 'bream' ? 1.35 : kind === 'pike' || kind === 'cat' ? 0.8 : 1, J = fried ? 0.1 : 0.04;   // (J: the shading jitter – scales, crumbs)
  const m = partMesh((b) => {
    const H = (h) => h * tall;
    b.bx(0, -H(0.1), 0.39, 0.13, H(0.19), 0.22, body, 0, J);                    // the head
    b.bx(0, -H(0.13), 0.14, 0.17, H(0.26), 0.3, body, 0, J);                    // the front of the body (the deepest)
    b.bx(0, -H(0.1), -0.12, 0.14, H(0.2), 0.24, body, 0, J);                    // the back of the body
    b.bx(0, -H(0.05), -0.31, 0.07, H(0.1), 0.14, body, 0, J);                   // the tail's stem
    b.bx(0, H(0.09), 0.05, 0.11, 0.035, 0.52, back, 0, J);                      // the dark back
    b.bx(0, -H(0.14), 0.12, 0.14, 0.03, 0.42, belly, 0, J * 0.5);              // the pale belly
    b.bx(0, H(0.12), kind === 'pike' ? -0.2 : 0.02, 0.018, H(0.09), kind === 'pike' ? 0.12 : 0.24, fin, 0, 0.02);   // the dorsal fin
    b.bx(0, -H(0.2), -0.14, 0.018, H(0.06), 0.1, fin, 0, 0.02);                 // the anal fin
    b.bx(0, 0.0, -0.45, 0.018, H(0.15), 0.12, fin, 0, 0.03);                    // the tail: the upper lobe…
    b.bx(0, -H(0.15), -0.45, 0.018, H(0.15), 0.12, fin, 0, 0.03);               // …and the lower
    b.bx(0, -H(0.02), -0.4, 0.02, H(0.04), 0.05, body, 0, 0);                   // (the fork's notch filled to the stem)
    for (const s of [-1, 1]) {
      b.bx(s * 0.095, -H(0.1), 0.23, 0.05, 0.015, 0.08, fin, 0, 0.02);          // the pectoral fins
      b.bx(s * 0.066, -H(0.07), 0.29, 0.006, H(0.13), 0.012, back, 0, 0);       // the gill line
      if (!fried) { b.bx(s * 0.066, H(0.0), 0.43, 0.006, 0.05, 0.05, 0xf2f0e6, 0, 0); b.bx(s * 0.07, H(0.01), 0.44, 0.006, 0.03, 0.03, 0x111111, 0, 0); }   // the eye
      else b.bx(s * 0.066, H(0.01), 0.43, 0.006, 0.035, 0.035, 0x5a3412, 0, 0);
      if (kind === 'cat') b.bx(s * 0.05, -H(0.06), 0.56, 0.01, 0.01, 0.16, 0x2e2e26, 0, 0);   // the whiskers
      if (kind === 'pike') for (let k = 0; k < 4; k++) b.bx(s * 0.071, -H(0.05) + (k % 2) * 0.04, -0.15 + k * 0.1, 0.004, 0.03, 0.04, 0xd8d8a0, 0, 0);   // pale spots
      if (!fried && kind !== 'cat') b.bx(s * 0.086, -H(0.02), 0.1, 0.004, 0.012, 0.36, belly, 0, 0);   // the lateral line
    }
    b.bx(0, -H(0.06), 0.5, kind === 'cat' ? 0.12 : 0.07, 0.025, 0.02, fried ? 0x8a5420 : 0x3a3028, 0, 0);   // the mouth
    if (fried) for (let k = 0; k < 10; k++) b.bx(R(-0.08, 0.08), R(-0.1, 0.1), R(-0.25, 0.4), 0.02, 0.02, 0.02, pickOf([0xe0a84a, 0xb87a30, 0xd49440]), 0, 0);   // the crumbs
  });
  m.scale.setScalar(len); m.userData.kind = kind;
  return m;
}

// ---------------------------------------------------------------- the river's fish
const LV = () => L.RIVER.level;
function ringMesh() {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 24), new THREE.MeshBasicMaterial({ color: 0xe6f0f4, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; return m;
}
export function ripple(x, z, size = 1) {
  const m = ringMesh(); m.position.set(x, LV() + 0.02, z); m.scale.setScalar(0.05); scene.add(m);
  RIVER4.ripples.push({ m, t: 0, size });
}
function splash(x, z, big) {
  for (let i = 0; i < (big ? 14 : 6); i++) spawnFx(new V3(x, LV() + 0.05, z), new V3(R(-1, 1) * (big ? 1.4 : 0.8), R(1.2, 2.6) * (big ? 1.2 : 0.8), R(-1, 1) * (big ? 1.4 : 0.8)), 0xd8ebf2, big ? 0.06 : 0.04, 0.7, 9.8);
  ripple(x, z, big ? 1.6 : 0.8); setTimeout(() => ripple(x, z, big ? 2.4 : 1.2), 250);
  soundAt(x, z, () => (big ? sfx.splash(0.7) : sfx.plop()), big ? 0.9 : 0.6);
}
function buildFish() {
  // small fish in shoals near the bank (just under the surface)
  for (let i = 0; i < 9; i++) {
    const cx = R(-90, 88), cz = L.RIVER.bankZ - R(1.6, 5), kind = pickOf(['bream', 'hake', 'bream']), n = 5 + Math.floor(R(0, 5));
    const sch = { x: cx, z: cz, h: R(0, 6.28), sp: R(0.4, 0.8), turn: 0, fish: [], scare: 0 };
    for (let k = 0; k < n; k++) { const m = fishModel(kind, R(0.13, 0.22)); scene.add(m); sch.fish.push({ m, ox: R(-0.7, 0.7), oz: R(-0.7, 0.7), ph: R(0, 6.28), d: R(0.08, 0.2) }); }
    RIVER4.schools.push(sch);
  }
  // big fish: carps and catfish, slow, deeper (dimly through the water); now and then one jumps
  for (let i = 0; i < 8; i++) {
    const kind = i < 4 ? 'carp' : i < 6 ? 'cat' : 'pike', len = kind === 'cat' ? R(0.8, 1.3) : kind === 'pike' ? R(0.6, 0.9) : R(0.45, 0.75);
    const m = fishModel(kind, len); scene.add(m);
    RIVER4.big.push({ m, kind, len, x: R(-90, 90), z: L.RIVER.bankZ - R(3, 10), h: R(0, 6.28), sp: R(0.25, 0.5), turn: 0, deep: R(0.3, 0.55), jump: null, t: R(8, 40) });
  }
}
const inWater = (x, z) => z < L.RIVER.bankZ - 1.2 && z > L.BOUNDS.z0 + 1 && x > L.BOUNDS.x0 + 2 && x < L.BOUNDS.x1 - 2;
function wade(a) { return a && a.pos.z < L.RIVER.bankZ - 0.3; }   // (someone in the water)
function fishTick(dt) {
  const kid = G.petike, splashy = wade(kid) || wade(G.petya) || wade(G.angi);
  for (const s of RIVER4.schools) {
    const far = Math.hypot(s.x - camTarget.x, s.z - camTarget.z) > 45;
    for (const f of s.fish) f.m.visible = !far;
    if (far) continue;
    // the shoal wanders (turning off the bank and the deep), darts off when someone wades close
    s.turn += R(-1.5, 1.5) * dt; s.turn *= 0.96; s.h += s.turn * dt;
    if (splashy && Math.hypot(kid.pos.x - s.x, kid.pos.z - s.z) < 3.5) { s.h = Math.atan2(s.x - kid.pos.x, s.z - kid.pos.z); s.scare = 1.2; }
    s.scare -= dt; const sp = s.sp * (s.scare > 0 ? 4 : 1);
    const nx = s.x + Math.sin(s.h) * sp * dt, nz = s.z + Math.cos(s.h) * sp * dt;
    if (nz > L.RIVER.bankZ - 1.2 || nz < L.RIVER.bankZ - 7 || Math.abs(nx) > 95) s.h += Math.PI * 0.7; else { s.x = nx; s.z = nz; }
    for (const f of s.fish) {
      f.ph += dt * (s.scare > 0 ? 18 : 8);
      const fx = s.x + f.ox + Math.sin(G.clockT * 0.7 + f.ph * 0.1) * 0.2, fz = s.z + f.oz + Math.cos(G.clockT * 0.6 + f.ph * 0.1) * 0.2;
      f.m.position.set(fx, LV() - f.d, fz); f.m.rotation.set(0, s.h + Math.sin(f.ph) * 0.25, 0);
    }
  }
  for (const b of RIVER4.big) {
    const far = Math.hypot(b.x - camTarget.x, b.z - camTarget.z) > 55; b.m.visible = !far || !!b.jump;
    if (b.jump) {   // out of the water in an arc, wriggling, a big splash going in
      b.jump.t += dt / b.jump.dur; const u = Math.min(1, b.jump.t);
      b.x += Math.sin(b.h) * dt * 1.6; b.z += Math.cos(b.h) * dt * 1.6;
      b.m.position.set(b.x, LV() - 0.1 + Math.sin(u * Math.PI) * b.jump.hgt, b.z); b.m.rotation.set(-Math.cos(u * Math.PI) * 0.9, b.h, Math.sin(u * 25) * 0.25);
      if (u >= 1) { b.jump = null; splash(b.x, b.z, true); }
      continue;
    }
    if (far) continue;
    b.turn += R(-0.8, 0.8) * dt; b.turn *= 0.97; b.h += b.turn * dt;
    const nx = b.x + Math.sin(b.h) * b.sp * dt, nz = b.z + Math.cos(b.h) * b.sp * dt;
    if (!inWater(nx, nz) || nz > L.RIVER.bankZ - 2.5) b.h += Math.PI * 0.6; else { b.x = nx; b.z = nz; }
    b.m.position.set(b.x, LV() - b.deep, b.z); b.m.rotation.set(0, b.h + Math.sin(G.clockT * 3 + b.x) * 0.12, 0);
    if ((b.t -= dt) < 0) {   // a jump (mostly the carps), when he is not too far – else later
      b.t = R(12, 45);
      if (Math.hypot(b.x - camTarget.x, b.z - camTarget.z) < 30) { b.jump = { t: 0, dur: R(0.7, 1.0), hgt: R(0.5, 0.9) * (b.kind === 'cat' ? 0.6 : 1) }; ripple(b.x, b.z, 0.8); soundAt(b.x, b.z, () => sfx.fishFlop(), 0.6); }
    }
  }
  for (let i = RIVER4.ripples.length - 1; i >= 0; i--) {
    const r = RIVER4.ripples[i]; r.t += dt / 1.6;
    r.m.scale.setScalar(0.1 + r.t * r.size); r.m.material.opacity = 0.6 * (1 - r.t);
    if (r.t >= 1) { scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); RIVER4.ripples.splice(i, 1); }
  }
}

// ---------------------------------------------------------------- the rowing boat (an angler in it) and the little cruise ship
function makeRowingBoat() {
  const g = new THREE.Group();
  g.add(partMesh((b) => {
    // the hull, closed at every edge: the walls stand on the bottom (y −0.25) and reach the gunwale (0.28); the bow narrows in
    // overlapping steps to the stem, the transom closes the stern – the walls run into it, nothing meets edge to edge
    const HULL = 0x3a6a46, FLOOR = 0x2f5a3a, RAIL = 0x7a5c3c, TOP = 0.28, WH = TOP + 0.25;
    const part = (hw, z0, z1) => {   // a section of the hull: its floor, its two walls, their gunwale
      const zc = (z0 + z1) / 2, d = z1 - z0;
      b.bx(0, -0.25, zc, hw * 2, 0.12, d, FLOOR, 0, 0.03);
      for (const sd of [-1, 1]) { b.bx(sd * (hw - 0.06), -0.25, zc, 0.12, WH, d, HULL, 0, 0.03); b.bx(sd * (hw - 0.06), TOP, zc, 0.14, 0.05, d, RAIL, 0, 0.02); }
    };
    part(0.58, -1.52, 1.02); part(0.48, 0.98, 1.27); part(0.37, 1.23, 1.5); part(0.25, 1.46, 1.68);
    b.bx(0, -0.25, 1.7, 0.26, WH + 0.06, 0.12, HULL, 0, 0.03); b.bx(0, TOP + 0.06, 1.7, 0.28, 0.04, 0.14, RAIL, 0, 0.02);   // the stem
    b.bx(0, -0.25, -1.52, 1.16, WH, 0.1, HULL, 0, 0.03); b.bx(0, TOP, -1.52, 1.18, 0.05, 0.12, RAIL, 0, 0.02);           // the transom
    b.bx(0, 0.06, 0.1, 0.96, 0.05, 0.3, 0x8a6a44, 0, 0.02); b.bx(0, 0.06, -1.1, 0.96, 0.05, 0.3, 0x8a6a44, 0, 0.02);   // the thwarts (seats)
    b.bx(0.25, -0.13, 0.9, 0.3, 0.24, 0.3, 0x5a5f66, 0, 0.02); b.bx(0.25, 0.11, 0.9, 0.32, 0.03, 0.02, 0x2a2a2a, 0, 0);   // a bucket
    b.bx(-0.3, -0.13, 0.95, 0.12, 0.12, 0.4, 0x2a3a6a, 0, 0.02);                            // the tackle box
  }));
  const oars = [];
  for (const s of [-1, 1]) {   // the oars: pivots on the gunwale (rowlocks)
    const p = new THREE.Group(); p.position.set(s * 0.56, 0.32, 0.1); g.add(p);
    p.add(partMesh((b) => { b.bx(s * 0.75, -0.02, 0, 1.6, 0.04, 0.04, 0xb89a6a, 0, 0); b.bx(s * 1.5, -0.04, 0, 0.36, 0.02, 0.14, 0xa08050, 0, 0); b.bx(-s * 0.2, -0.02, 0, 0.3, 0.05, 0.05, 0x8a6a44, 0, 0); }));
    const grip = new THREE.Object3D(); grip.position.set(-s * 0.28, 0, 0); p.add(grip); p.userData.grip = grip;   // (where his hand holds it: ik.js)
    oars.push(p);
  }
  // the fishing rod (when he stops): from his hands out over the side
  const rod = new THREE.Group(); rod.add(partMesh((b) => { b.bx(0, 0, 1.1, 0.025, 0.025, 2.2, 0x2a2a2a, 0, 0); b.bx(0, -0.01, 0.12, 0.04, 0.04, 0.24, 0x6a4a2a, 0, 0); b.bx(0.03, -0.03, 0.3, 0.05, 0.06, 0.06, 0x8a8f96, 0, 0); }));   // (the butt at the origin: in his hands)
  rod.position.set(0.12, 0.52, -0.32); rod.rotation.set(-0.45, Math.PI * 0.62, 0, 'YXZ'); rod.visible = false; g.add(rod);
  rod.userData.hands = [new THREE.Object3D(), new THREE.Object3D()]; rod.userData.hands[0].position.set(0, 0, 0.08); rod.userData.hands[1].position.set(0, 0, 0.2); rod.add(...rod.userData.hands);
  return { g, oars, rod };
}
function makeShip() {
  const g = new THREE.Group();
  g.add(partMesh((b) => {
    b.bx(0, -0.5, 0, 2.6, 0.9, 9, 0xf2f2ee, 0, 0.01);                                       // the hull
    b.bx(0, -0.55, 4.6, 1.6, 0.85, 0.6, 0xf2f2ee, 0, 0.01); b.bx(0, -0.5, 5.0, 0.8, 0.8, 0.4, 0xf2f2ee, 0, 0.01);   // the bow, narrowing
    b.bx(0, -0.55, 0, 2.62, 0.18, 9.02, 0x23408a, 0, 0); b.bx(0, -0.15, 0, 2.62, 0.08, 9.02, 0x23408a, 0, 0);   // the blue stripes
    b.bx(0, -0.62, 0, 2.4, 0.1, 9.6, 0xb03028, 0, 0);                                       // the red waterline
    b.bx(0, 0.4, -0.6, 2.2, 1.4, 5.4, 0xf6f6f2, 0, 0.01);                                   // the cabin
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) b.bx(s * 1.11, 0.9, -3.0 + k * 0.9, 0.02, 0.5, 0.6, 0x5a7a96, 0, 0.02);   // its windows
    b.bx(0, 1.8, -0.6, 2.4, 0.08, 5.8, 0x23408a, 0, 0);                                      // the cabin's roof
    b.bx(0, 1.88, 1.2, 1.4, 0.9, 1.4, 0xf6f6f2, 0, 0.01); b.bx(0, 2.4, 1.92, 1.2, 0.3, 0.02, 0x5a7a96, 0, 0);   // the wheelhouse
    b.bx(0, 2.78, 1.2, 1.6, 0.08, 1.6, 0x23408a, 0, 0);
    for (const s of [-1, 1]) b.bx(s * 1.25, 0.4, 3.2, 0.05, 0.6, 2.0, 0xd8d8d0, 0, 0);       // the bow's rails
    b.bx(0, 0.4, -4.3, 2.4, 0.6, 0.05, 0xd8d8d0, 0, 0);
    b.bx(0, 2.86, 1.2, 0.06, 1.2, 0.06, 0x8a8f96, 0, 0);                                    // the mast…
    b.bx(0, 3.5, 1.0, 0.03, 0.4, 0.5, 0xc8302a, 0, 0); b.bx(0, 3.37, 1.0, 0.03, 0.13, 0.5, 0xf2f2f2, 0, 0); b.bx(0, 3.24, 1.0, 0.03, 0.13, 0.5, 0x2a7a3a, 0, 0);   // …the flag (red-white-green)
    for (const s of [-1, 1]) b.bx(s * 1.32, -0.1, -2.6, 0.06, 0.45, 0.45, 0xe86a2a, 0, 0);   // the lifebuoys
    // the name on its side: a dark plate (the letters are too small to read at this scale)
    for (const s of [-1, 1]) b.bx(s * 1.31, -0.05, 3.3, 0.02, 0.2, 1.2, 0x23408a, 0, 0);
  }));
  // passengers on the open back deck
  const people = [];
  for (let i = 0; i < 4; i++) { const p = new THREE.Group(); p.add(makePerson({ dress: false, shirt: pickOf([0xc0392b, 0x2e86c1, 0x27ae60, 0xf1c40f, 0x8e44ad]), pants: 0x2c3e50, scale: 0.9 }).root); p.position.set(R(-0.8, 0.8), -0.06, -3.6 + R(-0.4, 0.4)); p.rotation.y = R(0, 6.28); g.add(p); people.push(p); }
  return { g, people };
}
// the rowing boat's lane: out beyond the piers' ends (they reach z −34), so it never rows through them
export const BOAT_LANE = L.RIVER.bankZ - 8.7;
// sent somewhere (the anglers' rescue – anglers4.js): along a route of [x, z] points, then it holds there, turned to h
export function boatGoTo(route, h, onArrive) {
  const B = RIVER4.boat; if (!B) return;
  Object.assign(B, { st: 'go', route: route.map((p) => [p[0], p[1]]), hHold: h, onArrive }); B.rod.visible = false;
}
// back to its lane, then rowing up and down again
export function boatRelease() {
  const B = RIVER4.boat; if (!B) return;
  boatGoTo([[B.x, BOAT_LANE]], B.dir > 0 ? Math.PI / 2 : -Math.PI / 2, () => { B.st = 'row'; B.t = R(20, 40); });
}
function rowStroke(B, dt, rest) {   // the oars and the rower's body (rest: the oars still)
  B.ph += dt * 2.2; const stroke = rest ? 0 : Math.sin(B.ph);
  for (let i = 0; i < 2; i++) { const o = B.oars[i]; o.rotation.y = (i ? -1 : 1) * stroke * 0.55; o.rotation.z = rest ? 0 : (i ? 1 : -1) * (Math.cos(B.ph) > 0 ? -0.12 : 0.18); }
  B.man.animate(dt, false, 0); B.man.rig.inner.rotation.x = -stroke * 0.32 + 0.05;
  holdOars(B);
  return stroke;
}
function buildBoats() {
  // the rowing boat: an old angler in it, rowing along the near water, stopping to fish
  const B = makeRowingBoat(); scene.add(B.g);
  const man = new Actor(makePerson({ dress: false, shirt: 0x3a5a3a, pants: 0x3a3a3a, hat: true, hatColor: 0x6a5a3a, scale: 0.95 }), 'Csónakos bácsi');
  B.g.add(man.rig.root); man.rig.root.position.set(0, -0.32, 0.1); man.rig.root.rotation.y = Math.PI;   // (on the front thwart, facing the stern – as rowers do)
  man.sit = man.sitTarget = 1; man.seatH = 0.43;
  RIVER4.boat = { ...B, man, x: -40, z: BOAT_LANE, h: Math.PI / 2, dir: 1, st: 'row', t: R(15, 30), ph: 0 };
  // the little cruise ship: up and down the far side of the river
  const S = makeShip(); scene.add(S.g);
  RIVER4.ship = { ...S, x: -120, z: L.RIVER.bankZ - 13, h: Math.PI / 2, dir: 1, st: 'go', t: 0, hornT: R(10, 30), wakeT: 0 };
}
// the rower's hands: on the oars' handles (or what else is given – the rod)
const _h = new V3();
// (his arms are straight – a boxy figure has no elbows: the body leans to and fro until the hands reach)
const _e = new V3();
function holdOars(B, ends) {
  const m = B.man, r = m.rig, at = (i) => (ends ? ends[i] : B.oars[1 - i].userData.grip);
  m.ik = m.ik || [null, null];
  const fit = () => { B.g.updateMatrixWorld(true); let e = 0; for (let i = 0; i < 2; i++) { at(i).getWorldPosition(_h); m.ik[i] = reachArm(r, i, _h, m.ik[i]); handEnd(r, i).getWorldPosition(_e); e += _e.distanceTo(_h); } return e; };
  let lean = m.lean ?? r.inner.rotation.x; r.inner.rotation.x = lean; let best = fit();   // (from the last frame's lean: no jumps)
  for (const step of [0.16, 0.08, 0.04]) for (const s of [-1, 1]) {
    const l0 = lean; r.inner.rotation.x = clamp(lean + s * step, -0.7, 0.6); const e = fit();
    if (e < best) { best = e; lean = r.inner.rotation.x; } else r.inner.rotation.x = l0;
  }
  r.inner.rotation.x = m.lean = lean; fit();
}
function boatTick(dt) {
  const B = RIVER4.boat; if (!B) return;
  B.t -= dt;
  if (B.st === 'go') {   // rowing to a spot (faster: someone is in the water)
    const pull = Math.max(0, rowStroke(B, dt * 1.3)), [gx, gz] = B.route[0], dx = gx - B.x, dz = gz - B.z, d = Math.hypot(dx, dz);
    if (d < 0.12) { B.route.shift(); if (!B.route.length) { B.st = 'hold'; const f = B.onArrive; B.onArrive = null; if (f) f(); } }
    else { const st = Math.min(d, (1.0 + pull * 2.0) * dt); B.x += dx / d * st; B.z += dz / d * st; B.hGoal = B.route.length === 1 && d < 1.6 ? B.hHold : d > 0.6 ? Math.atan2(dx, dz) : B.hGoal; }   // (the last bit: turning to lie alongside)
  } else if (B.st === 'hold') rowStroke(B, dt, true);
  else if (B.st === 'row') {
    B.ph += dt * 2.2; const stroke = Math.sin(B.ph), pull = Math.max(0, stroke);
    B.x += B.dir * (0.4 + pull * 0.9) * dt;
    for (let i = 0; i < 2; i++) { const o = B.oars[i]; o.rotation.y = (i ? -1 : 1) * stroke * 0.55; o.rotation.z = (i ? 1 : -1) * (Math.cos(B.ph) > 0 ? -0.12 : 0.18); }
    // he leans forward reaching, pulls back leaning away – his hands on the oars' handles (ik.js; he faces the stern, so his
    // right hand – the −x one – holds the oar on the boat's +x side)
    B.man.animate(dt, false, 0); const r = B.man.rig; r.inner.rotation.x = -stroke * 0.32 + 0.05;
    holdOars(B);
    if (Math.cos(B.ph) > 0.98 && Math.hypot(B.x - camTarget.x, B.z - camTarget.z) < 30) { soundAt(B.x, B.z, () => sfx.wade(), 0.5); for (const s of [-1, 1]) spawnFx(new V3(B.x + s * 1.2, LV() + 0.05, B.z + 0.1), new V3(R(-0.3, 0.3), 0.6, R(-0.3, 0.3)), 0xd8ebf2, 0.035, 0.5, 6); }
    if (B.x > 50 || B.x < -90) { B.dir = B.x > 50 ? -1 : 1; }
    if (B.t < 0) { B.st = 'fish'; B.t = R(20, 45); B.rod.visible = true; }
  } else {   // fishing: the oars in, the rod out, now and then a tug
    for (let i = 0; i < 2; i++) { B.oars[i].rotation.y = (i ? -1 : 1) * -0.9; B.oars[i].rotation.z = 0; }
    B.rod.rotation.x = -0.45 + Math.sin(G.clockT * 0.8) * 0.03;
    B.man.animate(dt, false, 0); B.man.rig.inner.rotation.x = 0.1; holdOars(B, B.rod.userData.hands);   // (both hands on the rod's butt)
    if (B.t < 0) { B.st = 'row'; B.t = R(20, 40); B.rod.visible = false; }
  }
  B.h = B.st === 'go' ? dampAngle(B.h, B.hGoal ?? B.h, 2, dt) : B.st === 'hold' ? dampAngle(B.h, B.hHold ?? B.h, 2, dt) : dampAngle(B.h, B.dir > 0 ? Math.PI / 2 : -Math.PI / 2, 0.6, dt);
  B.g.position.set(B.x, LV() + 0.12 + Math.sin(G.clockT * 1.4) * 0.03, B.z); B.g.rotation.set(Math.sin(G.clockT * 1.1) * 0.02, B.h, Math.sin(G.clockT * 1.3) * 0.03);
}
function shipTick(dt) {
  const S = RIVER4.ship; if (!S) return;
  // along the river at ~2.2 m/s; at the ferry's rope (x ≈ 58) it turns round in a wide arc, out west it turns in the fog
  if (S.st === 'go') {
    const sp = S.sp || 2.2; S.x += Math.sin(S.h) * sp * dt; S.z += Math.cos(S.h) * sp * dt;   // (S.sp: the captain shows off – ship4.js)
    if ((S.dir > 0 && S.x > 52) || (S.dir < 0 && S.x < -125)) { S.st = 'turn'; S.turnTo = S.dir > 0 ? -Math.PI / 2 : Math.PI / 2; S.turnSign = S.dir > 0 ? 1 : -1; S.dir = -S.dir; S.turned = 0; }
  } else {   // (always round through the far side: heading −z)
    S.h += S.turnSign * 0.35 * dt; S.turned += 0.35 * dt; S.x += Math.sin(S.h) * 1.5 * dt; S.z += Math.cos(S.h) * 1.5 * dt;
    if (S.turned >= Math.PI) { S.h = S.turnTo; S.st = 'go'; }
  }
  S.z = clamp(S.z, L.BOUNDS.z0 + 2, L.RIVER.bankZ - 8.5);
  S.g.position.set(S.x, LV() + 0.05 + Math.sin(G.clockT * 0.9) * 0.04, S.z); S.g.rotation.set(0, S.h, Math.sin(G.clockT * 0.7) * 0.015);
  for (const p of S.people) p.rotation.y += Math.sin(G.clockT * 0.3 + p.position.x) * dt * 0.3;
  const close = Math.hypot(S.x - camTarget.x, S.z - camTarget.z) < 50;
  if (close && (S.wakeT -= dt) < 0) {   // the foam behind it, the bow wave
    S.wakeT = S.sp > 3 ? 0.05 : 0.12;
    const bx = S.x - Math.sin(S.h) * 4.6, bz = S.z - Math.cos(S.h) * 4.6;
    spawnFx(new V3(bx + R(-0.8, 0.8), LV() + 0.06, bz + R(-0.3, 0.3)), new V3(R(-0.4, 0.4), 0.25, R(-0.4, 0.4)), 0xf2f6f8, 0.09, 1.4, 0.5);
    spawnFx(new V3(S.x + Math.sin(S.h) * 5 + R(-0.6, 0.6), LV() + 0.06, S.z + Math.cos(S.h) * 5), new V3(R(-0.6, 0.6), 0.3, R(-0.6, 0.6)), 0xe6f0f4, 0.06, 0.8, 0.5);
    if (Math.random() < 0.15) ripple(bx, bz, 2.5);
  }
  if (close && !S.noHorn && (S.hornT -= dt) < 0) { S.hornT = R(25, 60); soundAt(S.x, S.z, () => sfx.shipHorn(), 1); }
  if (close && Math.random() < dt * 0.8) soundAt(S.x, S.z, () => sfx.shipEngine(), 0.5);
}

export function buildRiver4() {
  for (const k of ['schools', 'big']) for (const o of RIVER4[k]) for (const f of o.fish || [o]) scene.remove(f.m);
  RIVER4.schools.length = 0; RIVER4.big.length = 0; RIVER4.ripples.length = 0;
  buildFish(); buildBoats();
}
export function updateRiver4(dt) { fishTick(dt); boatTick(dt); shipTick(dt); }
export const boatBodies = () => [];   // (the boats are out on the water: nothing to bump into)
