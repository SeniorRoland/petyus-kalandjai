// Petyus kalandjai – a zene mintás hangszerei: tiszta adat (a játék – samples.js – és a mintagyártó – tools/promo/minta.js –
// közösen olvassa). Hangszerenként: a MuseScore_General hangkészlet GM-programja (prog) vagy dobhangja (drum: a hang száma a
// 10. csatornán, kit: dobkészlet-program, pl. 40 = seprűs), a felvett hangok (keys, MIDI), meddig tartjuk lenyomva (hold, s),
// egy hang rekeszének hossza a fájlban (slot, s); a játékban: rel – kiengedés a hang vége után (null: kicseng), gain – a
// szintetizált hang hangerejéhez igazítva (a hangszer saját hangtartományában, rövid hangokkal mérve a böngészőben; a lassan
// induló, kitartott hangszereké – vonósok, rézfúvósok, fuvola – lejjebb véve, mert hosszú hangokon hangosabbak).
// A hangtartományok a SONGS / STINGERS szerint (music.js): a felvett hangok 6 félhangonként, így legfeljebb ±3 félhangot hangolunk.
export const SAMPLES = {
  // pitched
  upright: { prog: 32, keys: [36, 42, 48, 54], hold: 1.2, slot: 1.6, rel: 0.12, gain: 0.9 },            // acoustic bass
  bass: { prog: 33, keys: [24, 30, 36, 42, 48, 54, 60], hold: 2.2, slot: 2.6, rel: 0.1, gain: 1.58 },       // electric bass (finger)
  uke: { prog: 24, keys: [60, 66, 72, 78, 84], hold: 1.2, slot: 1.6, rel: 0.25, gain: 1.51 },            // nylon guitar (GM has no ukulele)
  marimba: { prog: 12, keys: [72, 78, 84, 90, 96], hold: 0.8, slot: 1.2, rel: null, gain: 0.79 },
  xylo: { prog: 13, keys: [66, 72, 78, 84, 90], hold: 0.4, slot: 0.9, rel: null, gain: 1.77 },
  glock: { prog: 9, keys: [78, 84, 90, 96], hold: 0.5, slot: 1.6, rel: null, gain: 2.07 },
  epiano: { prog: 4, keys: [60, 66, 72, 78, 84], hold: 1.3, slot: 1.7, rel: 0.25, gain: 1.93 },
  pizz: { prog: 45, keys: [36, 42, 48, 54, 60, 66, 72, 78], hold: 0.4, slot: 0.8, rel: null, gain: 1.02 },
  whistle: { prog: 78, keys: [72, 78, 84, 90], hold: 2.2, slot: 2.6, rel: 0.08, gain: 1.56 },
  flute: { prog: 73, keys: [72, 78, 84, 90], hold: 3.2, slot: 3.6, rel: 0.12, gain: 1.1 },
  strings: { prog: 48, keys: [48, 54, 60, 66, 72], hold: 3.4, slot: 3.8, rel: 0.3, gain: 2.0 },
  trem: { prog: 44, keys: [48, 54, 60, 66, 72], hold: 3.2, slot: 3.6, rel: 0.25, gain: 1.3 },
  brass: { prog: 61, keys: [54, 60, 66, 72, 78, 84], hold: 2.3, slot: 2.7, rel: 0.12, gain: 2.2 },
  stab: { prog: 62, keys: [60, 66, 72, 78, 84], hold: 0.35, slot: 0.7, rel: 0.06, gain: 0.66 },             // synth brass
  lead: { prog: 80, keys: [72, 78, 84, 90], hold: 0.8, slot: 1.1, rel: 0.06, gain: 2.22 },                  // square lead
  timp: { prog: 47, keys: [36, 42, 48], hold: 0.5, slot: 1.6, rel: null, gain: 1.47 },
  // drums (one hit each, no pitch)
  kick: { drum: 36, keys: [36], hold: 0.3, slot: 0.6, rel: null, gain: 1.07 },
  snare: { drum: 38, keys: [38], hold: 0.2, slot: 0.5, rel: null, gain: 0.97 },
  rim: { drum: 37, keys: [37], hold: 0.2, slot: 0.4, rel: null, gain: 0.18 },                            // side stick
  clap: { drum: 39, keys: [39], hold: 0.2, slot: 0.5, rel: null, gain: 0.19 },
  hat: { drum: 42, keys: [42], hold: 0.1, slot: 0.3, rel: null, gain: 0.45 },
  ohat: { drum: 46, keys: [46], hold: 0.4, slot: 0.8, rel: null, gain: 0.63 },
  shaker: { drum: 70, keys: [70], hold: 0.2, slot: 0.4, rel: null, gain: 0.57 },                         // maracas
  brush: { drum: 38, kit: 40, keys: [38], hold: 0.2, slot: 0.5, rel: null, gain: 0.75 },                     // the brush kit's snare
  tom: { drum: 45, keys: [45], hold: 0.3, slot: 0.7, rel: null, gain: 1.34 },
  crash: { drum: 49, keys: [49], hold: 1.5, slot: 2.2, rel: null, gain: 1.1 },
};
