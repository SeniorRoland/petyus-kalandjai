# 3. rész (Október – Túra a szurdokban): terv

Petyus és apa (Petya) túrázik egy szurdokvölgyben, a Rám-szakadék hangulatára: patakparti ösvény, lépőkövek, erdei tisztás a
büfével, via ferrata egy sziklafalon, a fennsíkon kilátó. Angi csak telefonon lesz hallható.

**Állapot:** ✅ a helyszín (bejárható pálya, mozgás, apa követése, hangok, zene, túraruha, állatok, túrázók, parkoló a fekete kombival, filmes nyitány) · ⬜ a történet, a csibészségek, Angi telefonhívásai,
a csillagok és a megnyitási feltétel (most csillag nélkül indítható).

## Röviden

- **Helyszín:** egyetlen szabadtéri pálya (120 × 90 m, `src/ep3/layout.js`): a parkoló (DNy, a családi fekete kombi) → erdei ösvény → háromszor át a
  patakon → tisztás (rönkasztalok, rönkpadok, tűzrakó, faházikós büfé, virágok) → a sziklafal alja → via ferrata → sziklás
  fennsík (9 m) → kilátó (ÉK).
- **Napszak:** egy októberi délután (napos, meleg színek).
- **Csibészségek:** még nincsenek (később).
- **Szereplők:** Petyus (irányítható), Petya (a nyomában jön) – mindketten túraruhában –, a büfés néni, túrázók (párok, család, idősek, fiatalok), piknikező család; állatok: madarak, békák, mókusok; Angi csak telefonon (később).
- **Nézet:** a megszokott izometrikus, Q / R-rel forgatható; a kamera követi Petyus magasságát.

## Pontozás és csibészség-napló

Még nincs: a rész csillagok nélkül indítható, a napló (📒 / N) itt nem nyílik meg. Később: saját mentés
(`petyus.r3.csibeszsegek`), saját napló, és a megnyitás az előző rész csillagaihoz kötve.

| # | Csibészség | Helyszín | ★ | ★★ | ★★★ | Tipp a naplóban | Állapot |
|---|---|---|---|---|---|---|---|
| – | (még nincs kitalálva) | – | – | – | – | – | ⬜ |

---

## A domborzat  ✅ kész

- **Megvalósítás:** `src/ep3/terrain.js` (tiszta számítás, Node-tesztekkel: `tests/ep3/`) – 0,5 m-es oszlopok, 0,25 m-es
  lépcsőkben: hullámzó erdőtalaj, a patak völgye (a mederben −1,2 m, 20 cm víz), sík tisztás, földút az ösvényen, a fennsík
  függőleges sziklaperemmel; `canStep` (legfeljebb 0,5 m-es lépés), `jumpTarget` (1 m előre, 0,6 m fel), `moveStep` (falnál
  csúszik). A hálók: `terrainMesh.js` (összevont tetők, sávos sziklafalak, 32 m-es darabok; áttetsző, hullámzó víz).

## A pálya berendezése  ✅ kész

- **Megvalósítás:** `src/ep3/world3.js` `buildHike()` és a „Túra” kellékei a `src/voxels-hike.js`-ben (őszi lombos fák, bokrok,
  sziklák, lépőkövek, kidőlt rönkök, avar, gombák, rönkpad, rönkasztal, tűzrakó, büfé, túratábla, létra, kapaszkodó vas,
  kötéltartó, kilátó). Az erdő a minőségszint szerint ritkul; a kamera felőli sávban (az ösvénytől délkeletre) nincs fa, hogy
  ne takarja Petyust.

## Mozgás és apa  ✅ kész

- **Megvalósítás:** `src/ep3/move3.js` – járás, futás, gázolás (lassabban, csobbanva), a lépőkövek tetején szárazon; Szóköz:
  ugrás (a közeli kőre igazít); E: mászás a via ferratán (W / S), fel a kilátóba, leülés a rönkpadra, a büfé; apa Petyus
  nyomait követi, a via ferrata alján megáll és vár.
- **Hangok:** `sfx.js` „Túra” (`jump`, `wade`, `climbStep`, `babble` – a patak csobogása a legközelebbi pontjáról, 14 m-en belül),
  zene: `hike` („Őszi ösvény”).

## Túraruha  ✅ kész

- **Megvalósítás:** `src/ep3/outfit.js` `dressHike(rig, who)` – a modell átszínezve (bakancs, hosszú nadrág, kabát a vállrésszel és
  az alján más színnel, hosszú ujj; finom szövetminta), a fej csontján kötött sapka bojttal, a gerinc csontján hátizsák (fedél,
  zsebek, pántok a vállon át, tetején polifoam). Petya: zöld kabát, piros sapka, kék zsák; Petyus: narancs kabát, kék sapka, piros zsák.

## Az erdő állatai  ✅ kész

- **Megvalósítás:** `src/ep3/fauna3.js` – madarak (vörösbegy, széncinege, szajkó, veréb; a tisztáson és a kilátónál a legtöbb, pár
  az ösvény mentén; csipegetnek, ugrálnak, felrebbennek; átrepülő csapat; madárdal a közelből), békák a patak partján (brekegés,
  ha valaki közel jön: a vízbe – `sfx.plop` –, úsznak, visszamásznak), mókusok a tisztáson és a kilátónál (szaladgálnak, felülnek;
  ha valaki közel jön: fel a legközelebbi fára – `sfx.scamper`, `sfx.squirrel` –, onnan cserregnek). Riasztja őket Petyus, apa és a túrázók.

## Túrázók  ✅ kész

- **Megvalósítás:** `src/ep3/hikers3.js` – öt csoport (fiatal pár, család két gyerekkel, idős pár bottal, két barát, idős bácsi)
  jár oda-vissza a túratábla és a via ferrata alja között; a tisztáson leülnek a szabad rönkpadokra (`taken`), a sziklafal alján
  felnéznek; a patakon libasorban kelnek át; Petyus elől kitérnek; elhaladáskor köszönnek, apa visszaköszön. Piknikező család az
  első asztalnál. Hátizsák a `makePerson` figurákon, túrabot a kezükben.

## A parkoló és a nyitány  ✅ kész

- **Megvalósítás:** a parkoló (`layout.js` `PARKING`, `CAR`; `terrain.js` sík murva – `MAT.GRAVEL`; `world3.js` `buildParking`:
  felfestés, faszegély, két másik autó); a családi fekete kombi (`car3.js` `buildCar`: áttetsző üvegek, ülések, kormány,
  műszerfal, a bal oldali két ajtó nyitható – `updateCar`); sáros foltok az ösvényen (`MUD`, `MAT.MUD`: lassít, `sfx.mud`).
  A nyitány (`intro3.js`, saját idővonal, Enter / Kihagyás → `finish`): kiszállás, ajtócsapás, zárás; séta – apa instruál, a
  sárnál rászól; az első átkelőnél figyelmeztet, Petyus a második kőről a vízbe esik (megbillen, kapálózik a levegőben, csobbanás, „wah-wah”);
  „NEM LETTÉL VIZES?!” – „Nem, dehogy!”; a tisztásig apa idegeskedik (vágás után a második átkelőn Petyus átgázol); leülnek
  egy rönkasztalhoz. A nyitány alatt a túrázók a tisztás és a sziklafal közt maradnak.
- **Vizes bakancs:** `outfit.js` `setWet` (sötétebb bakancs), `me.wet` (`move3.js`: vízben 1, ~150 mp alatt szárad;
  cuppogás – `sfx.squelch` –, csöpögés; apa morog). A játék a padról indul (apa is ül: `dadSt.bench`, felálláskor kilép az asztal mellől).

## A büfé és a belső nézet  ✅ kész

- **Megvalósítás:** a büfé nagyobb (`voxels-hike.js` `kiosk`: 4 × 3 m-es gerendaház, széles pultablak, elöl nagy pult, csíkos
  ponyva, téglakémény) – hátrébb, a tisztás északnyugati szélén (`KIOSK`, a talaja sík, fák nem nőnek rá); a pulton az áruk
  (`world3.js` `buildCounterGoods`: cukorkás üvegek, nyalókák, csokik, pogácsa, kifli, üdítős üvegek, dobozok; rekesz a földön;
  krétás árlap állványon); a kémény füstje (`ep3.js` `smokeTick`: újrahasznosított füstpamacsok – szállnak, sodródnak, nőnek, halványulnak).
- **Belső nézet:** `fps3.js` (mint a 2. részben: **V** / 👁, egérrel / húzással körülnézés, ← → fordul; a szem a domborzatot,
  az ugrást, a mászást is követi, ülve lejjebb van; távolban köd – felülnézetben nincs, a köd mindig megvan, csak a távolsága változik).

## A fa WC  ✅ kész

- **Megvalósítás:** `outhouse3.js` – deszkabudi a tisztás nyugati szélén (`OUTHOUSE`, a talaja sík, fák nem nőnek rá),
  féltető, szív alakú kivágás az ajtón; az ajtó nyílik-csukódik (E; csukva az ütközője zár), bent pad lyukkal és fedéllel:
  E – leülés (fedél fel, felálláskor le), Szóköz – pisilés a 2. rész `pee.js`-ével (a WC-objektum adja a méreteket: `dims` –
  lyuk, a pad mint „ülőke”, magasságok; a `pee.js` már nem függ a lakástól: az otthoni WC-t az `ep2.js` állítja be –
  `setHomeToilet`); bent a tető eltűnik, a kamera felőli falak és az ajtó áttetszők; a HUD-on „A fa WC”.
- **A nyitány csúszása:** lassítás helyett a második kő szélén megbillen (szélmalomként forgó karok), aztán oldalra lerepül –
  a levegőben kapálózik, rugdalózik, hátradől –, és csobban.

## Fejlesztési lépések

1. ✅ A pálya adatai és a domborzat (tesztekkel)
2. ✅ A domborzat és a víz hálói
3. ✅ Új voxel-kellékek (Túra)
4. ✅ A pálya felépítése
5. ✅ Mozgás a domborzaton, apa követése
6. ✅ Bekötés: októberi csempe (csillag nélkül), betöltés külön fájlban, HUD, súgó, zene, hangok, pályaleírás
7. ✅ Túraruha, az erdő állatai, túrázók
8. ✅ Parkoló a fekete kombival, filmes nyitány, vizes bakancs, sár
9. ⬜ A történet: Angi telefonhívásai, csibészségek
10. ⬜ Csillagok, napló, megnyitási feltétel
11. ✅ Nagyobb büfé kéménnyel és árukkal, belső nézet (V)
12. ✅ Fa WC (ajtó, leülés, pisilés); a nyitányban kapálózás a levegőben lassítás helyett

## Döntések

- A túrán Petya és Petyus vesz részt; Angi csak telefonon hallható.
- Egyelőre csak a környezet készül; a megnyitáshoz most nem kell csillag (később fog számítani).
- A domborzat lépcsős voxel-magasságtérkép (nem sima felület).

## Javítandók (felvéve: 2026. 12. 02.)

- [ ] A kezdőpontnál a lombok még részben eltakarhatják a szereplőket elforgatott nézetben (a fa-mentes sáv csak az alapnézetre készült).
- [x] A túrázók elakadtak a tárgyakban (asztal, tűzrakó, kő), és szétesett a mozgásuk ✅ – nem ütköznek többé: az ösvény mentén
  előre kiszámolt szabad sáv (`hikers3.js` `buildLanes`: 0,5 m-enként a szabad keresztirányú eltolások, rajtuk sima középvonal és
  a két oldal szélessége), abban haladnak; a padhoz hátulról, asztal körül kerülve mennek (`detour`), és onnan is lépnek ki.
- [x] Az idős túrázók lassan léptek, de gyorsan haladtak ✅ – 0,5–0,55 m/s, rövidebb lépés (`stride` 6,4), és senki sem mehet
  gyorsabban a saját tempójánál: a lábak a valódi elmozdulás szerint lépnek (nincs csúszás, fordulásnál nincs ugrás).
- [x] A környezet megjelenítése nehéz volt (3,1 millió háromszög, ~14 ms rajzolás képkockánként) ✅ – a fák árnyékát könnyű
  helyettesítő (törzs + gömb / kúp, 1-es réteg: csak az árnyéktérkép látja) veti; 16 m-es cellák (az apró kellékek 64 m-esek);
  az állatok nem vetnek árnyékot, a messzi állatok és túrázók nem rajzolódnak: ~1,1 millió háromszög, ~2–3 ms.
- [x] A kezdőképernyőn kis ablaknál a csempék összezsugorodtak, a kép és a szöveg egymásra csúszott ✅ – a csempe legalább
  ~160 px széles marad (`auto-fill` rács), inkább kevesebb oszlop lesz és az oldal görgethető; a túl magas tartalom teteje sem
  vágódik le (`justify-content: safe center`).
- [x] A fa WC-ben a pisilés nem látszott ✅ – a sugár és a tócsa a ház (már eltolt) csoportjába került, így duplán eltolódott:
  külön, csak a talaj magasságára emelt csoportot kap; a pad a nyugati falhoz került, Petyus oldalt áll a kamerához (eddig
  háttal, a teste takarta a sugarat); a `pee.js` elforgatott WC-t is kezel (`rot`), a sugár a budiban vastagabb és enyhén világít.
- [x] A WC ajtaja belülről nem volt elérhető ✅ – bent a nézés iránya dönt: az ajtó felé E – nyitás / csukás, Szóköz – retesz
  (be- és kireteszelés); a pad felé E – leülés, Szóköz – pisilés; bezárkózva egy idő után apa bekopog (`sfx.knock`).
