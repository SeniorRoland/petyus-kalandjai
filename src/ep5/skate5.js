// Petyus kalandjai – 5. rész: korcsolyázók a befagyott tavon.
// Hat korcsolyázó köröz a jégen, mindenki a maga körén (a tó szabálytalan partját követő, kisebb hurkon), a maga irányában és
// tempójában: a lábak felváltva oldalra löknek, a térd hajlik; ki a karját lengeti, ki hátratett kézzel siklik, a kezdő kitárt
// karral billeg, és időnként elesik (leül a jégre, feltápászkodik). Akit Petyus vagy a szülők útja keresztez, kitér és lassít.
import { scene } from '../scene.js';
import { G } from '../state.js';
import { Actor } from '../actors.js';
import { makePerson } from '../rigs.js';
import { partMesh } from '../world.js';
import { say } from '../ui.js';
import { pick } from '../util.js';
import { damp, dampAngle } from '../util.js';
import { heightAt } from '../ep3/terrain.js';
import * as L from './layout.js';
import { HILL } from './world5.js';
import { pondR } from './terrain5.js';

const R = (a, b) => a + Math.random() * (b - a);
const BLADE = 0.07;   // the skates lift them this much
export const SKATE = { list: [] };
const SKATERS = [
  { name: 'Réka', scale: 0.98, coat: 0xd94f70, f: 0.72, dir: 1, sp: 2.6, arms: 'swing' },
  { name: 'Gábor', scale: 1.05, coat: 0x2f5fa0, f: 0.6, dir: 1, sp: 2.9, arms: 'back' },
  { name: 'Lilla', scale: 0.7, coat: 0xf2c14e, f: 0.5, dir: -1, sp: 2.2, arms: 'swing' },
  { name: 'Tomi', scale: 0.66, coat: 0x3aa35a, f: 0.3, dir: 1, sp: 0.8, arms: 'novice' },
  { name: 'Eszter néni', scale: 0.95, coat: 0x7c3f6e, f: 0.42, dir: -1, sp: 1.8, arms: 'back' },
  { name: 'Ricsi', scale: 0.74, coat: 0xe0782a, f: 0.82, dir: -1, sp: 3.2, arms: 'swing' },
];
const FALL = ['Hoppá!', 'Aúúú…', 'Már megint!', 'Csúszik!'];

// the loop's point at angle φ: the pond's (irregular) outline, shrunk to f
const loopAt = (f, phi) => { const P = L.POND, r = pondR(phi) * f; return [P.x + Math.cos(phi) * P.rx * r, P.z + Math.sin(phi) * P.rz * r]; };

export function buildSkate5() {
  SKATE.list.length = 0;
  for (const o of SKATERS) {
    const rig = makePerson({ scale: o.scale, dress: false, winter: true, shirt: o.coat, pants: pick([0x2b2f38, 0x3c4a5e, 0x1f2430]), longHair: /a$|ter/.test(o.name), hatColor: pick([0xf2f0ea, 0xc0392b, 0x2f7fd6, 0x1f2430]) });
    // the skates: a steel blade on a holder under each boot
    for (const k of rig.knee) k.add(partMesh((b) => { b.bx(0, -0.4 - BLADE, 0.03, 0.045, 0.035, 0.36, 0x8e98a4, 0, 0); b.bx(0, -0.4 - 0.04, -0.07, 0.06, 0.04, 0.07, 0x2a2a2a, 0, 0); b.bx(0, -0.4 - 0.04, 0.13, 0.06, 0.04, 0.07, 0x2a2a2a, 0, 0); }));
    const a = new Actor(rig, o.name); scene.add(rig.root);
    const phi = R(0, 6.28), [x, z] = loopAt(o.f, phi); a.place(x, z, 0);
    SKATE.list.push({ a, o, phi, f: o.f, off: 0, sp: o.sp, ph: R(0, 6), fallT: o.arms === 'novice' ? R(8, 16) : Infinity, down: 0, said: 0 });
  }
}
export const skateBodies = () => SKATE.list.map((s) => s.a);

export function updateSkate5(dt) {
  const others = [G.petike, G.petya, G.angi].filter(Boolean);
  for (const s of SKATE.list) {
    const a = s.a, o = s.o, r = a.rig;
    // a fall (the novice): down on the ice, then up again
    if (s.down > 0) {
      s.down -= dt; a.sitTarget = s.down > 0.8 ? 1 : 0; a.seatH = 0.02; a.seatBase = heightAt(HILL.T, a.pos.x, a.pos.z);
      a.animate(dt, false, 0); for (let i = 0; i < 2; i++) r.sh[i].rotation.z = i ? 0.6 : -0.6;
      a.sync(); r.root.position.y = a.seatBase + (a.sit > 0.05 ? 0 : BLADE);
      continue;
    }
    // someone in the way ahead (Petyus, the parents, another skater): swerve outward / inward, slow down
    const hx = Math.sin(a.heading), hz = Math.cos(a.heading);
    let block = false;
    for (const b of [...others, ...SKATE.list.map((t) => t.a)]) {
      if (b === a) continue;
      const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, ahead = dx * hx + dz * hz, side = Math.abs(dx * hz - dz * hx);
      if (ahead > 0 && ahead < 2.2 && side < 0.9) block = true;
    }
    s.off = damp(s.off, block ? (s.f > 0.55 ? -0.16 : 0.16) : 0, 2.5, dt);
    s.sp = damp(s.sp, block ? o.sp * 0.45 : o.sp, 2, dt);
    // along the loop
    const P = L.POND, rad = (P.rx + P.rz) * 0.5 * (s.f + s.off);
    s.phi += o.dir * s.sp / Math.max(1.5, rad) * dt;
    const [x, z] = loopAt(s.f + s.off, s.phi), dx = x - a.pos.x, dz = z - a.pos.z;
    if (Math.hypot(dx, dz) > 1e-4) a.targetHeading = Math.atan2(dx, dz);
    a.pos.x = x; a.pos.z = z; a.heading = dampAngle(a.heading, a.targetHeading, 8, dt);
    // the pose: knees bent, a leg pushing out to the side in turn
    a.animate(dt, false, 0); a.sitTarget = 0;
    s.ph += dt * (1.6 + s.sp * 0.55);
    const push = Math.sin(s.ph), nov = o.arms === 'novice';
    for (let i = 0; i < 2; i++) { r.hip[i].rotation.x = -0.32; r.knee[i].rotation.x = 0.5; }
    r.hip[0].rotation.z = -0.38 * Math.max(0, push); r.hip[1].rotation.z = 0.38 * Math.max(0, -push);
    r.hip[0].rotation.x += 0.25 * Math.max(0, push); r.hip[1].rotation.x += 0.25 * Math.max(0, -push);   // (the pushing leg a little back)
    r.inner.position.y = -0.04;
    if (o.arms === 'swing') { r.sh[0].rotation.x = 0.55 * push; r.sh[1].rotation.x = -0.55 * push; r.sh[0].rotation.z = -0.15; r.sh[1].rotation.z = 0.15; }
    else if (o.arms === 'back') { for (let i = 0; i < 2; i++) { r.sh[i].rotation.x = 0.55; r.sh[i].rotation.z = i ? -0.12 : 0.12; if (r.fore) r.fore[i].rotation.x = -1.1; } }
    else { const w = Math.sin(G.clockT * 5 + s.ph) * 0.35; r.sh[0].rotation.z = -1.25 + w; r.sh[1].rotation.z = 1.25 + w; r.inner.rotation.z = w * 0.25; }
    a.sync(); r.root.position.y = heightAt(HILL.T, a.pos.x, a.pos.z) + BLADE;
    if (nov && (s.fallT -= dt) <= 0) {
      s.fallT = R(12, 26); s.down = 2.6; r.inner.rotation.z = 0;
      if (Math.hypot(a.pos.x - G.petike.pos.x, a.pos.z - G.petike.pos.z) < 14) say(a, pick(FALL), 1.4);
    }
  }
}
