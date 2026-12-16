// Petyus kalandjai – 5. rész: élet az adventi vásárban.
// Járókelők a tér útjain (WAYS: pontok és köztük szabad vonalak – a bódék, a padok, a fa között), néha beállnak egy bódé elé a
// sorba, és bögrével, kürtőskaláccsal mennek tovább; az árusok a pultjuk mögött; a padokon ülők; a kórus a színpadon; a Mikulás
// a trónján, előtte sorban álló gyerekek; korcsolyázók a pályán; az élő betlehem (Mária, József, a szamár a karámban, bárányok);
// Lili a szüleivel sétál és megáll a bódéknál.
import * as THREE from 'three';
import { Actor } from '../../actors.js';
import { makePerson } from '../../rigs.js';
import { G } from '../../state.js';
import { camTarget, scene } from '../../scene.js';
import { say } from '../../ui.js';
import { partMesh } from '../../world.js';
import { dampAngle, pick } from '../../util.js';
import { Q } from '../../quality.js';
import { ADULT_LOOKS, cupArm, cupTick, holdCup } from '../cups5.js';
import * as L from './mlayout.js';
import { MKT } from './mworld5.js';

const R = (a, b) => a + Math.random() * (b - a);
export const MLIFE = { walkers: [], vendors: [], sitters: [], choir: [], santa: null, kids: [], skaters: [], nativity: [], donkey: null, lili: null };
const COATS = [0x2f7fd6, 0xe0a82e, 0x3aa35a, 0xd94f70, 0x7c3f6e, 0xe0782a, 0x1f8a8a, 0xc0392b, 0x3d5a80, 0x5a6a7a, 0x8a3a5a, 0x2b2f38];
const KIDS = ['Bence', 'Zsófi', 'Marci', 'Dóri', 'Ádám', 'Panni', 'Levi', 'Emma'];
const look = (i) => ({ ...ADULT_LOOKS[i % ADULT_LOOKS.length], shirt: COATS[(i * 5) % COATS.length], hat: false });
function person(o, name) { const rig = makePerson({ dress: false, winter: true, ...o }), a = new Actor(rig, name); scene.add(rig.root); return a; }

// ---------------------------------------------------------------- the walkers: node to node on WAYS, now and then a stall
const ADJ = L.WAYS.p.map(() => []); for (const [i, j] of L.WAYS.e) { ADJ[i].push(j); ADJ[j].push(i); }
const nearStall = (i) => { const [x, z] = L.WAYS.p[i]; return MKT.stalls.find((s) => Math.hypot(s.front[0] - x, s.front[1] - z) < 7.5 && s.kind !== 'celbadobo') || null; };
function addWalker(i) {
  const kid = i % 5 === 3, a = person(kid ? { scale: R(0.62, 0.74), shirt: COATS[(i * 3) % COATS.length], pants: pick([0x2b2f38, 0x3c4a5e]), longHair: i % 2 === 0, hatColor: COATS[(i * 7 + 1) % COATS.length] } : { ...look(i), hatColor: COATS[(i * 7 + 2) % COATS.length], hat: i % 3 === 0 }, kid ? pick(KIDS) : pick(['Vásárló', 'Néni', 'Bácsi', 'Anyuka', 'Apuka']));
  a.stride = kid ? 7 : 4.6;
  const n = Math.floor(Math.random() * L.WAYS.p.length), [x, z] = L.WAYS.p[n];
  const w = { a, node: n, prev: -1, off: R(-0.6, 0.6), st: 'walk', t: 0, stall: null, said: 0, sp: kid ? R(1.2, 1.6) : R(0.9, 1.3) };
  a.place(x + w.off, z, R(0, 6.28)); MLIFE.walkers.push(w);
  if (!kid && Math.random() < 0.35) holdCup(a, pick(['bor', 'tea', 'kürtős']));
}
function nextNode(w) {
  const opts = ADJ[w.node].filter((j) => j !== w.prev), j = opts.length ? pick(opts) : ADJ[w.node][0];
  w.prev = w.node; w.node = j; const [x, z] = L.WAYS.p[j];
  w.a.walkTo([[x + w.off, z + w.off * 0.5]], w.sp);
}
function walkerTick(w, dt) {
  const a = w.a; w.t -= dt;
  if (w.st === 'walk') {
    a.update(dt);
    if (a.cup) { cupArm(a, 0); a.sync(); cupTick(a, dt); }
    if (!a.path) {
      const s = !a.cup && Math.random() < 0.3 ? nearStall(w.node) : null;
      if (s && s.queue.length < 3) {   // into the stall's queue: behind the ones already there
        s.queue.push(w); w.stall = s; w.st = 'toStall';
        const k = s.queue.length - 1, c = Math.cos(s.rot), sn = Math.sin(s.rot);
        a.walkTo([[s.front[0] + sn * k * 0.8 + c * w.off * 0.4, s.front[1] + c * k * 0.8 - sn * w.off * 0.4]], w.sp);
      } else nextNode(w);
    }
  } else if (w.st === 'toStall') {
    a.update(dt);
    if (!a.path) { w.st = 'queue'; w.t = R(6, 14); }
  } else if (w.st === 'queue') {
    const s = w.stall; a.heading = dampAngle(a.heading, s.rot + Math.PI, 5, dt); a.animate(dt, false, 0); a.sync();
    if (w.t <= 0 && s.queue[0] === w) {   // served: a cup / a cake, on again
      s.queue.shift(); w.stall = null; w.st = 'walk';
      holdCup(a, { langos: 'kürtős', kurtos: 'kürtős', forralt: 'bor', gesztenye: 'kürtős', sajt: 'kürtős' }[s.kind] || (Math.random() < 0.5 ? 'tea' : null));
      nextNode(w);
    } else if (w.t <= 0) w.t = 1;
  }
  const P = G.petike.pos, d = Math.hypot(P.x - a.pos.x, P.z - a.pos.z);
  if (d < 1.6 && !w.said && Math.random() < 0.5) { w.said = 1; say(a, pick(['Bocsánat!', 'Hoppá, kisfiam!', 'Vigyázz, forró!', 'Boldog karácsonyt!', 'Szép estét!']), 1.6); }
  if (d > 6) w.said = 0;
}

// ---------------------------------------------------------------- the vendors behind their counters, the people on the benches
const VENDOR = { langos: 'Lángosos néni', kurtos: 'Kürtőskalácsos', forralt: 'Forraltboros', mezeskalacs: 'Mézeskalácsos néni', jatek: 'Játékárus', gesztenye: 'Gesztenyesütő bácsi', celbadobo: 'Célbadobós', kezmuves: 'Kézműves néni', gyertya: 'Gyertyaárus', vattacukor: 'Vattacukros', fagyongy: 'Fagyöngyárus', sajt: 'Sajtos bácsi' };
function buildVendors() {
  MKT.stalls.forEach((s, i) => {
    const a = person({ ...look(i + 3), scale: R(0.9, 0.98), hat: s.kind === 'langos', hatColor: 0xf6f6f2 }, VENDOR[s.kind]);
    a.place(s.inside[0], s.inside[1], s.rot); MLIFE.vendors.push({ a, s, ph: R(0, 6) });
  });
}
function vendorTick(v, dt) {
  const a = v.a, k = G.clockT + v.ph; a.animate(dt, false, 0);
  a.rig.sh[0].rotation.x = -0.5 + Math.sin(k * 2.3) * 0.25 * (v.s.queue.length ? 1 : 0.3); a.rig.sh[1].rotation.x = -0.4;   // (serving: busy hands)
  a.sync();
}
function buildSitters() {
  MKT.seats.forEach((p, i) => {
    if (i % 2) return;
    const a = person(look(i + 7), 'Vendég'); a.place(p.x, p.z, p.h); a.seatH = 0.45; a.sit = a.sitTarget = 1; a.sync();
    holdCup(a, pick(['bor', 'tea', 'kürtős'])); MLIFE.sitters.push({ a, ph: R(0, 6), place: p });
  });
}
function sitterTick(o, dt) {
  const a = o.a, k = G.clockT + o.ph; a.heading = o.place.h; a.animate(dt, false, 0);
  let sip = Math.max(0, Math.sin(k * 0.45) - 0.55) / 0.45; sip = sip * sip * (3 - 2 * sip);
  if (a.rig.fore) a.rig.fore[1].rotation.x = -0.5;
  cupArm(a, sip); a.sync(); cupTick(a, dt, sip);
}

// ---------------------------------------------------------------- the choir, Santa and the children queueing to him
function buildChoir() {
  const S = L.STAGE;
  for (let k = 0; k < 5; k++) {
    const a = person({ shirt: k % 2 ? 0x8a1f2a : 0x1f3a5a, pants: 0x1f1f24, hair: pick([0x3a2a1a, 0x9a9a9a, 0xc8a060]), longHair: k % 2 === 0, hat: false, winterHat: false, scarf: 0xf6f2ea }, 'Kórus');
    a.place(S.x - 3.6 + k * 1.8, S.z + 0.3, 0); a.rig.root.position.y = S.h;
    const book = partMesh((b) => b.bx(0, -0.05, 0.12, 0.26, 0.04, 0.2, 0x7a1a20, 0, 0)); if (a.rig.fore) a.rig.fore[0].add(book);
    MLIFE.choir.push({ a, ph: k * 0.7 });
  }
}
function choirTick(o, dt) {
  const a = o.a, k = G.clockT * 1.6 + o.ph; a.animate(dt, false, 0);
  a.rig.root.rotation.z = Math.sin(k) * 0.04;   // (swaying to the song)
  a.rig.sh[0].rotation.x = -0.6; if (a.rig.fore) a.rig.fore[0].rotation.x = -1.0;
  a.sync(); a.rig.root.position.y = L.STAGE.h;
}
function buildSanta() {
  const S = L.SANTA, a = person({ shirt: 0xc0262a, pants: 0xc0262a, skin: 0xf0c8a8, hair: 0xf6f6f2, hatColor: 0xc0262a, pom: 0xf6f6f2, scarf: 0xf6f6f2, mitten: 0x1a1a1a, boot: 0x1a1a1a, zipColor: 0xf6f6f2, scale: 1.02 }, 'Mikulás');
  a.rig.S.add(partMesh((b) => { b.bx(0, 1.25, 0.13, 0.36, 0.3, 0.1, 0xf6f6f2, 0, 0.04); b.bx(0, 1.42, 0.16, 0.28, 0.06, 0.06, 0xf6f6f2, 0, 0); b.bx(0, 0.88, 0.14, 0.62, 0.1, 0.26, 0x1a1a1a, 0, 0); b.bx(0, 0.88, 0.27, 0.12, 0.1, 0.02, 0xd8b84a, 0, 0); }));   // the beard, the moustache, the belt and buckle
  a.place(S.x, S.z + 0.05, 0); a.seatH = 0.85; a.sit = a.sitTarget = 1; a.sync();
  MLIFE.santa = a;
  for (let k = 0; k < 4; k++) {   // children in a queue to him, a parent beside the last
    const c = person({ scale: R(0.6, 0.72), shirt: COATS[(k * 3 + 1) % COATS.length], pants: 0x2b2f38, longHair: k % 2 === 1, hatColor: COATS[(k * 5) % COATS.length] }, KIDS[k + 2]);
    c.place(S.x - 0.4 - k * 0.15, S.z + 1.6 + k * 0.85, Math.PI); MLIFE.kids.push({ a: c, ph: R(0, 6) });
  }
}
function santaTick(dt) {
  const a = MLIFE.santa; if (!a) return;
  a.animate(dt, false, 0); a.rig.sh[1].rotation.x = -0.4 + Math.sin(G.clockT * 1.5) * 0.15; a.sync(); a.rig.root.position.y = 0.3;
  for (const k of MLIFE.kids) { k.a.animate(dt, false, 0); k.a.rig.root.position.y = Math.max(0, Math.sin(G.clockT * 5 + k.ph)) * 0.05; k.a.sync(); }   // (bouncing with excitement)
  const P = G.petike.pos;
  if (Math.hypot(P.x - a.pos.x, P.z - a.pos.z) < 3.2 && !a.said) { a.said = true; say(a, 'Ho-ho-hó! Jó voltál idén, kisfiam?', 2.6); setTimeout(() => say(G.petike, 'Ö… nagyjából!', 1.8), 2400); }
}

// ---------------------------------------------------------------- the skaters on the rink (their own loops)
function buildSkaters() {
  const K = L.RINK, cx = (K.x0 + K.x1) / 2, cz = (K.z0 + K.z1) / 2;
  for (let k = 0; k < (Q.level >= 1 ? 6 : 3); k++) {
    const a = person({ scale: k % 3 === 2 ? 0.68 : R(0.88, 0.98), shirt: COATS[(k * 4 + 2) % COATS.length], pants: 0x1f2430, longHair: k % 2 === 0, hatColor: COATS[(k * 3) % COATS.length] }, 'Korcsolyázó');
    MLIFE.skaters.push({ a, cx, cz, rx: (K.x1 - K.x0) / 2 - 1.6 - (k % 3) * 1.4, rz: (K.z1 - K.z0) / 2 - 1.4 - (k % 3) * 1.1, ang: k * 1.1, sp: R(0.35, 0.55) * (k % 4 === 3 ? -1 : 1), novice: k === 4 });
  }
}
function skaterTick(s, dt) {
  const a = s.a; s.ang += s.sp * dt * (s.novice ? 0.5 : 1);
  const x = s.cx + Math.cos(s.ang) * s.rx, z = s.cz + Math.sin(s.ang) * s.rz, dx = -Math.sin(s.ang) * s.rx * Math.sign(s.sp), dz = Math.cos(s.ang) * s.rz * Math.sign(s.sp);
  a.pos.set(x, 0, z); a.heading = a.targetHeading = Math.atan2(dx, dz);
  a.animate(dt, true, 1.3);
  const g = Math.sin(G.clockT * 2.4 + s.ang * 3);   // (the glide: a long push to each side, arms out)
  a.rig.hip[0].rotation.x = -0.2 + g * 0.35; a.rig.hip[1].rotation.x = -0.2 - g * 0.35; a.rig.knee[0].rotation.x = a.rig.knee[1].rotation.x = 0.35;
  a.rig.sh[0].rotation.z = -0.5 - (s.novice ? 0.5 + Math.sin(G.clockT * 9) * 0.3 : 0); a.rig.sh[1].rotation.z = 0.5 + (s.novice ? 0.5 + Math.cos(G.clockT * 8) * 0.3 : 0);
  a.rig.root.rotation.z = g * 0.08;
  a.sync();
}

// ---------------------------------------------------------------- the live nativity: Mary, Joseph, the donkey, two sheep
function makeDonkey() {
  const g = new THREE.Group(), body = partMesh((b) => {
    const grey = 0x8a8278, light = 0xc8c0b4, dark = 0x3a3430;
    b.bx(0, 0.55, 0, 0.42, 0.42, 1.0, grey, 0, 0.04);                               // the body
    for (const [x, z] of [[-0.14, 0.36], [0.14, 0.36], [-0.14, -0.36], [0.14, -0.36]]) { b.bx(x, 0, z, 0.11, 0.58, 0.11, grey, 0, 0.03); b.bx(x, 0, z, 0.12, 0.08, 0.12, dark, 0, 0); }
    b.bx(0, 0.5, -0.52, 0.06, 0.38, 0.06, grey, 0, 0); b.bx(0, 0.42, -0.54, 0.1, 0.1, 0.1, dark, 0, 0);   // the tail
    b.bx(0, 0.55, 0.02, 0.36, 0.08, 0.9, light, 0, 0.02);                           // the pale belly
  });
  const head = new THREE.Group(); head.position.set(0, 0.9, 0.5);
  head.add(partMesh((b) => {
    const grey = 0x8a8278;
    b.bx(0, -0.1, 0.02, 0.2, 0.36, 0.22, grey, 0.5, 0.04);                          // the neck
    b.bx(0, 0.12, 0.2, 0.22, 0.22, 0.42, grey, 0, 0.04); b.bx(0, 0.1, 0.42, 0.2, 0.16, 0.1, 0xc8c0b4, 0, 0);   // the head, the muzzle
    for (const s of [-1, 1]) { b.bx(s * 0.08, 0.32, 0.12, 0.07, 0.32, 0.05, grey, 0, 0); b.bx(s * 0.08, 0.36, 0.14, 0.04, 0.22, 0.02, 0xe8b0a8, 0, 0); b.bx(s * 0.115, 0.17, 0.3, 0.02, 0.04, 0.04, 0x111111, 0, 0); }   // the long ears, the eyes
    b.bx(0, 0.24, 0.0, 0.05, 0.16, 0.3, 0x3a3430, 0, 0);                            // the mane
  }));
  g.add(body, head); g.userData.head = head;
  return g;
}
function makeSheep() {
  return partMesh((b) => {
    b.bx(0, 0.3, 0, 0.42, 0.34, 0.6, 0xf2eee4, 0, 0.06); b.bx(0, 0.36, 0.36, 0.2, 0.2, 0.22, 0x3a3430, 0, 0);
    for (const [x, z] of [[-0.12, 0.2], [0.12, 0.2], [-0.12, -0.2], [0.12, -0.2]]) b.bx(x, 0, z, 0.07, 0.32, 0.07, 0x2a2420, 0, 0);
  });
}
function buildNativityLife() {
  const N = L.NATIVITY, P = L.PEN;
  const mary = person({ shirt: 0x3f6fb5, pants: 0x3f6fb5, longHair: true, hair: 0x3a2a1a, hat: false, winterHat: false, scarf: 0xf2eee4, scale: 0.92 }, 'Mária');
  mary.place(N.x - 1.1, N.z + 0.3, Math.PI * 0.6); mary.seatH = 0.3; mary.sit = mary.sitTarget = 1; mary.sync();
  const jozsef = person({ shirt: 0x7a5a36, pants: 0x5a4028, hair: 0x4a3020, hat: false, winterHat: false, scarf: 0x9a7a50 }, 'József');
  jozsef.rig.S.add(partMesh((b) => b.bx(0.32, 0, 0.1, 0.06, 1.9, 0.06, 0x6a4a2e, 0, 0)));   // the shepherd's staff
  jozsef.place(N.x + 1.2, N.z + 0.1, -Math.PI * 0.6);
  MLIFE.nativity.push(mary, jozsef);
  const d = makeDonkey(); d.position.set((P.x0 + P.x1) / 2, 0, (P.z0 + P.z1) / 2); d.rotation.y = 0.4; scene.add(d);
  MLIFE.donkey = { g: d, t: 0, ph: 0 };
  for (const [x, z, r] of [[N.x + 2.4, N.z + 0.9, -0.8], [N.x - 2.6, N.z + 1.2, 1.1]]) { const s = makeSheep(); s.position.set(x, 0, z); s.rotation.y = r; scene.add(s); MLIFE.nativity.push({ sheep: s, ph: R(0, 6) }); }
}
function nativityTick(dt) {
  for (const o of MLIFE.nativity) if (o.sheep) o.sheep.position.y = 0; else { o.animate(dt, false, 0); o.sync(); }
  const D = MLIFE.donkey; if (!D) return;
  D.ph += dt; const h = D.g.userData.head;
  h.rotation.x = 0.35 + Math.max(0, Math.sin(D.ph * 0.5)) * 0.4;   // (dozing: the head drooping, lifting now and then)
  h.rotation.y = Math.sin(D.ph * 0.23) * 0.3;
}

// ---------------------------------------------------------------- Lili with her parents: walking the square, stopping at stalls
function buildLiliFamily() {
  const rig = makePerson({ scale: 0.82, dress: false, skin: 0xf3d2b8, hair: 0xe8c45a, shirt: 0xd63a3a, pants: 0x2f3a56, longHair: false, winter: true, hatColor: 0xf6f6f2, pom: 0xd63a3a, scarf: 0xf6f6f2, mitten: 0xf6f6f2, boot: 0xf2f0ea, zipColor: 0xf6f6f2 });
  rig.S.add(partMesh((b) => { for (const s of [-1, 1]) { b.bx(s * 0.2, 1.12, -0.06, 0.08, 0.36, 0.08, 0xe8c45a, 0, 0); b.bx(s * 0.2, 1.08, -0.06, 0.09, 0.05, 0.09, 0xd63a3a, 0, 0); } }));   // (her plaits)
  const lili = new Actor(rig, 'Lili'); lili.stride = 5.5; scene.add(rig.root);
  const mum = person({ shirt: 0xe8e0d0, pants: 0x3a3a44, hair: 0xe0c070, longHair: true, scale: 0.92, hat: false, hatColor: 0xd63a3a }, 'Lili anyukája');
  const dad = person({ shirt: 0x2f3f5a, pants: 0x2b2f38, hair: 0x6a4a2a, glasses: true, hat: false, hatColor: 0x2f3f5a }, 'Lili apukája');
  const [x, z] = L.WAYS.p[9];
  lili.place(x, z, 0); mum.place(x - 0.8, z - 0.4, 0); dad.place(x + 0.8, z - 0.5, 0);
  MLIFE.lili = { a: lili, mum, dad, node: 9, prev: -1, st: 'walk', t: 0, met: false, lineT: 0 };
}
function liliTick(dt) {
  const F = MLIFE.lili; if (!F) return;
  const a = F.a; F.t -= dt;
  if (F.st === 'walk' && !a.path) {
    const s = Math.random() < 0.6 ? nearStall(F.node) : null;
    if (s) { F.st = 'look'; F.t = R(10, 20); F.s = s; a.walkTo([[s.front[0] + Math.sin(s.rot) * 0.4, s.front[1] + Math.cos(s.rot) * 0.4]], 1.1); }
    else { const opts = ADJ[F.node].filter((j) => j !== F.prev), j = opts.length ? pick(opts) : ADJ[F.node][0]; F.prev = F.node; F.node = j; a.walkTo([L.WAYS.p[j]], 1.0); }
  } else if (F.st === 'look' && !a.path) { a.targetHeading = F.s.rot + Math.PI; if (F.t <= 0) F.st = 'walk'; }
  a.update(dt);
  // the parents beside her (a step behind, either side)
  const h = a.heading, bx = -Math.sin(h), bz = -Math.cos(h), sx = Math.cos(h), sz = -Math.sin(h);
  for (const [p, side] of [[F.mum, -1], [F.dad, 1]]) {
    const tx = a.pos.x + bx * 0.9 + sx * side * 0.8, tz = a.pos.z + bz * 0.9 + sz * side * 0.8, d = Math.hypot(tx - p.pos.x, tz - p.pos.z);
    if (d > 0.4) { if (!p.path || d > 1.2) p.walkTo([[tx, tz]], Math.min(2.2, 0.8 + d)); } else if (!p.path) p.targetHeading = a.path ? h : F.st === 'look' ? F.s.rot + Math.PI : h;
    p.update(dt);
  }
  const P = G.petike.pos, d = Math.hypot(P.x - a.pos.x, P.z - a.pos.z);
  if (d < 4 && !F.met) {
    F.met = true; F.lineT = 20;
    say(a, 'Szia, Petyus! Ti is itt vagytok?', 2.6);
    setTimeout(() => say(G.petike, 'Szia, Lili! Igen… ööö… a vásár miatt.', 2.4), 2600);
    setTimeout(() => say(F.mum, 'Jó estét! Lili sokat mesél rólad, Petyus.', 2.6), 5200);
    setTimeout(() => say(a, 'ANYA!!', 1.4), 7600);
  } else if (d < 4.5 && F.met && (F.lineT -= dt) <= 0) {
    F.lineT = 18 + Math.random() * 10;
    say(a, pick(['Láttad a Mikulást? Olyan igazinak tűnik!', 'A célbadobónál óriási macik vannak!', 'Ez a karácsonyfa még nagyobb, mint tavaly!', 'Anya megígérte, hogy veszünk vattacukrot.']), 2.4);
  }
}

// ---------------------------------------------------------------- build, tick
export function buildMarketLife() {
  for (const k of Object.keys(MLIFE)) if (Array.isArray(MLIFE[k])) MLIFE[k].length = 0;
  for (const s of MKT.stalls) s.queue.length = 0;
  const n = Q.level >= 2 ? 34 : Q.level === 1 ? 22 : 14;
  for (let i = 0; i < n; i++) addWalker(i);
  buildVendors(); buildSitters(); buildChoir(); buildSanta(); buildSkaters(); buildNativityLife(); buildLiliFamily();
}
let cullT = 0;
export function updateMarketLife(dt) {
  for (const w of MLIFE.walkers) walkerTick(w, dt);
  for (const v of MLIFE.vendors) vendorTick(v, dt);
  for (const o of MLIFE.sitters) sitterTick(o, dt);
  for (const o of MLIFE.choir) choirTick(o, dt);
  for (const s of MLIFE.skaters) skaterTick(s, dt);
  santaTick(dt); nativityTick(dt); liliTick(dt);
  if ((cullT -= dt) <= 0) {   // the far ones are not drawn
    cullT = 0.3; const far = (G.fps ? 60 : 36) * Math.max(1, G.zoom || 1), c = G.fps ? G.petike.pos : camTarget;
    for (const o of [...MLIFE.walkers, ...MLIFE.vendors, ...MLIFE.sitters, ...MLIFE.skaters]) o.a.rig.root.visible = Math.abs(o.a.pos.x - c.x) < far && Math.abs(o.a.pos.z - c.z) < far;
  }
}
// who stands in Petyus's way (he is pushed out of them)
export const marketBodies = () => [...MLIFE.walkers.map((w) => w.a), ...MLIFE.kids.map((k) => k.a), ...MLIFE.nativity.filter((o) => o.pos), MLIFE.santa, ...(MLIFE.lili ? [MLIFE.lili.a, MLIFE.lili.mum, MLIFE.lili.dad] : []), ...MLIFE.skaters.map((s) => s.a)].filter(Boolean);
