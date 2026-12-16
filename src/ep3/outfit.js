// Petyus kalandjai – 3. rész: túraruha. Petya és Petyus modellje átszínezve (hosszú nadrág, bakancs, kabát vállrésszel,
// hosszú ujjal), és rájuk téve: kötött sapka bojttal (a fej csontján – vele dől), hátizsák (a gerinc csontján) pántokkal,
// tetején feltekert polifoam. A ruha a meglévő voxeleken: a kötött minta a bind-pose helyzetből (mint a pizsama: pajama.js).
import * as THREE from 'three';
import { partMesh } from '../world.js';

export const HIKE_WEAR = {
  petya: { neck: 1.53, jacket: 0x2f5f4c, yoke: 0x1f3b31, pants: 0x4a4f57, boot: 0x5a3a22, sole: 0x2a2420, hat: 0xa83232, pom: 0xf1e9dc, pack: 0x2f4f7a, pack2: 0x22395a, mat: 0x6fae3c, helmet: 0x30343a },
  angi: { neck: 1.52, hand: 0.07, jacket: 0x7c3f6e, yoke: 0x4a2a4a, pants: 0x3a3f4a, boot: 0x6b4226, sole: 0x2a2420, hat: 0xe0a82e, pom: 0xfff4e0, pack: 0x3f6f5a, pack2: 0x2a4a3c, mat: 0xd96a8a, helmet: 0xd94f70, bunZ: -0.165, hatFit: { w: 1, d: 1, h: 0.4, up: 0.035, fwd: 0 } },   // (4. rész; bunZ: her bun – the head's vertices behind it – is put away under the beanie, then the beanie fits the skull)
  petyus: { neck: 1.29, jacket: 0xe0782a, yoke: 0x2a5a8a, pants: 0x3c4a5e, boot: 0x6b4226, sole: 0x2a2420, hat: 0x3a7bd5, pom: 0xffffff, pack: 0xc0392b, pack2: 0x8e2a20, mat: 0xf2c14e, helmet: 0xf2c14e },
};

const skinnedOf = (rig) => { let sm = null; rig.root.traverse((o) => { if (o.isSkinnedMesh) sm = o; }); return sm; };
const boneOf = (sm, n) => sm.skeleton.bones.find((b) => b.name.replace(/^mixamorig:?/, '') === n);

export function dressHike(rig, who) {
  const w = HIKE_WEAR[who], sm = skinnedOf(rig); if (!sm || rig.hikeWear) return;
  rig.hikeWear = true;
  const s = rig.S.scale.y || 1, v = new THREE.Vector3(); rig.root.updateMatrixWorld(true);
  const y0 = rig.root.getWorldPosition(v).y;
  const hipY = (rig.hip[0].getWorldPosition(v).y - y0) / s + 0.06;   // the trousers' top (model units)
  const bootY = (rig.ankleH ?? 0.1) / s + 0.06;
  const C = (h) => new THREE.Color(h), jacket = C(w.jacket), yoke = C(w.yoke), pants = C(w.pants), boot = C(w.boot), sole = C(w.sole);
  rig.boots = []; rig.legs = [];   // the boots' vertices (setWet darkens them), the legs' – boots and trousers (setMuddy)
  rig.root.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.color) return;
    const g = o.geometry, pos = g.attributes.position, col = g.attributes.color;
    if (!g.userData.origColor) g.userData.origColor = col.array.slice();
    const bv = { col, idx: [], base: [] }; rig.boots.push(bv); const lv = { col, idx: [], base: [], y: [] }; rig.legs.push(lv);
    let maxX = 0; for (let i = 0; i < pos.count; i++) maxX = Math.max(maxX, Math.abs(pos.getX(i)));
    const handX = maxX - (w.hand ?? 0.12);   // (Angi's arms are thin: her hands are narrower)
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (y > w.neck + 0.02 || Math.abs(x) > handX) continue;   // the head, the hands: their own
      // a faint knit / fabric grain: the same colour a shade lighter or darker by the voxel
      const k = 0.93 + (((Math.floor(x * 25) * 7 + Math.floor(y * 25) * 13 + Math.floor(z * 25) * 3) % 5) / 5) * 0.12;
      let c;
      if (y < 0.04) c = sole;
      else if (y < bootY) c = boot;
      else if (y < hipY) c = pants;
      else if (y > w.neck - 0.17 || (y > hipY && y < hipY + 0.07)) c = yoke;   // the shoulders and the hem: the second colour
      else c = jacket;
      col.setXYZ(i, c.r * k, c.g * k, c.b * k);
      if (y < bootY) { bv.idx.push(i); bv.base.push(c.r * k, c.g * k, c.b * k); }
      if (y < hipY) { lv.idx.push(i); lv.base.push(c.r * k, c.g * k, c.b * k); lv.y.push(y / hipY); }
    }
    col.needsUpdate = true;
    if (o.userData.dayMat) o.material = o.userData.dayMat;
  });
  addGear(rig, sm, w);
}

// a bone-relative part: built in the root's frame (metres, facing +z), hung on the bone so it moves with it
function hang(rig, bone, mesh) {
  rig.root.updateMatrixWorld(true);
  const world = new THREE.Matrix4().multiplyMatrices(rig.root.matrixWorld, mesh.matrix.compose(mesh.position, mesh.quaternion, mesh.scale));
  const local = new THREE.Matrix4().copy(bone.matrixWorld).invert().multiply(world);
  local.decompose(mesh.position, mesh.quaternion, mesh.scale);
  bone.add(mesh);
  mesh.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
}
// the extent (root frame) of the vertices on the given bones: the head, the torso
function extent(rig, sm, names) {
  const ids = names.map((n) => sm.skeleton.bones.indexOf(boneOf(sm, n))).filter((i) => i >= 0);
  const si = sm.geometry.attributes.skinIndex, P = sm.geometry.attributes.position, v = new THREE.Vector3(), b = new THREE.Box3();
  rig.root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(rig.root.matrixWorld).invert();
  for (let i = 0; i < P.count; i++) if (ids.includes(si.getX(i))) { sm.getVertexPosition(i, v); v.applyMatrix4(sm.matrixWorld).applyMatrix4(inv); b.expandByPoint(v); }
  return b;
}
function addGear(rig, sm, w) {
  // the beanie: over the top of the head (the hair too), a folded brim, a pom-pom
  const head = boneOf(sm, 'Head');
  if (head && w.bunZ != null) {   // (the bun's vertices pulled into the head: its faces vanish – a beanie over a bun looked huge)
    const hi = sm.skeleton.bones.indexOf(head), P = sm.geometry.attributes.position, SI = sm.geometry.attributes.skinIndex;
    for (let i = 0; i < P.count; i++) if (SI.getX(i) === hi && P.getZ(i) < w.bunZ) P.setXYZ(i, P.getX(i) * 0.5, P.getY(i), -0.08);
    P.needsUpdate = true; sm.geometry.computeBoundingBox(); sm.geometry.computeBoundingSphere();
  }
  if (head) {
    const hb = extent(rig, sm, ['Head', 'HeadTop_End']), F = w.hatFit || { w: 1, d: 1, h: 0.42, up: 0, fwd: 0 };
    const cx = (hb.min.x + hb.max.x) / 2, cz = (hb.min.z + hb.max.z) / 2 + F.fwd;
    const W = (hb.max.x - hb.min.x) * F.w + 0.03, D = (hb.max.z - hb.min.z) * F.d + 0.03, H = (hb.max.y - hb.min.y) * F.h, y = hb.max.y - H + 0.02 + F.up;
    const m = partMesh((b) => {
      b.bx(0, 0, 0, W, H, D, w.hat, 0, 0.04);
      b.bx(0, 0, 0, W + 0.012, H * 0.3, D + 0.012, w.hat, 0, 0);   // the brim
      b.bx(0, H, 0, W * 0.7, 0.03, D * 0.7, w.hat, 0, 0.04);
      b.bx(0, H + 0.03, 0, W * 0.32, W * 0.3, W * 0.32, w.pom, 0, 0.03);   // the pom-pom
    });
    m.position.set(cx, y, cz); hang(rig, head, m); rig.beanie = m;
    // the bike helmet (4. rész, on the bike: setHelmet): a rounded shell over the top of the head, vents, a visor, the strap
    const hc = w.helmet ?? 0x2a7bd5, HW = W + 0.06, HD = D + 0.06, HH = (hb.max.y - hb.min.y) * 0.36;
    const hm = partMesh((b) => {
      b.bx(0, 0, 0, HW, HH, HD, hc, 0, 0.05);
      b.bx(0, HH, 0, HW * 0.8, 0.05, HD * 0.86, hc, 0, 0.04);                       // (rounded: a smaller top)
      for (const dx of [-0.3, 0, 0.3]) b.bx(dx * HW, HH + 0.012, 0, HW * 0.1, 0.045, HD * 0.7, 0x1d1d1d, 0, 0);   // the vents
      b.bx(0, HH * 0.15, HD / 2 + 0.02, HW * 0.8, 0.03, 0.06, 0x1d1d1d, 0, 0);     // the visor
      for (const sx of [-1, 1]) b.bx(sx * (HW / 2 + 0.005), -HH * 0.9, 0.02, 0.015, HH * 0.95, 0.03, 0x1d1d1d, 0, 0);   // the strap
    });
    hm.position.set(cx, hb.max.y - HH + 0.03, cz); hang(rig, head, hm); hm.visible = false; rig.helmet = hm;
  }
  // the backpack: on the back of the chest, straps over the shoulders, a sleeping mat rolled on top
  const spine = boneOf(sm, 'Spine2') || boneOf(sm, 'Spine1') || boneOf(sm, 'Spine');
  if (spine) {
    const tb = extent(rig, sm, ['Spine', 'Spine1', 'Spine2']), cx = (tb.min.x + tb.max.x) / 2;
    const tw = tb.max.x - tb.min.x, th = tb.max.y - tb.min.y, PW = tw * 0.78, PH = th * 0.78, PD = Math.max(0.12, tw * 0.36), back = tb.min.z;
    const y = tb.min.y + th * 0.08;
    const m = partMesh((b) => {
      b.bx(0, 0, -PD / 2, PW, PH, PD, w.pack, 0, 0.03);
      b.bx(0, PH * 0.62, -PD / 2 - 0.01, PW + 0.01, PH * 0.4, PD + 0.02, w.pack2, 0, 0.02);   // the lid
      b.bx(0, PH * 0.12, -PD - 0.025, PW * 0.6, PH * 0.34, 0.05, w.pack2, 0, 0.02);          // the front pocket
      for (const sx of [-1, 1]) {
        b.bx(sx * (PW / 2 + 0.025), PH * 0.1, -PD / 2, 0.05, PH * 0.4, PD * 0.7, w.pack2, 0, 0.02);   // the side pockets
        b.bx(sx * PW * 0.3, PH * 0.15, 0.005, 0.045, PH * 0.85, 0.025, 0x2b2b2b, 0, 0);               // the straps (on the back)…
        b.bx(sx * PW * 0.3, PH * 0.95, 0.0, 0.045, 0.03, tb.max.z - back + 0.03, 0x2b2b2b, 0, 0);    // …over the shoulder…
        b.bx(sx * PW * 0.3, PH * 0.35, tb.max.z - back + 0.01, 0.045, PH * 0.62, 0.025, 0x2b2b2b, 0, 0);   // …down the front
      }
      for (let k = 0; k < 5; k++) b.bx(0, PH + 0.005 + Math.sin(k / 4 * Math.PI) * 0.05, -PD / 2 - 0.06 + k * 0.03, PW * 1.05, 0.05, 0.03, w.mat, 0, 0.02);   // the rolled mat
    });
    m.position.set(cx, y, back); hang(rig, spine, m);
    rig.pack = { mesh: m, bone: spine, pos: m.position.clone(), quat: m.quaternion.clone(), scale: m.scale.clone() };   // (the squirrel prank takes it off and puts it back)
  }
}

// on the bike (4. rész): the helmet on, the beanie off – and back
export function setHelmet(rig, on) { if (rig.helmet) rig.helmet.visible = on; if (rig.beanie) rig.beanie.visible = !on; }

// wet boots (k 0…1): darker, a little blue – soaked through
export function setWet(rig, k) {
  if (!rig.boots || Math.abs((rig.wetK ?? 0) - k) < 0.03 && k !== 0) return;
  rig.wetK = k;
  for (const b of rig.boots) {
    for (let n = 0; n < b.idx.length; n++) { const r = b.base[n * 3], g = b.base[n * 3 + 1], bl = b.base[n * 3 + 2]; b.col.setXYZ(b.idx[n], r * (1 - 0.5 * k), g * (1 - 0.45 * k), bl * (1 - 0.3 * k) + 0.05 * k); }
    if (b.idx.length) b.col.needsUpdate = true;
  }
}

// mud splashes on the clothes (4. rész, Tócsafröccs): n brown blots on the torso (front and back) and the legs – on a skinned
// rig hung on the spine / leg bones, on a box figure (makePerson) on its body and leg groups; at most ~16 a person
const MUD_C = [0x4a3520, 0x5a4128, 0x3b2a18, 0x66492c];
export function splatter(rig, n = 5, cols = MUD_C) {   // (cols: the blots' colours – part 5: snow)
  rig.splats = rig.splats || 0; n = Math.min(n, 16 - rig.splats); if (n <= 0) return; rig.splats += n;
  const blot = (w, h, c) => partMesh((b) => { b.bx(0, -h / 2, 0, w, h, 0.012, c, 0, 0); b.bx(w * 0.3, -h * 0.9, 0, w * 0.35, h * 0.5, 0.012, c, 0, 0); });
  const sm = skinnedOf(rig);
  for (let i = 0; i < n; i++) {
    const w = 0.08 + Math.random() * 0.08, h = 0.06 + Math.random() * 0.08, c = cols[i % cols.length], front = Math.random() < 0.6, leg = Math.random() < 0.4;
    const m = blot(w, h, c);
    if (sm) {
      const names = leg ? [Math.random() < 0.5 ? 'RightUpLeg' : 'LeftUpLeg'] : ['Spine', 'Spine1', 'Spine2'], bone = boneOf(sm, names[0]) || boneOf(sm, 'Spine'); if (!bone) continue;
      const bb = extent(rig, sm, names);
      m.position.set(bb.min.x + (bb.max.x - bb.min.x) * (0.15 + Math.random() * 0.7), bb.min.y + (bb.max.y - bb.min.y) * (0.15 + Math.random() * 0.75), front ? bb.max.z + 0.004 : bb.min.z - 0.004);
      if (!front) m.rotation.y = Math.PI;
      hang(rig, bone, m);
    } else {
      if (leg && rig.hip && rig.hip.length) { const hip = rig.hip[i % 2]; m.position.set((Math.random() - 0.5) * 0.1, -0.05 - Math.random() * 0.3, front ? 0.106 : -0.106); if (!front) m.rotation.y = Math.PI; hip.add(m); }
      else { m.position.set((Math.random() - 0.5) * 0.34, 0.95 + Math.random() * 0.38, front ? 0.131 : -0.131); if (!front) m.rotation.y = Math.PI; rig.S.add(m); }
    }
  }
}
// mud on the legs (k: 0…1 – how high it reaches: 0.3 the boots, 1 up to the hips; the colour a muddy brown)
export function setMuddy(rig, k) {
  if (!rig.legs) return; const mud = [0.27, 0.19, 0.12];
  for (const L of rig.legs) {
    for (let n = 0; n < L.idx.length; n++) {
      const m = L.y[n] < k ? 0.75 : 0, r = L.base[n * 3], g = L.base[n * 3 + 1], b = L.base[n * 3 + 2];
      L.col.setXYZ(L.idx[n], r + (mud[0] - r) * m, g + (mud[1] - g) * m, b + (mud[2] - b) * m);
    }
    if (L.idx.length) L.col.needsUpdate = true;
  }
}
// the backpack off (onto the ground at x, y, z, heading h) / back on
export function packOff(rig, x, y, z, h) {
  const P = rig.pack; if (!P) return; const m = P.mesh, sc = rig.root.parent;
  sc.attach(m); m.position.set(x, y + 0.02, z); m.rotation.set(-Math.PI / 2 + 0.2, h, 0); m.scale.setScalar(rig.S.scale.y || 1);
}
export function packOn(rig) { const P = rig.pack; if (!P) return; P.bone.add(P.mesh); P.mesh.position.copy(P.pos); P.mesh.quaternion.copy(P.quat); P.mesh.scale.copy(P.scale); }
// a knitted scarf round the neck, one end down the front (5. rész: dad's – he takes it off when he is warm: snowman5.js).
// On the chest's bone; rig.scarf. Returns the mesh (null: no skinned model)
export function addScarf(rig, color = 0xc0392b) {
  const sm = skinnedOf(rig); if (!sm || rig.scarf) return rig.scarf || null;
  const spine = boneOf(sm, 'Spine2') || boneOf(sm, 'Spine1') || boneOf(sm, 'Spine'); if (!spine) return null;
  // its height: from just below the shoulders' top (Spine2) up to under the chin – its top (y0 + 0.14) never over the head's bottom
  const hb = extent(rig, sm, ['Head']), y0 = Math.min(hb.min.y - 0.155, extent(rig, sm, ['Spine2']).max.y - 0.02);
  // the body where the scarf goes (the neck, the top of the chest – measured, not guessed): the scarf a little outside it all
  // round, so its faces never lie on the jacket's (they flickered, fighting for the same depth)
  const ids = ['Spine2', 'Neck', 'Head', 'RightShoulder', 'LeftShoulder'].map((n) => sm.skeleton.bones.indexOf(boneOf(sm, n))).filter((i) => i >= 0);
  const si = sm.geometry.attributes.skinIndex, P = sm.geometry.attributes.position, v = new THREE.Vector3(), nb = new THREE.Box3();
  rig.root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(rig.root.matrixWorld).invert();
  const hx = (hb.min.x + hb.max.x) / 2, hw = (hb.max.x - hb.min.x) / 2;
  for (let i = 0; i < P.count; i++) if (ids.includes(si.getX(i))) { sm.getVertexPosition(i, v); v.applyMatrix4(sm.matrixWorld).applyMatrix4(inv); if (v.y > y0 - 0.02 && v.y < y0 + 0.17 && Math.abs(v.x - hx) < hw * 1.05) nb.expandByPoint(v); }
  if (nb.isEmpty()) nb.copy(extent(rig, sm, ['Spine2']));
  const cx = (nb.min.x + nb.max.x) / 2, cz = (nb.min.z + nb.max.z) / 2, W = nb.max.x - nb.min.x + 0.05, D = nb.max.z - nb.min.z + 0.05;
  const tb = extent(rig, sm, ['Spine2']), front = Math.max(D / 2, tb.max.z - cz) + 0.02;
  const m = partMesh((b) => {
    b.bx(0, 0, 0, W, 0.11, D, color, 0, 0);
    b.bx(0, 0.1, 0, W - 0.03, 0.04, D - 0.03, color, 0, 0);
    b.bx(W * 0.2, -0.34, front, 0.1, 0.36, 0.035, color, 0, 0);   // the end down the front…
    for (let i = 0; i < 3; i++) b.bx(W * 0.2 - 0.035 + i * 0.035, -0.38, front + 0.01, 0.018, 0.05, 0.02, 0xf6f6f2, 0, 0);   // …its fringe
  });
  m.position.set(cx, y0, cz); hang(rig, spine, m); rig.scarf = m;
  return m;
}
// something on the right shoulder, by the collar – where his own right hand reaches (gags3.js: the bird's dropping; dad wipes it
// off there). On the chest's bone, so it moves with him; false: no skinned model
// mesh: the thing, or a builder (span) => thing – span: the jacket's front and back there ({ front, back }: z from the spot, local)
export function onShoulder(rig, mesh) {
  const sm = skinnedOf(rig); if (!sm) return false;
  const spine = boneOf(sm, 'Spine2') || boneOf(sm, 'Spine1') || boneOf(sm, 'Spine'); if (!spine) return false;
  const tb = extent(rig, sm, ['Spine2']), cx = (tb.min.x + tb.max.x) / 2, x = cx - (tb.max.x - cx) * 0.44;
  // the surface's top there (the shoulder slopes: the torso's and the shoulder bones' vertices round x)
  const ids = ['Spine2', 'RightShoulder', 'LeftShoulder', 'Spine1'].map((n) => sm.skeleton.bones.indexOf(boneOf(sm, n))).filter((i) => i >= 0);
  const si = sm.geometry.attributes.skinIndex, P = sm.geometry.attributes.position, v = new THREE.Vector3();
  rig.root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(rig.root.matrixWorld).invert();
  let top = tb.max.y, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < P.count; i++) if (ids.includes(si.getX(i))) { sm.getVertexPosition(i, v); v.applyMatrix4(sm.matrixWorld).applyMatrix4(inv); if (Math.abs(v.x - x) < 0.04) { top = Math.max(top, v.y); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); } }
  const zc = z0 < z1 ? (z0 + z1) / 2 + 0.02 : 0;
  if (typeof mesh === 'function') mesh = mesh(z0 < z1 ? { front: z1 - zc, back: z0 - zc } : { front: 0.12, back: -0.12 });
  mesh.position.set(x, top + 0.005, zc); mesh.quaternion.identity(); mesh.scale.setScalar(1);
  hang(rig, spine, mesh);
  return mesh;
}
