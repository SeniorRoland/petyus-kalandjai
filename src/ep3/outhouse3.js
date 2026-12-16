// Petyus kalandjai – 3. rész: a fa WC (budi) a tisztás nyugati szélén, a büfé közelében.
// Deszkaház féltetővel, az ajtaján szív alakú kivágás; az ajtó nyitható-csukható (E az ajtónál – csukva nem lehet bemenni,
// bentről be is lehet csukni). Bent a hátsó fal mellett deszkapad lyukkal és fedéllel: E – leülés (a fedelet felnyitja,
// felálláskor lecsukja), Szóköz – pisilés (a 2. rész pee.js-e: célzás A / D-vel; ami a lyuk mellé megy, a padra vagy a
// padlóra jut). Ha Petyus bent van, a tető eltűnik, a kamera felőli falak és az ajtó áttetszők (belső nézetben nem).
import * as THREE from 'three';
import { CAM_OFF, scene } from '../scene.js';
import { G } from '../state.js';
import { say } from '../ui.js';
import { pick } from '../util.js';
import { addBoxCol, colliders, partMesh, vcMat } from '../world.js';
import { soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { canPee, pee, peeFlushed, startPee } from '../ep2/pee.js';
import * as L from './layout.js';
import { heightAt } from './terrain.js';
import { fp, toggleFps3 } from './fps3.js';
import { sitDown, standUp } from './move3.js';

const W = 0.8, FRONT_H = 2.2, BACK_H = 1.95, DOOR_W = 0.72, DOOR_H = 1.86, BENCH_Z = [-0.74, -0.24], HOLE_Z = -0.49, NP = 11, PW = 2 * W / NP;   // (1.6 m square; the bench along the back wall, facing the door)
const PLANK = 0x9a7048, PLANK2 = 0x86603c, DARK = 0x5e4128, ROOF = 0x5e3b2a;
let doorCol = null;   // (the door's collider: open – the doorway is free)
export const OUT = { x: 0, z: 0, y: 0, door: null, doorCol: null, lid: null, roof: null, fade: [], open: 0, lidOpen: 0, lidWant: 0, inside: false, wc: null, seat: null };

// the heart in the door: the classic curve ((x² + y² − 1)³ − x²y³ ≤ 0), on a 4 cm grid
const heart = (u, v) => { const x = u * 1.25, y = v * 1.25 + 0.25; return (x * x + y * y - 1) ** 3 - x * x * y * y * y <= 0; };

export function buildOuthouse(T) {
  const x0 = L.OUTHOUSE.x, z0 = L.OUTHOUSE.z, y = heightAt(T, x0, z0);
  Object.assign(OUT, { x: x0, z: z0, y, open: 0, lidOpen: 0, lidWant: 0, inside: false, fade: [] });
  const root = new THREE.Group(); root.position.set(x0, y, z0); scene.add(root);
  const roofH = (z) => BACK_H + (FRONT_H - BACK_H) * (z + W) / (2 * W);   // (the roof slopes down to the back)
  // while he is inside, the walls facing the camera (whichever way the view is turned) go see-through; each wall its own material
  const plank = (b, x, z, w, d, h, c) => b.bx(x, 0, z, w, h, d, c, 0, 0.04);
  // the walls are four separate pieces, each hinged at its foot (they can fall outwards: the frog prank – frogwc.js);
  // the floor, the bench (with the hole and the pit) stay
  const hinge = (mesh, px, pz) => { const g = new THREE.Group(); g.position.set(px, 0, pz); mesh.position.set(-px, 0, -pz); g.add(mesh); root.add(g); return g; };
  root.add(partMesh((b) => {
    b.bx(0, 0, 0, 2 * W, 0.04, 2 * W, DARK, 0, 0.03);   // the floor boards
    // the bench along the west wall, its top with the hole, the dark pit below the hole
    b.bx(0, 0, (BENCH_Z[0] + BENCH_Z[1]) / 2, 2 * W - 0.12, 0.41, BENCH_Z[1] - BENCH_Z[0], PLANK2, 0, 0.03);
    for (let i = -18; i <= 18; i++) for (let k = Math.round(BENCH_Z[0] / 0.04); k <= Math.round(BENCH_Z[1] / 0.04); k++) {
      const u = i * 0.04, w = k * 0.04, hx = u / 0.13, hz = (w - HOLE_Z) / 0.15;
      if (hx * hx + hz * hz < 1) continue;
      b.bx(u, 0.41, w, 0.04, 0.04, 0.04, (i + k) % 5 ? PLANK : PLANK2, 0, 0.03);
    }
    b.bx(0, 0.36, HOLE_Z, 0.26, 0.02, 0.3, 0x1c140c, 0, 0);
  }));
  const northMesh = partMesh((b) => {
    for (let i = 0; i < NP; i++) { const x = -W + PW / 2 + i * PW; plank(b, x, -W + 0.03, PW - 0.004, 0.06, BACK_H, i % 2 ? PLANK : PLANK2); }
    b.bx(0.5, 1.1, -W + 0.07, 0.1, 0.12, 0.05, 0xf3f1ec, 0, 0);   // a roll of paper on the wall
  });
  const matN = vcMat.clone(); northMesh.material = matN; const wallN = hinge(northMesh, 0, -W);
  const westMesh = partMesh((b) => { for (let i = 0; i < NP; i++) { const z = -W + PW / 2 + i * PW; plank(b, -W + 0.03, z, 0.06, PW - 0.004, roofH(z), i % 2 ? PLANK2 : PLANK); } });
  const matW = vcMat.clone(); westMesh.material = matW; const wallW = hinge(westMesh, -W, 0);
  const matE = vcMat.clone(), fadeMat = vcMat.clone();   // (fadeMat: the front and the door)
  const eastMesh = partMesh((b) => { for (let i = 0; i < NP; i++) { const z = -W + PW / 2 + i * PW; plank(b, W - 0.03, z, 0.06, PW - 0.004, roofH(z), i % 2 ? PLANK : PLANK2); } });
  eastMesh.material = matE; const wallE = hinge(eastMesh, W, 0);
  const frontMesh = partMesh((b) => {
    const side = (2 * W - DOOR_W) / 2;
    for (const s of [-1, 1]) plank(b, s * (W - side / 2), W - 0.03, side, 0.06, FRONT_H, PLANK2);
    b.bx(0, DOOR_H, W - 0.03, DOOR_W, FRONT_H - DOOR_H, 0.06, PLANK, 0, 0.04);   // over the door
    b.bx(DOOR_W / 2 + 0.04, 1.0, W - 0.08, 0.04, 0.07, 0.05, 0x4a4f55, 0, 0);   // the staple for the inside bolt
  });
  frontMesh.material = fadeMat; const wallS = hinge(frontMesh, 0, W);
  // the outside turn-button (a wooden latch on the frame, beside the door): turned across, the door is shut from outside
  const turn = new THREE.Group(); turn.position.set(DOOR_W / 2 + 0.07, 1.05, 0.04); wallS.add(turn);
  turn.add(partMesh((b) => { b.box(0, 0, 0, 0.04, 0.17, 0.03, DARK, 0, 0); b.box(0, 0, -0.025, 0.03, 0.03, 0.03, 0x3a2a1a, 0, 0); }));
  // the roof: boards sloping to the back, overhanging
  const roof = partMesh((b) => { for (let i = 0; i < 7; i++) { const x = -W - 0.15 + 0.135 + i * 0.29; b.box(x, 0.025, 0, 0.28, 0.05, 2 * W + 0.36, i % 2 ? ROOF : 0x6e4632, 0, 0.03); } });
  roof.position.y = (FRONT_H + BACK_H) / 2 + 0.03; roof.rotation.x = -Math.atan2(FRONT_H - BACK_H, 2 * W);   // (boards front to back, tilted down to the back)
  root.add(roof);
  // the door: hinged on its west edge, opens outwards (to the south); planks, cross bars, the heart cut in it, a wooden latch
  const door = new THREE.Group(); door.position.set(-DOOR_W / 2, 0, 0.005); wallS.add(door);
  const dm = partMesh((b) => {
    const H0 = 1.36, H1 = 1.72;   // the heart's band (built of small cells, with the heart left out)
    for (let i = 0; i < 4; i++) { const x = 0.09 + i * 0.18; b.bx(x, 0.02, 0, 0.175, H0 - 0.02, 0.05, i % 2 ? PLANK : PLANK2, 0, 0.04); b.bx(x, H1, 0, 0.175, DOOR_H - H1, 0.05, i % 2 ? PLANK : PLANK2, 0, 0.04); }
    for (let u = 0; u < 18; u++) for (let v = 0; v < 9; v++) {
      const cx = 0.02 + u * 0.04, cy = H0 + 0.02 + v * 0.04;
      if (heart((cx - DOOR_W / 2) / 0.17, (cy - (H0 + H1) / 2) / 0.17)) continue;
      b.bx(cx, cy - 0.02, 0, 0.04, 0.04, 0.05, Math.floor(cx / 0.18) % 2 ? PLANK : PLANK2, 0, 0.03);
    }
    for (const yy of [0.35, 1.2]) b.bx(DOOR_W / 2, yy, 0.04, DOOR_W - 0.06, 0.1, 0.03, DARK, 0, 0.03);   // the cross bars
    b.bx(DOOR_W - 0.08, 0.95, 0.06, 0.04, 0.12, 0.04, 0x3a2a1a, 0, 0);   // the handle
  });
  dm.material = fadeMat; door.add(dm);
  // the bolt on its inside: an iron bar that slides into the staple when locked
  const bolt = partMesh((b) => b.bx(0, 0, 0, 0.16, 0.035, 0.03, 0x4a4f55, 0, 0)); bolt.position.set(DOOR_W - 0.16, 1.02, -0.035); door.add(bolt);
  const front = { material: fadeMat };
  // the lid over the hole: hinged at the back, lifts up against the wall
  const lidFrame = new THREE.Group(); lidFrame.position.set(0, 0.45, HOLE_Z - 0.19); root.add(lidFrame);   // (its +z: towards the room)
  const lid = new THREE.Group(); lidFrame.add(lid);
  lid.add(partMesh((b) => { b.bx(0, 0, 0.19, 0.34, 0.03, 0.38, PLANK, 0, 0.04); b.bx(0, 0.03, 0.33, 0.08, 0.03, 0.04, DARK, 0, 0); }));
  // colliders: the walls (round the door), the bench, the door (only while shut) – the walls' ones go when they fall
  const n0 = colliders.length;
  addBoxCol(x0 - W, z0 - W, x0 + W, z0 - W + 0.08, 2.2); addBoxCol(x0 - W, z0 - W, x0 - W + 0.08, z0 + W, 2.2); addBoxCol(x0 + W - 0.08, z0 - W, x0 + W, z0 + W, 2.2);
  const side = (2 * W - DOOR_W) / 2; addBoxCol(x0 - W, z0 + W - 0.08, x0 - W + side, z0 + W, 2.2); addBoxCol(x0 + W - side, z0 + W - 0.08, x0 + W, z0 + W, 2.2);
  const wallCols = colliders.slice(n0);
  addBoxCol(x0 - W, z0 + BENCH_Z[0], x0 + W, z0 + BENCH_Z[1], 0.45);
  addBoxCol(x0 - DOOR_W / 2, z0 + W - 0.06, x0 + DOOR_W / 2, z0 + W + 0.02, 2.0); doorCol = colliders[colliders.length - 1]; OUT.wantOpen = false;
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  Object.assign(OUT, { W, root, door, lid, roof, bolt, turn, walls: [wallN, wallW, wallE, wallS], wallCols, roofRest: { y: roof.position.y, rx: roof.rotation.x }, fade: [{ m: matN, n: [0, -1] }, { m: matW, n: [-1, 0] }, { m: matE, n: [1, 0] }, { m: front.material, n: [0, 1] }], locked: false, outLock: false, lockT: 0, knockT: 0, occupant: null, frogIn: false, broken: false });
  // pee.js: this toilet (it faces +z, like the flat's); the pit is the "water", the bench round the hole the "seat"
  // (its group: only lifted to the floor – pee.js works in world x / z, so not the hut's own group, which is moved there too)
  const peeRoot = new THREE.Group(); peeRoot.position.y = y; scene.add(peeRoot);
  OUT.wc = {
    x: x0, z: z0 + HOLE_Z, state: () => (OUT.lidOpen > 0.6 ? 1 : 0), root: peeRoot,   // (it faces the door: +z)
    dims: { thick: 1.5, cz: 0, rx: 0.13, rz: 0.15, hx: 0.1, hz: 0.12, bench: { hx: W - 0.06, z0: BENCH_Z[0] - HOLE_Z, z1: BENCH_Z[1] - HOLE_Z }, ys: { floor: 0.045, seat: 0.455, water: 0.2, bowl: 0.38 } },
    scold: (seat) => { if (Math.hypot(G.petya.pos.x - x0, G.petya.pos.z - z0) < 9) say(G.petya, seat ? 'Petyus! Lepisilted a deszkát?! Ide ülnek mások is!' : 'Mellé ment, mi? Hallom innen is…', 2.8); },
    wet: () => {},
  };
  // the seat over the hole (for sitDown in move3.js: facing the door)
  OUT.seat = { x: x0, z: z0 + HOLE_Z + 0.04, h: 0, seatH: 0.45, base: y, onStand: () => { OUT.lidWant = 0; soundAt(x0, z0, () => sfx.toiletSeat(false), 1); } };
}

const insideAt = (p) => Math.abs(p.x - OUT.x) < W - 0.05 && p.z > OUT.z + BENCH_Z[1] - 0.05 && p.z < OUT.z + W - 0.05;
const nearDoorIn = (p) => p.z > OUT.z + W - 0.45;   // (inside, the front part: the door's actions)
const atDoor = (p) => Math.abs(p.x - OUT.x) < 0.6 && p.z > OUT.z + W - 0.05 && p.z < OUT.z + W + 1.0;
export function setDoor(open, slam = false) {
  OUT.wantOpen = open; soundAt(OUT.x, OUT.z + W, () => (slam ? sfx.slam() : open ? sfx.doorOpen(0.8) : sfx.doorClose(0.8)), 1);
  if (slam) OUT.open = Math.max(OUT.open, 0.6);
  if (doorCol) doorCol.h = open ? -1 : 2.0;   // (open: the doorway is free)
}
function setLock(on) { OUT.locked = on; OUT.lockT = 0; soundAt(OUT.x, OUT.z + W, () => sfx.click(), 1); if (on) say(G.petike, pick(['Foglalt!', 'Bezártam!', 'Na, most nem jön be senki.']), 1.6); }
// the outside turn-button: shut from outside (whoever is in stays in). Did dad see Petyus do it? (the frog prank's ★★★)
export function setOutLock(on, quiet = false) {
  OUT.outLock = on; if (!quiet) soundAt(OUT.x, OUT.z + W, () => sfx.click(), 1);
  if (on) { const d = G.petya, p = G.petike.pos, dist = Math.hypot(d.pos.x - p.x, d.pos.z - p.z), look = Math.atan2(p.x - d.pos.x, p.z - d.pos.z) - d.heading; OUT.lockSeen = dist < 14 && Math.cos(look) > 0.35; }
}
// the outhouse is free for a hiker: nobody in, not shut, not broken, Petyus not inside
export const outhouseFree = () => !OUT.occupant && !OUT.locked && !OUT.outLock && !OUT.broken && !OUT.inside && OUT.root;
// a jolt (someone banging inside, the frog panic): the hut trembles for a moment
export function shakeOuthouse(a) { OUT.shake = Math.max(OUT.shake || 0, a); }
// what E / F / Space do here (move3.js action3 asks first) – null: nothing here. Inside, where he looks decides: towards the
// door – the door (E open / shut, Space bolt it); towards the bench – E sit down, Space pee (F: let the frog go there)
export function outhouseAction(p, me) {
  if (!OUT.root || OUT.broken) return null;
  if (me.sit === OUT.seat) return { txt: 'E – felállás', use: standUp };
  const inside = insideAt(p), door = atDoor(p), frog = me.carry && me.carry.kind === 'frog';
  if (inside && nearDoorIn(p)) {   // (inside, by the door: the door)
    if (OUT.wantOpen) return { txt: 'E – ajtó becsukása', use: () => setDoor(false) };
    if (OUT.locked) return { txt: 'E – retesz kinyitása', use: () => setLock(false) };
    return { txt: 'E – ajtó kinyitása · Szóköz – bezárás (retesz)', use: () => setDoor(true), kick: () => setLock(true), kickLabel: 'BEZÁRÁS' };
  }
  if (inside) {
    const peeOk = canPee(OUT.wc) || OUT.lidOpen < 0.6;
    return {
      txt: 'E – leülés' + (peeOk ? ' · Szóköz – pisilés' : '') + (frog ? ' · F – a béka elengedése' : ''),
      use: () => { OUT.lidWant = 1; soundAt(OUT.x, OUT.z, () => sfx.toiletSeat(true), 1); sitDown(OUT.seat); },
      kick: peeOk ? () => {
        OUT.lidWant = 1; OUT.lidOpen = 1; OUT.lid.rotation.x = -1.5;
        if (!canPee(OUT.wc)) return;
        startPee(OUT.wc);
        // facing the seat, his back is to the camera: for the peeing, his own eyes (first person), looking down at the hole
        if (!fp.on) { toggleFps3(true, true); OUT.autoFps = true; } fp.yaw = Math.PI; fp.pitch = -0.95;
      } : null,
      kickLabel: 'PISILÉS',
      drop: frog && OUT.onFrogDrop ? OUT.onFrogDrop : null,
    };
  }
  if (door) {
    if (OUT.wantOpen) return { txt: 'E – ajtó becsukása', use: () => setDoor(false) };
    if (OUT.outLock) return { txt: 'E – a retesz elfordítása (kinyitás)', use: () => setOutLock(false) };
    if (OUT.occupant) return { txt: 'E – kopogás · Szóköz – rázárás (retesz)', use: () => { soundAt(OUT.x, OUT.z + W, () => sfx.knock(), 1); setTimeout(() => say(OUT.occupant || G.petike, pick(['Foglalt!', 'Bent vagyok!', 'Mindjárt!']), 1.6), 600); }, kick: () => setOutLock(true), kickLabel: 'RETESZ' };
    return { txt: 'E – ajtó kinyitása · Szóköz – rázárás (retesz)', use: () => setDoor(true), kick: () => setOutLock(true), kickLabel: 'RETESZ' };
  }
  return null;
}
// every frame: the door and the lid swing; inside: the roof off, the near walls see-through; out again: lid down, ready again
export function updateOuthouse(dt) {
  if (!OUT.root) return;
  OUT.open += ((OUT.wantOpen ? 1 : 0) - OUT.open) * Math.min(1, dt * 5); OUT.door.rotation.y = -1.7 * OUT.open;
  OUT.lidOpen += (OUT.lidWant - OUT.lidOpen) * Math.min(1, dt * 6); OUT.lid.rotation.x = -1.5 * OUT.lidOpen;
  const p = G.petike.pos, inside = insideAt(p) || (Math.abs(p.x - OUT.x) < W && Math.abs(p.z - OUT.z) < W);
  if (inside !== OUT.inside) {
    OUT.inside = inside;
    if (!inside) { OUT.lidWant = 0; peeFlushed(); }   // (he went out: the lid down, he can go again next time)
  }
  // the bolt slides, the outside turn-button turns; a jolt shakes the hut; locked in for a while: dad comes and knocks
  OUT.bolt.position.x = DOOR_W - 0.16 + (OUT.locked ? 0.09 : 0);
  if (OUT.autoFps && !pee.on) { OUT.autoFps = false; if (fp.on) toggleFps3(false); }   // (done peeing: back to the top view)
  // the doorway: shut by the door – and while a hiker is inside (open or not), nobody else gets in
  if (doorCol) doorCol.h = OUT.broken || (OUT.wantOpen && !OUT.npcIn) ? -1 : 2.0;
  OUT.turn.rotation.z += ((OUT.outLock ? Math.PI / 2 : 0) - OUT.turn.rotation.z) * Math.min(1, dt * 12);
  if (OUT.shake > 0) { OUT.shake = Math.max(0, OUT.shake - dt * 0.12); const k = OUT.shake; OUT.root.position.x = OUT.x + (Math.random() - 0.5) * k; OUT.root.position.z = OUT.z + (Math.random() - 0.5) * k; OUT.root.rotation.z = (Math.random() - 0.5) * k * 0.6; }
  else if (OUT.root.position.x !== OUT.x) { OUT.root.position.x = OUT.x; OUT.root.position.z = OUT.z; OUT.root.rotation.z = 0; }
  if (OUT.locked && inside) {
    OUT.lockT += dt;
    if (OUT.lockT > 18 && (OUT.knockT -= dt) <= 0) {
      OUT.knockT = 25;
      soundAt(OUT.x, OUT.z + W, () => sfx.knock(), 1);
      if (Math.hypot(G.petya.pos.x - OUT.x, G.petya.pos.z - OUT.z) < 25) {
        say(G.petya, pick(['Petyus! Minden rendben odabent?', 'Petyus, élsz még?', 'Hahó! Jössz már?']), 2.6);
        setTimeout(() => say(G.petike, pick(['Foglalt!', 'Mindjárt!', 'Még nem végeztem!']), 1.8), 1800);
      }
    }
  } else { OUT.lockT = 0; OUT.knockT = 0; }
  const see = inside && !fp.on;
  OUT.roof.visible = !see;
  const hl = Math.hypot(CAM_OFF.x, CAM_OFF.z);
  for (const { m, n } of OUT.fade) {   // (a wall faces the camera: its outward side towards CAM_OFF)
    const t = see && (n[0] * CAM_OFF.x + n[1] * CAM_OFF.z) / hl > 0.15 ? 0.22 : 1;
    if (m.opacity !== t) { m.transparent = t < 1; m.opacity = t; m.depthWrite = t >= 1; m.needsUpdate = true; }
  }
}
export const outhouseLine = () => pick(['Ez egy igazi budi!', 'Hű, de büdös…', 'Van itt papír?']);
