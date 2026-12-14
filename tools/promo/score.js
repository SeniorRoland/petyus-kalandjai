// Petyus kalandjai – a promóvideó zenekari zenéje: a vágási lista (timeline.js) jelzéseihez komponálva, valódi
// hangmintákkal (MuseScore_General.sf3 hangkészlet, MIT – sf/, spessasynth_core: Node-ban renderel, böngésző nélkül).
//   tension → hidegindítás: tremolós vonósok, mély kórus, fordított cintányér a „…CSIBÉSZ.”-ig
//   boom / braam / thud / scare → ütések (üstdob, taiko, nagydob, réz, cintányér)
//   trailer → tizenhatodos vonós ostinato + taiko, fejezetenként erősödik (kürt-téma → teljes réz, kórus → trombita, pergő)
//   riser → emelkedés a finálé előtt · stop → csend · a végén D-dúr zárás
// renderScore(cut, frames, fps, file) → 48 kHz-es sztereó WAV
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SoundBankLoader, SpessaSynthProcessor, audioToWav } from 'spessasynth_core';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RATE = 48000;
const N = (s) => { const m = /^([a-g])(#|b)?(-?\d)$/.exec(s); return { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12; };

// the channels: [GM program, volume, pan (0 left … 127 right), reverb]
const CH = {
  ost: 0, low: 1, trem: 2, horn: 3, brass: 4, bone: 5, timp: 6, taiko: 7, choir: 8, drums: 9, rcym: 10, tpt: 11, bell: 12, tuba: 13, bass: 14, piano: 15,
};
const SETUP = [
  [48, 100, 50, 70], [48, 92, 64, 80], [44, 90, 40, 85], [60, 96, 84, 80], [61, 92, 74, 75], [57, 96, 64, 70], [47, 120, 64, 60], [116, 122, 64, 55],
  [52, 88, 64, 95], [0, 115, 64, 50], [119, 100, 64, 70], [56, 86, 90, 70], [14, 80, 80, 90], [58, 100, 64, 60], [43, 104, 60, 60], [0, 78, 70, 55],
];
const CHORDS = { Dm: ['d', 'f', 'a'], Bb: ['bb', 'd', 'f'], Gm: ['g', 'bb', 'd'], A: ['a', 'c#', 'e'], D: ['d', 'f#', 'a'] };
const PROG = ['Dm', 'Dm', 'Bb', 'Bb', 'Gm', 'Gm', 'A', 'A'];
// the horns' theme, a bar a line: [note, beats]
const THEME = [[['d4', 2], ['f4', 1], ['a4', 1]], [['d5', 4]], [['c5', 1.5], ['bb4', 0.5], ['a4', 1], ['f4', 1]], [['f4', 4]],
  [['g4', 2], ['bb4', 1], ['d5', 1]], [['g5', 4]], [['f5', 1.5], ['e5', 0.5], ['c#5', 1], ['a4', 1]], [['a4', 2], ['e5', 2]]];
const BPM = 120, BEAT = 60 / BPM, BAR = BEAT * 4;
// the ostinato's 16ths over a chord (root, fifth, octave …): spiccato strings, the basses an octave lower on the beats
const OST = [0, 0, 2, 0, 0, 0, 2, 3, 0, 0, 2, 0, 1, 0, 2, 3];

export async function renderScore(cut, frames, fps, file) {
  const ev = [];   // { t, f(synth) }
  const at = (t, f) => ev.push({ t, f });
  const note = (ch, n, t, len, vel = 100) => { if (len <= 0) return; at(t, (s) => s.noteOn(ch, n, Math.max(1, Math.min(127, Math.round(vel))))); at(t + len, (s) => s.noteOff(ch, n)); };
  const cc = (ch, c, v, t) => at(t, (s) => s.controllerChange(ch, c, Math.max(0, Math.min(127, Math.round(v)))));
  const ramp = (ch, c, from, to, t0, t1) => { for (let t = t0; t <= t1 + 1e-6; t += 0.04) cc(ch, c, from + (to - from) * Math.min(1, (t - t0) / Math.max(0.01, t1 - t0)), t); };
  const chordNotes = (name, oct) => CHORDS[name].map((p) => N(p + oct));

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
  const DRUM = { kick: 36, kick2: 35, snare: 38, crash: 49, crash2: 57, tom: 41, splash: 55 };
  const boom = (t, big = 1) => {
    note(CH.timp, N('d2'), t, 2.2, 127); note(CH.timp, N('d3'), t, 1.2, 100 * big);
    note(CH.taiko, N('c3'), t, 1.5, 127); note(CH.taiko, N('g2'), t + 0.02, 1.5, 120);
    note(CH.drums, DRUM.kick2, t, 0.5, 127); note(CH.drums, DRUM.kick, t, 0.5, 127); note(CH.drums, DRUM.crash, t, 2, 120); note(CH.drums, DRUM.crash2, t, 2, 110);
    for (const n of ['d2', 'a2', 'd3']) note(CH.bone, N(n), t, 1.8 * big, 120);
    note(CH.tuba, N('d1'), t, 2.0 * big, 125); note(CH.tuba, N('d2'), t, 2.0 * big, 110);
    for (const n of ['d3', 'f3', 'a3', 'd4']) note(CH.brass, N(n), t, 1.6 * big, 118);
    for (const n of ['d2', 'd3']) note(CH.low, N(n), t, 2.2 * big, 118);
    note(CH.piano, N('d1'), t, 2, 127); note(CH.piano, N('d2'), t, 2, 120);
  };
  const braam = (t) => {
    note(CH.timp, N('d2'), t, 1.6, 120); note(CH.taiko, N('c3'), t, 1, 120); note(CH.drums, DRUM.kick2, t, 0.4, 120); note(CH.drums, DRUM.crash2, t, 1.5, 95);
    for (const n of ['d2', 'a2', 'd3', 'f3']) note(CH.bone, N(n), t, 1.2, 118);
    note(CH.tuba, N('d1'), t, 1.3, 120); for (const n of ['d3', 'f3', 'a3']) note(CH.horn, N(n), t, 1.2, 115);
  };
  const thud = (t) => { note(CH.taiko, N('c3'), t, 1, 127); note(CH.taiko, N('g2'), t + 0.01, 1, 118); note(CH.timp, N('a1'), t, 1, 120); note(CH.drums, DRUM.kick2, t, 0.3, 120); note(CH.drums, DRUM.splash, t, 0.8, 80); };
  const scare = (t) => {
    for (const n of ['c4', 'c#4', 'f#4', 'g4']) note(CH.trem, N(n), t, 0.9, 115);
    for (const n of ['c3', 'f#3']) note(CH.bone, N(n), t, 0.8, 120);
    note(CH.timp, N('c2'), t, 1, 125); note(CH.drums, DRUM.crash, t, 1.5, 115); note(CH.taiko, N('c3'), t, 1, 120);
  };
  // a reverse cymbal and a timpani roll that arrive at `t`
  const swell = (t, len = 1.4) => {
    note(CH.rcym, N('c4'), t - len, len, 115);
    for (let x = t - len; x < t - 0.03; x += 0.07) note(CH.timp, N('a1'), x, 0.1, 50 + 70 * (1 - (t - x) / len));
  };

  // ---------------------------------------------------------------- the cold open: a held breath
  for (let i = 0; i < 16; i++) cc(i, 11, 127, 0);
  note(CH.trem, N('d2'), 0.05, tStart - 0.05, 80); note(CH.trem, N('d3'), 0.05, start[2] - 0.05, 70);
  note(CH.low, N('d1') + 12, 0.05, start[2], 90); note(CH.choir, N('d3'), 0.3, start[2] - 0.3, 70); note(CH.choir, N('a3'), 0.8, start[2] - 0.8, 60);
  ramp(CH.trem, 11, 40, 127, 0.05, start[2]); ramp(CH.choir, 11, 30, 120, 0.3, start[2]); ramp(CH.low, 11, 50, 127, 0.05, start[2]);
  note(CH.bell, N('d5'), 0.4, 2, 70);
  swell(start[2], 1.6);
  for (const n of ['d3', 'f3', 'a3', 'd4']) note(CH.choir, N(n), start[2], start[3] - start[2] + 1.6, 110);   // after the boom: the choir holds
  note(CH.bell, N('a5'), start[3], 2, 80); note(CH.bell, N('d5'), start[3], 2, 80);

  // ---------------------------------------------------------------- the trailer: from August to the riser
  const tOstEnd = tStop;
  for (let bar = 0; ; bar++) {
    const t0 = tStart + bar * BAR; if (t0 >= tOstEnd) break;
    const ch = PROG[bar % 8], lvl = level(t0 + 0.01), root = CHORDS[ch][0];
    const r3 = N(root + 3), tones = [r3, r3 + 7, r3 + 12, r3 + ((N(CHORDS[ch][1] + 3) - r3 + 12) % 12)];   // root, fifth, octave, third
    for (let k = 0; k < 16; k++) {
      const t = t0 + k * BEAT / 4; if (t >= tOstEnd) break;
      const accent = k % 4 === 0 ? 1 : k % 2 === 0 ? 0.85 : 0.72;
      note(CH.ost, tones[OST[k]], t, BEAT / 4 * 0.6, (78 + lvl * 8) * accent);
      if (k % 2 === 0) note(CH.bass, N(root + 2), t, BEAT / 4 * 0.7, (85 + lvl * 8) * accent);
      if (lvl >= 2 && k % 4 === 0) note(CH.piano, N(root + 2), t, BEAT * 0.9, 90 * accent);
    }
    // sustained strings under it
    for (const n of chordNotes(ch, 3)) note(CH.low, n, t0, Math.min(BAR, tOstEnd - t0), 62 + lvl * 8);
    // taiko: a heartbeat that grows
    const TAIKO = lvl >= 3 ? [0, 0.75, 1.5, 2, 2.5, 3, 3.25, 3.5] : lvl >= 2 ? [0, 0.75, 1.5, 2, 3, 3.5] : [0, 1.5, 2, 3.5];
    for (const b of TAIKO) { const t = t0 + b * BEAT; if (t < tOstEnd) note(CH.taiko, N(b % 1 ? 'g2' : 'c3'), t, 0.6, b % 2 === 0 ? 118 : 96); }
    if (bar % 2 === 1 && t0 + BAR <= tOstEnd) for (let r = 0; r < 4; r++) note(CH.timp, N(root + 2), t0 + 3 * BEAT + r * BEAT / 4, 0.25, 85 + r * 10);
    if (lvl >= 4) for (let k = 0; k < 8; k++) { const t = t0 + k * BEAT / 2; if (t < tOstEnd) note(CH.drums, DRUM.snare, t, 0.1, k % 2 ? 70 : 95); }
    // the theme: horns from September, the whole brass from October, trumpets on top in November
    if (lvl >= 2) {
      let b = 0;
      for (const [n, beats] of THEME[bar % 8]) {
        const t = t0 + b * BEAT, len = beats * BEAT * 0.95; b += beats; if (t >= tOstEnd) break;
        const l = Math.min(len, tOstEnd - t);
        note(CH.horn, N(n), t, l, 100); note(CH.horn, N(n) - 12, t, l, 92);
        if (lvl >= 3) { note(CH.brass, N(n) - 12, t, l, 100); note(CH.bone, N(n) - 24, t, l, 95); note(CH.choir, N(n), t, l, 90); }
        if (lvl >= 4) note(CH.tpt, N(n) + 12, t, l, 95);
      }
    }
  }
  // the hits of the cut
  cut.forEach((c, i) => {
    const m = c.music; if (!m) return; const t = start[i];
    if (m.stinger === 'boom' && i !== iEnd) boom(t);
    if (m.stinger === 'braam') { braam(t); if (i > 3) swell(t, 1.0); }
    if (m.stinger === 'thud') thud(t);
    if (m.stinger === 'scare') scare(t);
  });

  // ---------------------------------------------------------------- the riser: everything climbs into the silence
  const rl = tStop - tRiser + 0.6, r0 = tStop - rl;
  note(CH.rcym, N('c4'), tStop - 2.0, 2.0, 127);
  for (let i = 0; i < 12; i++) { const t = r0 + i * rl / 12; note(CH.trem, N('d3') + i, t, rl / 12 + 0.05, 90 + i * 3); note(CH.trem, N('d4') + i, t, rl / 12 + 0.05, 85 + i * 3); }
  for (let x = r0; x < tStop - 0.02; x += Math.max(0.035, 0.14 * (tStop - x) / rl)) { note(CH.drums, DRUM.snare, x, 0.05, 55 + 70 * (1 - (tStop - x) / rl)); note(CH.timp, N('d2'), x, 0.08, 60 + 60 * (1 - (tStop - x) / rl)); }
  for (const n of ['d3', 'a3', 'd4', 'f4']) note(CH.choir, N(n), r0, rl, 110);
  ramp(CH.choir, 11, 50, 127, r0, tStop);
  // the silence: everything stops at once
  at(tStop, (s) => { for (let i = 0; i < 16; i++) { s.controllerChange(i, 120, 0); s.controllerChange(i, 123, 0); } });
  at(tStop + 0.02, (s) => { for (let i = 0; i < 16; i++) s.controllerChange(i, 11, 127); });

  // ---------------------------------------------------------------- the end: one boom, then D major
  const tail = total - tEnd;
  boom(tEnd, 1.3);
  for (const n of ['d3', 'f#3', 'a3', 'd4', 'f#4', 'a4']) { note(CH.choir, N(n), tEnd + 0.05, tail - 0.1, 112); note(CH.low, N(n) - 12, tEnd, tail - 0.1, 105); }
  for (const n of ['d3', 'a3', 'd4', 'f#4']) note(CH.brass, N(n), tEnd + 0.4, tail - 0.5, 110);
  for (const n of ['d4', 'a4', 'd5']) note(CH.horn, N(n), tEnd + 0.4, tail - 0.5, 108);
  note(CH.tpt, N('a4'), tEnd + 0.9, tail - 1, 105); note(CH.tpt, N('d5'), tEnd + 0.9, tail - 1, 105);
  note(CH.tuba, N('d1'), tEnd, tail - 0.1, 115);
  for (let x = tEnd + 0.4; x < tEnd + tail * 0.55; x += 0.07) note(CH.timp, N('d2'), x, 0.1, 60 + 50 * ((x - tEnd) / (tail * 0.55)));
  note(CH.timp, N('d2'), tEnd + tail * 0.55, 2, 127); note(CH.drums, DRUM.crash, tEnd + tail * 0.55, 2, 110); note(CH.taiko, N('c3'), tEnd + tail * 0.55, 1.5, 127);
  note(CH.bell, N('d5'), tEnd + tail * 0.55, 3, 95); note(CH.bell, N('a5'), tEnd + tail * 0.55, 3, 90);
  for (let i = 0; i < 16; i++) ramp(i, 11, 127, 0, total - 1.4, total - 0.05);

  // ---------------------------------------------------------------- render
  const bank = SoundBankLoader.fromArrayBuffer(fs.readFileSync(path.join(HERE, 'sf/MuseScore_General.sf3')).buffer);
  const synth = new SpessaSynthProcessor(RATE, { eventsEnabled: false });
  synth.soundBankManager.addSoundBank(bank, 'main');
  await synth.ready;
  synth.setSystemParameter('autoAllocateVoices', true);
  SETUP.forEach(([prog, vol, pan, rev], ch) => {
    if (ch !== 9) synth.programChange(ch, prog);
    synth.controllerChange(ch, 7, vol); synth.controllerChange(ch, 10, pan); synth.controllerChange(ch, 91, rev); synth.controllerChange(ch, 93, 10);
  });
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
