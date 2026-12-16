// Petyus kalandjai – mischief: a csibészségek pontozása (max. 3 csillag) és a csibészség-napló.
// Every mini game ends with award(id, result): stars from the result, the best result is kept (localStorage),
// a comic popup shows the stars. The journal (N / 📒) lists the done ones with stars and the remaining ones as "???" + hint.
import { sCheer, tone } from './audio.js';
import { G } from './state.js';
import { $, clamp, touchText } from './util.js';
import * as sfx from './sfx.js';
import { stinger } from './music.js';

export const MISCHIEFS = [
  { id: 'apa-dekaz', title: 'Fordított edzés', hint: 'Apa mindig okosabb… vagy mégsem? (vidd oda neki a labdát)', fmt: (v) => `apa ${v} érintést bírt`, stars: (v) => 1 + (v >= 8) + (v >= 15) },
  { id: 'szundi', title: 'A szundikáló apa', hint: 'Ha apa sokáig ül a padon… (hagyd egy kicsit pihenni)', fmt: (v) => `${v} tárgy apa fején`, stars: (v) => 1 + (v >= 6) + (v >= 10) },
  { id: 'galamb', title: 'Galambraj-vezénylés', hint: 'Angi táskájában van valami morzsás.', fmt: (v, x) => `${v} galamb apán` + (x && x.t ? ` (${Math.round(x.t)} mp)` : ''), stars: (v, x) => 1 + (v >= 8) + (v >= 15 && x.t <= 60) },
  { id: 'vizipisztoly', title: 'Vízipisztoly az ivókútból', hint: 'Az ivókútból nem csak inni lehet. (Szóköz az ivókútnál)', fmt: (v, x) => `${v} találat` + (x && x.dad ? ', apa is ázott' : ''), stars: (v, x) => 1 + (v >= 8) + (v >= 12 && !!x.dad) },
  { id: 'kutyaszan', title: 'Kutyaszán', hint: 'A szomszéd néni kutyája unatkozik. (rollerrel menj oda)', lower: true, fmt: (v) => v === 0 ? 'ütközés nélkül a szökőkútig' : `${v} ütközéssel a szökőkútig`, stars: (v) => 1 + (v <= 3) + (v === 0) },
  { id: 'fotobomba', title: 'Fotóbomba', hint: 'Anya fotózni készül a szökőkútnál. (ha apa és anya nyugton ül a padon)', fmt: (v, x) => `${v}/5 kép elrontva` + (x && x.pigeon ? ', galambbal' : ''), stars: (v, x) => 1 + (v >= 3) + (v >= 5 && !!x.pigeon) },
  { id: 'penzhalasz', title: 'Pénzhalászat a szökőkútból', hint: 'Valami csillog a szökőkút alján. (Szóköz a szökőkút peremén)', fmt: (v, x) => `${v} érme` + (x && x.seen === 0 ? ', lebukás nélkül' : x && x.seen ? `, ${x.seen}× lebukott` : ''), stars: (v, x) => 1 + (v >= 6) + (v >= 10 && !x.seen) },
  { id: 'rollerverseny', title: 'Rollerverseny a nyugdíjassal', hint: 'A padon ülő bácsi gyorsnak tartja magát. (rollerrel gurulj oda hozzá)', fmt: (v) => v >= 3 ? 'legyőzte a bácsit' : v === 2 ? 'félúton vezetett' : 'célba ért', stars: (v) => v },
  { id: 'bujocska', title: 'Bújócska apával', hint: 'Apa szeret keresgélni. (szólj neki a padnál)', fmt: (v, x) => x && x.gaveUp ? `${v} mp – apa feladta` : `${v} mp rejtőzés`, stars: (v, x) => 1 + (v >= 40 || !!x.gaveUp) + (!!x.gaveUp) },
  { id: 'lufi', title: 'Lufis bácsi', hint: 'Valaki lufit árul a park szélén. (a pálya melletti sétánynál)', fmt: (v) => v >= 3 ? 'megvan a labda, minden lufi épen' : v === 2 ? 'megvan a fára akadt labda' : 'repült a lufikkal', stars: (v) => v },
];
// part 2 (Szeptember): its own list and its own save – the morning at home (the school and the afternoon come later)
export const MISCHIEFS2 = [
  { id: 'r2-tejszin', title: 'A tejszínes kávé', hint: 'Apa kávét kér, de a gyomra nem bír mindent. (a hűtőben van tej, tejszín és tejszínhab)', fmt: (v, x) => (v >= 3 ? 'apa a WC-n – első próbára, tanúk nélkül' : v === 2 ? 'apa a WC-n – első próbára' : 'apa a WC-n') + (x && x.paper ? ', papírért kiabált' : ''), stars: (v) => v },
  { id: 'r2-karcsi', title: 'Karcsi nagy szökése', hint: 'Karcsi is szeretne körülnézni a lakásban. (a hűtőben van répa – azt nagyon szereti)', fmt: (v, x) => `${v} mp szabadon` + (x && x.scream ? ', anya a széken' : ''), stars: (v, x) => 1 + (x && x.scream ? 1 : 0) + (x && x.scream && v >= 60 ? 1 : 0) },
  { id: 'r2-kulcs', title: 'Hol a kulcs, Angi?', hint: 'Anya kulcsa mindig a cipősszekrényen van. (és ha nem ott lenne?)', fmt: (v, x) => `${v} mp keresés` + (x && x.odd ? ', fura helyen' : '') + (x && x.hint ? ', lebukott' : ''), stars: (v, x) => 1 + (v >= 120 ? 1 : 0) + (x && x.odd && !x.hint ? 1 : 0) },
  { id: 'r2-ora', title: 'Előre a mutatót!', hint: 'A tanító néni mindig a falióráról olvassa le, mikor van vége az órának. (a hátsó falon; amikor a táblára ír, háttal áll – a pótszék a hátsó fal mellett)', fmt: (v, x) => `${v} perccel korábban szünet` + (x && x.caught ? ', de rajtakapott' : ''), stars: (v, x) => 1 + (v >= 10 ? 1 : 0) + (v >= 10 && !(x && x.caught) ? 1 : 0) },
  { id: 'r2-szivacs', title: 'Vizes szivacs a széken', hint: 'A táblatörlő szivacs a tábla alatt van. A WC-ben van csap… (a tanító néni óra elején leül a székére; szünetben a folyosón van)', fmt: (v, x) => (x && x.seen ? 'beleült, de látott a folyosón' : 'beleült a csuromvizes szivacsba, senki nem árulta el'), stars: (v) => v },
  { id: 'r2-beka', title: 'Béka a fiókban', hint: 'Az udvari bokrok alatt béka lakik. A tanár bácsi fiókjában meg a napló… (szünetben a tanárok kint vannak a folyosón)', fmt: (v, x) => 'a tanár bácsi az asztalon' + (x && x.sixB ? ', a béka a 6. b-be is bekukkantott' : '') + (x && x.caught ? ' (rajtakapott)' : ''), stars: (v) => v },
  { id: 'r2-szemuveg', title: 'Hol a szemüvegem?', hint: 'A tanító néni szemüvege szünetben a tanári asztalon pihen.', fmt: (v, x) => (v >= 3 ? 'a tanár bácsit gyanúsította' : v === 2 ? 'vakon tanított' : 'keresni kezdte') + (x && x.returned ? ', Petyus visszaadta' : ''), stars: (v) => v },
  { id: 'r2-fogkrem', title: 'A fogkrémcsere', hint: 'A fürdőben minden tubus egyforma… majdnem. (anya szekrényében krémek, a hűtőben chilikrém; anya 20:45-kor, apa 21:30-kor mos fogat)', fmt: (v, x) => (x && x.mom && x.dad ? 'anya öklendezett, apa lángolt' : x && x.mom ? 'anya öklendezett' : 'apa lángolt') + (x && x.caught ? ', rajtakaptak' : ''), stars: (v, x) => (v >= 2 ? (x && x.caught ? 2 : 3) : 1) },
  { id: 'r2-meccs', title: 'Meccs vagy sorozat?', hint: 'Este apa meccset néz, anya a sorozatát várja. (20:00-tól; a távirányító a tévé mellett – F-fel kapcsolsz; egyszer tizenegyes is lesz)', fmt: (v, x) => (x && x.penalty ? 'átkapcsolás a tizenegyesnél' : 'átkapcsolás a meccs alatt') + (x && x.angi ? ', apa anyát hibáztatta' : ', apa rájött'), stars: (v) => v },
  { id: 'r2-kiserteet', title: 'A lepedős kísértet', hint: 'Este, sötétben minden lepedő gyanús. (21:00-kor apa kiviszi a szemetet; Petyus ágyánál Szóköz – lepedő)', fmt: (v, x) => (x && x.dark ? 'apa megadta magát a sötétben' : 'apa megijedt') + (x && x.alibi ? ', Petyus már „aludt”' : ''), stars: (v) => v },
];
// part 3 (Október – túra): its own list and save (docs/terv-3-resz-oktober.md); the ones not built yet are listed already (??? + tip)
export const MISCHIEFS3 = [
  { id: 'r3-budi', title: 'Béka a budiban', hint: 'A patakparton brekeg valaki… a budiban is jól mutatna. (E: béka elkapása, a budiban F: elengedés; kívül az ajtón Szóköz: retesz)', fmt: (v, x) => (v >= 2 ? 'összedőlt a budi' : 'sikítozás a budiban') + (x && x.seen ? ', apa látta' : v >= 2 ? ', apa nem látta' : ''), stars: (v, x) => (v >= 2 ? (x && x.seen ? 2 : 3) : 1) },
  { id: 'r3-mokus', title: 'Mókus a hátizsákban', hint: 'A mókusok imádják a pogácsát. Vajon apa hátizsákját is? (pogácsa a büfében; apa háta mögött F; ha pörög, Szóközzel bekiabálhatsz)', fmt: (v) => (v >= 3 ? 'a mókus elvitte apa szendvicsét' : v === 2 ? 'apa kirázta a mókust' : 'mókus a hátizsákban'), stars: (v) => v },
  { id: 'r3-sar', title: 'Apa a sárban', hint: 'Apa mindig pont ott lép, ahol te. (ha nagyon előreszaladsz, apa siet – és ha beragad, kiálts neki Szóközzel)', fmt: (v) => (v >= 3 ? 'apa beleült a sárba' : v === 2 ? 'beragadt a bakancsa' : 'apa sárba lépett'), stars: (v) => v },
  { id: 'r3-gat', title: 'Patakgát', hint: 'Pár nagyobb kő a mederben… és a víz szintje megemelkedik. (E: kő a partról, a lépőkövek alatt F: a gátba – öt kell)', fmt: (v) => (v >= 3 ? 'apa is beázott' : v === 2 ? 'egy túrázó beázott' : 'kész a gát'), stars: (v) => v },
  { id: 'r3-avar', title: 'Avarszörny', hint: 'Egy avarkupacban kényelmesen el lehet bújni. (E: elbújás az ösvény melletti kupacban, Szóköz: kiugrás, ha jön valaki)', fmt: (v) => (v >= 3 ? 'apa megadta magát' : v === 2 ? 'három túrázó ijedt meg' : 'megijedt egy túrázó'), stars: (v) => v },
  { id: 'r3-pogacsa', title: 'Pogácsatolvaj', hint: 'A büfés néni néha háttal áll – a teafőzőnél. (a pultnál Szóköz – de ha hátrapillant, vigyázz!)', fmt: (v) => `${v} pogácsa lebukás nélkül`, stars: (v) => (v >= 5 ? 3 : v >= 3 ? 2 : 1) },
  { id: 'r3-visszhang', title: 'Visszhang', hint: 'A kilátóból messzire hallatszik minden. (a kilátó tetején Szóköz – és ha egymás után háromszor?)', fmt: (v) => (v >= 3 ? 'lentről mindenki visszakiabált' : v === 2 ? 'felrebbent a madárraj' : 'felelt a visszhang'), stars: (v) => v },
  { id: 'r3-telefon', title: 'Amíg apa telefonál', hint: 'Ha anya hívja apát, az hosszú beszélgetés… (a tisztáson egyszer csak megcsörren a telefonja; a kilátó tetején Szóköz – integetés)', fmt: (v) => (v >= 3 ? 'visszaértél, mielőtt letette' : v === 2 ? 'integettél a kilátóból' : 'felértél a via ferratán'), stars: (v) => v },
  { id: 'r3-tabla', title: 'Fordított túratábla', hint: 'A túratábla nyila elfordítható… (a parkolónál, E; a túrázók a túrakezdésnél nézik meg)', fmt: (v) => (v >= 3 ? 'három csoport tanakodott a táblánál' : v === 2 ? 'egy csoport a patakba gyalogolt' : 'egy csoport rossz felé indult'), stars: (v) => v },
  { id: 'r3-ferrata', title: 'Apa a via ferratán', hint: 'Fentről könnyű csúfolódni: „Csak nem félsz, apa?” (a via ferrata tetején Szóköz; ha apa megdermed, Szóköz – bátorítás, aztán a gombokat ütemre)', fmt: (v) => (v >= 3 ? 'apa felért, és megtapsolták' : v === 2 ? 'felbátorítottad apát a tetejéig' : 'apa elindult felfelé'), stars: (v) => v },
];
// part 4 (November – biciklitúra): docs/terv-4-resz-november.md; the 2nd is still to be thought up (the bell went into the 10th)
export const MISCHIEFS4 = [
  { id: 'r4-tocsa', title: 'Tócsafröccs', hint: 'Egy jó nagy tócsa… és valaki pont mellette teker. (biciklivel, gyorsan át az erdei ösvény tócsáin)', fmt: (v, x) => (v >= 3 ? 'apa, anya és egy túrázó – egyetlen fröccsel' : v === 2 ? 'apa és anya is sáros' : 'apa sáros'), stars: (v) => v },
  { id: 'r4-kukorica', title: 'Búú a kukoricásban', hint: 'Valaki néha nagyon elmélyülten guggol a kukoricásban… (gyalog, lassan, hátulról)', fmt: (v) => (v >= 3 ? 'öt BÚÚ – a bácsi a Dunában mosakodott' : v === 2 ? 'három BÚÚ egymás után' : 'egy BÚÚ – a bácsi pörgött'), stars: (v) => v },
  { id: 'r4-gesztenye', title: 'Gesztenye a zsebben', hint: 'A sült gesztenye forró… nagyon forró. (a büfé pultjánál; ha apa leül…)', fmt: (v) => (v >= 3 ? 'anya lefilmezte apa táncát' : v === 2 ? 'apa ugrál – égeti a zsebét' : 'gesztenye apa zsebében'), stars: (v) => v },
  { id: 'r4-kacsa', title: 'Kacsakaraván', hint: 'A kacsák mindenkit követnek, akinél kenyér van. (a halsütőnél kérj zsemlét)', fmt: (v) => (v >= 3 ? '5 kacsa libasorban a biciklid után a gáton' : v === 2 ? 'a kacsák körbevették apát' : 'a kacsák követnek'), stars: (v) => v },
  { id: 'r4-gumi', title: 'Lapos gumi', hint: 'A szelepet könnyű kitekerni, ha senki sem figyel. (a büfénél, amíg teát kérnek)', fmt: (v) => (v >= 3 ? 'apáé és anyáé is lapos – egymást gyanúsítják' : v === 2 ? 'apa pumpál, és nem tudja, ki volt' : 'apa kereke lapos – de látott'), stars: (v) => v },
  { id: 'r4-verseny', title: 'Verseny a gáton', hint: 'Aki elől teker, az fogja a szelet. (biciklivel a gáton, egy biciklis nyomában)', fmt: (v) => (v >= 3 ? 'apa is versenyre kelt – a szántásban kötött ki' : v === 2 ? 'szélárnyékból megelőzted az országúti bringást' : 'lehagytál egy biciklist'), stars: (v) => v },
  { id: 'r4-komp', title: 'Komp a túlpartra', hint: 'A kompot egy kötélen kézzel kell húzni. (a kompkikötő végén, bicikli nélkül)', fmt: (v) => (v >= 3 ? 'apa a Duna közepén ragadt' : v === 2 ? 'apa a parton maradt, és kiabált' : 'a komppal a Duna közepéig'), stars: (v) => v },
  { id: 'r4-hajo', title: 'Dudálj, hajó!', hint: 'A hajósok visszaintegetnek… néha dudálnak is. (a kilátó tetejéről)', fmt: (v) => (v >= 3 ? 'a hullám apát is eláztatta' : v === 2 ? 'a hullám eláztatta a horgászt' : 'a hajó visszadudált'), stars: (v) => v },
  { id: 'r4-pumpa', title: 'Pumpapálya-bajnok', hint: 'Pumpálni kell, nem tekerni! (lejtőn Shift, halom tetején Szóköz)', fmt: (v) => (v >= 3 ? 'apa is kipróbálta – a bokorban kötött ki' : v === 2 ? 'egy kör három ugrással' : 'egy kör esés nélkül'), stars: (v) => v },
  { id: 'r4-csengo', title: 'Csengőkoncert', hint: 'A horgászok nagyon szeretik a csendet… (biciklivel, lassan, hátulról)', fmt: (v) => (v >= 3 ? 'mindhárom horgász egyszerre csuromvizes' : v === 2 ? 'két horgász egyszerre a vízben' : 'egy horgász a Dunában'), stars: (v) => Math.min(3, v) },
];
// part 5 (December – szánkódomb, adventi vásár): docs/terv-5-resz-december.md – the hill's five, then the market's five
export const MISCHIEFS5 = [
  { id: 'r5-hogolyo', title: 'Hógolyó-orvlövész', hint: 'Egy fa mögül senki sem látja, ki dobta… (Szóköz – hógolyó)', fmt: (v) => (v >= 3 ? 'leverted apa sapkáját' : v === 2 ? 'három találat lebukás nélkül' : 'eltaláltad apát'), stars: (v) => v },
  { id: 'r5-kisszanko', title: 'Apa a kisszánkón', hint: 'Apa szerint a kisszánkó gyerekeknek való. Vajon?', fmt: (v) => (v >= 3 ? 'apa a hóemberbe csapódott' : v === 2 ? 'apa ugratott a buckán' : 'apa lecsúszott'), stars: (v) => v },
  { id: 'r5-fenyo', title: 'Havas fenyő', hint: 'A fenyőágakon rengeteg hó van… (E egy fenyő mellett)', fmt: (v) => (v >= 3 ? 'apa, anya és egy idegen egyszerre' : v === 2 ? 'apa és anya is havas' : 'apa nyakába hullott a hó'), stars: (v) => v },
  { id: 'r5-hoember', title: 'Hóember apa ruhájában', hint: 'Apa leteszi a sálját, ha melege lesz…', fmt: (v) => (v >= 3 ? 'apa ráköszönt a hóemberre' : v === 2 ? 'apa sálja és sapkája a hóemberen' : 'kész a hóember'), stars: (v) => v },
  { id: 'r5-lili', title: 'Szánkóverseny Lilivel', hint: 'Lili szerint ő a leggyorsabb szánkós a 6. b-ben.', fmt: (v) => (v >= 3 ? 'apa a tavon pörgött ki' : v === 2 ? 'megnyerted' : 'lecsúsztatok együtt'), stars: (v) => v },
  { id: 'r5-agancs', title: 'Rénszarvas apa', hint: 'A vásárban rénszarvas-agancsot is árulnak…', fmt: (v) => (v >= 3 ? 'gyerekek sorban fotózkodtak vele' : v === 2 ? 'agancs és piros orr' : 'agancs apa fején'), stars: (v) => v },
  { id: 'r5-korcsolya', title: 'Korcsolyázó apa', hint: 'Apa szerint ő fiatalon jól korcsolyázott.', fmt: (v) => (v >= 3 ? 'a Mikulást is magával rántotta' : v === 2 ? 'a palánkig csúszott' : 'apa elesett'), stars: (v) => v },
  { id: 'r5-fagyongy', title: 'Fagyöngy', hint: 'Aki a fagyöngy alatt áll, annak puszi jár…', fmt: (v) => (v >= 3 ? 'apa a lángosos nénivel – anya féltékeny' : v === 2 ? 'a tömeg tapsolt' : 'puszi a fagyöngy alatt'), stars: (v) => v },
  { id: 'r5-szamar', title: 'Szamár a betlehemben', hint: 'A betlehem szamara nagyon szereti a répát.', fmt: (v) => (v >= 3 ? 'a szamár végigvonult a vásáron' : v === 2 ? 'megette apa sálját' : 'a szamár kijött'), stars: (v) => v },
  { id: 'r5-maci', title: 'Maci Lilinek', hint: 'A célbadobónál nagy plüssmacit lehet nyerni…', fmt: (v) => (v >= 3 ? 'apa is próbálkozott, és mindent elveszített' : v === 2 ? 'odaadtad Lilinek' : 'nyertél egy macit'), stars: (v) => v },
];
const BOOKS = {
  1: { list: MISCHIEFS, key: 'petyus.r1.csibeszsegek', sub: '1. rész: Augusztus – Egy nap a parkban', tab: '1. Augusztus' },
  2: { list: MISCHIEFS2, key: 'petyus.r2.csibeszsegek', sub: '2. rész: Szeptember – Otthon és iskola', tab: '2. Szeptember' },
  3: { list: MISCHIEFS3, key: 'petyus.r3.csibeszsegek', sub: '3. rész: Október – Túra a szurdokban', tab: '3. Október' },
  4: { list: MISCHIEFS4, key: 'petyus.r4.csibeszsegek', sub: '4. rész: November – Biciklitúra a Duna-parton', tab: '4. November' },
  5: { list: MISCHIEFS5, key: 'petyus.r5.csibeszsegek', sub: '5. rész: December – Szánkódomb és adventi vásár', tab: '5. December' },
};
for (const b of Object.values(BOOKS)) {
  try { b.saved = JSON.parse(localStorage.getItem(b.key) || '{}') || {}; } catch (e) { b.saved = {}; }   // storage blocked → this session only
}
const bookOf = (id) => Object.values(BOOKS).find((b) => b.list.some((m) => m.id === id));
const saveBook = (b) => { try { localStorage.setItem(b.key, JSON.stringify(b.saved)); } catch (e) { /* not stored */ } };
const starsOf = (b) => b.list.reduce((s, m) => s + ((b.saved[m.id] && b.saved[m.id].stars) || 0), 0);
export const MAX_STARS = MISCHIEFS.length * 3;
// part 1's stars (the September episode opens with 15 of them)
export const totalStars = () => starsOf(BOOKS[1]);
// one episode's stars (the HUD of parts 2, 3)
export const episodeStars = (n) => (BOOKS[n] ? starsOf(BOOKS[n]) : 0);
// the best stars of one mischief so far (0: not done yet)
export const starsFor = (id) => { const b = bookOf(id); return (b && b.saved[id] && b.saved[id].stars) || 0; };
export const doneCount = () => MISCHIEFS.filter((m) => BOOKS[1].saved[m.id]).length;

// score a finished mischief: returns the stars of this attempt
export function award(id, value, extra = {}) {
  const b = bookOf(id); if (!b) return 0;
  const m = b.list.find((x) => x.id === id), saved = b.saved;
  const stars = clamp(m.stars ? m.stars(value, extra) : 1, 1, 3), prev = saved[id];
  // best result: the highest – or the lowest for „fewer is better” (m.lower, e.g. collisions)
  const best = prev ? (m.lower ? Math.min(prev.best, value) : Math.max(prev.best, value)) : value;
  const improved = !prev || (m.lower ? best < prev.best : best > prev.best) || stars > prev.stars;
  saved[id] = { stars: Math.max(stars, prev ? prev.stars : 0), best, x: improved ? extra : prev.x, at: prev && !improved ? prev.at : Date.now() };
  saveBook(b); refreshTotals();
  showAward(m, stars, value, !prev, improved && !!prev, extra, saved);
  return stars;
}
let awardTimer = 0;
function showAward(m, stars, value, first, better, extra, saved) {
  const el = $('mAward');
  const keep = saved[m.id] ? '★'.repeat(saved[m.id].stars) : '';
  el.querySelector('.t1').textContent = first ? 'Csibészség teljesítve!' : better ? 'Új legjobb!' : `Nem lett jobb – a legjobbad marad: ${keep}`;
  el.querySelector('.t2').textContent = m.title;
  el.querySelector('.st').innerHTML = [0, 1, 2].map((i) => `<span class="${i < stars ? 'on' : ''}" style="--d:${0.35 + i * 0.35}s">★</span>`).join('');
  el.querySelector('.t3').textContent = m.fmt ? m.fmt(value, extra) : '';
  el.classList.add('show');
  for (let i = 0; i < stars; i++) setTimeout(() => sfx.star(i), 350 + i * 350); stinger(first || better ? 'win' : 'fail');
  if (stars === 3) setTimeout(sCheer, 1300);
  clearTimeout(awardTimer); awardTimer = setTimeout(() => el.classList.remove('show'), 4600);
}
// ⭐ x/30 on the HUD and on the playable start tile
export function refreshTotals() {
  const t = totalStars();
  if ($('mStars')) $('mStars').textContent = t;
  // the start screen: every playable episode's tile shows its own stars (⭐ got / can be got)
  for (const el of document.querySelectorAll('.ep .stars[data-ep]')) { const bk = BOOKS[el.dataset.ep]; if (bk) el.textContent = `⭐ ${starsOf(bk)}/${bk.list.length * 3}`; }
}

// the guide (guide.js): a mischief's stars by its title (null: not a mischief)
export function bestStarsByTitle(title) {
  for (const b of Object.values(BOOKS)) { const m = b.list.find((x) => x.title === title); if (m) return (b.saved[m.id] && b.saved[m.id].stars) || 0; }
  return null;
}
// ---------- the journal
// One page per level (pálya): in a game only the level being played; on the start screen all of them – the levels on the left
// (grouped by episode, each with its stars and a progress bar), the chosen one's mischiefs on the right.
// key: as G.guidePage (guide.js – the level's description); n: how many of the episode's list, in order
const PAGES = [
  { ep: 1, key: '1-park', icon: '⚽', name: 'A park', n: 10 },
  { ep: 2, key: '2-otthon-reggel', icon: '☕', name: 'Reggel otthon', n: 3 },
  { ep: 2, key: '2-iskola', icon: '🏫', name: 'Az iskola', n: 4 },
  { ep: 2, key: '2-otthon-este', icon: '🌙', name: 'Este otthon', n: 3 },
  { ep: 3, key: '3-tura', icon: '🍂', name: 'A túra', n: 10 },
  { ep: 4, key: '4-bicikli', icon: '🚲', name: 'A biciklitúra', n: 10 },
  { ep: 5, key: '5-domb', icon: '🛷', name: 'A szánkódomb', n: 5 },
  { ep: 5, key: '5-vasar', icon: '🎄', name: 'Az adventi vásár', n: 5 },
];
{ const at = {}; for (const pg of PAGES) { at[pg.ep] = at[pg.ep] || 0; pg.from = at[pg.ep]; at[pg.ep] += pg.n; } }
const pageItems = (pg) => BOOKS[pg.ep].list.slice(pg.from, pg.from + pg.n);
const pageStars = (pg) => pageItems(pg).reduce((s, m) => s + ((BOOKS[pg.ep].saved[m.id] && BOOKS[pg.ep].saved[m.id].stars) || 0), 0);
const MONTH = { 1: 'Augusztus', 2: 'Szeptember', 3: 'Október', 4: 'November', 5: 'December' };
let jrPage = PAGES[0];
const inGame = () => G.mode === 'play' || G.mode === 'intro';
const herePage = () => PAGES.find((pg) => pg.key === (G.guidePage || '1-park') && pg.ep === (G.episode || 1)) || PAGES.find((pg) => pg.ep === (G.episode || 1)) || PAGES[0];
export function journalOpen() { return $('journal').classList.contains('open'); }
export function toggleJournal(open = !journalOpen()) {
  const el = $('journal');
  if (open && !journalOpen() && inGame()) jrPage = herePage();   // in a game: this level's page (and only that)
  if (open) renderJournal();
  el.classList.toggle('open', open);
  G.paused = open && G.mode === 'play';    // the game waits while you read
}
function renderJournal() {
  const all = !inGame(), pg = all ? jrPage : herePage(), b = BOOKS[pg.ep], L = pageItems(pg);
  $('journal').querySelector('.book').classList.toggle('all', all);
  const nav = $('jrNav'); nav.textContent = '';
  if (all) {
    let ep = 0;
    for (const p of PAGES) {
      if (p.ep !== ep) {
        ep = p.ep; const bk = BOOKS[ep], h = document.createElement('div'); h.className = 'jrEp';
        h.innerHTML = `<span>${ep}. rész · ${MONTH[ep]}</span><small>⭐ ${starsOf(bk)}/${bk.list.length * 3}</small>`; nav.appendChild(h);
      }
      const got = pageStars(p), max = p.n * 3, t = document.createElement('button'); t.type = 'button'; t.className = 'jrPg' + (p === pg ? ' on' : '');
      t.innerHTML = `<span class="ic">${p.icon}</span><span class="pn"></span><span class="ps">⭐ ${got}/${max}</span><span class="bar"><i style="width:${Math.round(got / max * 100)}%"></i></span>`;
      t.querySelector('.pn').textContent = p.name; t.title = `${p.ep}. rész: ${MONTH[p.ep]} – ${p.name}`;
      t.onclick = () => { jrPage = p; renderJournal(); };
      nav.appendChild(t);
    }
  }
  $('jrSub').textContent = `${pg.ep}. rész: ${MONTH[pg.ep]} – ${pg.name}`;
  $('jrSum').textContent = `⭐ ${pageStars(pg)} / ${L.length * 3} · ${L.filter((m) => b.saved[m.id]).length} / ${L.length} csibészség` + (!all && PAGES.filter((p) => p.ep === pg.ep).length > 1 ? ` · az egész rész: ⭐ ${starsOf(b)}/${b.list.length * 3}` : '');
  const list = $('jrList'); list.textContent = '';
  for (const [i, m] of L.entries()) {
    const s = b.saved[m.id], row = document.createElement('div'); row.className = 'jr ' + (s ? 'done' : 'todo');
    const num = document.createElement('span'); num.className = 'no'; num.textContent = pg.from + i + 1 + '.';
    const txt = document.createElement('span'); txt.className = 'tx';
    const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = s ? m.title : '???';
    const info = document.createElement('span'); info.className = 'info'; info.textContent = s ? (m.fmt ? 'Legjobb: ' + m.fmt(s.best, s.x) : 'Teljesítve') : 'Tipp: ' + touchText(m.hint);
    txt.append(nm, info);
    const st = document.createElement('span'); st.className = 'stars'; st.textContent = s ? '★'.repeat(s.stars) + '☆'.repeat(3 - s.stars) : '☆☆☆';
    row.append(num, txt, st); list.appendChild(row);
  }
}
export function initMischief() {
  refreshTotals();
  $('journalBtn').onclick = () => toggleJournal();
  $('journalLink').onclick = () => toggleJournal(true);
  $('jrClose').onclick = () => toggleJournal(false);
  $('journal').addEventListener('click', (e) => { if (e.target.id === 'journal') toggleJournal(false); });
}
