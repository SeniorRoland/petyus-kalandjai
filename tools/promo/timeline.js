// Petyus kalandjai – a promóvideó vágási listája (telefonra, 16:9, kb. 46 mp). Minden elem egy klip:
//   still  – egy kép a játékból (out/stills/<név>.png), lassú ráközelítéssel; `name`: becsúszó névkártya
//   split  – két kép egymás mellett, ferde sárga elválasztóval
//   card   – fekete kártya szöveggel; `chapter`: fejezetkártya; `logo`: a cím
// `punch`: közeli – gyorsabb ráközelítés · `flash`: fehér (vagy 'red') villanással kezdődik · `music`: zenei jelzés a klip elején (score.js)
//   { base: 'tension' } – hidegindítás · { base: 'trailer' } – a fő zene (az elsőnél indul, az utolsónál a zárás)
//   { stinger: 'boom' | 'braam' | 'thud' | 'scare' | 'riser' } – ütések, emelkedés · { stop: true } – csend
//   { fart: true } – apa pukija (a játék hangja, music.html)
export const FPS = 30, W = 1920, H = 1080;

const still = (img, dur, o = {}) => ({ kind: 'still', img, dur, ...o });
const split = (a, b, dur, o = {}) => ({ kind: 'split', imgs: [a, b], dur, ...o });
const card = (t, s, dur, o = {}) => ({ kind: 'card', t, s, dur, ...o });
const chapter = (n, t, s) => ({ kind: 'card', chapter: n, t, s, dur: 1.3, flash: 'white', music: { stinger: 'braam' } });

// a close-up right after its wide picture: a hard punch-in (faster push)
const close = (img, dur, o = {}) => still(img, dur, { punch: true, ...o });
const THUD = { stinger: 'thud' };

export const CUT = [
  // ---------------------------------------------------------------- cold open
  card('', '', 0.4, { music: { base: 'tension' } }),
  card('MINDEN CSALÁDBAN VAN EGY…', '', 1.6),
  card('…CSIBÉSZ.', '', 1.1, { flash: 'red', music: { stinger: 'boom' } }),
  card('PETYUS KALANDJAI', '12 hónap · 12 kaland', 1.9, { logo: true, flash: 'white', music: { stinger: 'braam' } }),
  // ---------------------------------------------------------------- August
  { ...chapter('1. fejezet', 'AUGUSZTUS', 'egy nap a parkban'), music: { base: 'trailer', stinger: 'braam' } },
  still('aug-szlalom2', 0.8),
  still('aug-farolas', 0.6),
  still('aug-apa-kiabal', 0.5),
  close('aug-apa-kiabal-k', 1.6, { name: ['PETYA', 'az apa. Sosem elégedett.'], flash: 'white', music: THUD }),
  still('aug-macska', 0.6),
  close('aug-uldozes-k', 0.5, { flash: 'red', music: THUD }),
  split('aug-uldozes', 'aug-apa-macska', 0.9),
  close('aug-apa-macska-k', 0.5),
  close('aug-apa-karomkodik-k', 0.8, { flash: 'white', music: THUD }),
  still('aug-lufi', 0.6),
  still('aug-verseny', 0.5),
  close('aug-verseny-k', 0.5),
  still('aug-kutyaszan', 0.5),
  // ---------------------------------------------------------------- September
  chapter('2. fejezet', 'SZEPTEMBER', 'az otthon sem biztonságos'),
  still('sep1-ebreszto', 0.7),
  still('sep1-angi-szek', 0.5),
  close('sep1-angi-szek-k', 1.6, { name: ['ANGI', 'az anya. Mindent lát.'], flash: 'white', music: THUD }),
  still('sep2-iskola', 0.6),
  still('sep2-beka', 0.8),
  split('sep3-buuu', 'sep3-chili', 1.0, { flash: 'red', music: { stinger: 'scare' } }),
  still('sep3-chili2', 0.6),
  // ---------------------------------------------------------------- October
  chapter('3. fejezet', 'OKTÓBER', 'a természet visszaüt'),
  still('oct-szurdok', 0.7),
  still('oct-patak', 0.5),
  close('oct-patak-k', 0.6, { music: THUD }),
  split('oct-avar-szemek', 'oct-avarszorny', 0.8, { flash: 'red', music: { stinger: 'scare' } }),
  close('oct-avarszorny-k', 0.7),
  still('oct-telitalalat', 0.5),
  close('oct-telitalalat-k', 1.6, { name: ['A VARJÚ', 'nem felejt.'], flash: 'white', music: THUD }),
  still('oct-ferrata', 0.8),
  still('oct-visszhang', 0.7),
  // ---------------------------------------------------------------- November
  chapter('4. fejezet', 'NOVEMBER', 'most már keréken'),
  still('nov-kombi', 0.6),
  still('nov-biciklik', 0.6),
  still('nov-gat', 0.7),
  still('nov-hajo', 0.5),
  still('nov-golyak', 0.6),
  still('nov-traktor', 1.6, { name: ['A TRAKTOROS', 'nem áll meg. Csak ha muszáj.'], flash: 'white', music: THUD }),
  still('nov-kukorica', 0.6),
  // ---------------------------------------------------------------- the finale: faster and faster (close-ups), over a riser
  ...['aug-apa-kiabal-k', 'oct-patak-k', 'oct-avarszorny-k', 'sep1-angi-szek-k', 'aug-uldozes-k', 'oct-telitalalat-k', 'aug-apa-karomkodik-k', 'nov-traktor']
    .map((img, i) => still(img, i < 4 ? 0.25 : 0.17, { punch: true, flash: i % 2 ? 'red' : null, music: i === 0 ? { stinger: 'riser' } : null })),
  card('', '', 0.5, { music: { stop: true } }),
  card('„NEM ÉN VOLTAM!”', 'apa', 1.5, { music: { fart: true } }),
  card('PETYUS KALANDJAI', '12 hónap · 1 csibész · 0 nyugalom', 2.6, { logo: true, flash: 'white', music: { base: 'trailer', stinger: 'boom' } }),
  card('JÁTSZD MOST!', 'seniorroland.github.io/petyus-kalandjai', 2.6),
];

// where each clip starts (s)
export function starts() { let t = 0; return CUT.map((c) => { const s = t; t += c.dur; return s; }); }
export const TOTAL = CUT.reduce((s, c) => s + c.dur, 0);
