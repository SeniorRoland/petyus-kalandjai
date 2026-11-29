// Petyus kalandjai – hangterv: a hangok meghallgatása (csak a fejlesztői szerveren: /hangterv.html).
import { actx, initAudio, sVoice, setListener, setMasterVol, setMusicLevel, setOutdoor, setSfxLevel, setSoundMode, setSpace, soundAt, soundMode } from './audio.js';
import { INSTRUMENTS, SONGS, STINGERS, musicNow, previewInstrument, setBaseMusic, stinger, stopMusic } from './music.js';
import { CATALOG } from './sfx.js';
import { G } from './state.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
setListener({ x: 0, z: 0 });
G.muted = false;

// everything audible here (the game's own setting – M: all · effects only · none – comes back when the page is left)
const gameMode = soundMode();
$('start').querySelector('button').onclick = () => { setSoundMode('all'); initAudio(true); setOutdoor(0); $('start').remove(); };
window.addEventListener('pagehide', () => setSoundMode(gameMode));
$('vMaster').oninput = (e) => setMasterVol(+e.target.value);
$('vMusic').oninput = (e) => setMusicLevel(+e.target.value);
$('vSfx').oninput = (e) => setSfxLevel(+e.target.value);
$('space').onchange = (e) => setSpace(e.target.value);
$('amb').onchange = (e) => setOutdoor(e.target.checked ? 1 : 0);
$('stopAll').onclick = () => { stopMusic(); playing = null; mark(); };

// an effect from where the sliders say (left / right, near / far) – soundAt pans and fades it like in the game
function play(fn) { if (!actx) return; const x = +$('pan').value, d = +$('dist').value; soundAt(x * 0.7 + d * 0.7, -x * 0.7 + d * 0.7, fn, 1); }

// ---- music
let playing = null;
const cards = {};
function mark() { for (const [id, c] of Object.entries(cards)) { c.btn.classList.toggle('on', id === playing); c.btn.textContent = id === playing ? '■ Leállítás' : '▶ Lejátszás'; } }
for (const [id, s] of Object.entries(SONGS)) {
  const c = el('div', 'track');
  c.append(el('div', 't', s.name), el('div', 'm', `${s.bpm} BPM · ${s.key} · ${s.chords.split(/[\s|]+/).filter(Boolean).length} ütem${s.swing ? ' · swing' : ''}`), el('div', 'd', s.desc));
  const tags = el('div'); const insts = new Set([...(s.parts || []).map((p) => p.inst), s.mel && s.mel.inst, ...Object.keys(s.drums || {})].filter(Boolean)); for (const i of insts) { const t = el('span', 'tag', i); t.style.marginRight = '4px'; tags.appendChild(t); }
  const bar = el('div', 'bar'); const fill = el('i'); bar.appendChild(fill);
  const btn = el('button', 'go', '▶ Lejátszás'); btn.type = 'button';
  btn.onclick = () => { if (!actx) return; if (playing === id) { stopMusic(); playing = null; } else { setBaseMusic(id); playing = id; } mark(); };
  c.append(tags, bar, btn); cards[id] = { btn, fill };
  $(s.cue ? 'cues' : 'levels').appendChild(c);
}
setInterval(() => {
  const n = musicNow();
  $('now').textContent = n ? `▶ ${SONGS[n.id].name} · ${n.bar}/${n.bars}. ütem · ${n.step + 1}/16` : '–';
  for (const [id, c] of Object.entries(cards)) c.fill.style.width = n && n.id === id ? ((n.bar - 1) * 16 + n.step) / (n.bars * 16) * 100 + '%' : '0';
}, 100);
for (const [id, s] of Object.entries(STINGERS)) { const b = el('button', 'go', s.name); b.type = 'button'; b.onclick = () => stinger(id); $('stingers').appendChild(b); }

// ---- voices
{
  const lines = { normal: 'Na, menjünk haza, gyerekek.', shout: 'PETYUS!! Gyere vissza!!', mutter: 'Hát ez meg hogy került ide…', ask: 'Ki volt ez? Te voltál?' };
  for (const who of ['Petya', 'Angi', 'Petyus']) {
    const row = el('div', 'row'); row.style.marginBottom = '6px'; row.append(el('b', '', who));
    for (const [k, label] of [['normal', 'normál'], ['shout', 'kiabálás'], ['mutter', 'motyogás'], ['ask', 'kérdés']]) {
      const b = el('button', 'go', label); b.type = 'button'; b.onclick = () => play(() => sVoice(who, lines[k], k === 'ask' ? 'normal' : k, 2.6)); row.appendChild(b);
    }
    $('voices').appendChild(row);
  }
}
// ---- effects
for (const [cat, list] of CATALOG) {
  const box = el('div', 'cat'); box.append(el('h3', '', cat)); const g = el('div', 'grid');
  for (const [, name, fn] of list) { const b = el('button', 'go', name); b.type = 'button'; b.onclick = () => play(fn); g.appendChild(b); }
  box.appendChild(g); $('sfx').appendChild(box);
}
// ---- the instruments one by one
for (const name of INSTRUMENTS) { const b = el('button', 'go', name); b.type = 'button'; b.onclick = () => previewInstrument(name); $('inst').appendChild(b); }
