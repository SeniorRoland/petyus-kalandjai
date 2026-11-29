// Petyus kalandjai – audio: a hangmotor (WebAudio, minden hang szintetizált): buszok és keverő, térhatás (zengetés a helyszín
// szerint), térbeli hangok (soundAt), hangszer-alapelemek (tone, noise, sweep, fm, pluck), a park alapzaja és a beszédhangok.
//
// The mixer:  sfxBus ─┬──────────────┐
//             voiceBus┤ (send) reverb ├─► master ─► compressor (glue + safety limiter) ─► speakers
//             musicBus┘               │
//             outBus (the world outside: the ambience bed, yard / street sounds – faded indoors in part 2)
// Every sound is made from oscillators and filtered noise (no sample files): the noise comes from three ready buffers
// (white, pink, brown – made once, not per sound), played from a random offset.
import { G } from './state.js';
import { R, clamp, rand } from './util.js';

export let actx = null, master = null, outNode = null, ambBed = null, outBus = null;
export let sfxBus = null, musicBus = null, voiceBus = null;
let comp = null, revSend = null, conv = null, revGain = null, space = '';
let masterVol = 0.5;
// the listener: the point the camera looks at (main.js: setListener(camTarget)) – soundAt pans and fades from there
let listener = { x: 0, z: 0 };
export function setListener(p) { listener = p; }
// the overall volume (part 2 is indoors, its sounds are small: louder)
export function setMasterVol(v) { masterVol = v; applyMute(); }

// ---------------------------------------------------------------- sound on / off: all · effects only (no music) · none
// (M or the 🔊 button cycles; remembered)
const MODES = ['all', 'sfx', 'none'];
export const MUTE_ICON = { all: '🔊', sfx: '🔉', none: '🔇' };
let mode = 'all';
try { const m = localStorage.getItem('petyus.hang'); if (MODES.includes(m)) mode = m; } catch (e) { /* storage blocked */ }
G.muted = mode === 'none';
export const soundMode = () => mode;
export function setSoundMode(m) {
  mode = MODES.includes(m) ? m : 'all'; G.muted = mode === 'none';
  try { localStorage.setItem('petyus.hang', mode); } catch (e) { /* not stored */ }
  applyMute();
}
export function cycleSoundMode() { setSoundMode(MODES[(MODES.indexOf(mode) + 1) % MODES.length]); return mode; }
function applyMute() {
  if (!actx) return; const t = actx.currentTime;
  master.gain.setTargetAtTime(mode === 'none' ? 0 : masterVol, t, 0.05);
  musicBus.gain.setTargetAtTime(mode === 'all' ? musicLevel : 0, t, 0.3);
  if (ambBed) ambBed.gain.setTargetAtTime(mode === 'none' ? 0 : 1, t, 0.1);
}
// the player's volumes (settings.js – ⚙️): music and effects (with the voices) apart, 0 … 100 %, remembered (petyus.hangero).
// 100 % music = 0.4 on its bus (the default 40 % sits well under the effects and the voices); 100 % effects = 1.25 (the default 80 % = 1)
export const VOL_DEFAULT = { music: 40, sfx: 80 };
const MUSIC_FULL = 0.4, SFX_FULL = 1.25;
let vol = { ...VOL_DEFAULT };
try { const v = JSON.parse(localStorage.getItem('petyus.hangero') || 'null'); if (v && typeof v.music === 'number' && typeof v.sfx === 'number') vol = { music: v.music, sfx: v.sfx }; } catch (e) { /* storage blocked */ }
let musicLevel = vol.music / 100 * MUSIC_FULL;   // the music under everything (music.js ducks it while someone speaks)
let sfxLevel = vol.sfx / 100 * SFX_FULL;
export const getVolumes = () => ({ ...vol });
export function setVolumes(v) {
  vol = { music: Math.max(0, Math.min(100, v.music ?? vol.music)), sfx: Math.max(0, Math.min(100, v.sfx ?? vol.sfx)) };
  try { localStorage.setItem('petyus.hangero', JSON.stringify(vol)); } catch (e) { /* not stored */ }
  setMusicLevel(vol.music / 100 * MUSIC_FULL); setSfxLevel(vol.sfx / 100 * SFX_FULL);
}
export function setMusicLevel(v) { musicLevel = v; if (actx && mode === 'all') musicBus.gain.setTargetAtTime(v, actx.currentTime, 0.12); }
export const getMusicLevel = () => musicLevel;
export function setSfxLevel(v) { sfxLevel = v; if (actx) { sfxBus.gain.setTargetAtTime(v, actx.currentTime, 0.05); voiceBus.gain.setTargetAtTime(v, actx.currentTime, 0.05); } }

// phones (iOS) suspend the audio when the page is in the background or a call comes in: resume it on the next touch / when visible
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (!actx) return; if (document.hidden) actx.suspend().catch(() => {}); else actx.resume().catch(() => {}); });
  window.addEventListener('touchend', () => { if (actx && actx.state !== 'running' && !document.hidden) actx.resume().catch(() => {}); }, { passive: true });
}
const NOISE = {};
export function initAudio(withAmbience = true) {
  if (actx) return;
  try {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    comp = actx.createDynamicsCompressor();   // glue the mix, and keep the loud moments (a crowd, a splash) from clipping
    comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    comp.connect(actx.destination);
    master = actx.createGain(); master.gain.value = mode === 'none' ? 0 : masterVol; master.connect(comp);
    sfxBus = actx.createGain(); sfxBus.gain.value = sfxLevel; sfxBus.connect(master);
    voiceBus = actx.createGain(); voiceBus.gain.value = sfxLevel; voiceBus.connect(master);
    musicBus = actx.createGain(); musicBus.gain.value = mode === 'all' ? musicLevel : 0; musicBus.connect(master);
    outBus = actx.createGain(); outBus.connect(master);
    // the reverb: one convolver, its impulse made for the place (setSpace); each bus sends a little into it
    conv = actx.createConvolver(); revGain = actx.createGain(); revGain.gain.value = 0;
    conv.connect(revGain); revGain.connect(master);
    revSend = actx.createGain(); revSend.gain.value = 1; revSend.connect(conv);
    for (const [bus, amt] of [[sfxBus, 0.55], [voiceBus, 0.35], [musicBus, 0.5], [outBus, 0.25]]) { const s = actx.createGain(); s.gain.value = amt; bus.connect(s); s.connect(revSend); }
    for (const c of ['white', 'pink', 'brown']) NOISE[c] = makeNoise(c, 2.5);
    setSpace('park');
    if (withAmbience) startAmbience();
  } catch (e) { actx = null; return; }
  // started without a click (the dev server's ?resz=2): the browser keeps the sound suspended until the first click / key
  if (actx.state !== 'running') {
    const go = () => { actx.resume().then(() => { if (actx.state === 'running') for (const ev of EVS) window.removeEventListener(ev, go, true); }); };
    const EVS = ['pointerdown', 'keydown', 'touchstart'];
    for (const ev of EVS) window.addEventListener(ev, go, true);
  }
}
export const audioWaiting = () => !!actx && actx.state !== 'running';

function makeNoise(color, sec) {
  const n = Math.floor(actx.sampleRate * sec), b = actx.createBuffer(1, n, actx.sampleRate), d = b.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1;
    if (color === 'white') d[i] = w;
    else if (color === 'pink') {   // Paul Kellet's filter: warmer, like wind, a crowd, cloth
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856;
      b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898; d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
    } else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }   // brown: rumble, thunder-ish thumps, a far road
  }
  return b;
}
// ---------------------------------------------------------------- the place: how much and what kind of reverb
// park: open air, a short soft tail · room: a furnished flat · hall: the school's corridor (long, bright) · bath: tiles (ringing)
const SPACES = { park: { sec: 0.9, decay: 3.2, wet: 0.16, tone: 0.55 }, room: { sec: 0.55, decay: 4, wet: 0.14, tone: 0.45 },
  hall: { sec: 1.6, decay: 2.4, wet: 0.24, tone: 0.75 }, bath: { sec: 0.9, decay: 2.6, wet: 0.3, tone: 0.9 }, dry: { sec: 0.2, decay: 6, wet: 0, tone: 0.5 } };
export function setSpace(kind) {
  if (!actx || kind === space || !SPACES[kind]) return; space = kind;
  const S = SPACES[kind], n = Math.floor(actx.sampleRate * S.sec), b = actx.createBuffer(2, n, actx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch); let lp = 0;
    for (let i = 0; i < n; i++) {   // decaying noise; darker towards its end (air absorbs the highs), a little early-reflection grain
      const k = i / n, w = Math.random() * 2 - 1; lp += (w - lp) * (S.tone * (1 - k * 0.7));
      d[i] = lp * Math.pow(1 - k, S.decay) * (i < n * 0.04 && Math.random() < 0.02 ? 3 : 1);
    }
  }
  conv.buffer = b; revGain.gain.setTargetAtTime(S.wet, actx.currentTime, 0.3);
}
export const getSpace = () => space;

// constant park ambience: wind in the leaves (slowly swelling) + far-away traffic rumble
function startAmbience() {
  const s = actx.createBufferSource(); s.buffer = NOISE.pink; s.loop = true;
  const r = actx.createBufferSource(); r.buffer = NOISE.brown; r.loop = true;
  const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
  const bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = 0.4;
  const g1 = actx.createGain(); g1.gain.value = 0.11; const g2 = actx.createGain(); g2.gain.value = 0.03;
  const lfo = actx.createOscillator(); lfo.frequency.value = 0.09; const lg = actx.createGain(); lg.gain.value = 0.022; lfo.connect(lg); lg.connect(g2.gain);
  const lfo2 = actx.createOscillator(); lfo2.frequency.value = 0.031; const lg2 = actx.createGain(); lg2.gain.value = 500; lfo2.connect(lg2); lg2.connect(bp.frequency);
  r.connect(lp); lp.connect(g1); s.connect(bp); bp.connect(g2);
  ambBed = actx.createGain(); ambBed.gain.value = G.muted ? 0 : 1; g1.connect(ambBed); g2.connect(ambBed); ambBed.connect(outBus);
  s.start(); r.start(1.3); lfo.start(); lfo2.start();
}

// ---------------------------------------------------------------- the building blocks
// play the sounds made inside fn() as if they came from world point (x, z): stereo pan + distance falloff (relative to the camera)
export function soundAt(x, z, fn, vol = 1, bus = null) {
  if (!actx || G.muted) return;
  const dx = x - listener.x, dz = z - listener.z, d = Math.hypot(dx, dz);
  const sp = actx.createStereoPanner(); sp.pan.value = clamp((dx - dz) / Math.SQRT2 / 16, -0.9, 0.9);   // screen-x (camera right = (1,0,-1)/√2)
  const g = actx.createGain(); g.gain.value = vol * clamp(1.15 - d / 38, 0.12, 1);
  // far away: duller too (the highs fade first)
  const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = clamp(16000 - d * 380, 2500, 16000);
  sp.connect(lp); lp.connect(g); g.connect(bus || sfxBus); const prev = outNode; outNode = sp; try { fn(); } finally { outNode = prev; }
}
// the sounds made inside fn() go to this node (music.js: its own bus; the sound page)
export function withOut(node, fn) { const prev = outNode; outNode = node; try { fn(); } finally { outNode = prev; } }
const dest = () => outNode || sfxBus;
function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
// a pitched sound: an oscillator gliding f0 → f1; square / sawtooth are softened by a lowpass (no fizzy aliasing)
export function tone(type, f0, f1, dur, vol = 0.3, delay = 0) {
  if (!actx || G.muted) return; const t = actx.currentTime + delay; const o = actx.createOscillator(); const g = actx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
  env(g, t, Math.min(0.006, dur * 0.2), vol, dur);
  if (type === 'square' || type === 'sawtooth') { const f = actx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.min(12000, Math.max(f0, f1) * 7); f.Q.value = 0.5; o.connect(f); f.connect(g); } else o.connect(g);
  g.connect(dest()); o.start(t); o.stop(t + dur + 0.05);
}
// filtered noise (color: white · pink · brown)
export function noise(dur, freq, q, vol, delay = 0, type = 'bandpass', color = 'white') {
  if (!actx || G.muted) return; const t = actx.currentTime + delay; const s = src(color, dur);
  const f = actx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = actx.createGain();
  env(g, t, Math.min(0.06, dur * 0.25), vol, dur); s.connect(f); f.connect(g); g.connect(dest()); s.start(t, Math.random() * Math.max(0, 2.4 - dur - 0.1)); s.stop(t + dur + 0.1);
}
function src(color, dur) { const s = actx.createBufferSource(); s.buffer = NOISE[color] || NOISE.white; if (dur > 2.3) s.loop = true; return s; }
// noise through a filter that moves (a whoosh, a splash, a rising kettle): f0 → f1; attack = how fast it swells
export function sweep(dur, f0, f1, q, vol, delay = 0, type = 'bandpass', color = 'white', attack = 0.02) {
  if (!actx || G.muted) return; const t = actx.currentTime + delay; const s = src(color, dur);
  const f = actx.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const g = actx.createGain(); env(g, t, Math.min(attack, dur * 0.8), vol, Math.max(0.01, dur - attack));
  s.connect(f); f.connect(g); g.connect(dest()); s.start(t, Math.random() * Math.max(0, 2.4 - dur - 0.1)); s.stop(t + dur + 0.1);
}
// FM: a bell, a glass, metal (ratio: the partials – 1.4 glass, 2.76 metal bar, 3.5 bell; index: how bright, it fades with the note)
export function fm(f, ratio, index, dur, vol, delay = 0) {
  if (!actx || G.muted) return; const t = actx.currentTime + delay;
  const c = actx.createOscillator(), m = actx.createOscillator(), mg = actx.createGain(), g = actx.createGain();
  c.frequency.value = f; m.frequency.value = f * ratio;
  mg.gain.setValueAtTime(f * index, t); mg.gain.exponentialRampToValueAtTime(Math.max(1, f * index * 0.08), t + dur);
  m.connect(mg); mg.connect(c.frequency); env(g, t, 0.003, vol, dur); c.connect(g); g.connect(dest());
  c.start(t); m.start(t); c.stop(t + dur + 0.05); m.stop(t + dur + 0.05);
}
// a plucked string: a bright attack that darkens (a lowpass closing), sawtooth or square; bright = the filter's start
export function pluck(f, dur, vol, delay = 0, bright = 3000, type = 'sawtooth') {
  if (!actx || G.muted) return; const t = actx.currentTime + delay;
  const o = actx.createOscillator(), lp = actx.createBiquadFilter(), g = actx.createGain();
  o.type = type; o.frequency.value = f; lp.type = 'lowpass'; lp.Q.value = 2;
  lp.frequency.setValueAtTime(Math.min(16000, bright), t); lp.frequency.exponentialRampToValueAtTime(Math.max(f * 1.2, 120), t + dur * 0.7);
  env(g, t, 0.003, vol, dur); o.connect(lp); lp.connect(g); g.connect(dest()); o.start(t); o.stop(t + dur + 0.05);
}
// an amplitude-trilled tone (a referee's whistle – the pea –, an electric bell, a phone): rate Hz, depth 0…1
export function trill(type, f, rate, depth, dur, vol, delay = 0, bp = 0) {
  if (!actx || G.muted) return; const t = actx.currentTime + delay;
  const o = actx.createOscillator(), am = actx.createGain(), lfo = actx.createOscillator(), lg = actx.createGain(), g = actx.createGain();
  o.type = type; o.frequency.value = f; lfo.frequency.value = rate; lg.gain.value = depth * 0.5; am.gain.value = 1 - depth * 0.5;
  lfo.connect(lg); lg.connect(am.gain); env(g, t, 0.01, vol, dur);
  let last = am; o.connect(am);
  if (bp) { const f2 = actx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = bp; f2.Q.value = 1.2; am.connect(f2); last = f2; }
  last.connect(g); g.connect(dest()); o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
}

// ---------------------------------------------------------------- the classic named sounds (used all over the game)
// the ball: a leather slap on the boot (the thump, the slap, the lace's click)
export const sKick = (p = 0.5) => { tone('sine', 150, 48, 0.16, 0.45 + p * 0.3); noise(0.05, 1300, 0.9, 0.22 + p * 0.2); noise(0.012, 5000, 0.7, 0.12, 0, 'highpass'); };
export const sBounce = (v) => { const k = clamp(v * 0.05, 0.02, 0.2); tone('sine', 115, 68, 0.09, k); noise(0.04, 380, 0.8, k * 0.6, 0, 'lowpass', 'brown'); };
// the ball on a post / the fence: a hollow metal clank
export const sThunk = (v) => { const k = clamp(v * 0.025, 0.015, 0.1); fm(310, 2.76, 2.2, 0.35, k); tone('sine', 95, 55, 0.08, k * 0.8); noise(0.05, 1200, 1.5, k); };
export const sPoof = () => { sweep(0.55, 3000, 700, 0.6, 0.18, 0, 'bandpass', 'pink', 0.04); noise(0.3, 200, 0.8, 0.12, 0, 'lowpass', 'brown'); };
// a referee's whistle: the pea trills the air (≈ 32 Hz), three blasts, the last long
export const sWhistle = () => { for (let i = 0; i < 3; i++) { const d = i * 0.24, l = i === 2 ? 0.65 : 0.15; trill('sine', 2750, 31, 0.8, l, 0.11, d); trill('triangle', 2760, 31, 0.8, l, 0.035, d); noise(l, 2800, 3, 0.025, d); } };
// a crowd cheering: three bands of warm noise swelling and fading, a few whistles and „yeah”-s on top
export const sCheer = () => {
  sweep(2.2, 700, 900, 0.7, 0.2, 0, 'bandpass', 'pink', 0.25); sweep(2.0, 1500, 1900, 0.8, 0.12, 0.05, 'bandpass', 'pink', 0.3); noise(1.6, 3200, 1, 0.05, 0.15, 'bandpass', 'pink');
  for (let i = 0; i < 5; i++) { const f = R(380, 620); tone('triangle', f, f * R(1.1, 1.3), R(0.25, 0.45), 0.025, R(0.05, 0.9)); }
  for (let i = 0; i < 2; i++) { const f = R(2100, 2600); tone('sine', f, f * 1.25, 0.35, 0.03, R(0.2, 1.0)); }
};
// a dog: two short barks (a buzzy vocal fold through the mouth's resonance + breath)
export const sBark = () => { for (const d of [0, 0.2]) { const f = R(420, 520); tone('sawtooth', f, f * 0.6, 0.11, 0.1, d); noise(0.1, 900, 2, 0.12, d); noise(0.03, 2400, 1, 0.05, d); } };
// a cat: a „mi-áá-u” – the pitch rises and falls, through a vowel filter, with a little vibrato
export const sMeow = () => {
  if (!actx || G.muted) return; const t = actx.currentTime, o = actx.createOscillator(), f = actx.createBiquadFilter(), g = actx.createGain(), v = actx.createOscillator(), vg = actx.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(560, t); o.frequency.linearRampToValueAtTime(880, t + 0.18); o.frequency.linearRampToValueAtTime(620, t + 0.5);
  v.frequency.value = 7; vg.gain.value = 12; v.connect(vg); vg.connect(o.frequency);
  f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(1500, t + 0.2); f.frequency.linearRampToValueAtTime(800, t + 0.5);
  env(g, t, 0.05, 0.09, 0.45); o.connect(f); f.connect(g); g.connect(dest()); o.start(t); v.start(t); o.stop(t + 0.6); v.stop(t + 0.6);
};
// a balloon bursting: the crack, a little thump of air
export const sPop = () => { noise(0.045, 2500, 0.6, 0.35, 0, 'highpass'); tone('sine', 190, 70, 0.08, 0.12); noise(0.2, 900, 0.7, 0.05, 0.02, 'bandpass', 'pink'); };
// wings: quick soft beats
export const sFlap = () => { for (let i = 0; i < 6; i++) noise(0.05, R(650, 950), 0.9, 0.06 * (1 - i * 0.1), i * 0.075, 'bandpass', 'pink'); };
// --- ambience voices: four kinds of songbird (pure whistles that glide, sometimes with a fast warble)
export function sBird(d = 0) {
  const k = Math.floor(rand() * 4), f = R(2600, 4400), v = R(0.035, 0.065);
  if (k === 0) for (let i = 0; i < 3; i++) tone('sine', f, f * 1.4, 0.06, v, d + i * 0.11);                                    // chirp-chirp-chirp
  else if (k === 1) { const n = 6 + Math.floor(rand() * 6); for (let i = 0; i < n; i++) tone('sine', f * 1.15, f * 0.85, 0.03, v * 0.8, d + i * 0.042); }   // trill
  else if (k === 2) { tone('sine', f * 1.25, f * 0.75, 0.15, v, d); tone('sine', f * 1.25, f * 0.75, 0.15, v, d + 0.23); }       // tsee-u, tsee-u
  else { for (let i = 0; i < 4; i++) fm(f * (1 + (i % 2) * 0.22), 0.5, 0.25, 0.09, v * 0.7, d + i * 0.1); }                   // warble
}
// --- prologue: a dramatic sting (a low boom + a brass chord swelling and darkening), tyre screech, electric-motor hum
export const sSting = (low = false) => {
  const f = low ? 49 : 73.4;
  for (const [m, v] of [[1, 0.09], [1.5, 0.07], [2, 0.05], [3, 0.025], [4, 0.015]]) { pluck(f * m, 1.8, v, 0, 2400, 'sawtooth'); pluck(f * m * 1.006, 1.8, v * 0.6, 0, 1800, 'sawtooth'); }
  tone('sine', 64, 34, 1.3, 0.45); noise(1.0, 140, 0.7, 0.2, 0, 'lowpass', 'brown'); sweep(1.4, 6000, 1500, 0.5, 0.04, 0, 'highpass', 'white', 0.01);
};
export const sScreech = () => { tone('sawtooth', 1900, 1250, 1.15, 0.025); trill('square', 2450, 23, 0.6, 1.05, 0.012, 0, 2400); sweep(1.15, 3600, 2600, 2.5, 0.13); noise(0.9, 400, 0.6, 0.06, 0, 'lowpass', 'brown'); };
// --- snoring (the dozing dad): a rattling in-breath (the soft palate flutters → amplitude-modulated sawtooth through a lowpass),
// a breathy out-breath, and the big snort: a sudden, loud, gurgling burst with a „pfff” after it
function rattle(t, dur, f0, f1, flutter, cutoff, peak, attack) {
  const out = dest();
  const o = actx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + dur);
  const am = actx.createGain(); am.gain.value = 0.55;
  const lfo = actx.createOscillator(); lfo.type = 'triangle'; lfo.frequency.setValueAtTime(flutter, t); lfo.frequency.linearRampToValueAtTime(flutter * 0.8, t + dur);
  const lg = actx.createGain(); lg.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain);
  const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cutoff; lp.Q.value = 4;
  const g = actx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(am); am.connect(lp); lp.connect(g); g.connect(out);
  o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
}
export function sSnore(big = false) {
  if (!actx || G.muted) return;
  const t = actx.currentTime;
  if (!big) {
    rattle(t, 1.35, 92, 108, 27, 620, 0.3, 0.8);               // hrrrr… (slowly swelling)
    noise(1.35, 480, 1.1, 0.12, 0, 'bandpass', 'pink');         // the air through the nose
    sweep(1.0, 1300, 800, 0.7, 0.07, 1.55, 'bandpass', 'pink', 0.15);   // …pfff (out-breath)
  } else {
    rattle(t, 0.8, 84, 58, 18, 950, 0.85, 0.05);                // HRRRK! – sudden and loud
    rattle(t + 0.04, 0.7, 126, 90, 23, 1300, 0.33, 0.05);       // a second, higher layer for the gurgle
    noise(0.75, 330, 1.4, 0.5, 0, 'bandpass', 'brown');
    noise(0.12, 2400, 0.8, 0.22, 0.72);                         // the „k” at the end
    sweep(1.1, 1500, 700, 0.7, 0.15, 0.9, 'bandpass', 'pink', 0.1);   // pfff…
  }
}
export function startHum() {
  if (!actx) return { set() {}, stop() {} };
  const o = actx.createOscillator(), o2 = actx.createOscillator(), f = actx.createBiquadFilter(), g = actx.createGain();
  o.type = 'sawtooth'; o2.type = 'sine'; f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = 0;
  o.connect(f); o2.connect(f); f.connect(g); g.connect(sfxBus); o.start(); o2.start();
  return {
    set(v) { const t = actx.currentTime; o.frequency.setTargetAtTime(70 + v * 28, t, 0.08); o2.frequency.setTargetAtTime(140 + v * 56, t, 0.08); f.frequency.setTargetAtTime(700 + v * 900, t, 0.1); g.gain.setTargetAtTime(G.muted ? 0 : 0.012 + v * 0.006, t, 0.1); },
    stop() { const t = actx.currentTime; g.gain.setTargetAtTime(0, t, 0.15); o.stop(t + 0.8); o2.stop(t + 0.8); },
  };
}
// a bicycle bell: two bright rings (FM: the bell's inharmonic partials)
export const sBell = () => { for (const d of [0, 0.17]) { fm(2350, 1.47, 1.6, 0.7, 0.07, d); fm(4700, 1.47, 0.5, 0.3, 0.02, d); } };
// a car horn: two detuned reeds, a little nasal
export const sHorn = (twice) => { for (const d of twice ? [0, 0.3] : [0]) { const l = twice ? 0.2 : 0.5; tone('sawtooth', 340, 336, l, 0.05, d); tone('sawtooth', 425, 421, l, 0.045, d); noise(l, 1200, 2, 0.015, d); } };

// part 2, the creamy coffee: a stomach growl (low, wobbling) and farts (a buzzing low reed + a puff of noise; len 0.3 … 1.6 s)
export function sGrowl(vol = 1) {
  const n = 3 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) { const d = i * 0.22 + Math.random() * 0.05; tone('sawtooth', 62 + Math.random() * 25, 40 + Math.random() * 15, 0.3, 0.07 * vol, d); noise(0.28, 140, 4, 0.12 * vol, d, 'bandpass', 'brown'); }
  tone('sine', 95, 55, n * 0.22 + 0.3, 0.06 * vol);
}
export function sFart(len = 0.6, pitch = 1, vol = 1) {
  const n = Math.max(2, Math.round(len / 0.07));
  for (let i = 0; i < n; i++) {
    const d = i * (len / n), f = (95 + Math.random() * 40) * pitch * (1 - i / n * 0.35);
    tone('sawtooth', f, f * 0.8, len / n * 1.3, 0.09 * vol, d); tone('square', f * 0.5, f * 0.45, len / n * 1.2, 0.035 * vol, d);
  }
  noise(len, 260 * pitch, 1.5, 0.2 * vol, 0, 'bandpass', 'pink'); noise(0.25, 900, 0.8, 0.05 * vol, len * 0.9);
}

// the world outside (part 2): the ambience bed and the yard / street sounds go through outBus – faded out indoors in the
// first-person view (level 0 … 1, smooth). Play an outdoor sound: soundOut(x, z, fn, vol).
export function setOutdoor(level) { if (outBus) outBus.gain.setTargetAtTime(level, actx.currentTime, 0.25); }
export const soundOut = (x, z, fn, vol = 1) => soundAt(x, z, fn, vol, outBus);
// a footstep: the heel's soft thud and the sole's scuff, by the floor (wood, carpet, tiles, stone, the balcony); hard: running
export function sStep(kind = 'wood', hard = 0) {
  const v = 1 + hard * 0.6, f = { wood: 260, wood2: 260, tile: 900, kitchen: 800, stone: 700, balcony: 1100, grass: 500, gym: 1500 }[kind] || 400;
  noise(0.045, f * (0.9 + Math.random() * 0.2), 1.4, 0.045 * v, 0, 'bandpass', kind === 'grass' ? 'pink' : 'white');
  tone('sine', 95 + Math.random() * 20, 58, 0.05, 0.03 * v);
  if (kind === 'tile' || kind === 'kitchen' || kind === 'gym') noise(0.02, 3500, 2, 0.012 * v, 0.01);   // a tiny squeak / click
}

// ---------------------------------------------------------------- voices: a babble when Petya, Angi or Petyus speaks
// Not words – a quick run of sung syllables in the speaker's own voice, so you hear who talks: Petya deep and buzzy, Angi
// mid and soft, Petyus high and chirpy (and quick). One syllable per vowel of the line (at most 14, and it fits the bubble's
// time); a shout is louder and higher, a mutter quiet and low, a question goes up at the end. From where the speaker stands.
// Each syllable goes through a vowel filter (a formant), so it sounds more like a voice than a beep; the music ducks under it.
const VOICES = {
  Petya: { f: 112, type: 'sawtooth', syl: 0.11, vol: 0.05, spread: 0.22, form: 700 },
  Angi: { f: 245, type: 'triangle', syl: 0.1, vol: 0.085, spread: 0.32, form: 1100 },
  Petyus: { f: 370, type: 'square', syl: 0.078, vol: 0.032, spread: 0.36, form: 1500 },
};
const VOWELS = /[aáeéiíoóöőuúüű]/gi;
export function hasVoice(who) { return !!VOICES[who]; }
let duckHook = null;   // music.js: lower the music while someone speaks
export function onVoice(fn) { duckHook = fn; }
export function sVoice(who, text, kind = 'normal', dur = 3) {
  const v = VOICES[who]; if (!v || !actx || G.muted) return;
  const shout = kind === 'shout', mutter = kind === 'mutter';
  const f = v.f * (shout ? 1.28 : mutter ? 0.86 : 1), vol = v.vol * (shout ? 1.7 : mutter ? 0.5 : 1), syl = v.syl * (shout ? 0.92 : mutter ? 1.15 : 1);
  const n = Math.max(1, Math.min(14, (text.match(VOWELS) || []).length, Math.floor(dur * 0.75 / syl)));
  const ask = /\?\s*$/.test(text);
  const out = outNode || voiceBus, t0 = actx.currentTime;
  let t = 0;
  for (let i = 0; i < n; i++) {
    const k = i / Math.max(1, n - 1);
    // the phrase falls a little towards its end (a question rises instead); each syllable wobbles round it
    const contour = ask && k > 0.7 ? 1 + (k - 0.7) * 1.1 : 1 - k * 0.12;
    const p = f * contour * (1 + (Math.random() - 0.5) * v.spread), d = syl * (0.75 + Math.random() * 0.5);
    const o = actx.createOscillator(), fl = actx.createBiquadFilter(), g = actx.createGain(), at = t0 + t;
    o.type = v.type; o.frequency.setValueAtTime(p, at); o.frequency.exponentialRampToValueAtTime(p * (0.93 + Math.random() * 0.1), at + d * 0.85);
    fl.type = 'bandpass'; fl.Q.value = 1.6; fl.frequency.value = v.form * (0.7 + Math.random() * 0.7);   // a different vowel each syllable
    env(g, at, 0.012, vol * 2.2, d * 0.8); o.connect(fl); fl.connect(g); g.connect(out); o.start(at); o.stop(at + d + 0.05);
    withOut(out, () => { tone('sine', p, p * 0.95, d * 0.75, vol * 0.55, t); if (Math.random() < 0.45) noise(0.025, 2600 + Math.random() * 1800, 1.2, vol * 0.6, t); });
    t += d + (Math.random() < 0.18 ? syl * 0.6 : 0);                           // short pauses between 'words'
  }
  if (duckHook) duckHook(t);
}
