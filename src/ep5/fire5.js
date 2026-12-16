// Petyus kalandjai – 5. rész: a tüzek a büfé körül (a tábortűz a rönkpadok közt, a tűzkosarak): lobogó lángok (néhány
// izzó doboz, ami vibrál és táncol), szikrák, füst, pattogás a közelben. A helyük: HILL.fires (world5.js).
import * as THREE from 'three';
import { spawnFx } from '../actors.js';
import { G } from '../state.js';
import { scene } from '../scene.js';
import { V3, pick } from '../util.js';
import { soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { HILL } from './world5.js';

const R = (a, b) => a + Math.random() * (b - a);
const FLAME = [0xffd23a, 0xff9a1f, 0xf0581c];
const mats = FLAME.map((c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.92, depthWrite: false }));
const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);   // (grows from its foot)
export const FIRES = [];

export function buildFires5() {
  FIRES.length = 0;
  for (const f of HILL.fires) {
    const g = new THREE.Group(); g.position.set(f.x, f.y, f.z); scene.add(g);
    const tongues = [];
    // the tongues: an outer ring of red-orange, yellow ones in the middle (the yellow drawn last: in front)
    for (let i = 0; i < 7; i++) {
      const inner = i >= 4, a = i * 2.4, r = inner ? 0.05 : 0.14;
      const m = new THREE.Mesh(box, mats[inner ? 0 : 1 + (i % 2)]); m.renderOrder = inner ? 4 : 3;
      m.position.set(Math.sin(a) * r * f.s, 0, Math.cos(a) * r * f.s);
      tongues.push({ m, w: (inner ? 0.12 : 0.16) * f.s, h: (inner ? 0.42 : 0.34) * f.s, ph: R(0, 6.28), sp: R(7, 12) });
      g.add(m);
    }
    FIRES.push({ ...f, g, tongues, sparkT: R(0, 1), smokeT: R(0, 1), crackT: R(0, 2) });
  }
}
export function updateFires5(dt) {
  const t = G.clockT, P = G.petike.pos;
  for (const f of FIRES) {
    for (const q of f.tongues) {   // flicker: each tongue leaps and shrinks on its own beat, sways in the air
      const k = 0.65 + 0.35 * Math.sin(t * q.sp + q.ph) + 0.15 * Math.sin(t * q.sp * 2.3 + q.ph * 2);
      q.m.scale.set(q.w * (1.1 - k * 0.3), q.h * k, q.w * (1.1 - k * 0.3));
      q.m.rotation.set(Math.sin(t * 3 + q.ph) * 0.12, t * 0.6 + q.ph, Math.cos(t * 2.6 + q.ph) * 0.12);
    }
    const near = Math.abs(P.x - f.x) < 30 && Math.abs(P.z - f.z) < 30;
    if (!near) continue;
    if ((f.sparkT -= dt) <= 0) { f.sparkT = R(0.15, 0.5); spawnFx(new V3(f.x + R(-0.1, 0.1), f.y + 0.3 * f.s, f.z + R(-0.1, 0.1)), new V3(R(-0.3, 0.3), R(1.2, 2.4), R(-0.3, 0.3)), pick([0xffc23a, 0xff8a1a]), 0.035, R(0.6, 1.1), 0.6); }
    if ((f.smokeT -= dt) <= 0) { f.smokeT = R(0.4, 0.8); spawnFx(new V3(f.x + R(-0.08, 0.08), f.y + 0.6 * f.s, f.z + R(-0.08, 0.08)), new V3(R(0.05, 0.25), R(0.5, 0.8), R(-0.1, 0.1)), pick([0x9a9a9e, 0xb4b4b8, 0x86868a]), R(0.12, 0.2), 2.6, -0.1); }
    if ((f.crackT -= dt) <= 0) { f.crackT = R(0.6, 1.8); soundAt(f.x, f.z, () => sfx.fireCrackle(), 0.6); }
  }
}
// the nearest fire to (x, z) – the warmers hold their hands to it
export const nearestFire = (x, z) => FIRES.reduce((b, f) => (!b || Math.hypot(f.x - x, f.z - z) < Math.hypot(b.x - x, b.z - z) ? f : b), null);
