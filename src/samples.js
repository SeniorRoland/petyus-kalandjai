// Petyus kalandjai – mintás hangszerek a zenéhez (próba: a park zenéjének hangszerei). A minták a MuseScore_General
// hangkészletből (MIT) vannak kivágva: tools/promo/minta.js → public/zene/<hangszer>.mp3 – egy fájlban hangszerenként néhány
// hang, egyforma hosszú rekeszekben. A music.js hangszer-függvényei elé áll: ha a minta betöltődött, az szól (a legközelebbi
// felvett hang áthangolva), különben a szintetizált hang. Kikapcsolás összehasonlításhoz: ?minta=0 (vagy
// localStorage 'petyus.mintazene' = '0').
import { actx } from './audio.js';

// the same as SET in tools/promo/minta.js: the recorded MIDI keys, the slot's length (s); rel: the release after the note
// ends (null: ring out); gain: the synthesized one's loudness (RMS of the preview C4–E4–G4–C5, measured in the browser)
const SAMPLES = {
  upright: { keys: [36, 42, 48, 54], slot: 1.6, rel: 0.12, gain: 1.27 },
  uke: { keys: [60, 66, 72], slot: 1.6, rel: 0.25, gain: 1.31 },
  marimba: { keys: [66, 72, 78, 84], slot: 1.2, rel: null, gain: 0.71 },
  whistle: { keys: [72, 78, 84, 90], slot: 2.6, rel: 0.08, gain: 1.68 },
  kick: { keys: [36], slot: 0.6, rel: null, gain: 1.09, drum: true },
  rim: { keys: [37], slot: 0.4, rel: null, gain: 0.2, drum: true },
  shaker: { keys: [70], slot: 0.4, rel: null, gain: 0.65, drum: true },
};
const on = (() => {
  try {
    const q = new URLSearchParams(location.search).get('minta');
    if (q !== null) return q !== '0';
    return localStorage.getItem('petyus.mintazene') !== '0';
  } catch (e) { return true; }
})();
export const samplesOn = () => on;

const loaded = {};   // name → { buf, at: [the start of every note in the buffer, s] }
let loading = false;
// the sound's real start in a slot (the MP3 adds a little silence before it): the first sample above a whisper
function onset(data, from, to, rate) {
  let peak = 0; for (let i = from; i < to; i++) peak = Math.max(peak, Math.abs(data[i]));
  const thr = peak * 0.02; for (let i = from; i < to; i++) if (Math.abs(data[i]) > thr) return Math.max(from, i - 16) / rate;
  return from / rate;
}
export function preloadSamples() {
  if (loading || !on || !actx) return; loading = true;
  const base = import.meta.env.BASE_URL || './';
  for (const [name, s] of Object.entries(SAMPLES)) {
    fetch(`${base}zene/${name}.mp3`).then((r) => r.arrayBuffer()).then((b) => actx.decodeAudioData(b)).then((buf) => {
      const d = buf.getChannelData(0), n = Math.round(s.slot * buf.sampleRate);
      loaded[name] = { buf, at: s.keys.map((k, i) => onset(d, i * n, Math.min(d.length, i * n + Math.round(0.2 * buf.sampleRate)), buf.sampleRate)) };
    }).catch(() => { /* no sample: the synthesized one plays */ });
  }
}
const toMidi = (f) => 69 + 12 * Math.log2(f / 440);
// play one note from the samples (t: audio time, f: Hz – the drums 0, d: its length, v: 0…1, out: the song's gain);
// false: not loaded (or off) – the caller plays the synthesized one
export function playSample(name, t, f, d, v, out) {
  const S = SAMPLES[name], L = loaded[name]; if (!on || !S || !L || !out) return false;
  let k = 0;
  if (!S.drum) { const m = toMidi(f); let best = 1e9; S.keys.forEach((key, i) => { const dd = Math.abs(key - m); if (dd < best) { best = dd; k = i; } }); }
  const src = actx.createBufferSource(); src.buffer = L.buf;
  if (!S.drum) src.playbackRate.value = Math.pow(2, (toMidi(f) - S.keys[k]) / 12);
  const g = actx.createGain(), room = (S.slot - 0.06) / src.playbackRate.value;   // (how long the slot lasts at this pitch)
  g.gain.value = v * S.gain;
  const end = S.rel === null ? t + room : Math.min(t + room, t + Math.max(0.05, d) + S.rel);
  if (S.rel !== null) { g.gain.setValueAtTime(v * S.gain, Math.max(t, end - S.rel)); g.gain.linearRampToValueAtTime(0.0001, end); }
  src.connect(g); g.connect(out);
  src.start(t, L.at[k]); src.stop(end + 0.02);
  return true;
}
export const SAMPLED = Object.keys(SAMPLES);
