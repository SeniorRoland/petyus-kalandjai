// Petyus kalandjai – 4. rész: „Dudálj, hajó!”. A kilátó tetején Szóköz – Petyus két kézzel integet és kiabál a sétahajónak;
// ha a hajó nincs túl messze (70 m), a kapitány visszadudál (★), az utasok visszaintegetnek, majd a kapitány „megmutatja”:
// a következő, nyugat felé tartó útján gyorsabban megy, nagy hullámot vet. A hullám a hajó nyomában pár másodperc múlva
// kicsap a partra (habvonal a víz felől, fröccs a parton): aki ott van – a stégek horgászai, a parti horgász (★★), apa (★★★),
// anya, Petyus, a sétálók –, csupa víz lesz. Apa csöpög, didereg, morog (~40 mp).
import { G } from '../state.js';
import { say } from '../ui.js';
import { V3, R, lerp, pick } from '../util.js';
import { soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { spawnFx } from '../actors.js';
import { award } from '../mischief.js';
import * as L from './layout.js';
import { LIFE } from './life4.js';
import { RIVER4, ripple } from './river4.js';
import { soakAngler } from './anglers4.js';
import { SHORE } from './shore4.js';

export const SH = { waveT: 0, cool: 0, show: null, waves: [], run: null, wet: new Map() };
const LV = L.RIVER.level, BANK = L.RIVER.bankZ;
const REACH = 70, WAVE_T = 3.2, HIT_X = 1.8, HIT_Z = BANK + 3;   // (the wave's front: from the ship to the bank in WAVE_T s)

// Petyus's wave on the lookout's top: both arms up, swinging (after his own pose; ep4.js calls this after movePetyus4)
function wavePose(a, t) {
  const r = a.rig, k = Math.sin(t * 10);
  r.sh[0].rotation.set(-2.9, 0, 0.35 + k * 0.35); r.sh[1].rotation.set(-2.9, 0, -0.35 - k * 0.35); a.sync();
}
function honk(S) {
  soundAt(S.x, S.z, () => { sfx.shipHorn(); setTimeout(() => sfx.shipHorn(), 900); }, 1.4);
  for (const p of S.people) p.userData.wave = 4;
  award('r4-hajo', 1);
  setTimeout(() => say(G.petike, pick(['Visszadudált!! Láttad, apa?!', 'HURRÁÁ! Dudált nekem!']), 2), 1600);
  setTimeout(() => say(G.petya, pick(['Na, ez szép volt!', 'Nézd, integetnek is!']), 1.8), 3400);
  SH.show = { said: false };   // (his next pass west: fast, with a big wave)
}

// ---------- every frame (stepEp4, while playing); top: Petyus on the lookout's top
export function shipTick4(dt, top) {
  const S = RIVER4.ship; if (!S) return;
  const K = G.petike; SH.cool = Math.max(0, SH.cool - dt);
  // the wave from the lookout
  if (SH.waveT > 0) { SH.waveT -= dt; wavePose(K, SH.waveT); }
  if (top && G.kickPressed && SH.waveT <= 0) {
    G.kickPressed = false; SH.waveT = 1.8;
    say(K, pick(['HAJÓÓÓ!! HAHÓÓÓ!!', 'DUDÁLJ, HAJÓÓÓ!!', 'KAPITÁNY BÁCSIII!!']), 1.8);
    const d = Math.hypot(S.x - K.pos.x, S.z - K.pos.z);
    if (d < REACH && SH.cool <= 0 && !SH.show) { SH.cool = 40; setTimeout(() => honk(S), 1300); }
    else if (d >= REACH && Math.random() < 0.5) setTimeout(() => say(K, pick(['Túl messze van… nem lát.', 'Majd ha közelebb jön!']), 1.8), 1400);
  }
  for (const p of S.people) if (p.userData.wave > 0) { p.userData.wave -= dt; p.position.y = -0.06 + Math.abs(Math.sin(p.userData.wave * 9)) * 0.12; }   // (the passengers jump and cheer)
  // the show-off pass: westward, fast, the wave following it to the bank
  if (SH.show) {
    if (S.st === 'go' && S.dir < 0 && S.x > -80) {
      if (!SH.show.said) { SH.show.said = true; S.sp = 3.8; S.noHorn = true; SH.run = { angler: 0, dad: false }; soundAt(S.x, S.z, () => sfx.shipEngine(), 1); }
      if (!SH.show.lx || Math.abs(S.x - SH.show.lx) > 1.2) { SH.show.lx = S.x; SH.waves.push({ x: S.x, z0: S.z, t: WAVE_T }); }
    } else if (SH.show.said) { S.sp = 0; S.noHorn = false; SH.show = null; }
  }
  for (let i = SH.waves.length - 1; i >= 0; i--) {
    const w = SH.waves[i]; w.t -= dt;
    const z = lerp(BANK, w.z0, Math.max(0, w.t) / WAVE_T);
    if (Math.random() < dt * 14) spawnFx(new V3(w.x + R(-0.7, 0.7), LV + 0.08, z), new V3(R(-0.2, 0.2), 0.5, R(0.2, 0.6)), 0xf4f8fa, 0.08, 0.7, 3);
    if (w.t <= 0) { SH.waves.splice(i, 1); breaks(w.x); }
  }
  // the soaked: dripping, grumbling
  for (const [a, o] of SH.wet) {
    o.t -= dt; if (o.t <= 0) { SH.wet.delete(a); continue; }
    if ((o.d -= dt) <= 0) { o.d = R(0.15, 0.35); spawnFx(new V3(a.pos.x + R(-0.2, 0.2), a.rig.root.position.y + R(0.4, 1.3), a.pos.z + R(-0.2, 0.2)), new V3(0, -0.5, 0), 0x9fc4dc, 0.03, 0.5, 9); }
    if (a === G.petya && (o.s -= dt) <= 0) { o.s = R(8, 13); say(a, pick(['Brrr…', 'Csuromvizes a nadrágom…', 'Ezek a hajósok…', 'Hapci!']), 1.8); }
  }
}
// the wave breaks on the bank at x: the foam, the splash – who is there gets soaked
function breaks(x) {
  soundAt(x, BANK, () => sfx.splash(1.3), 0.7);
  for (let i = 0; i < 10; i++) spawnFx(new V3(x + R(-1, 1), LV + 0.2, BANK + R(-0.6, 0.8)), new V3(R(-0.5, 0.5), R(2, 3.5), R(0.5, 1.6)), 0xe6f2f8, 0.07, 0.9, 9);
  if (Math.random() < 0.5) ripple(x, BANK - 1, 2);
  const run = SH.run || (SH.run = { angler: 0, dad: false });
  for (const h of LIFE.anglers) {   // (on the piers and on the bank: the wave washes over them)
    if (Math.abs(h.s.x - x) < HIT_X && soakAngler(h)) { run.angler++; spray(h.a.pos); }
  }
  for (const a of [G.petya, G.angi, G.petike, ...SHORE.walkers.map((w) => w.a)]) {
    if (Math.abs(a.pos.x - x) > HIT_X || a.pos.z > HIT_Z || SH.wet.has(a)) continue;
    SH.wet.set(a, { t: 40, d: 0, s: 2.5 }); spray(a.pos);
    if (a === G.petya) { run.dad = true; say(a, pick(['ÁÁÁ!! JÉGHIDEG!!', 'HÉÉÉ!! A HAJÓ!!']), 2); setTimeout(() => say(G.angi, pick(['Hahaha! Petya, csupa víz vagy!', 'Jaj, Petya… hihihi!']), 2), 1800); }
    else if (a === G.angi) say(a, 'Jaj! A cipőm!', 1.6);
    else if (a === G.petike) say(a, 'Hűha, de hideg!', 1.4);
  }
  if (run.angler || run.dad) award('r4-hajo', run.dad && run.angler ? 3 : run.angler ? 2 : 1);
}
function spray(p) { for (let i = 0; i < 8; i++) spawnFx(new V3(p.x + R(-0.3, 0.3), 0.4, p.z + R(-0.3, 0.3)), new V3(R(-1, 1), R(1.5, 3), R(-1, 1)), 0xd8ebf2, 0.06, 0.8, 9); }
