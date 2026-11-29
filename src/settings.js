// Petyus kalandjai – settings: a beállítások ablaka (⚙️ jobb fent, O billentyű, a kezdőképernyőn „⚙️ Beállítások”).
// The volumes of the music and of the effects (with the voices) apart, and the sound mode (all · no music · none);
// remembered (audio.js: petyus.hangero, petyus.hang). The game waits while it is open.
import { MUTE_ICON, VOL_DEFAULT, actx, getVolumes, setSoundMode, setVolumes, soundMode } from './audio.js';
import * as sfx from './sfx.js';
import { G } from './state.js';
import { $ } from './util.js';

const MODES = [['all', '🔊 Minden'], ['sfx', '🔉 Zene nélkül'], ['none', '🔇 Néma']];
export function settingsOpen() { return $('settings').classList.contains('open'); }
function render() {
  const v = getVolumes();
  for (const k of ['music', 'sfx']) { $(`st_${k}`).value = v[k]; $(`st_${k}V`).textContent = v[k] + ' %'; }
  const m = soundMode();
  for (const b of $('stModes').children) b.classList.toggle('on', b.dataset.m === m);
  $('stHint').textContent = m === 'none' ? 'Most minden hang ki van kapcsolva.' : m === 'sfx' ? 'Most a zene ki van kapcsolva – az effektek szólnak.' : '';
  const mb = $('muteBtn'); if (mb) mb.textContent = MUTE_ICON[m];
}
export function toggleSettings(open = !settingsOpen()) {
  if (open) render();
  $('settings').classList.toggle('open', open);
  G.paused = open && G.mode === 'play';   // the game waits
}
export function initSettings() {
  $('settingsBtn').onclick = (e) => { toggleSettings(); e.currentTarget.blur(); };
  $('settingsLink').onclick = () => toggleSettings(true);
  $('stClose').onclick = () => toggleSettings(false);
  $('settings').addEventListener('click', (e) => { if (e.target.id === 'settings') toggleSettings(false); });
  // the sliders: the sound follows at once; letting go of the effects one plays a little sound to hear it
  $('st_music').oninput = (e) => { setVolumes({ music: +e.target.value }); render(); };
  $('st_sfx').oninput = (e) => { setVolumes({ sfx: +e.target.value }); render(); };
  $('st_sfx').onchange = () => { if (actx) sfx.pickup(); };
  for (const [m, label] of MODES) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.m = m; b.textContent = label;
    b.onclick = () => { setSoundMode(m); render(); };
    $('stModes').appendChild(b);
  }
  $('stReset').onclick = () => { setVolumes(VOL_DEFAULT); setSoundMode('all'); render(); };
}
