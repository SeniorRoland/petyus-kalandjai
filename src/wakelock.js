// Petyus kalandjai – ébren tartás: alkalmazásként (telepített PWA, önálló ablakban) futva a képernyő nem sötétül el
// és nem zár le, ha egy ideig nincs érintés (Screen Wake Lock API). A zár elengedődik, ha az app a háttérbe kerül –
// visszatéréskor újra kérjük. Ahol nincs ilyen API (régebbi böngésző), csendben nem csinál semmit.
const standalone = () => (typeof matchMedia === 'function' && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches)) || navigator.standalone === true;
let lock = null, pending = false;

async function acquire() {
  if (lock || pending || document.visibilityState !== 'visible' || !standalone()) return;
  pending = true;
  try {
    lock = await navigator.wakeLock.request('screen');
    lock.addEventListener('release', () => { lock = null; });
  } catch (e) { /* not allowed now (e.g. battery saver) – the next touch / return tries again */ }
  pending = false;
}

export function setupWakeLock() {
  if (!('wakeLock' in navigator)) return;
  acquire();
  document.addEventListener('visibilitychange', acquire);
  // some browsers only grant it after a user gesture: try again on the first touches / keys
  for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, acquire, { passive: true });
}
