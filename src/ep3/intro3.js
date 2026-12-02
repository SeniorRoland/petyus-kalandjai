// Petyus kalandjai – 3. rész: filmes nyitány. A parkolóban áll a fekete kombi; Petya és Petyus kiszáll, elindulnak az ösvényen.
// Apa végig instruál (lassan, ne siess, maradj az ösvényen, ne lépj a sárba); a pataknál figyelmeztet a kövekre – „Nem fogok
// beleesni!” –, Petyus a második kőről belecsúszik a vízbe, csupa víz lesz a bakancsa. „NEM LETTÉL VIZES?!” – „Nem, dehogy!”
// Innen a tisztásig apa idegeskedik; a második átkelőn Petyus már egyenesen átgázol. A tisztáson leülnek egy rönkasztalhoz.
// Enter / Kihagyás: azonnal a végállapot (finish) – ülnek a padon, Petyus bakancsa vizes. Utána indul a játék.
import { spawnFx } from '../actors.js';
import { atHeight, cine, cineEnd, cineFocus, cineStart, shake } from '../cine.js';
import { camTarget } from '../scene.js';
import { G, SERIES } from '../state.js';
import { say } from '../ui.js';
import { $, V3, dampAngle, lerp, pick } from '../util.js';
import { sStep, soundAt } from '../audio.js';
import { stinger } from '../music.js';
import * as sfx from '../sfx.js';
import * as L from './layout.js';
import { heightAt, waterAt } from './terrain.js';
import { HIKE } from './world3.js';
import { dadSt, floorAt, me } from './move3.js';
import { setWet } from './outfit.js';

const SKIP = { skip: true };
export const it = { on: false, skip: false, waits: [], hops: new Map(), done: null, occ: new V3(), stepN: new Map(), squelch: false };

// ---------- the timeline: W(seconds), until(fn); a skip rejects every wait
const W = (t) => new Promise((res, rej) => it.waits.push({ t, res, rej }));
const until = (fn) => new Promise((res, rej) => it.waits.push({ fn, res, rej }));
function tickWaits(dt) {
  for (let i = it.waits.length - 1; i >= 0; i--) {
    const w = it.waits[i];
    if (it.skip) { it.waits.splice(i, 1); w.rej(SKIP); continue; }
    if (w.fn ? w.fn(dt) : (w.t -= dt) <= 0) { it.waits.splice(i, 1); w.res(); }
  }
}
async function titleCard(big, small, dur) {
  const el = $('filmTitle'); el.querySelector('.big').textContent = big; el.querySelector('.small').textContent = small;
  el.classList.add('show'); await W(dur); el.classList.remove('show');
}
async function dip(fn) { $('filmDip').classList.add('on'); await W(0.4); fn(); const f = cine.focus && cine.focus(); if (f) { camTarget.x = f.x; camTarget.z = f.z; } await W(0.15); $('filmDip').classList.remove('on'); }
// the camera: between the two of them, at chest height (heads and bubbles inside the letterbox)
const both = (h = 1.1) => () => { const a = G.petike.pos, b = G.petya.pos, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2; it.occ.set(a.x, me.y, a.z); return atHeight(x, h, z); };
const on = (a, h = 1.0) => () => { it.occ.set(a.pos.x, me.y, a.pos.z); return atHeight(a.pos.x, h, a.pos.z); };

// ---------- moving them: walking a path (Actor.walkTo), hopping (an arc), sitting
const later = (t, fn) => { W(t).then(() => { if (it.on) fn(); }).catch(() => {}); };   // (in game time: a skip cancels it)
const walk = (a, pts, sp) => { a.walkTo(pts, sp); return until(() => !a.path); };
function hop(a, x, z, y, dur = 0.42, h = 0.5, flail = false) { a.path = null; it.hops.set(a, { x0: a.pos.x, z0: a.pos.z, y0: a.rig.root.position.y, x1: x, z1: z, y1: y, t: 0, dur, h, flail, h0: a.heading }); return until(() => !it.hops.has(a)); }
function sitOn(a, b) { a.path = null; a.place(b.x, b.z, b.h); a.seatH = b.seatH; a.seatBase = b.base; a.sitTarget = 1; b.taken = true; }
function seatIn(a, [x, z], base) { a.path = null; a.place(x, z, 0); a.seatH = 0.38; a.seatBase = base; a.sit = a.sitTarget = 1; }

// ---------- where things are
const cross = (n) => { const c = L.CROSSINGS[n], s = HIKE.stones.slice(n * 3, n * 3 + 3), dx = Math.sin(c.dir), dz = Math.cos(c.dir); return { c, s, dx, dz, before: [s[0].x - dx * 1.1, s[0].z - dz * 1.1], after: [s[2].x + dx * 1.3, s[2].z + dz * 1.3] }; };
const benchKid = () => HIKE.benches[2], benchDad = () => HIKE.benches[3];
// the point behind a bench (stepping over it to sit down): walking there first, then sitting down
const front = (b, d = 0.7) => [b.x - Math.sin(b.h) * d, b.z - Math.cos(b.h) * d];   // (behind the bench: the table is in front of the sitter)

// ---------- start
export function startIntro(done) {
  it.on = true; it.skip = false; it.done = done; it.hops.clear(); it.squelch = false; it.waits.length = 0;
  G.mode = 'intro'; G.occludeAt = it.occ;
  G.skipHook = () => { it.skip = true; finish(); };
  $('skipBtn').style.display = 'block'; $('prompt').style.display = 'none';
  document.body.classList.add('film');
  const car = HIKE.car;
  seatIn(G.petya, car.seat.driver, car.groundY); seatIn(G.petike, car.seat.rear, car.groundY);
  for (const b of [benchKid(), benchDad()]) b.taken = true;   // (kept free for them)
  me.y = car.groundY; me.wet = 0; setWet(G.petike.rig, 0);
  run().catch((e) => { if (e !== SKIP) console.error(e); finish(); });
}

async function run() {
  const P = G.petya, K = G.petike, car = HIKE.car;
  cineStart(on(K, 0.9), 4.2); { const f = cine.focus(); camTarget.x = f.x; camTarget.z = f.z; }
  await titleCard('Túra a szurdokban', `${SERIES} · 3. rész · Október`, 3.2);
  // 1. the car park: they get out
  say(P, 'Megérkeztünk! Kiszállás, túrázók!', 2.2); await W(1.6);
  car.doors[0].target = 1; soundAt(car.x, car.z, () => sfx.doorOpen(), 1); await W(0.5);
  P.sitTarget = 0; await W(0.35); await walk(P, [car.out.driver], 1.3);
  car.doors[1].target = 1; soundAt(car.x, car.z, () => sfx.doorOpen(), 1); await W(0.3);
  K.sitTarget = 0; await W(0.3); await walk(K, [car.out.rear, [car.out.rear[0] + 1.2, car.out.rear[1] - 0.6]], 2.4);
  car.doors[0].target = 0; car.doors[1].target = 0; await W(0.3); soundAt(car.x, car.z, () => { sfx.doorClose(); setTimeout(() => sfx.doorClose(), 180); }, 1);
  await W(0.4); soundAt(car.x, car.z, () => sfx.beep(2300, 2, 0.14), 0.8);   // locked (pip-pip)
  P.targetHeading = Math.atan2(K.pos.x - P.pos.x, K.pos.z - P.pos.z);
  say(P, 'Hátizsák a hátadon? Sapka a fejeden? Akkor indulás!', 2.8); await W(2.4);
  say(K, 'Indulááás!', 1.6); await W(0.5);
  // 2. along the trail: Petyus in front (too fast), dad behind, telling him how to walk
  cineFocus(both(), 6.2);
  const c0 = cross(0);
  const kidPath = [[-46, 37], [-34, 32], [-26, 31.5], [-18, 28], [-13.5, 28.8], [-9, 27], c0.before];
  const dadPath = [[-46.6, 37.4], [-34, 32], [-26, 31.6], [-18, 28], [-13.6, 28.9], [-9, 27], [c0.before[0] - c0.dx * 2.2, c0.before[1] - c0.dz * 2.2]];
  K.walkTo(kidPath, 2.25); later(0.6, () => P.walkTo(dadPath, 2.0));
  const lines = [[P, 'Lassan, Petyus! Ne siess!'], [K, 'Jó, jó…'], [P, 'Maradj az ösvényen!'], [P, 'Nem kell rohanni, van időnk!'], [K, 'Nem rohanok, apa!'], [P, 'Ne menj le az útról!']];
  let li = 0, mudSaid = false;
  await until((dt) => {
    it.lineT = (it.lineT ?? 1.2) - dt;
    if (!mudSaid && L.MUD.some(([x, z]) => Math.hypot(K.pos.x - x, K.pos.z - z) < 3.2)) { mudSaid = true; it.lineT = 3; say(P, 'NE LÉPJ A SÁRBA!!', 2.2); later(1.3, () => say(K, 'Nem lépek bele, látom!', 2)); }
    else if (it.lineT <= 0 && li < lines.length) { it.lineT = 3.2; const [a, t] = lines[li++]; say(a, t, 2.4); }
    return !K.path && !P.path;
  });
  // 3. the stream: the warning, the answer
  cineFocus(on(K, 1.0), 4.2);
  K.targetHeading = Math.atan2(c0.dx, c0.dz); P.targetHeading = Math.atan2(K.pos.x - P.pos.x, K.pos.z - P.pos.z);
  say(P, 'Óvatosan menj át a köveken, nehogy a vízbe ess!', 3); await W(2.6);
  say(K, 'Nem fogok beleesni!', 2); await W(1.6);
  // 4. the first stone – fine; the second – he slips, into the water
  await hop(K, c0.s[0].x, c0.s[0].z, c0.s[0].top); soundAt(K.pos.x, K.pos.z, () => sfx.tap(), 1); await W(0.35);
  // onto the second stone's edge – he teeters there, arms going round like windmills…
  await hop(K, c0.s[1].x - c0.dx * 0.12, c0.s[1].z - c0.dz * 0.12, c0.s[1].top); soundAt(K.pos.x, K.pos.z, () => sfx.tap(), 1);
  it.flail = 0.7; say(K, 'Hoppá… hoppá…!', 1.2); await W(0.7);
  // …and off it, sideways: thrashing in the air (arms, legs) – then into the water
  const wx = c0.s[1].x + c0.dz * 0.6, wz = c0.s[1].z - c0.dx * 0.6, wy = heightAt(HIKE.T, wx, wz);
  say(K, 'HÚ-HÚ-HÚÚÚ!!', 1.2);
  await hop(K, wx, wz, wy, 0.8, 0.55, true);
  soundAt(K.pos.x, K.pos.z, () => sfx.splash(1.2), 1.2); shake(0.12); stinger('fail');
  for (let i = 0; i < 26; i++) spawnFx(new V3(K.pos.x, wy + 0.25, K.pos.z), new V3((Math.random() - 0.5) * 3, 1.5 + Math.random() * 2.5, (Math.random() - 0.5) * 3), Math.random() < 0.5 ? 0x9cc8e8 : 0xe8f4fb, 0.05, 0.8, 9.8);
  say({ headWorld: (v) => v.set(K.pos.x, wy + 0.9, K.pos.z) }, 'CSOBB!', 1.4, '');
  me.wet = 1; setWet(K.rig, 1); it.squelch = true;
  await W(0.9);
  K.targetHeading = Math.atan2(P.pos.x - K.pos.x, P.pos.z - K.pos.z);
  say(P, 'NEM LETTÉL VIZES?!', 2.4); shake(0.06); await W(2.2);
  say(K, 'Nem, dehogy!', 1.8); await W(1.6);
  // he wades out to the far bank; dad comes over on the stones
  K.walkTo([[c0.s[2].x + c0.dz * 0.5, c0.s[2].z - c0.dx * 0.5], c0.after], 1.2);
  P.walkTo([c0.before], 1.4); await until(() => !P.path);
  for (const s of c0.s) { await hop(P, s.x, s.z, s.top, 0.5, 0.35); await W(0.25); }
  await hop(P, c0.after[0] - c0.dx * 0.6, c0.after[1] - c0.dz * 0.6, floorAt(c0.after[0] - c0.dx * 0.6, c0.after[1] - c0.dz * 0.6), 0.5, 0.35);
  // 5. on to the clearing – dad fuming all the way
  cineFocus(both(), 6.2);
  const GRUMBLE = ['Nem a fenét nem!', 'Minek kell rohanni?!', 'Miért nem tudsz a lábad elé nézni?!', 'Nem esett bele, mi? Nem a fenét…', 'Van nálad másik zokni?', 'Nagyon átázott a cipőd!', 'Hallod, hogy cuppog?', 'Csak érjünk haza…', 'Mondtam, hogy lassan!', 'Ezt anyád nem fogja szeretni…'];
  const KID = ['Csak egy kicsit lett vizes…', 'Már majdnem megszáradt!', 'Nem is cuppog…', 'Cupp… cupp…'];
  let gi = 0, ki = 0, gT = 0.6;
  const grumble = (dt) => {
    if ((gT -= dt) > 0) return;
    gT = 2.9;
    if (gi % 3 === 2 && ki < KID.length) { say(K, KID[ki++], 2.2); gi++; } else if (gi < GRUMBLE.length + KID.length) { say(P, GRUMBLE[(gi - ki) % GRUMBLE.length], 2.5); gi++; }
  };
  K.walkTo([[5, 25], [10, 15]], 1.6); P.walkTo([[4, 25.6], [9.4, 15.5]], 1.6);
  await until((dt) => { grumble(dt); return !K.path; });
  const c1 = cross(1);
  await dip(() => {   // (a cut: on to the second crossing)
    K.path = P.path = null; K.place(c1.before[0], c1.before[1], c1.c.dir); P.place(c1.before[0] - c1.dx * 2.4, c1.before[1] - c1.dz * 2.4, c1.c.dir);
  });
  // the second crossing: already wet – straight through the water
  say(K, 'Már úgyis mindegy!', 1.8); K.walkTo([[c1.s[1].x + c1.dz * 0.6, c1.s[1].z - c1.dx * 0.6], c1.after], 1.3);
  await W(0.9); say(P, 'NE A VÍZBE!!', 2); shake(0.05); await W(1.6);
  say(P, 'Ááá… mindegy.', 1.8);
  P.walkTo([c1.before], 1.4); await until(() => !P.path);
  for (const s of c1.s) { await hop(P, s.x, s.z, s.top, 0.5, 0.35); await W(0.2); }
  await hop(P, c1.after[0] - c1.dx * 0.6, c1.after[1] - c1.dz * 0.6, floorAt(c1.after[0] - c1.dx * 0.6, c1.after[1] - c1.dz * 0.6), 0.5, 0.35);
  // 6. into the clearing: to a log table, sit down
  const bk = benchKid(), bd = benchDad();
  K.walkTo([[-8, 6.4], [-13, 4.4], [-18, 0.6], front(bk)], 1.6); P.walkTo([[-7.6, 7], [-12.6, 4.8], [-17.6, 1.2], front(bd)], 1.6);
  await until((dt) => { grumble(dt); return !K.path && !P.path; });
  sitOn(K, bk); sitOn(P, bd); sfx.sitDown(true);
  cineFocus(both(1.0), 4.2);
  await W(1.0);
  say(P, 'Na, üljünk le egy kicsit. Vedd le a cipőd, hadd száradjon!', 3.2); await W(3.0);
  say(K, 'Jó, apa…', 1.6); await W(1.8);
  await dip(() => {});
  finish();
}

// every frame while the film runs (stepEp3): the scripted walking, the hops, the arms flailing, the footsteps
export function introTick(dt) {
  if (!it.on) return;
  tickWaits(dt);
  if (!it.on) return;
  for (const a of [G.petike, G.petya]) {
    const h = it.hops.get(a);
    if (h) {
      h.t = Math.min(1, h.t + dt / h.dur); const u = h.t;
      a.pos.x = lerp(h.x0, h.x1, u); a.pos.z = lerp(h.z0, h.z1, u);
      if (!h.flail) a.heading = dampAngle(a.heading, Math.atan2(h.x1 - h.x0, h.z1 - h.z0) || a.heading, 12, dt);   // (falling off sideways: he keeps facing ahead)
      a.animate(dt, false, 0); const r = a.rig;
      if (h.flail) {   // thrashing in the air: windmilling arms, kicking legs, tipping over
        const t = G.clockT;
        r.sh[0].rotation.set(-1.2 + Math.sin(t * 21) * 1.6, 0, -1.45 - Math.sin(t * 17) * 0.55); r.sh[1].rotation.set(-1.2 + Math.sin(t * 21 + Math.PI) * 1.6, 0, 1.45 + Math.sin(t * 15) * 0.55);   // (z: out from the body – index 0 is the right arm)
        for (let i = 0; i < 2; i++) { r.hip[i].rotation.x = -0.7 + Math.sin(t * 19 + i * Math.PI) * 0.7; r.knee[i].rotation.x = 0.6 + Math.sin(t * 19 + i * Math.PI + 1) * 0.5; }
        r.inner.rotation.z = -0.55 * u; r.inner.rotation.x = -0.25 * Math.sin(u * Math.PI);
      } else for (let i = 0; i < 2; i++) { r.sh[i].rotation.x = -1.3; r.knee[i].rotation.x = 0.8; r.hip[i].rotation.x = -0.45; }
      a.sync(); a.rig.root.position.y = lerp(h.y0, h.y1, u) + Math.sin(u * Math.PI) * h.h;
      if (u >= 1) { it.hops.delete(a); }
    } else {
      a.update(dt);
      if (a === G.petike && it.flail > 0) {   // teetering on the stone: arms going round, the body rocking
        it.flail -= dt; const r = a.rig, t = G.clockT;
        r.sh[0].rotation.set(-0.6 + Math.sin(t * 14) * 1.3, 0, -1.3 - Math.sin(t * 9) * 0.5); r.sh[1].rotation.set(-0.6 + Math.sin(t * 14 + Math.PI) * 1.3, 0, 1.3 + Math.sin(t * 9 + 1) * 0.5);   // (out to the sides: seen from any side)
        r.inner.rotation.z = Math.sin(t * 11) * 0.16; r.inner.rotation.x = Math.sin(t * 7) * 0.08; a.sync();
      }
      a.rig.root.position.y = a.sit > 0 ? a.seatBase : floorAt(a.pos.x, a.pos.z);
    }
    // footsteps: Petyus's soaked boots squelch (and drip); the stream splashes
    const n = Math.floor(a.phase / Math.PI);
    if (a.path && n !== it.stepN.get(a)) {
      it.stepN.set(a, n);
      if (a === G.petike && it.squelch) { soundAt(a.pos.x, a.pos.z, () => sfx.squelch(), 1); if (Math.random() < 0.5) spawnFx(new V3(a.pos.x, a.rig.root.position.y + 0.05, a.pos.z), new V3(0, 0.3, 0), 0x9cc8e8, 0.03, 0.5, 6); }
      else if (HIKE.T && waterAt(HIKE.T, a.pos.x, a.pos.z) > a.rig.root.position.y) soundAt(a.pos.x, a.pos.z, () => sfx.wade(), 0.9);
      else soundAt(a.pos.x, a.pos.z, () => sStep(a.pos.x < L.PARKING.x1 && a.pos.z > L.PARKING.z0 ? 'stone' : 'grass', 0), 0.7);
    }
  }
  me.y = G.petike.rig.root.position.y;
}

// the end state (also when skipped): both seated at the clearing's log table, his boots soaked, the car shut – then the game
export function finish() {
  if (!it.on) return; it.on = false;
  for (const w of it.waits) w.rej(SKIP); it.waits.length = 0;
  it.hops.clear();
  const car = HIKE.car; if (car) for (const d of car.doors) { d.target = d.open = 0; d.pivot.rotation.y = 0; }
  const K = G.petike, P = G.petya, bk = benchKid(), bd = benchDad();
  for (const a of [K, P]) { a.path = null; a.rig.inner.rotation.set(0, 0, 0); a.rig.inner.position.set(0, 0, 0); }
  sitOn(K, bk); K.sit = 1; sitOn(P, bd); P.sit = 1;
  me.sit = bk; me.y = bk.base; me.rail = null; me.jump = null; me.wet = Math.max(me.wet, 1); setWet(K.rig, 1);
  dadSt.bench = bd;
  K.sync(); P.sync(); K.rig.root.position.y = P.rig.root.position.y = bk.base;
  document.body.classList.remove('film'); $('filmTitle').classList.remove('show'); $('filmDip').classList.remove('on'); $('big').classList.remove('show');
  if (cine.on) cineEnd(9);
  $('skipBtn').style.display = 'none'; G.skipHook = null; G.occludeAt = null;
  camTarget.set(K.pos.x, me.y, K.pos.z);
  G.mode = 'play';
  if (it.done) it.done();
}
