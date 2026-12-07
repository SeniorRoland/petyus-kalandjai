// Petyus kalandjai – 3. rész: „Fordított túratábla” (9. csibészség).
// A túrakezdésnél álló túratábla tetején sárga irányjelző nyíl van; E – a nyíl elforgatása: az ösvény → a parkoló → a patak
// felé (és vissza). Ha a nyíl rossz felé mutat, a túrakezdéshez érő csoportok megállnak a tábla előtt és tanakodnak („Biztos,
// hogy erre?” – „A tábla szerint!”), aztán elindulnak, amerre a nyíl mutat: körbe a parkolóban, vagy át az erdőn egyenesen
// a patakba (ott nincsenek lépőkövek: gázolnak). Rájönnek, visszajönnek, és indulnak az ösvényen.
//   ★ egy csoport rossz felé indul · ★★ egy csoport a patakba gyalogol · ★★★ egyszerre három csoport tanakodik a táblánál.
import * as THREE from 'three';
import { G } from '../state.js';
import { scene } from '../scene.js';
import { say } from '../ui.js';
import { partMesh } from '../world.js';
import { V3, dampAngle, pick } from '../util.js';
import { soundAt } from '../audio.js';
import { spawnFx } from '../actors.js';
import * as sfx from '../sfx.js';
import { award } from '../mischief.js';
import * as L from './layout.js';
import { heightAt, waterAt } from './terrain.js';
import { HIKE } from './world3.js';
import { findWay, floorAt } from './move3.js';
import { HIKERS, hikerHooks } from './hikers3.js';

const SG = { state: 0, pivot: null, heads: [], stream: null, bank: null, dadT: 0, gx: 0, gz: 0, fx: 0, fz: 0 };
export const SIGN = SG;   // (debugging)
const R = (a, b) => a + Math.random() * (b - a);
const DEBATE = [
  ['Biztos, hogy erre?', 'A tábla szerint!'], ['Ez a tábla eddig nem így állt…', 'Dehogynem! Erre kell menni.'],
  ['Szerintem a térkép fordítva van.', 'A térkép sosincs fordítva!'], ['Én mondtam, hogy balra!', 'Te mindig balra mondod!'],
  ['Kérdezzünk meg valakit?', 'Kit? Itt csak egy kisfiú van.'], ['Nézd, a nyíl! Ott!', 'Jó, jó, látom…'],
];
const KIDS_DEBATE = ['Anya, mikor megyünk már?', 'Én tudom, merre kell menni!', 'Unatkozom…'];

export function buildSigns() {
  const H = L.TRAILHEAD, y = heightAt(HIKE.T, H.x, H.z);
  Object.assign(SG, { state: 0, dadT: 0 });
  // the yellow arrow on a short post over the board's roof (it turns: E)
  if (SG.pivot) SG.pivot.removeFromParent();
  const pv = new THREE.Group(); pv.position.set(H.x, y + 1.7, H.z);
  pv.add(partMesh((b) => {
    b.bx(0, 0, 0, 0.07, 0.42, 0.07, 0x5a3e26, 0, 0.03);                      // the post
    b.bx(0, 0.26, 0.12, 0.05, 0.17, 0.5, 0xf2c230, 0, 0.03);                  // the board (pointing +z)
    b.bx(0, 0.28, 0.4, 0.05, 0.12, 0.08, 0xf2c230, 0, 0); b.bx(0, 0.3, 0.46, 0.05, 0.07, 0.05, 0xf2c230, 0, 0);   // its tip
    b.bx(0, 0.33, 0.08, 0.06, 0.035, 0.28, 0xc0392b, 0, 0); b.bx(0, 0.295, 0.08, 0.06, 0.035, 0.28, 0xf3f1ec, 0, 0); b.bx(0, 0.26, 0.08, 0.06, 0.035, 0.28, 0xc0392b, 0, 0);   // the red-white-red trail mark
  }));
  scene.add(pv); SG.pivot = pv;
  // where the arrow can point: the trail, the car park, the stream (its nearest point to here that has no stepping stones)
  const P = L.PARKING, tr = L.TRAIL[1];
  let best = Infinity; const S = L.STREAM.pts;
  for (let i = 1; i < S.length; i++) for (let u = 0; u <= 1; u += 0.05) {
    const x = S[i - 1][0] + (S[i][0] - S[i - 1][0]) * u, z = S[i - 1][1] + (S[i][1] - S[i - 1][1]) * u;
    if (L.CROSSINGS.some((c) => Math.hypot(c.x - x, c.z - z) < 9) || z > L.BOUNDS.z1 - 3) continue;
    const d = Math.hypot(x - H.x, z - H.z); if (d < best) { best = d; SG.stream = [x, z]; }
  }
  const [sx, sz] = SG.stream, dl = Math.hypot(sx - H.x, sz - H.z); SG.bank = [sx - (sx - H.x) / dl * 2.2, sz - (sz - H.z) / dl * 2.2];
  SG.heads = [Math.atan2(tr[0] - H.x, tr[1] - H.z), Math.atan2((P.x0 + P.x1) / 2 - H.x, (P.z0 + P.z1) / 2 - H.z), Math.atan2(sx - H.x, sz - H.z)];
  pv.rotation.y = SG.heads[0];
  // where the groups stand to read it: in front of the board (it faces its rotation 0.75π)
  SG.fx = Math.sin(Math.PI * 0.75); SG.fz = Math.cos(Math.PI * 0.75); SG.gx = H.x + SG.fx * 1.5; SG.gz = H.z + SG.fz * 1.5;
  hikerHooks.trailhead = atTrailhead; hikerHooks.group = groupTick;
}
// ---------- E at the board (move3.js action3 asks)
export function signAction(p) {
  const H = L.TRAILHEAD;
  if (Math.hypot(p.x - H.x, p.z - H.z) > 1.7) return null;
  const to = ['az ösvény', 'a parkoló', 'a patak'][SG.state];
  return { txt: `E – a túratábla nyilának elforgatása (most: ${to} felé)`, use: turnSign };
}
function turnSign() {
  SG.state = (SG.state + 1) % 3; const H = L.TRAILHEAD;
  soundAt(H.x, H.z, () => sfx.creak(), 0.8);
  say(G.petike, SG.state === 0 ? pick(['Na jó, visszafordítom.', 'Így volt eredetileg.']) : SG.state === 1 ? pick(['Hihi… a kilátó a parkolóban van!', 'Erre, kedves túrázók!']) : pick(['Arra van a kilátó! A patakon át!', 'Hihi… erre a rövidebb!']), 1.8);
  const d = G.petya;
  if (Math.hypot(d.pos.x - H.x, d.pos.z - H.z) < 10 && SG.dadT <= 0) { SG.dadT = 20; setTimeout(() => say(d, pick(['Petyus, nem nyúlunk a táblához!', 'Petyus! Hagyd azt a táblát!', 'Az a tábla nem játék!']), 2.2), 900); }
}
export function signsTick(dt) {
  SG.dadT -= dt;
  if (SG.pivot) SG.pivot.rotation.y = dampAngle(SG.pivot.rotation.y, SG.heads[SG.state] ?? 0, 6, dt);
}

// ---------- the groups (hikers3.js calls these)
// a group arrives at the trailhead, about to turn up the trail: with the arrow wrong, they stop and talk it over
function atTrailhead(g) {
  if (!SG.state || G.mode !== 'play') return false;
  g.st = 'ponder'; g.t = R(12, 15); g.lineT = 0.4; g.li = 0; g.debate = pick(DEBATE);
  g.members.forEach((m, i) => {
    const o = (i - (g.members.length - 1) / 2) * 0.75, x = SG.gx - SG.fz * o + SG.fx * (i % 2) * 0.4, z = SG.gz + SG.fx * o + SG.fz * (i % 2) * 0.4;
    m.path = [[x, z]]; m.face = Math.atan2(L.TRAILHEAD.x - x, L.TRAILHEAD.z - z);
  });
  // whoever is talking it over already: they wait for the newcomers (and the newcomers join in)
  const at = HIKERS.groups.filter((q) => q.st === 'ponder');
  for (const q of at) q.t = Math.max(q.t, 9);
  if (at.length >= 3) { award('r3-tabla', 3); say(G.petike, pick(['Hihihi! Már hárman tanakodnak!', 'Egész túratalálkozó lett!']), 2); }
  return true;
}
function groupTick(g, dt) {
  const lead = g.members[0];
  if (g.st === 'ponder') {
    g.t -= dt;
    if ((g.lineT -= dt) <= 0) {   // the debate: two of them, by turns (the kids have their own worries)
      g.lineT = R(2.2, 2.8);
      const kid = g.members.find((m) => m.kid);
      if (kid && g.li === 2) say(kid.a, pick(KIDS_DEBATE), 2);
      else { const who = g.members[g.li % Math.min(2, g.members.length)]; say(who.a, g.li < 2 ? g.debate[g.li] : pick(g.kind === 'old' && g.li === 3 ? ['A botommal mutatom: ERRE!', 'Hát a nyíl erre mutat, nem?'] : ['Jó, menjünk.', 'Hát… legyen.', 'Bízzunk a táblában!']), 2.2); }
      g.li++;
    }
    if (g.t > 0) return;
    if (!SG.state) { g.st = 'walk'; for (const m of g.members) { m.path = null; m.face = null; } return; }   // (meanwhile it was turned back)
    goAstray(g, SG.state);
    return;
  }
  if (g.st === 'astray') {
    if (g.way === 2 && !g.wet && g.members.some((m) => waterAt(HIKE.T, m.a.pos.x, m.a.pos.z) > floorAt(m.a.pos.x, m.a.pos.z) + 0.05)) {
      g.wet = true; const m = g.members.find((q) => waterAt(HIKE.T, q.a.pos.x, q.a.pos.z) > floorAt(q.a.pos.x, q.a.pos.z) + 0.05);
      say(m.a, m.kid ? pick(['Juhú, pancsolunk!', 'Vizes lett a cipőm! Hihi!']) : pick(['Hé! Itt nincs is híd!', 'Ez a patak! Hol a kilátó?!', 'A zoknim! Az új zoknim!']), 2.4);
      soundAt(m.a.pos.x, m.a.pos.z, () => sfx.splash(0.8), 1); for (let i = 0; i < 10; i++) spawnFx(new V3(m.a.pos.x, floorAt(m.a.pos.x, m.a.pos.z) + 0.2, m.a.pos.z), new V3((Math.random() - 0.5) * 2, 1.5 + Math.random(), (Math.random() - 0.5) * 2), 0x9cc8e8, 0.04, 0.6, 9);
      award('r3-tabla', 2);
    }
    if (!g.backSaid && lead.path && lead.path.length <= g.backN) { g.backSaid = true; say(lead.a, g.way === 1 ? pick(['Ez a parkoló… megint?!', 'Körbe-körbe járunk!']) : pick(['Ez biztos nem a kilátó…', 'Na jó, vissza a táblához!']), 2.4); }
    if (g.members.every((m) => !(m.path && m.path.length) && !(m.hold > 0))) {
      g.st = 'walk'; g.dir = 1; g.s = 0; g.greeted = false; for (const m of g.members) m.face = null;
      say(lead.a, pick(['Na jó. Akkor most az ösvényen!', 'Legközelebb a térképet nézzük.', 'Ki fordította el azt a táblát?!']), 2.4);
    }
  }
}
function goAstray(g, way) {
  const pts = way === 1
    ? (() => { const P = L.PARKING; return [[P.x1 - 1.5, P.z0 + 2], [P.x0 + 3, P.z0 + 1.5], [P.x0 + 1.5, (P.z0 + P.z1) / 2], [P.x0 + 3, P.z1 - 1.5], [P.x1 - 2, P.z1 - 2]]; })()
    : [SG.bank, [SG.stream[0] + (SG.stream[0] - SG.bank[0]) * 0.4, SG.stream[1] + (SG.stream[1] - SG.bank[1]) * 0.4]];
  // the way: leg by leg, walkable (round the trees, the cars); into the water: the last step straight
  const out = []; let [cx, cz] = [SG.gx, SG.gz];
  pts.forEach(([x, z], i) => { const w = way === 2 && i === pts.length - 1 ? [[x, z]] : findWay(cx, cz, x, z) || [[x, z]]; out.push(...w); [cx, cz] = [x, z]; });
  const back = [...out.slice(0, -1).reverse(), [SG.gx, SG.gz]];
  g.st = 'astray'; g.way = way; g.wet = false; g.backSaid = false; g.backN = back.length;
  g.members.forEach((m, i) => { m.path = [...out, ...back].map((p) => [p[0], p[1]]); m.hold = i * 1.1; m.face = null; });
  say(g.members[0].a, pick(['A tábla szerint erre!', 'Gyerünk, a nyíl arra mutat!', 'Akkor induljunk!']), 2);
  award('r3-tabla', 1);
}
