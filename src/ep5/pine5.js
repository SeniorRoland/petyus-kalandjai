// Petyus kalandjai – 5. rész: a 3. csibészség, „Havas fenyő”.
// Egy fenyő törzsénél E: Petyus megrázza; a koronáról lezúdul a hó – a törzs körüli gyűrűbe (a törzs mellett száraz marad), aki
// ott áll, hófehér lesz (hófoltok a ruháján – `splatter` havas színekkel), prüszköl, ugrál, kiabál. A fa 40 mp múlva újra havas.
// Hogy legyen kit: ha Petyus hívja őket (B), a szülők egészen közel jönnek (ep5.js); a fenyves szélén egy fotós néni járja a fákat,
// és mindegyik alatt fényképez egy darabig. Csillagok: ★ apa havas · ★★ apa és anya is (egy rázással vagy külön) · ★★★ apa, anya
// és egy idegen egyetlen rázással.
import * as THREE from 'three';
import { G } from '../state.js';
import { scene } from '../scene.js';
import { Actor, spawnFx } from '../actors.js';
import { makePerson } from '../rigs.js';
import { partMesh } from '../world.js';
import { say } from '../ui.js';
import { pick } from '../util.js';
import { soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { award } from '../mischief.js';
import { setPrompt } from '../activities/drinking.js';
import { splatter } from '../ep3/outfit.js';
import { HILL } from './world5.js';
import { LIFE5, lifeBodies5 } from './life5.js';
import { snowTop } from './terrain5.js';

const R = (a, b) => a + Math.random() * (b - a);
const SNOW_C = [0xf6f9fc, 0xe9eff6, 0xffffff, 0xdde6f0];
export const PN = { empty: new Map(), shake: null, dad: false, mom: false, best: 0, busy: 0, lady: null };

const near = (p) => { let best = null, bd = 1.4; for (const t of HILL.pines) { const d = Math.hypot(p.x - t[0], p.z - t[1]); if (d < bd) { bd = d; best = t; } } return best; };

// ---------------------------------------------------------------- the photographer: from pine to pine along the woods' foot
export function buildPine5() {
  PN.empty.clear(); PN.shake = null; PN.dad = PN.mom = false; PN.best = 0; PN.busy = 0;
  const rig = makePerson({ scale: 0.95, dress: false, winter: true, shirt: 0x3a86a0, pants: 0x2b2f38, longHair: true, hatColor: 0xe8d8b0, scarf: 0xc0392b });
  // her camera (a black box with a lens) in the right mitten
  if (rig.fore) rig.fore[0].add(partMesh((b) => { b.bx(0, -0.36, 0.02, 0.14, 0.09, 0.07, 0x1a1a1a, 0, 0); b.bx(0, -0.335, 0.07, 0.05, 0.05, 0.05, 0x3a3a3a, 0, 0); }));
  const a = new Actor(rig, 'Fotós néni'); a.speed = 1.1; scene.add(rig.root);
  const spots = HILL.pines.filter(([x, z]) => z > -4 && z < 12 && Math.abs(x) > 23 && Math.abs(x) < 50);
  const first = spots[0] || HILL.pines[0]; a.place(first[0] + 1.7, first[1] + 0.6, 0);
  PN.lady = { a, spots, at: first, t: R(10, 16), st: 'snap' };
}
function ladyTick(dt) {
  const L = PN.lady; if (!L) return; const a = L.a;
  if (L.st === 'walk') { if (!a.path) { L.st = 'snap'; L.t = R(12, 20); a.targetHeading = Math.atan2(L.at[0] - a.pos.x, L.at[1] - a.pos.z) + Math.PI; } }
  else if ((L.t -= dt) <= 0) {
    const next = L.spots.filter((t) => t !== L.at && Math.hypot(t[0] - L.at[0], t[1] - L.at[1]) < 18);
    L.at = pick(next.length ? next : L.spots); L.st = 'walk';
    const ang = R(0, 6.28); a.walkTo([[L.at[0] + Math.cos(ang) * 1.7, L.at[1] + Math.sin(ang) * 1.7]], 1.1);
  }
  a.update(dt);
  if (L.st === 'snap') { const r = a.rig; r.sh[0].rotation.x = -1.35; if (r.fore) r.fore[0].rotation.x = -1.2; r.sh[1].rotation.x = -1.1; if (r.fore) r.fore[1].rotation.x = -1.3; r.sh[1].rotation.z = 0.35; a.sync(); }
  a.rig.root.position.y = snowTop(HILL.T, a.pos.x, a.pos.z) - 0.12;
}
export const ladyBodies = () => (PN.lady ? [PN.lady.a] : []);

// ---------------------------------------------------------------- shaking a pine
export function pineInput(dt, me) {
  const a = G.petike;
  if (PN.shake) { PN.shake.t += dt; return true; }
  const t = near(a.pos); if (!t) return false;
  const k = t[0] + ',' + t[1];
  if ((PN.empty.get(k) || 0) > G.clockT) { setPrompt('A fenyőn már nincs hó…'); return false; }
  setPrompt('E – megrázod a fenyőt');
  if (G.usePressed) {
    G.usePressed = false; PN.shake = { t: 0, tree: t, out: false }; PN.empty.set(k, G.clockT + 40);
    a.targetHeading = Math.atan2(t[0] - a.pos.x, t[1] - a.pos.z);
    soundAt(t[0], t[1], () => sfx.leafRustle(), 0.9);
    return true;
  }
  return false;
}
export function shakePose(rig, t) { const w = Math.sin(t * 28) * 0.15; for (let i = 0; i < 2; i++) rig.sh[i].rotation.x = -1.35 + w; rig.hip[0].rotation.x = -0.3; rig.knee[0].rotation.x = 0.3; }

function avalanche(tree) {
  const [x, z, s] = tree, ry = snowTop(HILL.T, x, z), R1 = 2.5 * s;
  for (let i = 0; i < 70; i++) {
    const ang = R(0, 6.28), r = R(0.9, R1), y = ry + R(1.6, 4.6 * s);
    spawnFx(new THREE.Vector3(x + Math.cos(ang) * r * 0.8, y, z + Math.sin(ang) * r * 0.8), new THREE.Vector3(Math.cos(ang) * R(0.2, 0.8), R(-1.5, 0), Math.sin(ang) * R(0.2, 0.8)), pick(SNOW_C), R(0.05, 0.12), R(0.9, 1.5), 7);
  }
  for (let i = 0; i < 16; i++) { const ang = R(0, 6.28), r = R(1, R1); spawnFx(new THREE.Vector3(x + Math.cos(ang) * r, ry + 0.1, z + Math.sin(ang) * r), new THREE.Vector3(R(-0.5, 0.5), R(0.4, 1.1), R(-0.5, 0.5)), 0xf6f9fc, R(0.1, 0.18), R(0.8, 1.3), 1.5); }
  soundAt(x, z, () => { sfx.snowThump(1.4); setTimeout(() => sfx.snowThump(1), 120); }, 1);
  // who was under it (the ring round the trunk; right by the trunk it stays dry)
  const hit = (b) => { const d = Math.hypot(b.pos.x - x, b.pos.z - z); return d > 0.75 && d < R1 + 0.2; };
  const dad = hit(G.petya), mom = hit(G.angi), others = [...lifeBodies5(), ...LIFE5.adults.filter((p) => p.role === 'sit').map((p) => p.a), ...LIFE5.extra, ...ladyBodies()].filter(hit);
  if (dad) { splatter(G.petya.rig, 7, SNOW_C); PN.dad = true; PN.busy = 2.6; G.petya.path = null; G.petya.cheer = 1.6; setTimeout(() => soundAt(G.petya.pos.x, G.petya.pos.z, () => sfx.sneeze(), 1), 500); say(G.petya, pick(['BRRR!! Bement a galléromba!', 'Hapcii! PETYUS!!', 'Jéééj, de hideg!! Hű-hű-hű!']), 2.4); }
  if (mom) { splatter(G.angi.rig, 7, SNOW_C); PN.mom = true; G.angi.cheer = 1.0; setTimeout(() => say(G.angi, dad ? pick(['Hihihi… jaj, engem is!', 'Petyus, te kis betyár!']) : pick(['Ááá, hideg!!', 'Petyus! A nyakamba ment!']), 2.2), 800); }
  else if (dad) setTimeout(() => say(G.angi, pick(['Hihihi! Mint egy hóember, Petya!', 'Hahaha! Ezt le kellett volna filmeznem!']), 2.2), 1200);
  for (const o of others) { splatter(o.rig, 5, SNOW_C); if (Math.random() < 0.8) say(o, pick(['Hé!! Ki volt ez?!', 'Ááá, hideg!', 'Na de kérem!', 'Brrr!']), 1.8); }
  if (dad) { const v = dad && mom && others.length ? 3 : PN.dad && PN.mom ? 2 : 1; if (v > PN.best) { PN.best = v; award('r5-fenyo', v); } }
  else if (mom && PN.dad && PN.best < 2) { PN.best = 2; award('r5-fenyo', 2); }
  if (!dad && !mom && !others.length) setTimeout(() => say(G.petike, pick(['Hupsz… senki nem állt alatta.', 'Puff! Hihi.']), 1.6), 600);
}
export function updatePine5(dt) {
  ladyTick(dt);
  if (PN.busy > 0) PN.busy -= dt;
  const s = PN.shake; if (!s) return;
  if (!s.out && s.t > 0.35) { s.out = true; avalanche(s.tree); }
  if (s.t > 0.7) PN.shake = null;
}
export const pineDadBusy = () => PN.busy > 0;
