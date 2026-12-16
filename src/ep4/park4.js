// Petyus kalandjai – 4. rész: a bicikli letámasztása és a padok. Gyalog, a biciklit tolva F – letámasztja ott, ahol áll (kitámasztva,
// kicsit megdöntve); E a közelében – újra tolja. Ha Petyus letámasztja, apa és anya is letámasztja a magáét egy szabad helyre a
// közelében, és gyalog jönnek utána; ha visszaveszi, ők is visszamennek a biciklijükért. Gyalog E egy pad (a gáton) vagy a
// büfé rönkpadja mellett – leül (a biciklijét a pad mellé támasztja), E – feláll; a szülők leülnek mellé, ha van szabad hely.
import * as THREE from 'three';
import { G } from '../state.js';
import { scene } from '../scene.js';
import { say } from '../ui.js';
import { pick } from '../util.js';
import { collide } from '../world.js';
import { soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { MAT, heightAt, matAt, waterAt } from '../ep3/terrain.js';
import { holdBike } from './intro4.js';
import { valveAction } from './flat4.js';
import { breadAction } from './ducks4.js';
import { chestnutAction } from './chestnut4.js';
import { ferryAction } from './ferry4.js';
import { BIKE } from './world4.js';

export const PARK = { kidSeat: null, spots: null };
export const wetAt = (x, z) => waterAt(BIKE.T, x, z) > heightAt(BIKE.T, x, z) + 0.05 && matAt(BIKE.T, x, z) !== MAT.MUD;   // (the trail's puddles – mud with a film of water – are not the river)

// the places to sit: two on every bench up on the dike, the kiosk's log benches (those not taken by the diners)
function spots() {
  if (PARK.spots) return PARK.spots;
  PARK.spots = [];
  for (const b of BIKE.benches) for (const dx of [-0.42, 0.42]) PARK.spots.push({ x: b.x + dx, z: b.z + 0.08, h: b.h, base: heightAt(BIKE.T, b.x, b.z), seatH: 0.45, who: null });
  for (const s of BIKE.seats) if (!s.taken) PARK.spots.push({ x: s.x, z: s.z, h: s.h, base: s.base, seatH: 0.45, who: null, seat: s });
  return PARK.spots;
}
export function seatNear(x, z, r = 1.1) {
  let best = null, bd = r;
  for (const s of spots()) { const d = Math.hypot(s.x - x, s.z - z); if (!s.who && d < bd) { bd = d; best = s; } }
  return best;
}

// lean a bike where he stands: beside him (on his left), on its stand, tipped a little
export function parkBike(a, at) {
  const b = a.bike; if (!b) return null;
  const p = new THREE.Vector3(); b.getWorldPosition(p);
  if (at) p.set(at[0], 0, at[1]);
  scene.attach(b); b.scale.setScalar(1);
  b.position.set(p.x, heightAt(BIKE.T, p.x, p.z), p.z); b.rotation.set(0, at ? at[2] : a.heading, 0.16);   // (on its stand)
  a.parkedBike = b; a.bike = null; a.rig.sh[1].rotation.set(0, 0, 0);
  soundAt(p.x, p.z, () => sfx.bikeDown(), 0.5);
  return b;
}
export function takeBike(a) { const b = a.parkedBike; if (!b) return; b.rotation.z = 0; holdBike(a, b); a.parkedBike = null; soundAt(a.pos.x, a.pos.z, () => sfx.bikeDown(), 0.4); }

// a free spot for a bike near (x, z): dry, level with it, off the colliders, not on another bike
const _p = new THREE.Vector3();
function freeSpot(x, z, h, k) {
  const y0 = heightAt(BIKE.T, x, z), others = [G.petike, G.petya, G.angi].map((o) => o.parkedBike).filter(Boolean);
  for (let r = 1.1; r < 4; r += 0.5) for (let i = 0; i < 10; i++) {
    const t = h + Math.PI / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.55 + k * 0.3, px = x + Math.sin(t) * r, pz = z + Math.cos(t) * r;
    if (wetAt(px, pz) || Math.abs(heightAt(BIKE.T, px, pz) - y0) > 0.35) continue;
    if (others.some((b) => Math.hypot(b.position.x - px, b.position.z - pz) < 0.9)) continue;
    _p.set(px, 0, pz); collide(_p, 0.35, 0, null); if (Math.hypot(_p.x - px, _p.z - pz) > 0.01) continue;
    return [px, pz, h];
  }
  return [x + Math.sin(h + 1.6) * 1.2, z + Math.cos(h + 1.6) * 1.2, h];
}

// sitting down / standing up (Petyus and the parents)
export function sitOn(a, s) {
  s.who = a; a.seat = s; a.path = null; a.place(s.x, s.z, s.h); a.seatH = s.seatH; a.seatBase = s.base; a.sitTarget = 1;
  soundAt(s.x, s.z, () => sfx.sitDown(true), 0.6);
}
export function standUp(a) { const s = a.seat; if (!s) return; s.who = null; a.seat = null; a.sitTarget = 0; soundAt(a.pos.x, a.pos.z, () => sfx.sitDown(false), 0.5); }

// ---------------------------------------------------------------- Petyus: E / F on foot (ep4.js movePetyus4 asks first)
// returns the prompt text, or '' – and does what E / F do here (true: the key was used)
export function footActions(a) {
  if (a.seat) {
    if (G.usePressed) { G.usePressed = false; standUp(a); PARK.kidSeat = null; }
    return 'E – felállás';
  }
  const v = valveAction(a) || breadAction(a) || chestnutAction(a) || ferryAction(a); if (v) return v;   // (a parent's parked bike: its valve – flat4.js; E there uses it up)
  const s = seatNear(a.pos.x, a.pos.z);
  const nearBike = a.parkedBike && Math.hypot(a.pos.x - a.parkedBike.position.x, a.pos.z - a.parkedBike.position.z) < 1.6;
  if (G.usePressed && s) {
    G.usePressed = false;
    if (a.bike) parkBike(a, freeSpot(s.x, s.z, s.h + Math.PI, 0));   // (the bike beside the bench)
    sitOn(a, s); PARK.kidSeat = s; say(a, pick(['Pihenjünk egy kicsit!', 'Leülök.', 'Jó itt a pad.']), 1.6);
    return '';
  }
  if (G.usePressed && !a.bike && nearBike) { G.usePressed = false; takeBike(a); return ''; }
  if (G.invPressed && a.bike) {
    G.invPressed = false;
    if (wetAt(a.pos.x, a.pos.z)) return '';
    parkBike(a); say(a, pick(['Itt hagyom a bicajt.', 'Letámasztom.', 'Megyek egy kicsit gyalog!']), 1.6);
    return '';
  }
  G.invPressed = false;
  if (s) return 'E – leülés a padra';
  if (!a.bike && nearBike) return 'E – a bicikli tolása';
  if (a.bike) return 'E – felszállás a biciklire · F – letámasztás';
  return '';
}

// ---------------------------------------------------------------- mum and dad: park when he parks, sit when he sits
// returns true when the parent is busy with it (ep4.js followParents then leaves them be this frame)
export function parentPark(a, k) {
  const K = G.petike, kidParked = !!K.parkedBike && !K.bike && !K.onBike;
  const st = a.pk || (a.pk = { spot: null });
  if (kidParked && a.bike && !a.onBike) {   // he left his bike: they lean theirs near it (a free place), then go on on foot
    if (!st.spot) st.spot = freeSpot(K.parkedBike.position.x, K.parkedBike.position.z, K.parkedBike.rotation.y, k + 1);
    const d = Math.hypot(a.pos.x - st.spot[0], a.pos.z - st.spot[1]);
    if (d > 0.5) { if (!a.path) a.walkTo([[st.spot[0], st.spot[1]]], 2.6); return true; }
    a.path = null; a.heading = st.spot[2]; parkBike(a); st.spot = null;
    return true;
  }
  if (!kidParked && a.parkedBike) {   // he has taken his again: back for theirs
    if (a.seat) standUp(a);
    const b = a.parkedBike, d = Math.hypot(a.pos.x - b.position.x, a.pos.z - b.position.z);
    if (d > 1.1) { if (!a.path) a.walkTo([[b.position.x - Math.cos(b.rotation.y) * 0.5, b.position.z + Math.sin(b.rotation.y) * 0.5]], 3.2); return true; }
    a.path = null; a.heading = a.targetHeading = b.rotation.y; takeBike(a); return true;
  }
  // he sits: they sit near him, if there is room; he stands up: so do they
  if (PARK.kidSeat && !a.bike && !a.onBike) {
    if (a.seat) return true;
    if (!st.seat || st.seat.who) st.seat = seatNear(PARK.kidSeat.x, PARK.kidSeat.z, 5);
    if (!st.seat) return false;
    const d = Math.hypot(a.pos.x - st.seat.x, a.pos.z - st.seat.z);
    if (d > 0.4) { if (!a.path) a.walkTo([[st.seat.x - Math.sin(st.seat.h) * 0.6, st.seat.z - Math.cos(st.seat.h) * 0.6], [st.seat.x, st.seat.z]], 2.6); return true; }
    sitOn(a, st.seat); st.seat = null; if (Math.random() < 0.5) say(a, pick(['Áh, de jó leülni!', 'Pihenünk egy kicsit.', 'Szép innen a Duna.']), 2); return true;
  }
  // he stood up: they sit on a little (dad longer – and while Petyus is right by him)
  if (a.seat) {
    if (st.riseAt == null) st.riseAt = G.clockT + (a === G.petya ? 12 : 6);
    if (G.clockT < st.riseAt || (a === G.petya && Math.hypot(K.pos.x - a.pos.x, K.pos.z - a.pos.z) < 2.5 && G.clockT < st.riseAt + 20)) return true;
    standUp(a);
  }
  st.riseAt = null;
  return false;
}
