// Petyus kalandjai – music: aláfestő zene pályánként és jelenetenként, szintetizált hangszerekkel (minta nélkül).
// A little sequencer: every song is data (tempo, swing, a chord per bar, parts on a 16-step grid, a melody line), played by
// synthesized instruments (ukulele, marimba, electric piano, glockenspiel, whistle / flute, pizzicato, strings, brass, bass,
// drums). It looks ahead (≈ 0.15 s) and schedules on the audio clock, so the beat stays tight however the frames go.
//   setBaseMusic(id): the level's own music · setMusicCue(id | null): a scene's music on top (a chase, sneaking, a race …),
//   null → back to the level's. Changes crossfade. stinger(id): a short one-off (a mischief done, a fail, a scare).
// The music bus ducks while someone speaks (audio.js onVoice). Volume / off: audio.js (M: all · effects only · none).
import { actx, getMusicLevel, musicBus, onVoice } from './audio.js';

// ---------------------------------------------------------------- notes and chords
const NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
export const midi = (s) => { const m = /^([a-g])(#|b)?(-?\d)$/.exec(s); if (!m) return null; return NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12; };
const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
const QUAL = { '': [0, 4, 7, 12], m: [0, 3, 7, 12], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], dim: [0, 3, 6, 9], sus: [0, 5, 7, 10], 6: [0, 4, 7, 9] };
function chord(name) {   // 'C', 'Am', 'F#m7', 'Bbmaj7' → semitones above C (root first) – 0 … 11 + the quality
  const m = /^([A-G])(#|b)?(.*)$/.exec(name); const root = NOTE[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return (QUAL[m[3]] || QUAL['']).map((i) => root + i);
}
// a chord tone by its digit: 1 root · 3 third · 5 fifth · 7 seventh (or the octave) · 8 the root an octave up · 0 the fifth below
function chordTone(ch, d, oct) {
  const base = (oct + 1) * 12;
  switch (d) { case '1': return base + ch[0]; case '3': return base + ch[1]; case '5': return base + ch[2]; case '7': return base + ch[3]; case '8': return base + ch[0] + 12; case '0': return base + ch[2] - 12; default: return null; }
}

// ---------------------------------------------------------------- the instruments (t: audio time, f: Hz, d: seconds, v: 0…1)
let OUT = null;   // the song's own gain (crossfades)
const node = (type) => (type === 'g' ? actx.createGain() : actx.createBiquadFilter());
function envG(t, a, peak, d, sus = 0) {   // attack, peak, decay to 0 – or to a sustain level then a release
  const g = actx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
  if (sus) { g.gain.setTargetAtTime(peak * sus, t + a, d * 0.3); g.gain.setTargetAtTime(0.0001, t + d, 0.08); } else g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  return g;
}
function osc(type, f, t, stop, det = 0) { const o = actx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.start(t); o.stop(stop); return o; }
function lp(f, q = 0.7, type = 'lowpass') { const b = node(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
let NBUF = null;
function nsrc(t, d) { if (!NBUF) { const n = actx.sampleRate; NBUF = actx.createBuffer(1, n, n); const a = NBUF.getChannelData(0); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1; } const s = actx.createBufferSource(); s.buffer = NBUF; s.loop = d > 0.4; s.start(t, Math.random() * 0.5); s.stop(t + d + 0.05); return s; }
const INST = {
  // ukulele / nylon guitar: bright pluck through a closing lowpass, two strings a hair apart
  uke(t, f, d, v) { const L = Math.min(d, 0.9) + 0.25, g = envG(t, 0.003, v, L); const f2 = lp(4200, 1.5); f2.frequency.setValueAtTime(4200, t); f2.frequency.exponentialRampToValueAtTime(f * 2, t + 0.35);
    osc('sawtooth', f, t, t + L + 0.1).connect(f2); osc('square', f * 2, t, t + L + 0.1, 4).connect(lp(2500)).connect(f2); f2.connect(g); g.connect(OUT); },
  // marimba / xylophone: the fundamental and its 4th partial (fast fading) – wood
  marimba(t, f, d, v) { const g = envG(t, 0.002, v, 0.55); osc('sine', f, t, t + 0.65).connect(g); const g2 = envG(t, 0.002, v * 0.35, 0.09); osc('sine', f * 3.93, t, t + 0.15).connect(g2); g.connect(OUT); g2.connect(OUT); },
  xylo(t, f, d, v) { const g = envG(t, 0.001, v, 0.3); osc('sine', f, t, t + 0.35).connect(g); const g2 = envG(t, 0.001, v * 0.4, 0.06); osc('sine', f * 3, t, t + 0.1).connect(g2); g.connect(OUT); g2.connect(OUT); },
  // electric piano (Rhodes-like): FM with a soft bell on the attack, a gentle tremolo
  epiano(t, f, d, v) { const L = Math.max(0.6, d) + 0.4, g = envG(t, 0.004, v, L, 0.45); const c = osc('sine', f, t, t + L + 0.5), m = osc('sine', f, t, t + L + 0.5), mg = node('g');
    mg.gain.setValueAtTime(f * 1.4, t); mg.gain.exponentialRampToValueAtTime(f * 0.1, t + 0.6); m.connect(mg); mg.connect(c.frequency);
    const tr = osc('sine', 4.5, t, t + L + 0.5), tg = node('g'); tg.gain.value = 0.12; tr.connect(tg); tg.connect(g.gain); c.connect(g); g.connect(OUT);
    const b = envG(t, 0.002, v * 0.18, 0.2); osc('sine', f * 7, t, t + 0.25).connect(b); b.connect(OUT); },
  // glockenspiel: a bright FM bell
  glock(t, f, d, v) { const g = envG(t, 0.001, v, 1.1); const c = osc('sine', f, t, t + 1.2), m = osc('sine', f * 3.5, t, t + 1.2), mg = node('g');
    mg.gain.setValueAtTime(f * 1.2, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + 0.8); m.connect(mg); mg.connect(c.frequency); c.connect(g); g.connect(OUT); },
  // a whistle / a flute: sine with breath noise, vibrato coming in after a moment
  whistle(t, f, d, v) { const L = Math.max(0.12, d), g = envG(t, 0.03, v, L, 0.85); const o = osc('sine', f, t, t + L + 0.3);
    const vib = osc('sine', 5.2, t, t + L + 0.3), vg = node('g'); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.012, t + Math.min(0.25, L)); vib.connect(vg); vg.connect(o.frequency);
    o.connect(g); const b = envG(t, 0.02, v * 0.12, L, 0.5); nsrc(t, L + 0.3).connect(lp(f * 1.5, 3, 'bandpass')).connect(b); b.connect(OUT); g.connect(OUT); },
  flute(t, f, d, v) { INST.whistle(t, f, d, v * 0.9); const g = envG(t, 0.05, v * 0.2, Math.max(0.12, d), 0.8); osc('triangle', f * 2, t, t + d + 0.3).connect(g); g.connect(OUT); },
  // pizzicato strings: a short, round pluck
  pizz(t, f, d, v) { const g = envG(t, 0.002, v, 0.28); const f2 = lp(f * 5, 1); f2.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.2); osc('triangle', f, t, t + 0.35).connect(f2); osc('sawtooth', f, t, t + 0.35, 6).connect(lp(f * 3)).connect(f2); f2.connect(g); g.connect(OUT); },
  // a string section pad: detuned sawtooths, slow bow
  strings(t, f, d, v) { const L = Math.max(0.4, d), g = envG(t, Math.min(0.35, L * 0.4), v, L, 0.9); const f2 = lp(Math.min(2600, f * 5), 0.6);
    for (const det of [-9, 0, 8]) osc('sawtooth', f, t, t + L + 0.6, det).connect(f2); f2.connect(g); g.connect(OUT); },
  // strings, tremolo (the tense ones)
  trem(t, f, d, v) { const L = Math.max(0.4, d), g = envG(t, 0.1, v, L, 0.9); const f2 = lp(1800, 0.7); for (const det of [-7, 6]) osc('sawtooth', f, t, t + L + 0.5, det).connect(f2);
    const am = node('g'); am.gain.value = 0.6; const tr = osc('square', 12, t, t + L + 0.5), tg = node('g'); tg.gain.value = 0.4; tr.connect(tg); tg.connect(am.gain); f2.connect(am); am.connect(g); g.connect(OUT); },
  // brass: sawtooths with a filter that opens on the attack (the „blat”)
  brass(t, f, d, v) { const L = Math.max(0.2, d), g = envG(t, 0.05, v, L, 0.8); const f2 = lp(400, 1.2); f2.frequency.setValueAtTime(400, t); f2.frequency.linearRampToValueAtTime(Math.min(3500, f * 6), t + 0.08); f2.frequency.setTargetAtTime(f * 3, t + 0.1, 0.2);
    osc('sawtooth', f, t, t + L + 0.4).connect(f2); osc('sawtooth', f, t, t + L + 0.4, 7).connect(f2); f2.connect(g); g.connect(OUT); },
  // a bright synth lead (the race)
  lead(t, f, d, v) { const L = Math.max(0.1, d), g = envG(t, 0.005, v, L, 0.7); const f2 = lp(Math.min(5000, f * 5), 2); osc('square', f, t, t + L + 0.2).connect(f2); osc('sawtooth', f * 2, t, t + L + 0.2, 5).connect(lp(3000)).connect(f2); f2.connect(g); g.connect(OUT); },
  // short stabs (chords): a muted sawtooth hit
  stab(t, f, d, v) { const g = envG(t, 0.004, v, 0.18); const f2 = lp(2200, 1); f2.frequency.exponentialRampToValueAtTime(500, t + 0.18); osc('sawtooth', f, t, t + 0.25).connect(f2); osc('sawtooth', f, t, t + 0.25, 10).connect(f2); f2.connect(g); g.connect(OUT); },
  // bass: a round sine + a little triangle growl
  bass(t, f, d, v) { const L = Math.min(Math.max(0.12, d), 1.2), g = envG(t, 0.006, v, L, 0.6); osc('sine', f, t, t + L + 0.2).connect(g); const g2 = envG(t, 0.004, v * 0.35, L * 0.6); osc('triangle', f * 2, t, t + L).connect(lp(900)).connect(g2); g.connect(OUT); g2.connect(OUT); },
  // upright bass: a plucked, woody low string
  upright(t, f, d, v) { const g = envG(t, 0.004, v, Math.min(0.9, Math.max(0.25, d))); const f2 = lp(f * 6, 1.4); f2.frequency.exponentialRampToValueAtTime(f * 1.8, t + 0.25); osc('triangle', f, t, t + 1).connect(f2); osc('sawtooth', f, t, t + 1).connect(lp(f * 3)).connect(f2); f2.connect(g); g.connect(OUT); },
  // timpani: a tuned drum – a sine that sags a little, a soft mallet noise
  timp(t, f, d, v) { const g = envG(t, 0.004, v, 1.1); const o = osc('sine', f * 1.02, t, t + 1.2); o.frequency.exponentialRampToValueAtTime(f, t + 0.15); o.connect(g); const n = envG(t, 0.002, v * 0.4, 0.12); nsrc(t, 0.2).connect(lp(300)).connect(n); n.connect(OUT); g.connect(OUT); },
  // --- drums
  kick(t, f, d, v) { const g = envG(t, 0.002, v, 0.28); const o = osc('sine', 130, t, t + 0.32); o.frequency.exponentialRampToValueAtTime(42, t + 0.18); o.connect(g); g.connect(OUT); const c = envG(t, 0.001, v * 0.3, 0.02); nsrc(t, 0.03).connect(lp(3000)).connect(c); c.connect(OUT); },
  snare(t, f, d, v) { const n = envG(t, 0.001, v, 0.16); nsrc(t, 0.2).connect(lp(2400, 0.8, 'highpass')).connect(n); n.connect(OUT); const g = envG(t, 0.001, v * 0.5, 0.08); osc('triangle', 190, t, t + 0.1).connect(g); g.connect(OUT); },
  rim(t, f, d, v) { const g = envG(t, 0.001, v, 0.05); osc('square', 820, t, t + 0.06).connect(lp(1600, 4, 'bandpass')).connect(g); g.connect(OUT); },
  clap(t, f, d, v) { for (const o of [0, 0.011, 0.022]) { const n = envG(t + o, 0.001, v * (o ? 0.6 : 1), o === 0.022 ? 0.14 : 0.02); nsrc(t + o, 0.18).connect(lp(1300, 1.2, 'bandpass')).connect(n); n.connect(OUT); } },
  hat(t, f, d, v) { const n = envG(t, 0.001, v, 0.045); nsrc(t, 0.06).connect(lp(7500, 0.7, 'highpass')).connect(n); n.connect(OUT); },
  ohat(t, f, d, v) { const n = envG(t, 0.002, v, 0.3); nsrc(t, 0.35).connect(lp(7000, 0.7, 'highpass')).connect(n); n.connect(OUT); },
  shaker(t, f, d, v) { const n = envG(t, 0.012, v, 0.05); nsrc(t, 0.08).connect(lp(6000, 1, 'bandpass')).connect(n); n.connect(OUT); },
  brush(t, f, d, v) { const n = envG(t, 0.04, v, 0.18); nsrc(t, 0.25).connect(lp(3500, 0.6, 'bandpass')).connect(n); n.connect(OUT); },
  tom(t, f, d, v) { const g = envG(t, 0.002, v, 0.35); const o = osc('sine', f || 140, t, t + 0.4); o.frequency.exponentialRampToValueAtTime((f || 140) * 0.6, t + 0.3); o.connect(g); g.connect(OUT); },
  crash(t, f, d, v) { const n = envG(t, 0.002, v, 1.6); nsrc(t, 1.7).connect(lp(5000, 0.5, 'highpass')).connect(n); n.connect(OUT); },
  heart(t, f, d, v) { for (const o of [0, 0.18]) { const g = envG(t + o, 0.004, v * (o ? 0.7 : 1), 0.18); const s = osc('sine', 62, t + o, t + o + 0.22); s.frequency.exponentialRampToValueAtTime(40, t + o + 0.15); s.connect(g); g.connect(OUT); } },
};
export const INSTRUMENTS = Object.keys(INST);

// ---------------------------------------------------------------- the songs
// gain: evens the songs out (measured on the master: ≈ −30 dB RMS each at the default level; sneaking and the tension a little under).
// chords: one per bar ('|' only for reading). parts: { inst, vol, oct, pat } – pat is 16 steps per bar (a sixteenth each),
// one pattern for every bar, or several separated by spaces (taken in turn): digits = chord tones (1 3 5 7 8 0), x = the chord,
// '.' = rest; a note sounds until the next hit (at most the bar's end). drums: { kick: '…', snare: '…' } the same way (x / X loud).
// mel: { inst, vol, notes } – 'e5/2 g5/2 r/4' (note / length in sixteenths), over the whole song (it loops with it).
export const SONGS = {
  park: {
    gain: 1.1, name: 'Napos park', desc: 'Az 1. rész alapzenéje: könnyed, nyári, ukulele + fütty + marimba, laza shaker.', bpm: 112, swing: 0.12, key: 'C-dúr',
    chords: 'C Am F G C Am F G | F G Em Am Dm G C C',
    parts: [
      { inst: 'upright', vol: 0.34, oct: 2, pat: '1.......5...8... 1.....5.8...5.3.' },
      { inst: 'uke', vol: 0.1, oct: 4, pat: '..x...x.x.x...x.' },
      { inst: 'marimba', vol: 0.06, oct: 5, pat: '................ ................ ................ ................ 1.3.5.8......... ................ 8.5.3.1......... ................' },
    ],
    drums: { kick: 'x.......x.......', rim: '....x.......x...', shaker: '..x...x...x...x.' }, drumVol: 0.22,
    mel: { inst: 'whistle', vol: 0.085, notes: 'e5/2 g5/2 c6/4 b5/2 a5/2 g5/4  a5/4 e5/4 c5/4 e5/4  f5/2 a5/2 c6/4 a5/4 f5/4  g5/6 r/2 d5/2 e5/2 f5/4  e5/2 g5/2 c6/4 d6/2 c6/2 b5/4  c6/4 a5/4 e5/4 a5/4  a5/2 g5/2 f5/2 e5/2 d5/4 c5/4  d5/8 r/8  r/4 c5/2 d5/2 f5/4 a5/4  g5/4 d5/4 b4/4 d5/4  e5/2 g5/2 b5/4 a5/2 g5/2 e5/4  a5/8 c6/4 b5/4  d6/4 c6/2 a5/2 f5/4 a5/4  g5/4 b5/4 d6/4 b5/4  c6/12 r/4  r/8 g5/2 a5/2 b5/4' },
  },
  home: {
    gain: 0.56, name: 'Reggeli kakaó', desc: 'A 2. rész reggeli otthona: lassú, meleg, elektromos zongora, kefés dob, csengettyű-dallam.', bpm: 86, swing: 0.16, key: 'F-dúr',
    chords: 'Fmaj7 Dm7 Gm7 C7 Fmaj7 Am7 Bbmaj7 C7 | Bbmaj7 C7 Am7 Dm7 Gm7 C7 Fmaj7 Fmaj7',
    parts: [
      { inst: 'bass', vol: 0.3, oct: 2, pat: '1.....5.8...5...' },
      { inst: 'epiano', vol: 0.07, oct: 4, pat: 'x.....x...x.....' },
    ],
    drums: { kick: 'x.........x.....', rim: '....x.......x...', brush: 'x.x.x.x.x.x.x.x.' }, drumVol: 0.16,
    mel: { inst: 'glock', vol: 0.05, notes: 'a5/4 c6/4 e6/8  d6/4 c6/4 a5/8  bb5/4 a5/4 g5/4 f5/4  e5/8 g5/8  a5/4 c6/4 f6/8  e6/4 d6/4 c6/8  d6/4 c6/4 bb5/4 a5/4  g5/16  r/4 f5/4 bb5/4 d6/4  c6/8 bb5/4 g5/4  a5/4 c6/4 e6/4 c6/4  d6/12 r/4  bb5/4 d6/4 f6/4 d6/4  c6/4 bb5/4 g5/4 e5/4  f5/16  r/16' },
  },
  school: {
    gain: 2.0, name: 'Csengő után', desc: 'Az iskola: pattogó pizzicato, xilofon, egy csipetnyi csibészség (moll mellékakkord).', bpm: 120, swing: 0.08, key: 'G-dúr',
    chords: 'G Em C D G Em Am D | C Cm G E7 Am D7 G D',
    parts: [
      { inst: 'pizz', vol: 0.2, oct: 2, pat: '1...5...8...5...' },
      { inst: 'pizz', vol: 0.07, oct: 4, pat: '..x...x...x...x.' },
    ],
    drums: { kick: 'x.....x.x.......', snare: '....x.......x...', hat: '..x...x...x...x.' }, drumVol: 0.17,
    mel: { inst: 'xylo', vol: 0.11, notes: 'd5/2 g5/2 b5/2 d6/2 b5/4 g5/4  e5/2 g5/2 b5/4 a5/4 g5/4  e5/2 c5/2 e5/2 g5/2 c6/4 e5/4  f#5/4 a5/4 d6/4 c6/4  b5/2 a5/2 g5/2 f#5/2 g5/4 d5/4  e5/4 g5/2 f#5/2 e5/4 b4/4  c5/4 e5/4 f#5/4 a5/4  g5/8 r/8  e5/2 e5/2 g5/4 e5/2 c5/2 e5/4  eb5/2 eb5/2 g5/4 eb5/2 c5/2 eb5/4  d5/2 g5/2 b5/2 d6/2 g6/8  g#5/4 b5/4 d6/4 e6/4  c6/2 b5/2 a5/2 e5/2 a5/8  f#5/2 a5/2 c6/2 a5/2 d6/8  b5/4 g5/4 d5/8  d5/2 e5/2 f#5/2 a5/2 d6/8' },
  },
  evening: {
    gain: 0.8, name: 'Esti mese', desc: 'Az esti otthon: lassú, puha, zongora-arpeggio, vonósszőnyeg, fuvola – dob nélkül.', bpm: 72, swing: 0, key: 'd-moll',
    chords: 'Dm Bb F C Dm Gm A7 Dm | Bb C Am Dm Gm C F A7',
    parts: [
      { inst: 'bass', vol: 0.26, oct: 2, pat: '1.......5.......' },
      { inst: 'epiano', vol: 0.05, oct: 4, pat: '1.3.5.8.5.3.5.3.' },
      { inst: 'strings', vol: 0.025, oct: 3, pat: 'x...............' },
    ],
    drums: null,
    mel: { inst: 'flute', vol: 0.06, notes: 'a5/8 f5/4 d5/4  d5/4 f5/4 bb5/8  a5/4 g5/4 f5/4 c5/4  e5/12 r/4  f5/4 a5/4 d6/8  d6/4 c6/4 bb5/4 g5/4  a5/4 c#6/4 e6/4 c#6/4  d6/16  f5/4 bb5/4 d6/8  e6/4 d6/4 c6/8  c6/4 a5/4 e5/8  f5/8 a5/8  bb5/4 a5/4 g5/4 d5/4  e5/4 g5/4 c6/8  a5/8 c6/4 f5/4  e5/8 c#5/8' },
  },
  hike: {
    gain: 0.9, name: 'Őszi ösvény', desc: 'A 3. rész túrája: ráérős lépés, ukulele és nagybőgő, fuvola-dallam, halk shaker és rim – őszies D-dúr, egy kis mollal.', bpm: 98, swing: 0.1, key: 'D-dúr',
    chords: 'D A Bm G D A G A | Em G D Bm G A D D',
    parts: [
      { inst: 'upright', vol: 0.3, oct: 2, pat: '1.......5....... 1.......5...3...' },
      { inst: 'uke', vol: 0.08, oct: 4, pat: 'x...x.x...x.x...' },
      { inst: 'marimba', vol: 0.04, oct: 5, pat: '................ ................ ................ 1.3.5.8.5.3..... ................ ................ ................ 8.5.3.1.........' },
    ],
    drums: { kick: 'x.........x.....', rim: '....x.......x...', shaker: '..x...x...x...x.' }, drumVol: 0.15,
    mel: { inst: 'flute', vol: 0.055, notes: 'f#5/4 a5/4 d6/8  c#6/4 a5/4 e5/8  d5/4 f#5/4 b5/4 a5/4  g5/8 b5/8  a5/4 f#5/4 d5/8  e5/4 a5/4 c#6/8  b5/4 a5/4 g5/4 b5/4  a5/16  r/4 e5/4 g5/4 b5/4  d6/8 b5/4 g5/4  f#5/4 a5/4 d6/4 a5/4  b5/8 f#5/8  g5/4 b5/4 d6/4 b5/4  c#6/4 a5/4 e5/4 c#5/4  d5/16  r/16' },
  },
  // ---- the scenes
  chase: {
    gain: 0.78, name: 'Kergetőzés', desc: 'Üldözés (a macska, apa a szökőkútnál, Karcsi kergetése, apa rohan a WC-re): gyors, rajzfilmes, moll.', bpm: 160, swing: 0, key: 'a-moll', cue: true,
    chords: 'Am Am F E Am Am Dm E7',
    parts: [
      { inst: 'bass', vol: 0.3, oct: 2, pat: '1.1.8.1.1.8.5.3.' },
      { inst: 'stab', vol: 0.06, oct: 4, pat: 'x..x..x...x..x..' },
    ],
    drums: { kick: 'x...x...x...x...', snare: '....x.......x..x', hat: 'x.x.x.x.x.x.x.x.' }, drumVol: 0.22,
    mel: { inst: 'xylo', vol: 0.1, notes: 'a4/1 c5/1 e5/1 a5/1 e5/1 c5/1 a4/2 r/2 e5/2 a5/2 e5/2  c6/2 b5/2 a5/2 g#5/2 a5/4 e5/4  f5/2 a5/2 c6/2 a5/2 f5/2 c5/2 a4/4  g#4/2 b4/2 e5/2 g#5/2 b5/8  a4/1 c5/1 e5/1 a5/1 e5/1 c5/1 a4/2 r/2 e5/2 a5/2 e5/2  e6/2 d6/2 c6/2 b5/2 a5/4 c6/4  d6/2 c6/2 a5/2 f5/2 d5/4 f5/4  e5/2 g#5/2 b5/2 d6/2 e6/8' },
  },
  sneak: {
    gain: 1.6, name: 'Lábujjhegyen', desc: 'Lopakodás (bújócska, torony apa fején, a lepedős kísértet, az óra, a szivacs, a béka, a szemüveg): pizzicato, halk.', bpm: 96, swing: 0.1, key: 'e-moll', cue: true,
    chords: 'Em Em Am B7 C B7 Em B7',
    parts: [
      { inst: 'pizz', vol: 0.2, oct: 2, pat: '1...5...1...5...' },
      { inst: 'strings', vol: 0.018, oct: 3, pat: 'x...............' },
    ],
    drums: { rim: '....x.......x...', hat: '..x.......x.....' }, drumVol: 0.1,
    mel: { inst: 'pizz', vol: 0.12, notes: 'e4/2 r/2 g4/2 r/2 b4/2 r/2 g4/2 r/2  e4/2 r/2 f#4/2 r/2 g4/2 a4/2 b4/4  c5/2 r/2 a4/2 r/2 e4/2 r/2 a4/2 r/2  d#5/2 r/2 b4/2 r/2 f#4/2 a4/2 b4/4  e5/2 r/2 c5/2 r/2 g4/2 r/2 c5/2 r/2  d#5/2 r/2 f#5/2 r/2 a5/4 r/4  g5/2 f#5/2 e5/2 d#5/2 e5/4 r/4  b4/2 r/2 b4/2 r/2 b4/4 r/4' },
  },
  race: {
    gain: 0.8, name: 'Száguldás', desc: 'Verseny (rollerverseny, kutyaszán): hajtós, dúr, gyors lábdob, szintetizátor-dallam.', bpm: 150, swing: 0, key: 'D-dúr', cue: true,
    chords: 'D D G A D Bm G A',
    parts: [
      { inst: 'bass', vol: 0.3, oct: 2, pat: '1.8.1.8.1.8.1.8.' },
      { inst: 'stab', vol: 0.06, oct: 4, pat: 'x..x..x.x..x..x.' },
    ],
    drums: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'xxxxxxxxxxxxxxxx' }, drumVol: 0.2,
    mel: { inst: 'lead', vol: 0.045, notes: 'd5/2 f#5/2 a5/2 d6/6 a5/4  f#5/2 a5/2 d6/2 e6/2 f#6/8  g5/2 b5/2 d6/4 b5/2 g5/2 d5/4  e5/2 a5/2 c#6/4 e6/8  d6/4 c#6/4 b5/4 a5/4  b5/2 a5/2 f#5/4 d5/8  g5/2 a5/2 b5/4 d6/4 g6/4  a5/2 b5/2 c#6/2 d6/2 e6/8' },
  },
  game: {
    gain: 0.75, name: 'Csibész-játék', desc: 'Mini játékok (vízipisztoly, pénzhalászat, fotóbomba, lufi, dekázás, galambok): pattogó, vidám, mixolíd.', bpm: 126, swing: 0.1, key: 'C (mixolíd)', cue: true,
    chords: 'C Bb F C C Bb F G',
    parts: [
      { inst: 'bass', vol: 0.3, oct: 2, pat: '1..1..5.1..1..5.' },
      { inst: 'uke', vol: 0.08, oct: 4, pat: '..x..x....x..x..' },
    ],
    drums: { kick: 'x.....x...x.....', snare: '....x.......x...', hat: '..x...x...x...x.', shaker: 'x.x.x.x.x.x.x.x.' }, drumVol: 0.18,
    mel: { inst: 'marimba', vol: 0.12, notes: 'g5/2 e5/2 g5/2 a5/2 bb5/4 a5/4  f5/2 d5/2 f5/2 g5/2 a5/4 g5/4  a5/2 c6/2 a5/2 f5/2 c5/4 f5/4  e5/4 g5/4 c6/8  g5/2 e5/2 g5/2 c6/2 bb5/4 g5/4  d6/2 bb5/2 f5/2 d5/2 f5/8  a5/4 c6/4 b5/4 d6/4  c6/8 r/8' },
  },
  film: {
    gain: 1.7, name: 'Nyitány', desc: 'Filmes nyitány (a park nyitánya, a 2. rész ébresztése): kalandos, vonósok, rézfúvósok, üstdob.', bpm: 100, swing: 0, key: 'd-moll', cue: true,
    chords: 'Dm Bb C A Dm Bb Gm A',
    parts: [
      { inst: 'strings', vol: 0.03, oct: 3, pat: 'x...............' },
      { inst: 'pizz', vol: 0.1, oct: 3, pat: '1.5.8.5.1.5.8.5.' },
      { inst: 'timp', vol: 0.28, oct: 2, pat: '1.....1.1...5... ................ 1.....1.1...5... 1...1...1.1.1111' },
    ],
    drums: { kick: 'x.......x.......' }, drumVol: 0.16,
    mel: { inst: 'brass', vol: 0.05, notes: 'd5/8 a5/8  bb5/6 a5/2 f5/8  g5/8 e5/4 c5/4  e5/8 c#5/8  d5/4 f5/4 a5/8  d6/8 c6/4 bb5/4  bb5/4 a5/4 g5/4 d5/4  a5/16' },
  },
  trailer: {
    gain: 0.9, name: 'Előzetes', desc: 'A promóvideó zenéje (tools/promo): drámai, hajtós, d-moll – lüktető basszus, vonósszőnyeg, üstdob és nagydob-tomok, rézfúvós téma.', bpm: 112, swing: 0, key: 'd-moll', cue: true,
    chords: 'Dm Dm Bb Bb Gm Gm A A',
    parts: [
      { inst: 'bass', vol: 0.3, oct: 1, pat: '1.1.1.1.1.1.1.1.' },
      { inst: 'stab', vol: 0.035, oct: 3, pat: '..1..1..1..1.1.1' },
      { inst: 'strings', vol: 0.035, oct: 3, pat: 'x...............' },
      { inst: 'timp', vol: 0.32, oct: 2, pat: '1.....1...1..... 1.....1...1.1111' },
    ],
    drums: { kick: 'x.......x.x.....', tom: '......x.....x.xx', hat: '..x...x...x...x.' }, drumVol: 0.24,
    mel: { inst: 'brass', vol: 0.06, notes: 'd5/8 f5/8 a5/16  bb5/8 a5/4 f5/4 d5/16  g5/8 bb5/8 d6/16  c#6/8 e6/8 a5/16' },
  },
  tension: {
    gain: 1.3, name: 'Tizenegyes', desc: 'Feszültség (a tizenegyes a tévében, apa a sötét előszobában): tremolós vonósok, szívdobogás.', bpm: 76, swing: 0, key: 'e-moll', cue: true,
    chords: 'Em C Em B',
    parts: [
      { inst: 'trem', vol: 0.035, oct: 3, pat: 'x...............' },
      { inst: 'bass', vol: 0.2, oct: 1, pat: '1...............' },
    ],
    drums: { heart: 'x.......x.......' }, drumVol: 0.3,
    mel: null,
  },
};
// one-off flourishes (on top of the music): t = 0 when played
export const STINGERS = {
  win: { name: 'Csibészség teljesítve', play: (t) => { [['c5', 0], ['e5', 0.09], ['g5', 0.18], ['c6', 0.27]].forEach(([n, d]) => INST.marimba(t + d, hz(midi(n)), 0.2, 0.22)); for (const n of ['c4', 'e4', 'g4', 'c5']) INST.brass(t + 0.36, hz(midi(n)), 0.7, 0.05); INST.crash(t + 0.36, 0, 0, 0.08); INST.glock(t + 0.36, hz(midi('c7')), 1, 0.06); } },
  star: { name: 'Csillag', play: (t) => { INST.glock(t, hz(midi('g6')), 0.4, 0.08); INST.glock(t + 0.07, hz(midi('c7')), 0.6, 0.06); } },
  fail: { name: 'Hoppá (wah-wah)', play: (t) => { ['g3', 'f#3', 'f3', 'e3'].forEach((n, i) => INST.brass(t + i * 0.32, hz(midi(n)), i === 3 ? 0.9 : 0.28, 0.07)); } },
  scare: { name: 'Ijesztés', play: (t) => { for (const n of ['c3', 'c#3', 'f#3', 'g3']) INST.strings(t, hz(midi(n)), 0.7, 0.05); INST.timp(t, hz(midi('c2')), 1, 0.4); INST.crash(t, 0, 0, 0.1); } },
  reveal: { name: 'Leleplezés', play: (t) => { INST.timp(t, hz(midi('d2')), 1, 0.35); for (const n of ['d4', 'f4', 'a4']) INST.brass(t, hz(midi(n)), 0.6, 0.05); } },
  goal: { name: 'Gól', play: (t) => { [['g4', 0], ['c5', 0.12], ['e5', 0.24], ['g5', 0.36]].forEach(([n, d]) => INST.brass(t + d, hz(midi(n)), d === 0.36 ? 0.8 : 0.12, 0.06)); INST.crash(t + 0.36, 0, 0, 0.09); } },
  boom: { name: 'Nagy BUMM (előzetes)', play: (t) => { INST.timp(t, hz(midi('d2')), 1.5, 0.6); INST.kick(t, 0, 0, 0.8); INST.tom(t, 62, 0, 0.5); INST.crash(t, 0, 0, 0.16); for (const n of ['d2', 'a2', 'd3']) INST.brass(t, hz(midi(n)), 1.6, 0.09); for (const n of ['d3', 'a3', 'd4', 'f4']) INST.strings(t, hz(midi(n)), 1.8, 0.05); } },
  braam: { name: 'Rezes ütés (előzetes)', play: (t) => { INST.timp(t, hz(midi('d2')), 1, 0.45); INST.kick(t, 0, 0, 0.6); for (const n of ['d2', 'a2', 'd3', 'f3']) INST.brass(t, hz(midi(n)), 1.0, 0.08); } },
  thud: { name: 'Dobbanás (előzetes)', play: (t) => { INST.kick(t, 0, 0, 0.7); INST.tom(t, 80, 0, 0.45); INST.timp(t, hz(midi('a1')), 0.6, 0.25); } },
  riser: { name: 'Emelkedés (előzetes)', play: (t) => { for (let i = 0; i < 12; i++) INST.trem(t + i * 0.13, hz(midi('d4') + i), 0.35, 0.012 + i * 0.003); for (let x = 0; x < 1.6; x += Math.max(0.035, 0.16 * (1 - x / 1.6))) INST.snare(t + x, 0, 0, 0.05 + 0.25 * (x / 1.6)); } },
  sneakIn: { name: 'Lopakodás kezdete', play: (t) => { ['e4', 'g4', 'b4', 'e5'].forEach((n, i) => INST.pizz(t + i * 0.15, hz(midi(n)), 0.2, 0.15)); } },
};

// ---------------------------------------------------------------- the player
function compile(song) {   // → events[step] = [{ inst, notes: [hz…], len (s), vol }]
  const chords = song.chords.split(/[\s|]+/).filter(Boolean).map(chord), bars = chords.length, N = bars * 16, step = 60 / song.bpm / 4;
  const ev = Array.from({ length: N }, () => []);
  const lay = (pat, i0, fn) => {   // every hit in this bar: its length runs to the next hit (or the bar's end)
    for (let s = 0; s < 16; s++) { const c = pat[s]; if (!c || c === '.') continue; let e = s + 1; while (e < 16 && pat[e] === '.') e++; fn(i0 + s, c, (e - s) * step); }
  };
  for (const p of song.parts || []) {
    const pats = p.pat.split(/\s+/);
    for (let b = 0; b < bars; b++) lay(pats[b % pats.length], b * 16, (i, c, len) => {
      const ch = chords[b]; const notes = c === 'x' ? ch.slice(0, 3).map((k) => (p.oct + 1) * 12 + k).concat(ch[3] !== 12 ? [(p.oct + 1) * 12 + ch[3]] : []) : [chordTone(ch, c, p.oct)];
      ev[i].push({ inst: p.inst, notes: notes.filter((n) => n !== null).map(hz), len, vol: p.vol / (c === 'x' ? 1.6 : 1) });
    });
  }
  if (song.drums) for (const [k, pat] of Object.entries(song.drums)) for (let b = 0; b < bars; b++) lay(pat, b * 16, (i, c) => ev[i].push({ inst: k, notes: [0], len: step, vol: song.drumVol * (c === 'X' ? 1.5 : 1) * (k === 'hat' || k === 'shaker' ? 0.35 : k === 'rim' ? 0.6 : 1) }));
  if (song.mel) {
    let i = 0;
    for (const tok of song.mel.notes.split(/\s+/).filter(Boolean)) {
      const [n, l] = tok.split('/'), len = +l || 1;
      if (n !== 'r' && i < N) ev[i].push({ inst: song.mel.inst, notes: [hz(midi(n))], len: len * step * 0.95, vol: song.mel.vol });
      i += len;
    }
  }
  return { ev, N, step, bars };
}
const compiled = {};
const players = [];   // the songs sounding now (the old one fading out, the new one in)
let base = null, cue = null, current = null, timer = 0;
function startSong(id, fade = 1.2) {
  if (!actx || !SONGS[id]) return null;
  const c = compiled[id] || (compiled[id] = compile(SONGS[id]));
  const g = actx.createGain(), t = actx.currentTime + 0.06;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(SONGS[id].gain || 1, t + fade); g.connect(musicBus);
  const p = { id, c, g, i: 0, t, swing: SONGS[id].swing || 0, dead: false };
  players.push(p); if (!timer) timer = setInterval(tick, 25);
  return p;
}
function stopSong(p, fade = 1.2) {
  if (!p || p.dead) return; p.dead = true; const t = actx.currentTime;
  p.g.gain.cancelScheduledValues(t); p.g.gain.setValueAtTime(Math.max(0.0001, p.g.gain.value), t); p.g.gain.exponentialRampToValueAtTime(0.0001, t + fade);
  setTimeout(() => { p.g.disconnect(); const k = players.indexOf(p); if (k >= 0) players.splice(k, 1); }, fade * 1000 + 300);
}
function tick() {
  if (!actx || actx.state !== 'running') return;
  const now = actx.currentTime;
  for (const p of players) {
    if (p.dead && now > p.t) continue;
    if (p.t < now - 0.2) { const skip = Math.ceil((now - p.t) / p.c.step); p.i = (p.i + skip) % p.c.N; p.t += skip * p.c.step; }   // (the tab was asleep: jump, don't burst)
    while (p.t < now + 0.15) {
      const at = p.t + (p.i % 2 ? p.swing * p.c.step : 0);
      OUT = p.g;
      for (const e of p.c.ev[p.i]) for (const f of e.notes) { try { INST[e.inst](at, f, e.len, e.vol); } catch (err) { /* an odd note: skip */ } }
      p.i = (p.i + 1) % p.c.N; p.t += p.c.step;
    }
  }
  if (!players.length) { clearInterval(timer); timer = 0; }
}
function choose(fade) {
  const want = cue || base;
  if (want === (current && current.id)) return;
  if (current) stopSong(current, fade);
  current = want ? startSong(want, fade) : null;
}
// the level's music (null: silence) · a scene's music over it (null: back to the level's)
export function setBaseMusic(id) { if (base === id) return; base = id; choose(1.5); }
export function setMusicCue(id) { if (cue === (id || null)) return; cue = id || null; choose(cue ? 0.6 : 1.8); }
export const musicNow = () => (current ? { id: current.id, bar: Math.floor(current.i / 16) + 1, bars: current.c.bars, step: current.i % 16 } : null);
export function stopMusic() { base = cue = null; choose(0.8); }
export function stinger(id) {
  const s = STINGERS[id]; if (!s || !actx) return;
  const g = actx.createGain(); g.gain.value = 1; g.connect(musicBus); OUT = g; s.play(actx.currentTime + 0.02); setTimeout(() => g.disconnect(), 4000);
}
// the sound page: one instrument alone (C4 – E4 – G4 – C5; the drums four hits)
export function previewInstrument(name) {
  if (!actx || !INST[name]) return; const g = actx.createGain(); g.connect(musicBus); OUT = g; const t = actx.currentTime + 0.05;
  ['c4', 'e4', 'g4', 'c5'].forEach((n, i) => INST[name](t + i * 0.32, hz(midi(n)), 0.3, 0.2)); setTimeout(() => g.disconnect(), 4000);
}
// while someone speaks the music steps back a little (and comes back after)
let duckT = 0;
onVoice((d) => {
  if (!actx || !musicBus) return; const t = actx.currentTime, lvl = getMusicLevel(); if (musicBus.gain.value < 0.001) return;
  musicBus.gain.setTargetAtTime(lvl * 0.6, t, 0.06); clearTimeout(duckT);
  duckT = setTimeout(() => { if (actx && musicBus.gain.value > 0.001) musicBus.gain.setTargetAtTime(getMusicLevel(), actx.currentTime, 0.4); }, d * 1000 + 250);
});
