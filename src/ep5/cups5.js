// Petyus kalandjai – 5. rész: ami a felnőttek kezében van (bögre forralt borral, tea, kávé, kürtőskalács) és ahogy tartják,
// kortyolnak belőle, gőzölög – a szánkódomb (life5.js) és az adventi vásár (market/mlife5.js) embereinek is; és a kinézetük.
import * as THREE from 'three';
import { spawnFx } from '../actors.js';
import { camTarget } from '../scene.js';
import { partMesh } from '../world.js';

const R = (a, b) => a + Math.random() * (b - a);
export const ADULT_LOOKS = [
  { shirt: 0x3d5a80, pants: 0x2b2f38, hair: 0x3a2a1a, hat: true, hatColor: 0xc0392b }, { shirt: 0x8a3a5a, pants: 0x3a3a44, hair: 0x6a4a2a, longHair: true, scale: 0.93 },
  { shirt: 0x4a5a3a, pants: 0x3a3f4a, hair: 0x9a9a9a, glasses: true }, { shirt: 0xd9a03a, pants: 0x2b2f38, hair: 0x1f1a16, longHair: true, scale: 0.92, hat: true, hatColor: 0xf2f0ea },
  { shirt: 0x2f4f7a, pants: 0x4a4a52, hair: 0x5a3825 }, { shirt: 0x7a2a2a, pants: 0x2b2f38, hair: 0xc8a060, longHair: true, scale: 0.94 },
  { shirt: 0x5a6a7a, pants: 0x3c3c48, hair: 0xe8e8e8, hat: true, hatColor: 0x3d405b }, { shirt: 0x3aa35a, pants: 0x2b2f38, hair: 0x2b1d14 },
];

// what they hold: a mug of mulled wine (red, a white band of stars), a mug of tea (white, the tea bag's tag hanging out), a paper
// cup of coffee (kraft, a white lid), a chimney cake in a napkin. Held in the right mitten (rig.fore: the elbow), kept upright
// whatever the arm does (cupTick), tipped to the lips when sipping; the hot drinks steam
const CUPS = {
  bor: (b) => { b.bx(0, -0.07, 0.08, 0.11, 0.13, 0.11, 0xb8282a, 0, 0); b.bx(0, -0.02, 0.08, 0.115, 0.03, 0.115, 0xf6f2ea, 0, 0); for (const x of [-0.03, 0.03]) b.bx(x, -0.015, 0.138, 0.015, 0.015, 0.005, 0xb8282a, 0, 0); b.bx(0, 0.05, 0.08, 0.09, 0.012, 0.09, 0x6a1020, 0, 0); b.bx(0, -0.04, 0.012, 0.03, 0.08, 0.03, 0xb8282a, 0, 0); },
  tea: (b) => { b.bx(0, -0.07, 0.08, 0.11, 0.13, 0.11, 0xf6f4ee, 0, 0); b.bx(0, 0.05, 0.08, 0.09, 0.012, 0.09, 0xc8963a, 0, 0); b.bx(0.05, -0.02, 0.14, 0.004, 0.08, 0.004, 0xe8e0d0, 0, 0); b.bx(0.05, -0.05, 0.142, 0.03, 0.035, 0.006, 0xf2c14e, 0, 0); b.bx(0, -0.04, 0.012, 0.03, 0.08, 0.03, 0xf6f4ee, 0, 0); },
  'kávé': (b) => { b.bx(0, -0.08, 0.08, 0.1, 0.15, 0.1, 0xc8a070, 0, 0); b.bx(0, -0.04, 0.08, 0.106, 0.05, 0.106, 0x3a2a1a, 0, 0); b.bx(0, 0.07, 0.08, 0.11, 0.02, 0.11, 0xf6f6f2, 0, 0); b.bx(0.025, 0.09, 0.1, 0.02, 0.008, 0.02, 0x2a2a2a, 0, 0); },
  'kürtős': (b) => { b.bx(0, -0.12, 0.08, 0.11, 0.3, 0.11, 0xc98634, 0, 0.05); for (let j = 0; j < 5; j++) b.bx(0, -0.08 + j * 0.05, 0.08, 0.115, 0.012, 0.115, 0xa8641e, 0, 0); b.bx(0, -0.13, 0.08, 0.14, 0.07, 0.14, 0xf6f6f2, 0, 0); },
};
const HOT = { bor: true, tea: true, 'kávé': true };
export function holdCup(a, kind) {
  if (a.cup) { a.cup.removeFromParent(); a.cup = null; }
  a.cupKind = kind || null; if (!kind || !a.rig.fore) return;
  const h = new THREE.Group(); h.position.set(0, -0.22, 0); a.rig.fore[0].add(h);   // (the mitten's middle)
  h.add(partMesh(CUPS[kind] || CUPS.tea)); a.cup = h; a.steamT = Math.random() * 0.4;
}
// the arm holding it: forearm forward at the waist; sipping: the elbow up, the hand to the mouth (the arm in towards the chin)
const QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), EU = new THREE.Euler(), VS = new THREE.Vector3();
export function cupArm(a, sip) {
  const r = a.rig; if (!r.fore) return;
  r.sh[0].rotation.x = -0.3 - 0.45 * sip; r.sh[0].rotation.z = 0.5 * sip; r.fore[0].rotation.x = -1.3 - 0.95 * sip;
}
export function cupTick(a, dt, sip = 0) {
  const h = a.cup; if (!h) return;
  a.rig.root.updateMatrixWorld(true);
  h.parent.getWorldQuaternion(QA).invert();
  EU.set(-0.9 * sip, a.heading, 0, 'YXZ'); QB.setFromEuler(EU);   // (upright, facing his way; tipped to the lips while sipping)
  h.quaternion.copy(QA.multiply(QB));
  if (HOT[a.cupKind] && (a.steamT -= dt) <= 0) {
    a.steamT = 0.28 + Math.random() * 0.2;
    if (Math.abs(a.pos.x - camTarget.x) < 18 && Math.abs(a.pos.z - camTarget.z) < 18) {
      h.updateMatrixWorld(true); h.localToWorld(VS.set(R(-0.02, 0.02), 0.09, 0.08));
      spawnFx(VS, new THREE.Vector3(R(-0.04, 0.04), R(0.18, 0.3), R(-0.04, 0.04)), 0xf4f6f8, R(0.035, 0.06), R(1.0, 1.5), -0.05);
    }
  }
}
