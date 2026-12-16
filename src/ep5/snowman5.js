// Petyus kalandjai – 5. rész: „Hóember apa ruhájában” (4. csibészség).
// A domb lábánál, a friss hóban E: Petyus gurítani kezd egy hógolyót – ahogy a friss havon gördül, nő (a letaposotton nem); E
// újra: otthagyja. Egy kisebb golyót egy nagyobbhoz gurítva E – ráteszi; három golyó egymáson: kész a hóember (szén szem,
// répaorr, gallyak). Apának egyszer csak melege lesz (egy szánkózás után hamarabb): a sálját és a sapkáját egy padra teszi, és
// elmegy egy forralt borért. A padnál E – Petyus elveszi; a kész hóember mellett F – ráadja. Apa visszajön: ha a holmija a
// hóemberen van, odamegy, és a hóemberhez beszél: „Angi, láttad a sálamat?” – Angi a háta mögül: „Én itt vagyok, drágám.”
import * as THREE from 'three';
import { G } from '../state.js';
import { scene } from '../scene.js';
import { spawnFx } from '../actors.js';
import { say } from '../ui.js';
import { pick } from '../util.js';
import { soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { award } from '../mischief.js';
import { setPrompt } from '../activities/drinking.js';
import { addCircleCol, colliders, partMesh } from '../world.js';
import { MAT, heightAt, matAt } from '../ep3/terrain.js';
import { addScarf } from '../ep3/outfit.js';
import * as L from './layout.js';
import { HILL } from './world5.js';
import { snowTop } from './terrain5.js';
import { walkRound } from './route5.js';

const R = (a, b) => a + Math.random() * (b - a);
const R0 = 0.12, RMAX = 0.5, GROW = 0.015;   // a new ball's radius; the largest; growth per metre rolled on fresh snow
const WARM_FIRST = 150, WARM_AFTER_SLED = 6, AWAY = 32;   // dad gets warm: after this many s (or soon after a sled ride); s at the stall
export const SM = { balls: [], roll: null, man: null, clo: null, dad: null, warmT: WARM_FIRST, best: 0 };

const ballGeo = new THREE.IcosahedronGeometry(1, 1), ballMat = new THREE.MeshLambertMaterial({ color: 0xf4f7fb, flatShading: true });
function newBall(x, z, r) {
  const m = new THREE.Mesh(ballGeo, ballMat); m.castShadow = m.receiveShadow = true; scene.add(m);
  const b = { m, r, x, z, on: null, col: null }; SM.balls.push(b); placeBall(b); return b;
}
function groundY(x, z) { return snowTop(HILL.T, x, z); }
function placeBall(b) {
  b.m.scale.setScalar(b.r);
  if (b.on) { const u = b.on; b.x = u.x; b.z = u.z; b.m.position.set(u.x, u.m.position.y + u.r * 0.82 + b.r * 0.85, u.z); return; }
  b.m.position.set(b.x, groundY(b.x, b.z) - b.r * 0.12 + b.r, b.z);
}
function setCol(b, on) {
  if (on) { if (!b.col) { addCircleCol(b.x, b.z, b.r, 1.6); b.col = colliders[colliders.length - 1]; } Object.assign(b.col, { x: b.x, z: b.z, r: b.r * 0.95, h: 1.6 }); }
  else if (b.col) b.col.h = -1;
}
const freeSnow = (x, z) => matAt(HILL.T, x, z) === MAT.SNOW && z > L.HILL.footZ - 1;
const topOf = (b) => stackOf(b).at(-1);   // (a stack is at most 3 high)
const stackOf = (b) => { const s = [b]; let t = b; for (;;) { const n = SM.balls.find((o) => o.on === t); if (!n) break; s.push(n); t = n; } return s; };

// ---------------------------------------------------------------- dad's scarf and hat as things in the world
function clothes() {
  if (SM.clo) return SM.clo;
  const rig = G.petya.rig, scarf = addScarf(rig, 0xc0392b), hat = rig.beanie; if (!hat || !scarf) return null;
  const copy = (src) => { const m = src.clone(); m.visible = false; m.scale.setScalar(rig.S.scale.y || 1); m.position.set(0, 0, 0); m.quaternion.identity(); scene.add(m); return m; };
  SM.clo = { st: 'dad', hat: copy(hat), scarf: copy(scarf), bench: null };
  return SM.clo;
}
function showOnDad(on) { const rig = G.petya.rig; if (rig.beanie) rig.beanie.visible = on; if (rig.scarf) rig.scarf.visible = on; const C = SM.clo; C.hat.visible = C.scarf.visible = !on; }
function cloAt(st) {
  const C = SM.clo; C.st = st;
  if (st === 'dad') { showOnDad(true); return; }
  showOnDad(false);
}
function cloTick() {
  const C = SM.clo; if (!C || C.st === 'dad') return;
  const s = G.petya.rig.S.scale.y || 1;
  if (C.st === 'bench') {   // folded on the seat
    const [bx, bz, br] = C.bench, y = heightAt(HILL.T, bx, bz) + 0.47;
    C.scarf.position.set(bx - Math.cos(br) * 0.25, y - 0.02, bz + Math.sin(br) * 0.25); C.scarf.rotation.set(-Math.PI / 2, 0, br); C.scarf.scale.setScalar(s * 0.8);
    C.hat.position.set(bx + Math.cos(br) * 0.22, y, bz - Math.sin(br) * 0.22); C.hat.rotation.set(0, br, 0.3); C.hat.scale.setScalar(s);
  } else if (C.st === 'carry') {   // in Petyus's hands, in front of him
    const a = G.petike, hx = Math.sin(a.heading), hz = Math.cos(a.heading), y = a.rig.root.position.y + 0.72;
    C.scarf.position.set(a.pos.x + hx * 0.34, y, a.pos.z + hz * 0.34); C.scarf.rotation.set(0, a.heading, 0); C.scarf.scale.setScalar(s * 0.8);
    C.hat.position.set(a.pos.x + hx * 0.36, y + 0.12, a.pos.z + hz * 0.36); C.hat.rotation.set(0, a.heading, 0); C.hat.scale.setScalar(s);
    for (let i = 0; i < 2; i++) a.rig.sh[i].rotation.x = -1.1; a.sync();
  } else if (C.st === 'man') {   // on the snowman: the hat on his head, the scarf round his neck
    const st = stackOf(SM.man), head = st[2], mid = st[1], hp = head.m.position, k = (head.r * 2 + 0.04) / 0.3;
    C.hat.position.set(hp.x, hp.y + head.r * 0.62, hp.z); C.hat.rotation.set(0, SM.man.face, 0.12); C.hat.scale.setScalar(Math.max(s, k * 0.9));
    C.scarf.position.set(hp.x, hp.y - head.r * 0.95, hp.z); C.scarf.rotation.set(0, SM.man.face, 0); C.scarf.scale.set(k * s, s, k * s);
    void mid;
  }
}

// ---------------------------------------------------------------- the snowman's face, when the third ball is on
function finishMan(base) {
  const st = stackOf(base); if (st.length < 3 || base.face !== undefined) return;
  const a = G.petike, head = st[2]; base.face = Math.atan2(a.pos.x - base.x, a.pos.z - base.z);
  const face = partMesh((b) => {
    for (const s of [-1, 1]) b.bx(s * 0.32, 0.18, 0.86, 0.14, 0.14, 0.08, 0x1a1a1a, 0, 0);   // coal eyes (in ball units)
    b.bx(0, -0.02, 0.92, 0.12, 0.12, 0.5, 0xe0782a, 0, 0);   // the carrot
    for (let i = 0; i < 5; i++) b.bx(-0.36 + i * 0.18, -0.36 - Math.sin(i / 4 * Math.PI) * 0.1, 0.84, 0.08, 0.08, 0.06, 0x1a1a1a, 0, 0);   // the smile
  });
  face.position.copy(head.m.position); face.rotation.y = base.face; face.scale.setScalar(head.r); scene.add(face);
  const mid = st[1], arms = partMesh((b) => { for (const s of [-1, 1]) { b.bx(s * 1.35, 0.1, 0, 0.9, 0.07, 0.07, 0x6b4226, s * 0.35, 0); b.bx(s * 1.7, 0.3, 0, 0.35, 0.06, 0.06, 0x6b4226, s * 0.9, 0); } for (let i = 0; i < 3; i++) b.bx(0, 0.5 - i * 0.38, 0.95, 0.12, 0.12, 0.06, 0x1a1a1a, 0, 0); });
  arms.position.copy(mid.m.position); arms.rotation.y = base.face; arms.scale.setScalar(mid.r); scene.add(arms);
  base.deco = [face, arms]; SM.man = base;
  say(a, pick(['Kész a hóember!', 'Szia, hóember!', 'Ez lett a legszebb hóember!']), 1.8);
  for (let i = 0; i < 14; i++) spawnFx(new THREE.Vector3(base.x, head.m.position.y, base.z), new THREE.Vector3(R(-1.5, 1.5), R(1, 2.5), R(-1.5, 1.5)), 0xffffff, R(0.04, 0.08), 0.9, 5);
  if (SM.best < 1) { SM.best = 1; award('r5-hoember', 1); }
}

// ---------------------------------------------------------------- Petyus: rolling, stacking, dad's things (returns: E taken)
export function snowmanInput(dt, me) {
  const a = G.petike, hx = Math.sin(a.heading), hz = Math.cos(a.heading), C = SM.clo;
  // carrying dad's things: F – onto the snowman
  if (C && C.st === 'carry') {
    const man = SM.man, near = man && Math.hypot(a.pos.x - man.x, a.pos.z - man.z) < 1.6 + man.r;
    setPrompt(near ? 'F – ráadod a hóemberre apa sálját és sapkáját' : 'Apa sálja és sapkája nálad van…');
    if (near && G.invPressed) {
      G.invPressed = false; cloAt('man'); soundAt(man.x, man.z, () => sfx.crunch(), 0.6);
      say(a, pick(['Így ni! Most már nem fázik.', 'Hihi, olyan, mint apa!']), 1.8);
      if (SM.best < 2) { SM.best = 2; award('r5-hoember', 2); }
    }
    return false;
  }
  // dad's things on the bench: E – take them
  if (C && C.st === 'bench' && Math.hypot(a.pos.x - C.bench[0], a.pos.z - C.bench[1]) < 1.5) {
    setPrompt('E – elveszed apa sálját és sapkáját'); if (G.usePressed) { G.usePressed = false; cloAt('carry'); say(a, 'Hihi…', 1); }
    return true;
  }
  const r = SM.roll;
  if (r) {   // rolling: the ball goes ahead of him, growing on fresh snow
    const b = r.b, tx = a.pos.x + hx * (b.r + 0.32), tz = a.pos.z + hz * (b.r + 0.32), d = Math.hypot(tx - b.x, tz - b.z);
    if (d > 1e-4) {
      if (freeSnow(tx, tz) || matAt(HILL.T, tx, tz) === MAT.SNOW) b.r = Math.min(RMAX, b.r + d * GROW);
      const ax = new THREE.Vector3(tz - b.z, 0, -(tx - b.x)).normalize();
      b.m.rotateOnWorldAxis(ax, d / b.r); b.x = tx; b.z = tz; placeBall(b);
      if ((r.crunchT = (r.crunchT || 0) - d) <= 0) { r.crunchT = 0.9; soundAt(b.x, b.z, () => sfx.crunch(), 0.5); }
    }
    // a bigger ball close by: E – put this one on top of it
    const base = SM.balls.find((o) => o !== b && !o.on && Math.hypot(o.x - b.x, o.z - b.z) < o.r + b.r + 0.35 && topOf(o).r >= b.r - 0.02 && stackOf(o).length < 3);   // (not bigger than the one it goes on)
    setPrompt(base ? 'E – ráteszed a hógolyót' : `E – otthagyod a hógolyót (${Math.round(b.r * 200)} cm)`);
    if (G.usePressed) {
      G.usePressed = false; SM.roll = null; a.rig.inner.rotation.x = 0;
      if (base) {
        const t = topOf(base); b.on = t; b.r = Math.min(b.r, t.r * 0.82); placeBall(b);   // (pressed on: a little smaller than the one below) setCol(b, false); setCol(base, true); soundAt(b.x, b.z, () => sfx.snowThump(0.7), 0.7);
        if (stackOf(base).length === 3) finishMan(base);
      } else setCol(b, true);
    }
    return true;
  }
  // a ball lying here: E – roll it on (not a stacked one)
  const lying = SM.balls.find((o) => !o.on && !SM.balls.some((u) => u.on === o) && Math.hypot(o.x - a.pos.x, o.z - a.pos.z) < o.r + 0.7);
  if (lying) {
    setPrompt('E – tovább gurítod a hógolyót');
    if (G.usePressed) { G.usePressed = false; setCol(lying, false); SM.roll = { b: lying }; }
    return true;
  }
  // fresh snow at the foot of the hill: E – start a new one (a few at most)
  const fx = a.pos.x + hx * 0.5, fz = a.pos.z + hz * 0.5;
  if (freeSnow(fx, fz) && SM.balls.length < 12) {
    setPrompt('E – hógolyót kezdesz gurítani');
    if (G.usePressed) { G.usePressed = false; SM.roll = { b: newBall(a.pos.x + hx * (R0 + 0.32), a.pos.z + hz * (R0 + 0.32), R0) }; }
    return true;
  }
  return false;
}
// pushing a big ball is slow
export const snowmanSlow = () => (SM.roll ? 1 - SM.roll.b.r * 0.9 : 1);

// ---------------------------------------------------------------- dad: warm – the bench – mulled wine – back
function nearestBench(x, z) { let best = null, bd = 1e9; for (const b of L.BENCHES) { const d = Math.hypot(b[0] - x, b[1] - z); if (d < bd) { bd = d; best = b; } } return best; }
export function snowDadBusy() { return !!SM.dad; }
export function dadWarmSoon() { SM.warmT = Math.min(SM.warmT, WARM_AFTER_SLED); }   // (sled5.js: he has just sledded)
function dadTick(dt) {
  const d = G.petya;
  if (!SM.dad) {
    if (G.mode !== 'play' || d.sit > 0.1 || d.path) return;
    if ((SM.warmT -= dt) > 0) return;
    if (!clothes()) { SM.warmT = 1e9; return; }
    const bench = nearestBench(d.pos.x, d.pos.z);
    SM.dad = { st: 'toBench', t: 0, bench };
    say(d, pick(['Hű, de melegem lett!', 'Uff, megizzadtam ebben a sálban.', 'Melegem van, leveszem a sapkát.']), 2.2);
    walkRound(d, bench[0] + Math.sin(bench[2]) * 0.9, bench[1] + Math.cos(bench[2]) * 0.9, 1.4);
  }
  const S = SM.dad, C = SM.clo, a = G.petike; S.t += dt;
  d.update(dt);
  if (S.st === 'toBench' && !d.path) {
    S.st = 'drop'; S.t = 0; d.targetHeading = Math.atan2(S.bench[0] - d.pos.x, S.bench[1] - d.pos.z);
  } else if (S.st === 'drop') {
    d.rig.sh[0].rotation.x = d.rig.sh[1].rotation.x = -0.9 * Math.sin(Math.min(1, S.t / 1.2) * Math.PI); d.sync();
    if (S.t > 0.6 && C.st === 'dad') { C.bench = S.bench; cloAt('bench'); }
    if (S.t > 1.4) {
      S.st = 'away'; S.t = 0; say(d, pick(['Ideteszem, mindjárt jövök. Hozok egy forralt bort!', 'Itt hagyom a padon. Megyek egy forralt borért!']), 2.6);
      walkRound(d, L.STALL.x, L.STALL.z + 1.7, 1.3);
    }
  } else if (S.st === 'away') {
    if (!d.path) { d.targetHeading = Math.PI; if (!S.ordered) { S.ordered = true; say(d, 'Egy forralt bort kérek szépen!', 1.8); } }
    if (S.t > AWAY) { S.st = 'back'; S.t = 0; walkRound(d, S.bench[0] + Math.sin(S.bench[2]) * 0.9, S.bench[1] + Math.cos(S.bench[2]) * 0.9, 1.3); }
  } else if (S.st === 'back' && !d.path) {
    if (C.st === 'bench') { say(d, 'Na, így már jobb.', 1.6); cloAt('dad'); return done(); }
    if (C.st === 'carry') { S.st = 'fetch'; S.t = 0; say(d, 'Petyus! Az én sapkám van nálad?!', 2); return; }
    S.st = 'look'; S.t = 0; say(d, pick(['Hol a sálam?…', 'Itt hagytam a sapkámat… hová lett?']), 2.2);
  } else if (S.st === 'look') {
    d.targetHeading += dt * 2.2;
    if (S.t > 2.6) {
      if (C.st === 'man') { const m = SM.man; S.st = 'toMan'; S.t = 0; const f = m.face; walkRound(d, m.x + Math.sin(f) * (m.r + 0.9), m.z + Math.cos(f) * (m.r + 0.9), 1.3); }
      else if (C.st === 'carry') { S.st = 'fetch'; S.t = 0; say(d, 'Petyus! Az én sapkám van nálad?!', 2); }
    }
  } else if (S.st === 'toMan') {
    if (C.st !== 'man') { S.st = 'look'; S.t = 0; return; }
    if (!d.path) {
      const m = SM.man; d.targetHeading = Math.atan2(m.x - d.pos.x, m.z - d.pos.z);
      if (!S.talked) { S.talked = true; S.t = 0; say(d, 'Angi, láttad a sálamat?', 2.4); }
      if (S.t > 2.6 && !S.mom) {
        S.mom = true; const g = G.angi; g.path = null; g.targetHeading = Math.atan2(d.pos.x - g.pos.x, d.pos.z - g.pos.z);
        say(g, 'Én itt vagyok, drágám.', 2.4);
        if (SM.best < 3) { SM.best = 3; award('r5-hoember', 3); }
      }
      if (S.t > 5.2 && !S.turn) { S.turn = true; d.targetHeading = Math.atan2(G.angi.pos.x - d.pos.x, G.angi.pos.z - d.pos.z); say(d, pick(['Ö… ezt csak teszteltem.', 'Nagyon vicces, Petyus…']), 2.2); setTimeout(() => say(a, 'Hihihi!', 1.2), 1200); }
      if (S.t > 8) { cloAt('dad'); say(d, 'Na, ezt visszakérem.', 1.6); return done(); }
    }
  } else if (S.st === 'fetch') {
    if (C.st !== 'carry') { S.st = C.st === 'man' ? 'look' : 'back'; S.t = 2.6; return; }
    if (!d.path || S.t > 1) { S.t = 0; walkRound(d, a.pos.x, a.pos.z, 2.2); }
    if (Math.hypot(a.pos.x - d.pos.x, a.pos.z - d.pos.z) < 1.1) { d.path = null; cloAt('dad'); say(d, 'Köszönöm. Nem játék ez, Petyus!', 1.8); return done(); }
  }
}
function done() { SM.dad = null; SM.warmT = 240; }

// ---------------------------------------------------------------- every frame
export function updateSnowman5(dt) {
  dadTick(dt); cloTick();
  if (SM.roll) { const a = G.petike; for (let i = 0; i < 2; i++) a.rig.sh[i].rotation.x = -1.2; a.rig.inner.rotation.x = 0.25; a.sync(); }   // (bent to the ball, pushing)
}
// at the start: dad in his scarf (and his hat)
export function buildSnowman5() {
  for (const b of SM.balls) { scene.remove(b.m); if (b.col) b.col.h = -1; for (const m of b.deco || []) scene.remove(m); }
  Object.assign(SM, { balls: [], roll: null, man: null, clo: null, dad: null, warmT: WARM_FIRST, best: 0 });
  clothes();
}
