// Petyus kalandjai – 4. rész: „Kacsakaraván”. A halsütő pultjánál gyalog E – a bácsi ad egy zsemlét (🥖, 25 marék morzsa).
// Gyalog Szóköz – morzsát szór maga elé. A vízen úszó vadkacsák 18 m-ről észreveszik, kimásznak a partra, és libasorban
// követik Petyust (mindegyik az előtte haladót, az első Petyust), amíg 45 mp-en belül szórt morzsát (gyalog, a biciklit tolva is); utána visszatotyognak
// a vízre. Ha Petyus apa mellett szór (2 m), a kacsák apát veszik körül, hápognak, csipkedik a cipőjét; apa hessegeti őket.
// ★ legalább 3 kacsa követ · ★★ legalább 4 kacsa körbeveszi apát · ★★★ 5 kacsa libasorban a gát tetején, Petyus biciklin.
import * as THREE from 'three';
import { G } from '../state.js';
import { say, toast } from '../ui.js';
import { V3, R, clamp, damp, dampAngle, pick } from '../util.js';
import { soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { spawnFx } from '../actors.js';
import { award } from '../mischief.js';
import { heightAt } from '../ep3/terrain.js';
import * as L from './layout.js';
import { BIKE } from './world4.js';
import { FAUNA } from './fauna4.js';
import { FRY } from './fryer4.js';
import { handEnd } from '../ik.js';

export const DK = { bread: 0, feedT: 0, line: [], ring: null, crumbs: [], got: 0, roll: null };
const COUNTERS = [[L.FRY_STAND[0], L.FRY_STAND[1] - 1.2]];   // (the frying stand: the customers' side – the kiosk's counter sells chestnuts: chestnut4.js)
const SEE = 18, GAP0 = 1.1, GAP = 0.6, FEED_T = 45, WATER = L.RIVER.level;
const ducks = () => FAUNA.birds.filter((b) => b.kind === 'duck');
const groundY = (x, z) => Math.max(WATER, heightAt(BIKE.T, x, z));

// ---------- the roll in his hand (a little brown loaf on the right hand)
function showRoll(on) {
  const a = G.petike, hand = handEnd(a.rig, 0);
  if (on && !DK.roll) {
    DK.roll = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.08), new THREE.MeshLambertMaterial({ color: 0xc8904a }));
    (hand || a.rig.root).add(DK.roll); DK.roll.position.set(0, hand ? -0.04 : 0.8, hand ? 0.04 : 0.3);
  }
  if (DK.roll) DK.roll.visible = on;
}

// ---------- Petyus on foot (park4.js footActions asks first): the prompt, and E at the counter
export function breadAction(a) {
  if (a.onBike || a.seat) return '';
  const c = COUNTERS.find(([x, z]) => Math.hypot(a.pos.x - x, a.pos.z - z) < 1.8); if (!c) return '';
  if (DK.bread > 5) return '';
  if (G.usePressed) {
    G.usePressed = false; DK.bread = 25; showRoll(true); toast('🥖 Zsemle – <b>Szóköz</b>: morzsaszórás', 4);
    say(a, 'Kérhetek egy zsemlét a kacsáknak?', 1.8);
    setTimeout(() => { const m = FRY.man; say(m || a, pick(['Tessék, fiam! De ne a galamboknak!', 'Itt van, kis barátom! A tegnapi, de a kacsák szeretik.']), 2.2); soundAt(c[0], c[1], () => sfx.pickup(), 0.6); }, 1300);
    return '';
  }
  return 'E – egy zsemlét kérek (a kacsáknak)';
}

// a handful of crumbs ahead of him (Space on foot, ep4.js asks)
function throwCrumbs() {
  const a = G.petike, fx = Math.sin(a.heading), fz = Math.cos(a.heading);
  const x = a.pos.x + fx * 1.2, z = a.pos.z + fz * 1.2;
  DK.bread--; DK.feedT = FEED_T; if (DK.bread <= 0) { showRoll(false); say(a, 'Elfogyott a zsemle!', 1.4); }
  for (let i = 0; i < 12; i++) spawnFx(new V3(a.pos.x + fx * 0.3, a.rig.root.position.y + 1.0, a.pos.z + fz * 0.3), new V3(fx * R(1.2, 2.4) + R(-0.5, 0.5), R(1, 2), fz * R(1.2, 2.4) + R(-0.5, 0.5)), pick([0xe8c890, 0xd8b070, 0xf0dcb0]), 0.035, 0.9, 9);
  DK.crumbs.push({ x, z, n: 6 });
  if (DK.crumbs.length > 8) DK.crumbs.shift();
  // by dad: they go for him
  const P = G.petya;
  if (Math.hypot(P.pos.x - x, P.pos.z - z) < 2.2 && DK.line.length) {
    DK.ring = { t: 9, said: 0 };
    say(P, pick(['Mit csinálsz, Petyus?!', 'Ne az én lábamhoz szórd!']), 1.6);
  }
}

// ---------- every frame (stepEp4, while playing)
export function ducksTick(dt) {
  const a = G.petike;
  if (DK.bread > 0 && G.kickPressed && !a.onBike && !a.seat) { G.kickPressed = false; throwCrumbs(); }
  DK.feedT = Math.max(0, DK.feedT - dt);
  // new followers: ducks on the water that see the crumbs (or him with the roll)
  if (DK.feedT > 0) for (const d of ducks()) {
    if (d.land || Math.hypot(d.x - a.pos.x, d.z - a.pos.z) > SEE) continue;
    d.land = true; d.home = [d.x, d.z]; d.wy = d.y; DK.line.push(d);
    if (Math.random() < 0.6) soundAt(d.x, d.z, () => sfx.quack(), 0.7);
  }
  if (!DK.feedT && DK.line.length) {   // no more bread: back to the water, one by one
    for (const d of DK.line) d.going = true;
    say(a, pick(['Elmennek a kacsák…', 'Sziasztok, kacsák!']), 1.4); DK.line = []; DK.ring = null;
  }
  if (DK.ring && (DK.ring.t -= dt) <= 0) DK.ring = null;
  // move them: the line (each after the one ahead), the ring round dad, or home
  const P = G.petya;
  let prev = a, gap = GAP0, i = 0;
  for (const d of ducks()) {
    if (!d.land) continue;
    let tx, tz, top = 2.6;
    if (d.going) { [tx, tz] = d.home; top = 1.2; }
    else if (DK.ring) { const n = DK.line.length, k = DK.line.indexOf(d), ang = k / n * Math.PI * 2 + G.clockT * 0.4; tx = P.pos.x + Math.sin(ang) * 0.75; tz = P.pos.z + Math.cos(ang) * 0.75; top = 2; }
    else {
      const c = DK.crumbs.find((o) => o.n > 0 && Math.hypot(o.x - d.x, o.z - d.z) < 1.5);   // (a crumb on the way: a peck)
      if (c && !d.peck && Math.random() < dt * 2) { d.peck = 0.5; c.n--; }
      const p = prev.pos || prev, dx = d.x - p.x, dz = d.z - p.z, dd = Math.hypot(dx, dz) || 1;
      tx = p.x + dx / dd * gap; tz = p.z + dz / dd * gap;
      prev = { pos: { x: d.x, z: d.z } }; gap = GAP; i++;
    }
    const dx = tx - d.x, dz = tz - d.z, dist = Math.hypot(dx, dz), sp = clamp(dist * 1.8, 0, top);
    if (d.peck > 0) d.peck -= dt;
    else if (dist > 0.05) { d.h = dampAngle(d.h, Math.atan2(dx, dz), 6, dt); d.x += dx / dist * sp * dt; d.z += dz / dist * sp * dt; }
    else if (DK.ring) d.h = dampAngle(d.h, Math.atan2(P.pos.x - d.x, P.pos.z - d.z), 6, dt);
    const gy = groundY(d.x, d.z), onLand = gy > WATER + 0.02;
    d.y = damp(d.y, gy, 10, dt);
    const m = d.m, step = onLand && sp > 0.1 ? Math.sin(G.clockT * 16 + d.x) : 0;
    m.body.rotation.z = step * 0.18; m.body.position.y = onLand ? Math.abs(step) * 0.03 + 0.06 : 0;   // (waddling)
    m.body.rotation.x = d.peck > 0 ? 0.9 : 0;
    m.root.position.set(d.x, d.y, d.z); m.root.rotation.y = d.h; m.root.visible = true;
    if (d.going && dist < 0.3) { d.land = false; d.going = false; d.tx = d.x; d.tz = d.z; d.y = WATER; m.body.position.y = 0; m.body.rotation.set(0, 0, 0); }
  }
  // dad in the ring: quacks, pecks, he shoos them
  if (DK.ring) {
    const R0 = DK.ring;
    if ((R0.said -= dt) <= 0) { R0.said = R(1.8, 3); soundAt(P.pos.x, P.pos.z, () => sfx.quack(), 0.9); if (Math.random() < 0.6) say(P, pick(['Hess! Hess!', 'Ne csípd a cipőmet!', 'Angi, segíts! Megtámadtak a kacsák!', 'Petyus! Ezt te csináltad!']), 1.6); }
    if (DK.line.length >= 4 && DK.got < 2) { DK.got = 2; award('r4-kacsa', 2); setTimeout(() => say(G.angi, pick(['Hahaha! Petya, a kacsák királya!', 'Jaj de aranyos! Fotózom!']), 2), 1500); }
  }
  // stars: three in tow; five in a row on the dike behind him on his bike
  if (DK.line.length >= 3 && !DK.ring && DK.got < 1) { DK.got = 1; award('r4-kacsa', 1); say(a, pick(['Nézd, apa! Jönnek utánam!', 'Kacsakaraván!']), 1.6); }
  if (a.onBike && DK.line.length >= 5 && !DK.ring) {
    const D = L.DIKE, on = DK.line.slice(0, 5).every((d) => d.z > D.z0 - 0.3 && d.z < D.z1 + 0.3 && d.y > D.h - 0.3);
    if (on && DK.got < 3) { DK.got = 3; award('r4-kacsa', 3); setTimeout(() => say(G.angi, 'Nézd, Petya! Libasorban jönnek a bicikli után!', 2.2), 800); setTimeout(() => say(P, 'Ilyet még nem láttam…', 1.8), 3000); }
  }
}
