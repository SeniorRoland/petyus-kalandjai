// Petyus kalandjai – a promóvideó rockzenéje: a vágási lista (timeline.js) jelzéseihez komponálva, valódi hangmintákkal
// (MuseScore_General.sf3 hangkészlet, MIT – sf/; spessasynth_core: Node-ban renderel, böngésző nélkül).
//   tension → hidegindítás: tompított gitár-riff, szívdobbanás-lábdob, fordított cintányér a „…CSIBÉSZ.”-ig
//   boom / braam / thud / scare → ütések (cintányér, lábdob, kitartott power chord, tamok)
//   trailer → két torzított ritmusgitár (bal–jobb), basszusgitár, dob; fejezetenként erősödik (szeptembertől szólógitár-téma,
//             októbertől ride és orgona, novemberben dupla lábdob); fejezetek előtt tamos átvezetés
//   riser → emelkedés a finálé előtt (kromatikus tremolós power chordok, gyorsuló pergő) · stop → csend · a végén nagy zárás
// renderScore(cut, frames, fps, file) → 48 kHz-es sztereó WAV
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SoundBankLoader, SpessaSynthProcessor, audioToWav } from 'spessasynth_core';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RATE = 48000;
const N = (s) => { const m = /^([a-g])(#|b)?(-?\d)$/.exec(s); return { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12; };

// the channels and their [GM program, volume, pan (0 left … 127 right), reverb]
const CH = { gtrL: 0, gtrR: 1, bass: 2, lead: 3, mute: 4, organ: 5, trem: 6, drums: 9, rcym: 10 };
const SETUP = {
  0: [30, 100, 18, 25], 1: [30, 100, 110, 25], 2: [34, 112, 64, 10], 3: [29, 96, 72, 55], 4: [28, 100, 60, 40],
  5: [18, 70, 64, 50], 6: [44, 80, 64, 60], 9: [0, 120, 64, 30], 10: [119, 105, 64, 50],
};
const BPM = 132, BEAT = 60 / BPM, BAR = BEAT * 4, S16 = BEAT / 4;
// the progression: power chords on these roots (i – VI – VII … in d minor)
const PROG = ['d2', 'd2', 'bb1', 'c2', 'd2', 'd2', 'f2', 'c2'];
// the rhythm guitars' 16ths: x = palm-muted chug, O = open accent (rings to the next hit), . = rest
const RIFF = ['O.x.xxO.x.xxO.x.', 'O.x.xxO.x.xO..O.'];
// the lead's theme, a bar a line: [note, beats]
const THEME = [[['d4', 1.5], ['f4', 0.5], ['a4', 1], ['d5', 1]], [['c5', 1.5], ['a4', 2.5]], [['bb4', 1.5], ['a4', 0.5], ['f4', 1], ['d4', 1]], [['e4', 1.5], ['g4', 1], ['c5', 1.5]],
  [['d5', 1.5], ['f5', 0.5], ['e5', 1], ['d5', 1]], [['a4', 4]], [['c5', 1.5], ['d5', 0.5], ['f5', 1], ['e5', 1]], [['d5', 2], ['c5', 1], ['e5', 1]]];
const DR = { kick: 36, kick2: 35, snare: 38, rim: 37, hat: 42, ohat: 46, crash: 49, crash2: 57, china: 52, ride: 51, splash: 55, tomF: 41, tomL: 43, tomM: 45, tomM2: 47, tomH: 48, tomH2: 50 };

export async function renderScore(cut, frames, fps, file) {
  const ev = [];   // { t, f(synth) }
  const at = (t, f) => ev.push({ t, f });
  const note = (ch, n, t, len, vel = 100) => { if (len <= 0) return; at(t, (s) => s.noteOn(ch, n, Math.max(1, Math.min(127, Math.round(vel))))); at(t + len, (s) => s.noteOff(ch, n)); };
  const cc = (ch, c, v, t) => at(t, (s) => s.controllerChange(ch, c, Math.max(0, Math.min(127, Math.round(v)))));
  const ramp = (ch, c, from, to, t0, t1) => { for (let t = t0; t <= t1 + 1e-6; t += 0.04) cc(ch, c, from + (to - from) * Math.min(1, (t - t0) / Math.max(0.01, t1 - t0)), t); };
  const drum = (n, t, vel = 100) => { if (n === undefined) throw new Error('ismeretlen dob @ ' + t.toFixed(2)); note(CH.drums, n, t, 0.12, vel); };
  // a power chord (root, fifth, octave) on both guitars – the right one a hair later, like two takes
  // (below the drop-D string an octave up)
  const power = (root, t, len, vel = 100, guitars = [CH.gtrL, CH.gtrR]) => guitars.forEach((g, k) => {
    if (root < 38) root += 12;
    const d = k * 0.009, v = vel - k * 4;
    for (const iv of [0, 7, 12]) note(g, root + iv, t + d, len, v);
  });

  const start = []; frames.reduce((s, n, i) => { start[i] = s / fps; return s + n; }, 0);
  const total = frames.reduce((a, b) => a + b, 0) / fps;
  const find = (fn) => cut.findIndex(fn);
  const iTrailer = find((c) => c.music && c.music.base === 'trailer');
  const iRiser = find((c) => c.music && c.music.stinger === 'riser');
  const iStop = find((c) => c.music && c.music.stop);
  const iEnd = cut.length - 1 - [...cut].reverse().findIndex((c) => c.music && c.music.base === 'trailer');
  const tStart = start[iTrailer], tRiser = start[iRiser], tStop = start[iStop], tEnd = start[iEnd];
  const chapters = cut.map((c, i) => (c.chapter ? start[i] : null)).filter((t) => t !== null);
  const level = (t) => chapters.filter((c) => c <= t + 0.01).length;   // 1 … 4: how far into the trailer

  // ---------------------------------------------------------------- the hits
  const boom = (t, len = 1.8) => {
    drum(DR.kick2, t, 127); drum(DR.kick, t, 127); drum(DR.crash, t, 127); drum(DR.china, t, 115); drum(DR.tomF, t, 120);
    power(N('d2'), t, len, 120); note(CH.bass, N('d2'), t, len, 120);
  };
  const braam = (t) => { drum(DR.kick, t, 125); drum(DR.crash2, t, 120); power(N('d2'), t, 0.9, 118); note(CH.bass, N('d2'), t, 0.9, 118); };
  const thud = (t) => { drum(DR.kick2, t, 127); drum(DR.tomF, t, 120); drum(DR.splash, t, 105); };
  const scare = (t) => { drum(DR.crash, t, 120); drum(DR.kick, t, 120); for (const g of [CH.gtrL, CH.gtrR]) for (const n of ['d3', 'g#3']) note(g, N(n), t, 0.7, 112); };
  // a reverse cymbal that peaks at `t`
  const swell = (t, len = 1.4) => note(CH.rcym, N('c4'), t - len, len, 115);
  // a tom fill over the last beat before `t`
  const fill = (t, beats = 1) => {
    const toms = [DR.tomH2, DR.tomH, DR.tomM2, DR.tomM, DR.tomL, DR.tomF];
    const n = Math.round(beats * 4); for (let k = 0; k < n; k++) drum(toms[Math.floor(k * toms.length / n)], t - (n - k) * S16, 95 + k * 4);
  };

  // ---------------------------------------------------------------- the cold open: a muted riff and a heartbeat
  for (let i = 0; i < 16; i++) cc(i, 11, 127, 0);
  const tBoom = start[2], tTitle = start[3];
  for (let t = 0.15, k = 0; t < tBoom - 0.05; t += S16, k++) {
    const pat = 'x.xx.x.xx.x.x.xx'[k % 16]; if (pat === 'x') note(CH.mute, N(k % 16 === 15 ? 'f2' : 'd2'), t, S16 * 0.8, 70 + 30 * (t / tBoom));
  }
  for (let t = 0.15; t < tBoom - 0.1; t += BEAT) { drum(DR.kick, t, 90); drum(DR.kick, t + 0.17, 70); }
  swell(tBoom, 1.6);
  for (let k = 0; k < 8; k++) drum(DR.snare, tBoom - (8 - k) * S16, 70 + k * 7);
  boom(tBoom, tTitle - tBoom);
  braam(tTitle); note(CH.lead, N('d5'), tTitle + 0.05, tStart - tTitle - 0.2, 105); note(CH.lead, N('a4'), tTitle + 0.05, tStart - tTitle - 0.2, 95);
  fill(tStart, 1);

  // ---------------------------------------------------------------- the trailer: from August to the riser
  for (let bar = 0; ; bar++) {
    const t0 = tStart + bar * BAR; if (t0 >= tStop) break;
    const root = N(PROG[bar % 8]), lvl = level(t0 + 0.01), riff = RIFF[bar % 2];
    // the rhythm guitars and the bass
    for (let k = 0; k < 16; k++) {
      const t = t0 + k * S16, c = riff[k]; if (t >= tStop) break; if (c === '.') continue;
      let e = k + 1; while (e < 16 && riff[e] === '.') e++;
      const len = c === 'O' ? Math.min((e - k) * S16 * 0.95, tStop - t) : S16 * 0.55;
      power(root, t, len, c === 'O' ? 108 + lvl * 3 : 86 + lvl * 4);
      note(CH.bass, root - 12 < 28 ? root : root - 12, t, c === 'O' ? len : S16 * 0.7, c === 'O' ? 112 : 98);
    }
    // the drums
    for (let k = 0; k < 16; k++) {
      const t = t0 + k * S16; if (t >= tStop) break;
      if ([0, 6, 10].includes(k) || (lvl >= 2 && k === 11) || (lvl >= 4 && k % 2 === 1 && k > 11)) drum(DR.kick, t, k === 0 ? 120 : 105);
      if (k === 4 || k === 12) drum(DR.snare, t, 118);
      if (k % 2 === 0) drum(lvl >= 3 ? DR.ride : DR.hat, t, k % 4 === 0 ? 92 : 72);
      if (lvl >= 2 && k === 14 && lvl < 3) drum(DR.ohat, t, 85);
    }
    if (lvl >= 4 || bar % 4 === 0) drum(DR.crash, t0, 110);
    // the organ under it, from October
    if (lvl >= 3) for (const iv of [12, 19, 24]) note(CH.organ, root + iv, t0, Math.min(BAR, tStop - t0), 80);
    // the lead's theme, from September (an octave up in November)
    if (lvl >= 2) {
      let b = 0;
      for (const [n, beats] of THEME[bar % 8]) {
        const t = t0 + b * BEAT; b += beats; if (t >= tStop) break;
        const l = Math.min(beats * BEAT * 0.95, tStop - t);
        note(CH.lead, N(n) + (lvl >= 4 ? 12 : 0), t, l, 108); if (lvl >= 3) note(CH.lead, N(n) + (lvl >= 4 ? 0 : -12), t + 0.01, l, 92);
      }
    }
  }
  // a tom fill and a cymbal swell into every chapter card (after the first), and the cut's hits
  cut.forEach((c, i) => {
    const m = c.music; if (!m) return; const t = start[i];
    if (m.stinger === 'braam' && i > iTrailer) { fill(t, 1); swell(t, 1.0); braam(t); }
    if (m.stinger === 'thud') thud(t);
    if (m.stinger === 'scare') scare(t);
  });

  // ---------------------------------------------------------------- the riser: everything climbs into the silence
  const rl = tStop - tRiser + 0.5, r0 = tStop - rl;
  note(CH.rcym, N('c4'), tStop - 2.0, 2.0, 127);
  for (let i = 0; i < 8; i++) { const t = r0 + i * rl / 8; for (let x = t; x < t + rl / 8 - 0.01; x += 0.06) power(N('d2') + i, x, 0.055, 95 + i * 3); note(CH.bass, N('d2') + i, t, rl / 8, 112); note(CH.trem, N('d4') + i, t, rl / 8 + 0.05, 80 + i * 4); }
  for (let x = r0; x < tStop - 0.02; x += Math.max(0.035, 0.13 * (tStop - x) / rl)) drum(DR.snare, x, 60 + 65 * (1 - (tStop - x) / rl));
  // the silence: everything stops at once
  at(tStop, (s) => { for (let i = 0; i < 16; i++) { s.controllerChange(i, 120, 0); s.controllerChange(i, 123, 0); } });
  at(tStop + 0.02, (s) => { for (let i = 0; i < 16; i++) s.controllerChange(i, 11, 127); });

  // ---------------------------------------------------------------- the end: one boom, a ringing D, a drum roll, the last hit
  const tail = total - tEnd, tLast = tEnd + tail * 0.55;
  boom(tEnd, tLast - tEnd);
  note(CH.lead, N('d5'), tEnd + 0.3, tLast - tEnd - 0.3, 110); note(CH.lead, N('a4'), tEnd + 0.3, tLast - tEnd - 0.3, 100);
  for (const iv of [12, 19, 24]) note(CH.organ, N('d2') + iv, tEnd, tail - 0.1, 88);
  for (let x = tLast - 1.2; x < tLast - 0.02; x += S16) drum([DR.tomH2, DR.tomH, DR.tomM, DR.tomL, DR.tomF][Math.max(0, Math.min(4, Math.floor((x - tLast + 1.2) / 1.2 * 5)))], x, 100);
  boom(tLast, total - tLast - 0.1); drum(DR.crash2, tLast, 127);
  note(CH.lead, N('d5'), tLast, total - tLast - 0.1, 115); note(CH.lead, N('f#5'), tLast + 0.01, total - tLast - 0.1, 105);
  for (let i = 0; i < 16; i++) ramp(i, 11, 127, 0, total - 1.4, total - 0.05);

  // ---------------------------------------------------------------- render
  const bank = SoundBankLoader.fromArrayBuffer(fs.readFileSync(path.join(HERE, 'sf/MuseScore_General.sf3')).buffer);
  const synth = new SpessaSynthProcessor(RATE, { eventsEnabled: false });
  synth.soundBankManager.addSoundBank(bank, 'main');
  await synth.ready;
  synth.setSystemParameter('autoAllocateVoices', true);
  for (const [ch, [prog, vol, pan, rev]] of Object.entries(SETUP)) {
    const c = +ch; if (c !== 9) synth.programChange(c, prog);
    synth.controllerChange(c, 7, vol); synth.controllerChange(c, 10, pan); synth.controllerChange(c, 91, rev); synth.controllerChange(c, 93, c === CH.lead ? 30 : 0);
  }
  ev.sort((a, b) => a.t - b.t);
  const len = Math.ceil(RATE * (total + 0.5)), L = new Float32Array(len), R = new Float32Array(len);
  let k = 0;
  for (let s = 0; s < len; s += 128) {
    const t = s / RATE;
    while (k < ev.length && ev[k].t <= t) ev[k++].f(synth);
    synth.process(L, R, s, Math.min(128, len - s));
  }
  // the synth's sum can go over 1: scale the whole track (no clipping, the dynamics kept)
  let peak = 0; for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  const g = 0.89 / Math.max(peak, 1e-6); for (let i = 0; i < len; i++) { L[i] *= g; R[i] *= g; }
  fs.writeFileSync(file, new Uint8Array(audioToWav([L, R], RATE)));
  return { total, events: ev.length, peak };
}
