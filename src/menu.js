// Petyus kalandjai – menu: a kezdőképernyő 12 havi része (szétszórt polaroidok; az egér alatti „felemelkedik”). Csak a `ready` rész indítható, a többi látszik, de zárva.
import { EPISODES } from './state.js';
import { $ } from './util.js';
import { episodeStars } from './mischief.js';

// the stars of the part an episode opens with · is it open (on the dev server always)
const starsFrom = (ep) => episodeStars(ep.from || 1);
export const epUnlocked = (ep) => import.meta.env.DEV || starsFrom(ep) >= ep.need;
// the article before a number (az 1., az 5., a 2.)
const az = (n, cap = false) => ((/^(1|5)$/.test(String(n)) ? 'az' : 'a').replace(/^a/, cap ? 'A' : 'a'));
// builds the tiles; returns the playable tile (it is the start button: id="startBtn", disabled until the models are loaded)
export function buildEpisodeMenu() {
  const box = $('episodes'); box.textContent = '';
  let start = null;
  for (const ep of EPISODES) {
    // an episode that opens with stars from the one before (September: 15 ⭐ from August, October and November: 10) –
    // playable once they are there, else locked with the count
    const open = !!ep.need && epUnlocked(ep);
    const tile = document.createElement(ep.ready || open ? 'button' : 'div');
    tile.className = 'ep ' + (ep.ready || open ? 'ready' : 'locked');
    tile.setAttribute('role', 'listitem');
    if (!ep.ready && !open) tile.tabIndex = 0;   // the locked ones can be picked up with the keyboard too
    // scattered on the table: a fixed (per episode) tilt and nudge, tape on every third
    const k = ep.n * 7919;
    tile.style.setProperty('--rot', `${((k % 13) - 6) * 1.25}deg`);
    tile.style.setProperty('--dx', `${(((k >> 3) % 11) - 5) * 1.8}px`); tile.style.setProperty('--dy', `${(((k >> 5) % 13) - 6) * 1.6}px`);
    if (ep.n % 3 === 1) { tile.classList.add('tape'); tile.style.setProperty('--tape', `${((k >> 2) % 9) - 4}deg`); }
    if (ep.c) { tile.style.setProperty('--c1', ep.c[0]); tile.style.setProperty('--c2', ep.c[1]); }
    // the photo
    const photo = document.createElement('span'); photo.className = 'photo';
    if (ep.art) {   // one panel of a 2×2 season image (or a whole picture: no col / row)
      const art = document.createElement('span'); art.className = 'art';
      art.style.setProperty('--img', `url("${import.meta.env.BASE_URL}${ep.art.img}")`); if (ep.art.col === undefined) art.style.setProperty('--bs', 'cover');   // a picture of its own
      else { art.style.setProperty('--bx', ep.art.col * 100 + '%'); art.style.setProperty('--by', ep.art.row * 100 + '%'); }
      photo.appendChild(art);
    }
    else if (ep.icon) { const ic = document.createElement('span'); ic.className = 'icon'; ic.textContent = ep.icon; photo.appendChild(ic); }
    // the caption, handwritten in the white margin
    const cap = document.createElement('span'); cap.className = 'cap';
    const num = document.createElement('span'); num.className = 'num'; num.textContent = `${ep.n}. rész`;
    const month = document.createElement('span'); month.className = 'month'; month.textContent = ep.month;
    cap.append(num, month);
    if (ep.ready) {
      if (ep.sub) { const sub = document.createElement('span'); sub.className = 'sub'; sub.textContent = ep.sub; cap.appendChild(sub); }
      const st = document.createElement('span'); st.className = 'stars'; st.dataset.ep = ep.n; photo.appendChild(st);   // ⭐ x/30 (refreshTotals)
      const go = document.createElement('span'); go.className = 'go'; go.textContent = '…'; go.title = 'Betöltés…'; photo.appendChild(go);
      tile.id = 'startBtn'; tile.disabled = true; tile.setAttribute('aria-label', `${ep.n}. rész: ${ep.month} – ${ep.sub || ''}`);
      start = tile;
    } else if (open) {   // main.js wires it up once the models are loaded
      if (ep.sub) { const sub = document.createElement('span'); sub.className = 'sub'; sub.textContent = ep.sub; cap.appendChild(sub); }
      { const st = document.createElement('span'); st.className = 'stars'; st.dataset.ep = ep.n; photo.appendChild(st); }   // its own ⭐ x/y (refreshTotals)
      if (import.meta.env.DEV && starsFrom(ep) < ep.need) { const dv = document.createElement('span'); dv.className = 'dev'; dv.textContent = 'DEV: nyitva'; photo.appendChild(dv); }
      const go = document.createElement('span'); go.className = 'go'; go.textContent = '…'; go.title = 'Betöltés…'; photo.appendChild(go);
      tile.id = `ep${ep.n}Btn`; tile.disabled = true; tile.setAttribute('aria-label', `${ep.n}. rész: ${ep.month} – ${ep.sub || ''}`);
    } else if (ep.need) {
      const have = starsFrom(ep), from = EPISODES[ep.from - 1];
      const lock = document.createElement('span'); lock.className = 'lock'; lock.textContent = '🔒'; const lt = document.createElement('span'); lt.className = 't'; lt.textContent = ` ${ep.need} ⭐ kell (most: ${have})`; lock.appendChild(lt); photo.appendChild(lock);
      tile.setAttribute('aria-disabled', 'true'); tile.setAttribute('aria-label', `${ep.n}. rész: ${ep.month} – ${ep.need} csillag kell ${az(from.n)} ${from.n}. részből (${from.month}), most ${have} van`); tile.title = `${az(from.n, true)} ${from.n}. részben (${from.month}) ${ep.need} ⭐ kell hozzá (most: ${have})`;
    } else {
      const lock = document.createElement('span'); lock.className = 'lock'; lock.textContent = '🔒'; const lt = document.createElement('span'); lt.className = 't'; lt.textContent = ' Hamarosan'; lock.appendChild(lt); photo.appendChild(lock);
      tile.setAttribute('aria-disabled', 'true'); tile.setAttribute('aria-label', `${ep.n}. rész: ${ep.month} – hamarosan`); tile.title = 'Hamarosan';
    }
    tile.append(photo, cap); box.appendChild(tile);
  }
  return start;
}
// the current version (package.json, via vite.config.js define), bottom right of the start screen
export function showVersion() { const el = $('version'); if (el) el.textContent = `v${__APP_VERSION__}`; }
// the playable tile's label: "Betöltés…" → "Indítás ▶" (or "Hiba")
// the play button: an icon for the state (the words go to its tooltip and to screen readers)
export function setStartLabel(txt, tile = $('startBtn')) {
  const go = tile && tile.querySelector('.go'); if (!go) return;
  const k = /^Folytat/.test(txt) ? 'cont' : /^Betölt/.test(txt) ? 'load' : /^Hiba/.test(txt) ? 'err' : 'start';
  go.textContent = { start: '▶', cont: '↻', load: '…', err: '!' }[k];
  go.className = 'go' + (k === 'cont' ? ' cont' : '');
  go.title = txt.replace(/\s*▶$/, ''); go.setAttribute('aria-label', go.title);
  if (tile) tile.title = go.title;
}
