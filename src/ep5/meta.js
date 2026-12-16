// Petyus kalandjai – 5. rész: ami a kezdőképernyőhöz kell (hol tart a játékos: a dombon vagy a vásárban, a napszak-kártya) –
// a rész kódja nélkül. A két helyszín (a szánkódomb: ep5.js, az adventi vásár: market/market5.js) külön csomag, mindig csak az
// egyik töltődik le; köztük az autóval lehet oda-vissza járni (travel5.js: goPlace → mentés, újraindulás, kártya).

export const PLACE_KEY = 'petyus.r5.hely';   // localStorage: 'domb' | 'vasar' – where the player left off
export const NEXT_KEY = 'petyus.r5.tovabb';   // sessionStorage: the card of the place the car is driving to
export const PLACES = {
  domb: { title: 'A szánkódomb', when: 'Vasárnap délelőtt · 10:00', note: 'Éjjel esett egy kis friss hó.' },
  vasar: { title: 'Az adventi vásár', when: 'Szombat este · 17:30', note: 'A főtéren már égnek a fények.' },
};
const ok = (p) => p === 'domb' || p === 'vasar';
export function savedPlace() { try { const p = localStorage.getItem(PLACE_KEY); return ok(p) ? p : null; } catch (e) { return null; } }
export function savePlace(p) { try { localStorage.setItem(PLACE_KEY, p); } catch (e) { /* storage blocked */ } }
// the last page drove off to another place: its card's note (once)
export function takeEp5Next() {
  let n = null; try { n = JSON.parse(sessionStorage.getItem(NEXT_KEY) || 'null'); sessionStorage.removeItem(NEXT_KEY); } catch (e) { n = null; }
  return n && ok(n.place) ? n : null;
}
export function leaveNote(place) { try { sessionStorage.setItem(NEXT_KEY, JSON.stringify({ place })); } catch (e) { /* storage blocked */ } }
// developer: ?resz=5&hely=vasar starts at the market
export const devPlace = () => { if (!import.meta.env.DEV) return null; const p = new URLSearchParams(location.search).get('hely'); return ok(p) ? p : null; };

// the card between the places (as part 2's showPhaseCard): the place, the day and time, a line; Tovább ▶ – „Betöltés…” until built
export function showPlaceCard(n, onGo) {
  const P = PLACES[n.place], el = document.createElement('div');
  el.style.cssText = 'position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;color:#fff;text-align:center;padding:16px;'
    + (n.place === 'vasar' ? 'background:radial-gradient(circle at 50% 40%,#2a2f5e,#0a0c1c);' : 'background:radial-gradient(circle at 50% 40%,#9fc2e0,#4a6f96);');
  el.innerHTML = `<div style="font-family:'Bangers',sans-serif;font-size:clamp(40px,9vw,88px);letter-spacing:2px;color:#ffd166;text-shadow:3px 3px 0 #000">${P.title}</div>
    <div style="font-family:'Patrick Hand',sans-serif;font-size:clamp(20px,3.6vw,34px)">${P.when}</div>
    <div style="font-family:'Patrick Hand',sans-serif;font-size:clamp(17px,2.8vw,26px);max-width:760px;opacity:.9">${P.note}</div>
    <button class="btn" style="margin-top:12px;font-size:22px;padding:10px 26px">Tovább ▶</button>`;
  document.body.appendChild(el);
  const btn = el.querySelector('button'); btn.focus();
  btn.onclick = () => { btn.disabled = true; btn.textContent = 'Betöltés…'; Promise.resolve(onGo()).then((r) => { if (r === false) { btn.disabled = false; btn.textContent = 'Tovább ▶'; } else el.remove(); }); };
}
