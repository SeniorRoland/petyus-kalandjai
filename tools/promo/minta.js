// Petyus kalandjai – hangminták a játék zenéjéhez (próba: az 1. rész, a park zenéjének hangszerei).
// A MuseScore_General.sf3 hangkészletből (MIT, sf/) a spessasynth_core-ral hangonként felvesz egy-egy hangot, hangszerenként
// egy MP3-ba fűzi (egyforma hosszú „rekeszekben”, monó, 44,1 kHz) → public/zene/<hangszer>.mp3. A játék (src/samples.js)
// a legközelebbi hangot játssza le, áthangolva. Futtatás (a promó eszközeivel – itt van a spessasynth_core és az ffmpeg):
//   cd tools/promo && node minta.js
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import ffmpegPath from 'ffmpeg-static';
import { SoundBankLoader, SpessaSynthProcessor, audioToWav } from 'spessasynth_core';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, '../../public/zene');
const RATE = 44100;
// name: GM program (drums: null – channel 10, the key), the recorded keys, how long a note is held, the slot's length (s)
// – the same as SAMPLES in src/samples.js (keep them in step)
export const SET = {
  upright: { prog: 32, keys: [36, 42, 48, 54], hold: 1.2, slot: 1.6 },          // acoustic bass
  uke: { prog: 24, keys: [60, 66, 72], hold: 1.2, slot: 1.6 },                  // nylon guitar (GM has no ukulele)
  marimba: { prog: 12, keys: [66, 72, 78, 84], hold: 0.8, slot: 1.2 },
  whistle: { prog: 78, keys: [72, 78, 84, 90], hold: 2.2, slot: 2.6 },
  kick: { drum: 36, keys: [36], hold: 0.3, slot: 0.6 },
  rim: { drum: 37, keys: [37], hold: 0.2, slot: 0.4 },                          // side stick
  shaker: { drum: 70, keys: [70], hold: 0.2, slot: 0.4 },                       // maracas
};

const bank = SoundBankLoader.fromArrayBuffer(fs.readFileSync(path.join(HERE, 'sf/MuseScore_General.sf3')).buffer);
fs.mkdirSync(OUT, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'petyus-minta-'));
let total = 0;
for (const [name, s] of Object.entries(SET)) {
  const synth = new SpessaSynthProcessor(RATE, { eventsEnabled: false });
  synth.soundBankManager.addSoundBank(bank, 'main');
  await synth.ready;   // (the sf3's compressed samples are decoded first)
  const ch = s.drum ? 9 : 0;
  if (!s.drum) synth.programChange(ch, s.prog);
  synth.controllerChange(ch, 7, 127); synth.controllerChange(ch, 10, 64); synth.controllerChange(ch, 91, 0); synth.controllerChange(ch, 93, 0);   // (dry: the game adds its own room)
  const n = Math.round(s.slot * RATE), len = n * s.keys.length, L = new Float32Array(len), R = new Float32Array(len);
  // one note a slot: on at the slot's start, off after `hold`
  const ev = []; s.keys.forEach((k, i) => { ev.push([i * n, () => synth.noteOn(ch, s.drum || k, 100)]); ev.push([i * n + Math.round(s.hold * RATE), () => synth.noteOff(ch, s.drum || k)]); });
  ev.sort((a, b) => a[0] - b[0]);
  for (let at = 0, e = 0; at < len; at += 128) {
    while (e < ev.length && ev[e][0] <= at) ev[e++][1]();
    synth.process(L, R, at, Math.min(128, len - at));
  }
  // mono, every note faded out before its slot ends, the whole set normalized to one peak (the registers keep their balance)
  const M = new Float32Array(len); let peak = 0;
  for (let i = 0; i < len; i++) { const j = i % n, fade = Math.min(1, (n - j) / (0.05 * RATE)); M[i] = (L[i] + R[i]) * 0.5 * fade; peak = Math.max(peak, Math.abs(M[i])); }
  for (let i = 0; i < len; i++) M[i] *= 0.9 / (peak || 1);
  const wav = path.join(tmp, name + '.wav'), mp3 = path.join(OUT, name + '.mp3');
  fs.writeFileSync(wav, new Uint8Array(audioToWav([M], RATE)));
  execFileSync(ffmpegPath, ['-y', '-loglevel', 'error', '-i', wav, '-ac', '1', '-ar', String(RATE), '-b:a', '96k', mp3]);
  const kb = fs.statSync(mp3).size / 1024; total += kb;
  console.log(`${name.padEnd(8)} ${s.keys.length} hang · ${kb.toFixed(0)} KB`);
}
console.log(`összesen: ${total.toFixed(0)} KB → public/zene/`);
fs.rmSync(tmp, { recursive: true, force: true });
