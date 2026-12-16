// Petyus kalandjai – 5. rész: a büfé sütőpultja. A faház mellett, a szabad ég alatt egy hosszú pult (L.STALL): balra a
// kürtőskalács-sütő (faszén parázs fölött három forgó fanyárson tészta, ami lassan aranybarnára sül), középen a gesztenyesütő
// (lyukas vasserpenyő egy kis kályhán – rázásra a gesztenyék ugrálnak, füstöl), jobbra a forralt boros fazék (gőzölög, merőkanál),
// a teás üst csappal, a kávéfőző és egy torony pohár. Mögötte Marika néni, a büfés (kendő, kötény): felváltva forgatja a
// kürtőst, rázza a gesztenyét, kavarja a bort; ha vevő jön (life5.js: serve), odamegy, tölt, átadja. Előtte krétás árlap.
// Ha Petyus a közelben van, kiszól.
import * as THREE from 'three';
import { Actor, spawnFx } from '../actors.js';
import { makePerson } from '../rigs.js';
import { G } from '../state.js';
import { scene } from '../scene.js';
import { say } from '../ui.js';
import { addBoxCol, partMesh } from '../world.js';
import { V3, dampAngle, pick } from '../util.js';
import { soundAt } from '../audio.js';
import * as sfx from '../sfx.js';
import { heightAt } from '../ep3/terrain.js';
import * as L from './layout.js';
import { HILL } from './world5.js';

const R = (a, b) => a + Math.random() * (b - a);
const S = L.STALL, SW = (lx, lz = 0) => [S.x + lx, S.z + lz];   // (the stall's local → world: along x, +z the front)
// the stations along the table (local x) and what the vendor does there
const ST = { kurtos: -1.3, chestnut: -0.1, drinks: 1.15 };
export const STALL = { man: null, st: 'kurtos', t: 8, y: 0, spits: [], pan: null, nuts: [], coals: [], callT: 10, queue: [], serving: null, steamT: 0 };

// ---------------------------------------------------------------- Marika néni: a headscarf, a warm cardigan, an apron
function makeVendor() {
  const rig = makePerson({ scale: 0.95, shirt: 0x7a3e5a, pants: 0x3a3a44, hair: 0x8a8a8a, skin: 0xeec4a6, hat: false, dress: false, longHair: false, winter: true, winterHat: false, scarf: 0x7a3e5a, mitten: 0x5a2a3a });
  rig.S.add(partMesh((b) => {
    b.bx(0, 0.5, 0.152, 0.44, 0.76, 0.02, 0xf2efe6, 0, 0);       // the apron (over her coat)
    b.bx(0, 1.1, 0.152, 0.28, 0.16, 0.02, 0xf2efe6, 0, 0);        // its bib
    b.bx(0, 0.86, 0.162, 0.12, 0.08, 0.01, 0xc98a4a, 0, 0);       // a smear of cinnamon
    b.bx(0, 1.64, -0.02, 0.38, 0.14, 0.36, 0xc0392b, 0, 0);       // the headscarf: over the top…
    b.bx(0, 1.36, -0.16, 0.38, 0.34, 0.06, 0xc0392b, 0, 0);       // …down the back
    for (const s of [-1, 1]) b.bx(s * 0.18, 1.4, 0.02, 0.04, 0.28, 0.3, 0xc0392b, 0, 0);   // …the sides
    b.bx(0, 1.32, 0.17, 0.08, 0.06, 0.04, 0xc0392b, 0, 0);        // …the knot under the chin
    for (let i = 0; i < 5; i++) b.bx(-0.12 + i * 0.06, 1.66, 0.16, 0.025, 0.025, 0.01, 0xf2efe6, 0, 0);   // white dots on it
  }));
  return rig;
}

// a chimney cake's dough: a spiral of dough round a wooden spit – a striped texture (the sugar crust)
function spiralTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#b89870'; g.lineWidth = 5;
  for (let i = -64; i < 128; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 32, 64); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1); return t;
}
const RAW = new THREE.Color(0xf3e2b8), DONE = new THREE.Color(0xc98634);

export function buildStall5() {
  const T = HILL.T, y = heightAt(T, S.x, S.z); STALL.y = y;
  Object.assign(STALL, { st: 'kurtos', t: 8, spits: [], nuts: [], coals: [], callT: 10, queue: [], serving: null, steamT: 0 });
  const half = S.len / 2;
  // the table: a wooden top on trestles, a red-white skirt in front (the sign of a market stall), a white board behind
  scene.add(partMesh((b) => {
    const [x, z] = SW(0);
    b.bx(x, y + 0.86, z, S.len, 0.06, 0.8, 0x9a7048, 0, 0.01);
    for (const s of [-1, 1]) b.bx(x + s * (half - 0.15), y, z, 0.1, 0.86, 0.7, 0x6e4a2c, 0, 0);
    for (let i = 0; i < 12; i++) b.bx(x - half + (i + 0.5) * S.len / 12, y + 0.18, z + 0.41, S.len / 12, 0.66, 0.02, i % 2 ? 0xf2efe6 : 0xc0392b, 0, 0);
    // the canopy: four poles, a red-white striped roof (high: the vendor stays seen from the camera's side)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.bx(x + sx * (half + 0.05), y, z + sz * 0.55, 0.06, 2.3, 0.06, 0x5a3a22, 0, 0);
    for (let i = 0; i < 8; i++) b.bx(x - half - 0.1 + (i + 0.5) * (S.len + 0.2) / 8, y + 2.3, z, (S.len + 0.2) / 8, 0.05, 1.3, i % 2 ? 0xf2efe6 : 0xc0392b, 0, 0);
    // the chimney cake grill (left): a black trough on legs, two forked posts for the spits
    const [kx, kz] = SW(ST.kurtos, 0.05);
    b.bx(kx, y + 0.92, kz, 0.62, 0.16, 0.36, 0x262628, 0, 0.01);
    for (const s of [-1, 1]) b.bx(kx + s * 0.33, y + 0.92, kz, 0.04, 0.36, 0.04, 0x4a4a50, 0, 0);
    // the chestnut roaster (middle): a little round stove, the pan on it
    const [cx, cz] = SW(ST.chestnut, 0.05);
    b.bx(cx, y + 0.92, cz, 0.42, 0.22, 0.42, 0x2a2a2e, 0, 0.05); b.bx(cx, y + 0.98, cz + 0.211, 0.16, 0.08, 0.01, 0xff7a1a, 0, 0);   // (its little door glows)
    // the drinks (right): the mulled wine pot, the tea urn with its tap, the coffee machine, a stack of cups, a tray of cakes
    const [wx, wz] = SW(ST.drinks - 0.25, 0.02);
    b.bx(wx, y + 0.92, wz, 0.4, 0.06, 0.4, 0x2a2a2e, 0, 0.05);                  // a hot plate under the pot
    b.bx(wx, y + 0.98, wz, 0.38, 0.3, 0.38, 0x5a5f66, 0, 0.08);                 // the pot
    b.bx(wx, y + 1.26, wz, 0.32, 0.02, 0.32, 0x7a1628, 0, 0.05);                // the wine in it
    const [ux, uz] = SW(ST.drinks + 0.28, -0.05);
    b.bx(ux, y + 0.92, uz, 0.26, 0.46, 0.26, 0xc0c6cc, 0, 0.08); b.bx(ux, y + 1.38, uz, 0.14, 0.05, 0.14, 0x2a2a2a, 0, 0.03); b.bx(ux, y + 1.0, uz + 0.15, 0.05, 0.05, 0.06, 0x2a2a2a, 0, 0);   // the tea urn, its lid, its tap
    const [mx, mz] = SW(ST.drinks + 0.66, -0.1);
    b.bx(mx, y + 0.92, mz, 0.26, 0.36, 0.28, 0x1f1f22, 0, 0.02); b.bx(mx, y + 1.06, mz + 0.145, 0.1, 0.05, 0.02, 0xc0c6cc, 0, 0); b.bx(mx + 0.08, y + 1.2, mz + 0.145, 0.03, 0.03, 0.01, 0xe0302a, 0, 0);   // the coffee machine
    const [qx, qz] = SW(ST.drinks + 0.66, 0.24);
    for (let i = 0; i < 6; i++) b.bx(qx, y + 0.92 + i * 0.045, qz, 0.08, 0.05, 0.08, i % 2 ? 0xf2f2f2 : 0xe8e8e8, 0, 0);   // cups
    const [tx, tz] = SW(-0.75, 0.26);
    b.bx(tx, y + 0.92, tz, 0.34, 0.02, 0.18, 0xd8d2c4, 0, 0);
    for (let i = 0; i < 2; i++) b.bx(tx - 0.08 + i * 0.16, y + 0.94, tz, 0.08, 0.08, 0.16, 0xc98634, 0, 0.03);   // two chimney cakes, done
  }));
  { const [x, z] = SW(0); addBoxCol(x - half, z - 0.4, x + half, z + 0.4, 1.0); }
  // the glowing coals of the grill (flicker), the spits with their dough (turning, browning)
  const [kx, kz] = SW(ST.kurtos, 0.05);
  const coal = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.02, 0.28), new THREE.MeshBasicMaterial({ color: 0xff6a1a })); coal.position.set(kx, y + 1.09, kz); scene.add(coal); STALL.coals.push(coal);
  const tex = spiralTexture();
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group(); g.position.set(kx, y + 1.26, kz - 0.11 + i * 0.11); scene.add(g);
    const stick = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.018, 0.018), new THREE.MeshLambertMaterial({ color: 0xa8845a })); g.add(stick);
    const mat = new THREE.MeshLambertMaterial({ map: tex, color: RAW.clone() });
    const dough = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.36, 10), mat); dough.rotation.z = Math.PI / 2; g.add(dough);
    STALL.spits.push({ g, mat, done: R(0, 0.8) });
  }
  // the chestnut pan: a black pan with a long handle, a heap of chestnuts in it (they hop when shaken)
  const [cx, cz] = SW(ST.chestnut, 0.05);
  const pan = new THREE.Group(); pan.position.set(cx, y + 1.15, cz); scene.add(pan); STALL.pan = pan;
  pan.add(partMesh((b) => { b.bx(0, 0, 0, 0.4, 0.03, 0.4, 0x1c1c1e, 0, 0); for (const s of [-1, 1]) { b.bx(s * 0.2, 0, 0, 0.02, 0.06, 0.4, 0x1c1c1e, 0, 0); b.bx(0, 0, s * 0.2, 0.4, 0.06, 0.02, 0x1c1c1e, 0, 0); } b.bx(0, 0.02, -0.4, 0.04, 0.03, 0.42, 0x3a2a1a, 0, 0); }));
  for (let i = 0; i < 16; i++) {
    const n = partMesh((b) => { b.bx(0, 0, 0, 0.06, 0.05, 0.06, pick([0x6b3a1e, 0x5a2e16, 0x7a4424]), 0, 0.02); b.bx(0, 0.045, 0, 0.03, 0.012, 0.03, 0xd9b483, 0, 0); });
    n.position.set(R(-0.15, 0.15), 0.03, R(-0.15, 0.15)); n.rotation.y = R(0, 6.28); pan.add(n); STALL.nuts.push({ n, x: n.position.x, z: n.position.z, vy: 0, y: 0.03 });
  }
  // the vendor: behind the table, facing south
  const man = new Actor(makeVendor(), 'Marika néni'); man.stride = 3.8;
  const [vx, vz] = SW(ST.kurtos, -0.75); man.place(vx, vz, 0); scene.add(man.rig.root); STALL.man = man;
  // the chalk price board in front of the stall (an A-frame), facing south
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 320; const g = cv.getContext('2d');
  g.fillStyle = '#2b3a33'; g.fillRect(0, 0, 256, 320); g.strokeStyle = '#8a6440'; g.lineWidth = 14; g.strokeRect(0, 0, 256, 320);
  g.fillStyle = '#f4efe2'; g.textAlign = 'center'; g.font = 'bold 34px Bangers, Impact, sans-serif'; g.fillText('BÜFÉ', 128, 50);
  g.font = '23px "Patrick Hand", "Comic Sans MS", sans-serif'; g.textAlign = 'left';
  [['Forralt bor', '900'], ['Tea', '500'], ['Kávé', '600'], ['Kürtőskalács', '1800'], ['Sült gesztenye', '1200']].forEach(([n, p], i) => { g.fillText(n, 20, 100 + i * 42); g.textAlign = 'right'; g.fillText(p + ' Ft', 236, 100 + i * 42); g.textAlign = 'left'; });
  g.fillStyle = '#e8b04a'; g.fillText('★ Boldog karácsonyt! ★', 30, 302);
  const board = new THREE.Group(); const [bx, bz] = SW(-half - 0.7, 1.0); board.position.set(bx, heightAt(T, bx, bz), bz); board.rotation.y = 0.35; scene.add(board);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.78), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(cv) })); face.position.set(0, 0.53, 0.08); board.add(face);
  board.add(partMesh((b) => { b.bx(0, 0.1, 0.06, 0.68, 0.86, 0.03, 0x8a6440, 0, 0); for (const s of [-1, 1]) b.bx(s * 0.3, 0, -0.12, 0.05, 0.9, 0.05, 0x7a5634, 0, 0); }));
  addBoxCol(bx - 0.35, bz - 0.25, bx + 0.35, bz + 0.25, 0.9);
}

// ---------------------------------------------------------------- at work
function goTo(st) { const m = STALL.man; STALL.st = 'walk'; STALL.next = st; m.walkTo([SW(ST[st], -0.75)], 1.0); }
function workTick(dt) {
  const m = STALL.man, k = G.clockT, r = m.rig; STALL.t -= dt;
  if (STALL.st === 'walk') { m.update(dt); if (!m.path) { STALL.st = STALL.next; STALL.t = R(7, 12); } return; }
  m.heading = dampAngle(m.heading, 0, 8, dt);
  m.animate(dt, false, 0);
  if (STALL.st === 'kurtos') {   // turning the spits, now and then brushing on butter (the right hand to and fro)
    const brush = Math.sin(k * 3.2);
    r.sh[0].rotation.x = -1.05 + brush * 0.15; r.sh[1].rotation.x = -0.95;
  } else if (STALL.st === 'chestnut') {   // the pan shaken: both hands on the handle, a toss every 1.6 s
    const ph = (k / 1.6) % 1, toss = ph < 0.2 ? Math.sin(ph / 0.2 * Math.PI) : 0;
    r.sh[0].rotation.x = r.sh[1].rotation.x = -0.9 - toss * 0.25;
    STALL.pan.position.y = STALL.y + 1.15 + toss * 0.05; STALL.pan.rotation.x = -toss * 0.15;
    if (ph < dt / 1.6 + 1e-3) { for (const q of STALL.nuts) if (Math.random() < 0.7) q.vy = R(0.6, 1.3); soundAt(STALL.pan.position.x, STALL.pan.position.z, () => sfx.chestnutShake(), 0.7); }
  } else if (STALL.st === 'drinks') {   // stirring the mulled wine with the ladle
    r.sh[0].rotation.x = -1.0 + Math.sin(k * 2.2) * 0.12; r.sh[0].rotation.z = Math.cos(k * 2.2) * 0.12; r.sh[1].rotation.x = -0.4;
  }
  m.sync(); m.rig.root.position.y = STALL.y;
  if (STALL.t <= 0 && !STALL.serving) goTo(pick(['kurtos', 'chestnut', 'drinks'].filter((s) => s !== STALL.st)));
}
// a buyer at the counter (life5.js): she comes to the drinks, ladles / pours, hands the cup over; done → cb(item)
export function requestServe(who, cb) { if (STALL.queue.some((q) => q.who === who) || (STALL.serving && STALL.serving.who === who)) return; STALL.queue.push({ who, cb }); }
export const counterSpot = (i = 0) => SW(ST.drinks - 0.2 - i * 0.7, 0.95);   // (where a buyer stands: in front of the drinks)
function serveTick(dt) {
  const m = STALL.man;
  if (!STALL.serving && STALL.queue.length && STALL.st !== 'walk') { STALL.serving = STALL.queue.shift(); STALL.serving.t = 0; if (STALL.st !== 'drinks') goTo('drinks'); }
  const s = STALL.serving; if (!s || STALL.st === 'walk') return;
  s.t += dt; const r = m.rig;
  if (s.t < 0.1) say(m, pick(['Mit adhatok, drágám?', 'Forralt bort? Teát?', 'Tessék, mi legyen?']), 1.6);
  if (s.t > 1.4 && !s.poured) { s.poured = true; soundAt(m.pos.x, m.pos.z, () => sfx.ladle(), 0.7); }
  if (s.t > 1.2 && s.t < 2.6) { r.sh[0].rotation.x = -1.3 + Math.sin(s.t * 8) * 0.1; m.sync(); m.rig.root.position.y = STALL.y; }
  if (s.t > 2.6 && s.t < 3.4) { r.sh[0].rotation.x = -1.5; r.sh[1].rotation.x = -1.5; m.sync(); m.rig.root.position.y = STALL.y; }   // (handing it over the table)
  if (s.t > 3.4) { STALL.serving = null; STALL.t = R(4, 8); s.cb(pick(['bor', 'bor', 'tea', 'kávé', 'kürtős'])); }
}
// the spits turn, the dough browns, the coals glow; the chestnuts hop back into the pan; steam off the pot, the urn
function cookTick(dt) {
  const k = G.clockT, y = STALL.y;
  for (const sp of STALL.spits) {
    sp.g.rotation.x += dt * 1.6;
    sp.done += dt / 40; if (sp.done > 1) sp.done = 0;   // (a fresh dough, every 40 s)
    sp.mat.color.copy(RAW).lerp(DONE, Math.min(1, sp.done * 1.2));
  }
  for (const c of STALL.coals) c.material.color.setHSL(0.06 + 0.02 * Math.sin(k * 5), 1, 0.45 + 0.08 * Math.sin(k * 7.3 + 1));
  for (const q of STALL.nuts) { if (q.vy || q.y > 0.03) { q.vy -= 9.8 * dt; q.y = Math.max(0.03, q.y + q.vy * dt); if (q.y <= 0.03) q.vy = 0; q.n.position.y = q.y; q.n.rotation.x += dt * 9 * Math.sign(q.vy); } }
  if ((STALL.steamT -= dt) <= 0) {
    STALL.steamT = 0.3;
    const [wx, wz] = SW(ST.drinks - 0.25, 0.02), [cx, cz] = SW(ST.chestnut, 0.05), [kx, kz] = SW(ST.kurtos, 0.05);
    spawnFx(new V3(wx + R(-0.1, 0.1), y + 1.3, wz + R(-0.1, 0.1)), new V3(R(-0.05, 0.05), R(0.35, 0.6), R(-0.05, 0.05)), 0xf0eeea, R(0.06, 0.1), 1.6, -0.2);   // the wine's steam
    if (Math.random() < 0.6) spawnFx(new V3(cx + R(-0.1, 0.1), y + 1.22, cz + R(-0.1, 0.1)), new V3(R(-0.05, 0.1), R(0.4, 0.7), R(-0.05, 0.05)), pick([0xb4b4b8, 0x9a9a9e]), R(0.07, 0.12), 2, -0.15);   // the chestnuts' smoke
    if (Math.random() < 0.4) spawnFx(new V3(kx + R(-0.25, 0.25), y + 1.2, kz), new V3(R(-0.05, 0.05), R(0.3, 0.5), 0), 0xd8d4cc, 0.06, 1.2, -0.1);   // the grill's haze
  }
}
function callTick(dt) {
  const m = STALL.man, P = G.petike.pos, d = Math.hypot(P.x - S.x, P.z - (S.z + 1));
  if ((STALL.callT -= dt) > 0 || d > 5.5 || STALL.serving || STALL.st === 'walk') return;
  STALL.callT = R(14, 22);
  say(m, pick(['Forró gesztenyét, friss kürtőskalácsot!', 'Szia, kisfiam! Egy jó meleg teát?', 'A forralt bor csak a felnőtteknek, de teát adhatok!', 'Most sült ki a fahéjas kürtős!', 'Kávé, tea, forralt bor – minden forró!']), 2.6);
}

export function updateStall5(dt) {
  if (!STALL.man) return;
  workTick(dt); serveTick(dt); cookTick(dt); callTick(dt);
}
export const stallBodies = () => (STALL.man ? [STALL.man] : []);
