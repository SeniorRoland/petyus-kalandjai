# 4. rész (November – Biciklitúra a Duna-parton): terv

A család – Petya, Angi és Petyus – egy ködös novemberi szombat délelőtt biciklitúrára indul a Duna-parti gáton, Tököl mellett:
aszfaltos kerékpárút a gát tetején, alatta ártéri erdő sáros ösvénnyel, horgászstégek, halsütő büfé, kis kézi komp, kilátó és
egy pumpapálya a faluszélen.

**Állapot:** ✅ a helyszín (gyalog bejárható: gát, erdő, stégek, büfé, komp, kilátó, pumpapálya, faluszél; apa és anya a nyomában;
ködös pályaszél, belső nézet, túraruha mindhármukon; élet: biciklisták, túrázók, horgászok, falatozók, a halsütő bácsi a haltartó
teknővel) · ✅ filmes nyitány (érkezés, a biciklik sorrendben le a tetőről, mindenki a helyére tolja a sajátját, ütközés nélkül) · ✅ a biciklizés (fel- és
leszállás, tekerés, a szülők is biciklin követik)
· ✅ a 10 csibészség (✅ Tócsafröccs, ✅ Búú a kukoricásban, ✅ Csengőkoncert – horgászijesztés, ✅ Lapos gumi, ✅ Verseny a gáton, ✅ Dudálj, hajó!, ✅ Kacsakaraván, ✅ Gesztenye a zsebben, ✅ Komp a túlpartra, ✅ Pumpapálya-bajnok, ✅ a közös alap: `MISCHIEFS4`, napló, ⭐ a HUD-on és a csempén) · ✅ megnyitás: összesen 35 ★ után az 1–3. részből (`need: 35, from: 3`).

## Röviden

- **Helyszín:** egyetlen szabadtéri pálya, kb. 200 × 94 m (`src/ep4/layout.js`, x −100…100, z −54…40). Északról délre:
  a Duna (z −40…−26) → ártéri erdő a stégekkel és a sáros ösvénnyel (z −26…−8) → a gát, tetején az aszfaltos kerékpárút
  (z −8…−2) → felszántott föld, kukoricatarló (z −2…40). DNy-on a parkoló (rajt), DK-en a faluszél és a pumpapálya, ÉK-en a
  kilátó és a komp. A magas dolgok (erdő, kilátó) északon vannak, mert a kamera délkelet felől néz.
- **Útvonal:** parkoló → felhajtó a gátra → kelet felé a gáton → letérő az erdei ösvényre (sár, tócsák, gyökerek) → halsütő
  büfé a gát lábánál → vissza a gátra → kilátó és komp a keleti végen → pumpapálya a faluszélen. Szabadon bejárható, nincs
  kötelező sorrend.
- **Napszak:** novemberi szombat délelőtt, köd a folyó fölött, ami délre felszáll (a pálya széle ködbe vész, mint az
  októberinél: `edgeFog`).
- **Csibészségek:** 10 (terv lent) – a gáton, az erdőben és a stégeknél, a büfénél és a keleti végen; a 2. még kitalálandó.
- **Szereplők:** Petyus (irányítható, biciklin vagy gyalog), Petya és Angi biciklin (követik Petyust, mint apa a túrán, de
  kerékpárral; megállnak, ha Petyus leszáll), a büfés bácsi, horgászok, kocogók, országúti kerékpárosok, kutyasétáltatók,
  a révész a kompnál; állatok: vadkacsák, hattyúk, kormoránok, varjak, egy őz az erdőszélen.
- **Nézet:** a megszokott izometrikus, Q / R-rel forgatható, V – belső nézet; gyors biciklizésnél a kamera kissé előre néz és
  kijjebb zoomol.

## Pontozás és csibészség-napló

Mint az előző részekben: csibészségenként legfeljebb 3 csillag (★ teljesítés, ★★ / ★★★ mérhető eredményért, a legjobb
számít), összesen ⭐ 30. Saját lista (`MISCHIEFS4` a `mischief.js`-ben) és mentés (`petyus.r4.csibeszsegek`); a napló
(📒 / N) pályaként: „Bicikli” (`G.guidePage = 'bike'`). ⭐ x/30 a HUD-on és a novemberi csempén. A megnyitáshoz összesen
35 ★ kell az 1–3. részből (`need: 35, from: 3`).

| # | Csibészség | Helyszín | ★ | ★★ | ★★★ | Tipp a naplóban | Állapot |
|---|---|---|---|---|---|---|---|
| 1 | Tócsafröccs | erdei ösvény | apát lefröcskölöd egy tócsával | anyát is | apát, anyát és egy túrázót egyetlen áthajtással | „Egy jó nagy tócsa… és valaki pont mellette teker.” | ✅ |
| 2 | Búú a kukoricásban | kukoricás | egy BÚÚ | 3 BÚÚ egymás után | 5 BÚÚ | „Valaki néha nagyon elmélyülten guggol a kukoricásban… (gyalog, lassan, hátulról)” | ✅ |
| 3 | Gesztenye a zsebben | halsütő büfé, padok | gesztenye apa zsebében | apa ugrál (még forró volt) | anya lefilmezi | „A sült gesztenye forró… nagyon forró. (a büfé pultjánál; ha apa leül…)” | ✅ |
| 4 | Kacsakaraván | halsütő → part → gát | legalább 3 kacsa követ a morzsáért | körbeveszik apát | 5 kacsa libasorban a biciklid után a gáton | „A kacsák mindenkit követnek, akinél kenyér van. (a halsütőnél kérj zsemlét)” | ✅ |
| 5 | Lapos gumi | büfé, a letámasztott biciklik | apa kereke lapos | apa nem látta, ki volt | anyáé is (észrevétlenül), egymást gyanúsítják | „A szelepet könnyű kitekerni, ha senki sem figyel. (a büfénél, amíg teát kérnek)” | ✅ |
| 6 | Verseny a gáton | a gát kerékpárútja | lehagysz egy biciklist | szélárnyékból megelőzöd az országúti bringást | apa is versenyre kel, és a szántásban köt ki | „Aki elől teker, az fogja a szelet. (biciklivel a gáton, egy biciklis nyomában)” | ✅ |
| 7 | Komp a túlpartra | komp | a komppal a folyó közepéig | apa a parton marad, kiabál | apa a vízen ragad (kiakasztod a kötelet) | „A kompot egy kötélen kézzel kell húzni. (a kompkikötő végén, bicikli nélkül)” | ✅ |
| 8 | Dudálj, hajó! | a kilátó, a part | a hajó visszadudál | a hullám eláztatja a horgászt | apát is eláztatja | „A hajósok visszaintegetnek… néha dudálnak is. (a kilátó tetejéről)” | ✅ |
| 9 | Pumpapálya-bajnok | pumpapálya | 1 kör leesés nélkül | 3 ugrás egy körben | apa is kipróbálja, és a bokorban köt ki | „Pumpálni kell, nem tekerni! (lejtőn Shift, halom tetején Szóköz)” | ✅ |
| 10 | Csengőkoncert | horgászstégek, part | egy horgász a vízbe esik | kettő egyszerre vizes | mindhárom egyszerre vizes | „A horgászok nagyon szeretik a csendet… (biciklivel, lassan, hátulról)” | ✅ |

---

## 1. Tócsafröccs  ✅ kész

- **Megvalósítás:** `src/ep4/puddle4.js` (`puddleTick`, állapot: `PD`) – az erdei ösvény tócsáin (`L.PUDDLES`: sár vízfilmmel)
  biciklivel 3 m/s fölött áthajtva 0,14 mp-enként barna sárfröccs csap oldalra és hátra (részecskék, `sfx.splash`); akit 3,2 m-en
  belül ér, és nincs 1,5 m-nél jobban Petyus előtt (apa, anya, egy túrázó – `LIFE.hikers`), az sáros lesz: nadrág (`setMuddy`) és
  barna foltok a kabátján (`splatter` az `outfit.js`-ben – csontra akasztva, a dobozfigurákon a test csoportjain), és felkiált;
  Petyus nadrágja is sáros lesz („Bocsi!”). Egy áthajtás = a tócsába érkezéstől a kijutásig; a végén pontoz
  (`award('r4-tocsa', 1–3)`). Közben a szülők csevegése szünetel (`PD.quiet`). A tócsa nem folyó: a `wetAt` (`park4.js`) és a
  `ridePetyus` a sáros cellát nem tekinti víznek (eddig a bicikli megállt a tócsa szélén).
- **Játék:** a szülők Petyus nyomában tekernek, így a mögötte jövő apát könnyű eltalálni; anyát (aki messzebb jön) visszafordulva,
  szembe áthajtva, vagy ha megállsz a tócsa után, és utolérnek.
- **Poén:** apa: „PETYUS!! Csupa sár lettem!”, aztán „Már úgyis mindegy…”; Angi: „A NEGYVENEZRES KABÁTOM!!”, és apa: „Most már
  ketten vagyunk, drágám…”; a túrázó: „Köszönöm szépen…” – szarkasztikusan.
- **Mire épül:** a tócsák helyei a `layout.js`-ben, a biciklizés sebessége (`rideSp`), a szülők követése, a 3. rész `setMuddy`-ja.
- **Csillagok:** ★ apa sáros · ★★ apa és anya is (akár külön áthajtással) · ★★★ apa, anya és egy túrázó egyetlen áthajtással.

## 2. Búú a kukoricásban  ✅ kész

- **Megvalósítás:** `src/ep4/corn4.js` – véletlen időnként (60–120 mp, először 30–60 mp után) egy bácsi guggol letolt
  nadrággal a kukoricás déli szélén, a tarlósávban (a traktor 1 m-re halad el mellette), arccal a kukorica felé, háttal a
  sávnak (és a kamerának – bent a szárak eltakarnák); Petyustól 25 m-nél, a traktortól 14 m-nél messzebb, és ahol nincs fa
  a kamera felől. Erőlködik, néha pukizik. Ha Petyus elölről (6 m), futva (6 m) vagy biciklivel / bicikli tolva (7 m)
  közelít, észreveszi és kiabál („HÉ! FOGLALT!!”), apa bocsánatot kér; 8 m-nél messzebb 3 mp után megnyugszik. Gyalog,
  hátulról, 1,8 m-en belül **Szóköz** – „BÚÚÚ!!” (★): a bácsi felpattan, sikoltozik, karját égnek emelve pörög (mint apa a
  mókussal a 3. részben), a helyén kupac marad. Amíg pörög (2,6 mp), újabb BÚÚ-val tovább pörgethető – de csak amikor
  éppen háttal van Petyusnak (a súgó jelzi); ha szemből, meglátja („TE VOLTÁL?!”). 3 BÚÚ ★★, 5 BÚÚ ★★★. A végén
  elrohan kakis fenékkel, totyogva: ki a kukoricásból, a földúton a büfé ösvényéig, át a gáton, le a horgászcsapáson –
  csobb, bele a Dunába; ott guggolva mosakszik („Áááh… HIDEG!! De legalább tiszta…”), majd eltűnik, és később újra jön.
  `cornTick` a `stepEp4`-ben a `ducksTick` előtt (a Szóköz itt nyer); `KK` a `__game.ep4`-ben.
- **Játék:** lopakodás hátulról – nem futni, biciklit letámasztani; utána időzítés: BÚÚ, amikor háttal van.
- **Poén:** a pörgő, sikoltozó bácsi letolt nadrággal, és a kakis fenekű menekülés egyenesen a Dunába.
- **Mire épül:** a 3. rész bokor mögötti bácsija (`gags3.js` – a letolt nadrág, a guggolás), apa pörgése a mókussal
  (`dadscenes.js`), a kukoricás (`farm4.js` `CORN`), a „BÚÚÚ” (`sfx.boo`, mint a 2. rész kísértete).
- **Csillagok:** ★ egy BÚÚ · ★★ 3 BÚÚ egymás után · ★★★ 5 BÚÚ.

## 3. Gesztenye a zsebben  ✅ kész

- **Megvalósítás:** `src/ep4/chestnut4.js` – a büfé pultjánál gyalog **E** – egy zacskó sült gesztenye (`chestnutAction`, a
  `park4.js` `footActions`-e kérdezi; 5 szem, 90 mp-ig forró, papírtölcsér a kézben). Ha Petyus leül (padra, rönkpadra), a
  szülők mellé ülnek; ha feláll, apa még 12 mp-ig ülve marad (és amíg Petyus 2,5 m-en belül van – `parentPark`, `riseAt`).
  Ülő apa mellett **F** – a gesztenye a zsebébe (★). 2,5 mp: „Hmm… valami meleg…”, 5,5 mp: „AÚÚ!! MI ÉG?!” – felpattan,
  4 mp-ig ugrál, forog, csapkodja a zsebét, a gesztenye kirepül; a halsütő bácsi röhög (★★, ha még forró volt – kihűlve
  csak megköszöni). Ha anya 6 m-en belül van, előveszi a piros telefonját, és apa felé fordulva filmez (★★★). Közben a
  `followParents` nem mozgatja őket (`chestnutParent`).
- **Játék:** gesztenye a pultnál → leülsz a rönkpadra, a szülők melléd ülnek → felállsz, és apa mellett F.
- **Poén:** apa tánca; „Forró gesztenye a zsebemben?! Na megállj!”; anya a családi csoportba küldi.
- **Mire épül:** a padok és az ülés (`park4.js`), a büfé (`world4.js`), a halsütő bácsi (`fryer4.js`).
- **Csillagok:** ★ a gesztenye apa zsebében · ★★ apa ugrál (még forró volt) · ★★★ anya lefilmezi.

## 4. Kacsakaraván  ✅ kész

- **Megvalósítás:** `src/ep4/ducks4.js` – a halsütő asztala előtt gyalog **E** – zsemle (`breadAction`,
  a `park4.js` `footActions`-e kérdezi; 25 marék, a kezében egy kis cipó – `handEnd`). Gyalog (a biciklit tolva is)
  **Szóköz** – morzsát szór maga elé (`throwCrumbs`: repülő morzsák, `DK.crumbs`). A vízen úszó vadkacsák 18 m-ről
  kimásznak a partra (`d.land` – a `fauna4.js` `duckTick`-je ilyenkor nem mozgatja őket), és libasorban követik Petyust
  (`DK.line`: az első 1,1 m-re mögötte, a többi 0,6 m-re az előtte haladó mögött, totyogva, legfeljebb 2,6 m/s; útközben
  csipegetnek), amíg 45 mp-en belül szórt; utána egyenként visszamennek a helyükre a vízre. Ha a morzsa apa lába elé esik
  (2,2 m), a kacsák körbeállják apát (`DK.ring`, 9 mp), hápognak, apa hessegeti őket, Angi nevet.
- **Játék:** zsemle a halsütőnél → le a partra, morzsát szórni → a kacsák utánad totyognak; fel velük a gátra, biciklire!
- **Poén:** apa a kacsák gyűrűjében („Angi, segíts! Megtámadtak a kacsák!”); a libasor a bicikli után a gáton.
- **Mire épül:** a vadkacsák (`fauna4.js`), a halsütő (`fryer4.js`), a biciklizés (`ride4.js`); az 1. rész galambjai.
- **Csillagok:** ★ legalább 3 kacsa követ · ★★ legalább 4 kacsa körbeveszi apát · ★★★ 5 kacsa libasorban a gát tetején,
  Petyus biciklin.

## 5. Lapos gumi  ✅ kész

- **Megvalósítás:** `src/ep4/flat4.js` – ha Petyus a büfé udvarán letámasztja a biciklijét (a szülők is a magukét –
  `park4.js`), pár másodperc múlva apa és anya elmegy teát kérni a pulthoz (`FL.tea`: `go → order`, ~15 mp; közben háttal
  állnak, nem figyelnek; utána 2 percig nem mennek újra). Gyalog a szülő letámasztott biciklijénél **E** – a szelep
  kitekerése (`valveAction`, a `park4.js` `footActions`-e kérdezi elsőként; ha a saját biciklije van közelebb, az E azt tolja):
  sziszegés (`sfx.tyreHiss`), a hátsó kerék alulról ellaposodik (`flatten`: a kerék egy tartócsoportban lapul, a forgása
  megmarad). Ha a gazdája épp látja (14 m-en belül, felé néz, nem rendel – `sees`), rászól. Amikor a szülők felülnek és
  ~4 m-t tekernek, a lapos kerekű döccen (`sfx.thud`), leszáll („LAPOS A KEREKEM!”), kézipumpával (`makePump`) pumpál
  (`sfx.tyrePump`, a kerék visszagömbölyödik), majd szól – és visszaül. Ha a másiké is lapos, az is megáll („Az enyém is
  lapos!”); ha egyikük sem látta, egymást gyanúsítják, Petyus kuncog. A teázás és a gumi alatt a `followParents` nem mozgatja
  őket (`flatParent`).
- **Játék:** a büfénél leszállsz és letámasztod a biciklit (F); a szülők teát kérnek – közben odalopózol a biciklijükhöz.
- **Poén:** „Ki engedte ki a kerekemet?! …Biztos azok a horgászok.”; „Angi! Te engedted ki?” – „Én?! Te az enyémet!”
- **Mire épül:** a letámasztás (`park4.js`), a büfé (`world4.js`), a biciklizés (`ride4.js`, `mountBike` / `dismountBike`).
- **Csillagok:** ★ apa kereke lapos (de látta) · ★★ apa nem látta · ★★★ anyáé is lapos, egyikük sem látta – egymást
  gyanúsítják.

## 6. Verseny a gáton  ✅ kész

- **Megvalósítás:** `src/ep4/race4.js` – biciklin a gát aszfaltján egy biciklis nyomában (0,6–3,2 m mögötte, 0,75 m-en
  belül oldalt, vele egy irányba) szélárnyék: `G.rideBoost` legfeljebb ×1,32 (a `ride4.js` az aszfalton szorozza vele a
  tempót), kihúzódva még pár másodpercig kitart. 1,2 mp szélárnyék után – vagy ha gyorsan mellé érsz – a biciklis versenyre
  kel (`RC.race`; dupla csengetés, „Versenyezünk, kölyök?”): gyorsít (`r.top` → 6,4 m/s, az országúti 8,4 – Petyus Shifttel
  7,5-öt tud, tehát őt csak szélárnyékból lehet megelőzni; `r.acc`), és a versenytársat nem kerülgeti (`r.racing` a
  `life4.js`-ben). 2,5 m előny – győzelem; 15 m lemaradás, 30 mp vagy a ködbe érés – vége. Ha az országútit szélárnyékból
  győzöd le, és apa biciklin 40 m-en belül van: „Na, most én jövök! FÉLRE!!” – elhúz (9,6 m/s), Petyus után pár méterrel nem
  veszi a kanyart, lerobog a rézsűn, és a szántásban felbukik (`raceDad`: `sprint → veer → crash → up`; sárfröccs, sáros
  lesz – `setMuddy`, `splatter` –, Angi aggódik, apa: „csak… megnéztem a szántást.”). Közben a `followParents` nem mozgatja.
- **Játék:** a gáton egy biciklis nyomába állsz, kivárod a szélárnyékot, aztán Shift, és kihúzódsz mellé.
- **Poén:** a meglepett országúti bringás („Egy kisfiú?!”), apa nagy hajrája és a bukás a szántásban.
- **Mire épül:** a biciklisták (`life4.js`), a biciklizés (`ride4.js`), az 1. rész rollerversenyének szélárnyéka (`race.js`).
- **Csillagok:** ★ lehagysz egy biciklist · ★★ szélárnyékból megelőzöd az országúti bringást · ★★★ apa is versenyre kel, és
  a szántásban köt ki.

## 7. Komp a túlpartra  ✅ kész

- **Megvalósítás:** `src/ep4/ferry4.js` – a kompkikötő végén gyalog, bicikli nélkül **E** – fel a kompra (`ferryAction`, a
  `park4.js` `footActions`-e kérdezi; ha apa 4 m-en belül van, ő is felszáll). Kötélhúzás ütemre a dekázás felületén
  (`G.jugAlt`): ← → felváltva („bal kéz” / „jobb kéz”), 10 jó ütem a folyó közepéig (12 m, a túlpart a ködben); a rossz /
  korai / késő ütem fél lépést visszacsúsztat. A közepén ★; ha apa a parton maradt, kiabál, anya nyugtatja (★★). Petyus
  visszahúzza (magától). Ha apa a parton maradt, utána ő is kipróbálja („Te maradj a parton!”): felszáll, húzza magát a
  közepéig és vissza. Közben a kikötő kötélbakjánál **E** – a kötél kiakasztása: a komp megáll; ha apa már 4 m-nél kijjebb
  volt, a vízen ragad (★★★): kiabál, anya nevet, 9 mp múlva a csónakos bácsi odaevez (`boatGoTo` a `river4.js`-ben – ha
  messze volt, a közelből indul), és visszavontatja; ha még a kikötőnél volt, Petyus visszaakasztja. A többiek közben a
  kikötőn várnak (`ferryParent`); Petyus mozgását a `ferryKid` veszi át.
- **Játék:** ütemre húzod a kompot; apa vagy veled jön, vagy a parton marad – akkor utána ő is kipróbálja…
- **Poén:** apa a Duna közepén: „Segítség! Itt ragadtam a víz közepén!”; a csónakos: „Na, megint egy kapitány…”
- **Mire épül:** a komp és a kötél (`world4.js`), a dekázás ütemjátéka (`juggle.js`, mint a 3. rész via ferratáján), a csónakos
  (`river4.js`).
- **Csillagok:** ★ a komppal a folyó közepéig · ★★ apa a parton marad, és kiabál · ★★★ apa a vízen ragad (kiakasztott
  kötél, 4 m-nél kijjebb).

## 8. Dudálj, hajó!  ✅ kész

- **Megvalósítás:** `src/ep4/ship4.js` – a kilátó tetején (`kidUp`, 3,2 m fölött) Szóköz: Petyus két kézzel integet és
  kiabál (`wavePose`). Ha a sétahajó 70 m-en belül van, a kapitány kétszer visszadudál, az utasok ugrálnak (★), és
  „megmutatja”: a következő, nyugat felé tartó útján gyorsabban megy (`S.sp` 3,8 m/s a `river4.js` `shipTick`-jében, a
  magától dudálás közben szünetel – `S.noHorn`), és a nyomában 1,2 m-enként hullám indul a part felé (`SH.waves`: habcsík
  a vízen, 3,2 mp alatt ér partot). A parton megtörik (`breaks`: fröccs, csobbanás): aki 1,8 m-en belül van (x szerint), és a
  víz közelében (a parttól 3 m-en belül) – a horgászok (`soakAngler` az `anglers4.js`-ben: 60 mp-ig vizes, esés nélkül),
  apa, anya, Petyus, a sétálók –, csupa víz lesz; apa ~40 mp-ig csöpög és morog (`SH.wet`), anya nevet. 40 mp-ig nem
  dudál újra.
- **Játék:** a kilátó tetejéről integetsz a hajónak, aztán – amíg az visszafordul és nyugat felé jön – lerohansz a partra,
  a horgászok mellé, és apa is jön a nyomodban.
- **Poén:** a kapitány „megmutatja”, mekkora hullámot tud csinálni; a horgászok és apa döbbenete.
- **Mire épül:** a kilátó (`ep4.js` `kidUp`), a sétahajó (`river4.js`), a horgászok (`life4.js`, `anglers4.js`).
- **Csillagok:** ★ a hajó visszadudál · ★★ a hullám eláztat egy horgászt · ★★★ ugyanaz a hullám apát is eláztatja.

## 9. Pumpapálya-bajnok  ✅ kész

- **Megvalósítás:** `src/ep4/pump4.js` – a pumpapályán (`L.PUMP`, ellipszis 8 halommal és a keleti nagy halommal: `pumpAt` a
  `terrain4.js`-ben) biciklivel nem lehet tekerni (`G.noPedal` a `ride4.js`-ben), csak lendületből gurulni: lejtőn lefelé
  **Shift** (`G.pumpKey`) – pumpálás – gyorsít, felfelé a lendület fogy; ha egy emelkedőn túl lassú, Petyus elesik (leszáll).
  Halom tetején **Szóköz** – ugrás (`G.pumpHop`: ilyenkor nem szól a csengő). Egy kör = a pálya körbejárása egy irányba,
  esés nélkül (★); ha a körben 3 ugrás volt (★★), és apa biciklivel a közelben van, ő is kipróbálja (`pumpDad`, a
  `followParents` elején): másfél kör egyre gyorsabban, a keleti nagy halmon túl nagyot ugrik, és a pálya mögötti
  bokorban köt ki fejjel lefelé, kapálózva (★★★); Angi nevet, apa: „Ez… szándékos volt. Bokorpróba.”
- **Játék:** pumpálni kell, nem tekerni – lejtőn Shift, halom tetején Szóköz.
- **Poén:** „Félre, fiam! Most megmutatom, hogy kell!” – „JÓL VAGYOK!! …Azt hiszem.”
- **Mire épül:** a pumpapálya domborzata (`terrain4.js`), a biciklizés (`ride4.js`), a bokor (`world4.js` `buildPump`).
- **Csillagok:** ★ 1 kör esés nélkül · ★★ 3 ugrás egy körben · ★★★ apa is kipróbálja, és a bokorban köt ki.

## 10. Csengőkoncert (horgászijesztés)  ✅ kész

- **Megvalósítás:** `src/ep4/anglers4.js` – a csengő (`ride4.js`, Szóköz biciklin) `G.bellRang`-ot állít; a legközelebbi
  horgász, ha Petyus 3,2 m-en belül, **mögötte** (délre tőle) van, és nem száguldott el mellette (a `life4.js` `hush`-a: 4 m-en
  belül 3 m/s fölött – akkor „Hallottalak ám, fiam!”), megijed: felpattan (`jolt`), billeg, kapálózik (`wobble`, mint Petyus a
  3. rész nyitányában), ívben a vízbe esik (`fall`: a stégről oldalra – a végén korlát van –, a kamera felőli oldalon; a partról
  előre) – csobbanás, vízgyűrű, fröccs –, mellig a vízben kiabál (`swim`). A csónakos (`river4.js`: `boatGoTo` útvonallal – ki
  a sávjába, `BOAT_LANE`, a stégek vége elé –, `hold`, `boatRelease`) gyorsabban evezve odajön (egyszerre egyet ment: sor,
  `AS.queue`), mellé áll, behúzza a hátsó padra (`aboard`), a horgász a csónakból hosszan, némán Petyusra néz (`boat`; apa
  bocsánatot kér, Angi nevet, ha a közelben vannak), majd visszamászik a székére (`climb`), és 60 mp-ig csuromvizes: csöpög,
  didereg, morog (`wetT`) – ezalatt nem lehet újra megijeszteni. A horgászt közben a `life4.js` nem mozgatja (`h.scare`).
- **Játék:** a horgászok (a két stég végén és a parton – 3) mozdulatlanul figyelik az úszót. Petyus biciklivel lassan, hátulról
  a horgász mögé gurul, és csenget (Szóköz).
- **Poén:** a horgász hosszú, néma nézése a csónakból; apa bocsánatot kér, Angi nevet; utána a vizes horgász „Brrr…”, „Hapci!”.
- **Mire épül:** a horgászok (`life4.js`), a csengő (`ride4.js`), a csónakos (`river4.js`), a 3. rész esése (`intro3.js`).
- **Csillagok:** ★ egy horgász a vízben · ★★ kettő egyszerre vizes (amíg az előző még csöpög) · ★★★ mindhárom egyszerre vizes.

---

## A pálya  ✅

- **Megvalósítás:** `src/ep4/layout.js` (az adatok), `terrain4.js` (a domborzat: a 3. rész rácsán – 0,5 m-es oszlopok, 0,25 m-es
  lépcsők –, a folyó medre és partja, az ártéri erdő, a gát 5 m-es rézsűkkel, a szántó barázdái, a pumpapálya halmai, a stégek
  deszkái; új anyagok: `MAT.ASPHALT`, `FIELD`, `FIELD2`, `WOOD`, `SAND` az `ep3/terrain.js`-ben), `world4.js` (`buildBike`: a 3. rész
  hálói – `terrainMesh.js` –, példányosított kellékek, őszi erdő, nádas, a gát felezővonala, büfé padokkal, stégcölöpök, komp
  kötélen, kilátó, parkoló a fekete kombival, faluszél, szalmabálák), `ep4.js` (`startEp4`, `stepEp4`: köd a pálya szélén –
  `edgeFog` –, Petyus gyalog, Shift futás, a sárban / szántáson lassabban; apa és anya a nyomában – `followParents`, a lemaradók
  sietnek; B: odahívja őket; szövegek helyszínenként; a folyó hangja). Tesztek: `tests/ep4/terrain4.test.mjs`. Dev: `?resz=4`.


| Hely | Koordináta (x, z) | Leírás |
|---|---|---|
| Parkoló (`PARKING`) | −95…−75, 10…28 | murva, a családi kombi biciklitartóval, a rajt |
| Felhajtó | −80…−72, −2…10 | rézsű a gátra |
| Gát, kerékpárút (`DIKE`) | −100…100, −8…−2 | 2,5 m magas töltés, tetején 3 m-es aszfalt, felezővonal |
| Horgászstégek (`PIERS`) | −62, −50 / z −34…−26 | fa stégek a nádas között |
| Ártéri ösvény (`TRAIL`) | −35 → 45, z −20…−10 | kanyargó földút: tócsák, sár, gyökerek |
| Halsütő büfé (`KIOSK`) | 6…10, −17…−14 | a gát lábánál, padok, asztalok |
| Komp (`FERRY`) | 66…70, −31…−26 | stég, kifeszített kötél, kis tutaj; ösvény a gáttól (`SIDE_PATHS`) |
| Kilátó (`LOOKOUT`) | 84, −21 | a 3. rész fa kilátója az erdőszélen, ösvény a gáttól |
| Pumpapálya (`PUMP`) | 64…90, 4…11 | ovális kör földhalmokkal, keleten nagy ugrató |
| Faluszél (`VILLAGE`, `HOUSES`) | 64…100, 20…40 | alacsony házak, sövény (a kamera felőli oldalon, ezért alacsonyak) |
| Tarló, szántó | −60…60, 0…40 | barázdák, kukoricacsutka, köd |

## A biciklizés  ✅

- **Megvalósítás:** `ride4.js` – aki tolja a biciklijét, E-re felül (és E-re leszáll): `mountBike` / `dismountBike`, a
  nyeregben ülő póz a hajtókar szögéből (`poseRide`: a comb és a térd a pedállal jár, a kéz a kormányon). Petyus irányítása
  (`ridePetyus`, a `movePetyus4` helyett): a kamera-relatív irány felé kanyarodik (legfeljebb ~2,6 rad/s, megfordulni csak
  lassan, ívben), Shift – gyorsabban (5,2 → 7,5 m/s), Szóköz – csengő; a felület szerinti gurulás (`ROLL`: aszfalt 1, deszka
  0,9, murva 0,85, ösvény 0,8, fű 0,7, avar 0,65, homok 0,55, sár 0,45, szántás 0,4, víz 0,3 – csobban, a sáron cuppan);
  akadálynak, járókelőnek ütközve lefékez („Hoppá!”). Belső nézetben A / D kormányoz (a kép vele fordul), W teker, S fékez.
  A biciklik a `makeBicycle` modelljei (`life4.js`), a családé az `intro4.js` `BIKES`-ában.
- **A szülők:** ha Petyus felül, apa és anya is felülnek, és biciklin követik a nyomain (nagyobb távolságból, a sebességük
  Petyusé + a lemaradás); ha leszáll, ők is leszállnak, amint utolérték (`followParents` az `ep4.js`-ben).
- **Belső nézet:** Petyus teste és a bicikli látszik (`setFpsSource({ body: true })` – az `fps3.js`-ben ilyenkor a fejcsont
  összezsugorodik, a szem az arc elé kerül): lefelé nézve a karja, a kormány, a bicikli, illetve gyalog a tolt bicikli.
- ⬜ Hátravan: lejtőn gyorsulás, pumpapálya-ugratás, fékcsikorgás.

## Fejlesztési lépések

1. ✅ A helyszín: `src/ep4/` (`layout.js`, a domborzat és a víz a 3. rész `terrain.js` / `terrainMesh.js` mintájára), gát,
   erdő, stégek, büfé, komp, kilátó, pumpapálya, faluszél; `startEp4`, `loadEp4` a `main.js`-ben, dev `?resz=4`; a novemberi
   csempe megnyitása (`need: 35, from: 3`, `sub: 'Biciklitúra a Duna-parton'`).
2. ✅ A biciklizés: bicikli-modell (`makeBicycle`, `spinBike` a `life4.js`-ben), sisak (`setHelmet`), a család biciklijei
   (`intro4.js`), fel- / leszállás, pedálozás, felületek, csengő (`ride4.js`).
3. ✅ A szülők biciklin követik Petyust (`followParents`).
4. ◐ Járókelők: ✅ kerékpárosok, túrázók, horgászok, falatozók a büfénél (`life4.js`) · ⬜ kocogók, kutyások; állatok: ✅ sirályok,
   gólyák (gólyafészek, a parton is), vadkacsák, varjak (`fauna4.js`), halak a folyóban, csónak, sétahajó (`river4.js`),
   sétálók a parton (`shore4.js`), kukoricatörők traktorral (`farm4.js`) · ⬜ hattyúk.
5. ✅ Filmes nyitány: a biciklik leszedése a tartóról, apa instrukciói, indulás (`intro4.js`).
6. ✅ A 10 csibészség (✅ Tócsafröccs, ✅ Búú a kukoricásban, ✅ Csengőkoncert, ✅ Lapos gumi, ✅ Verseny a gáton, ✅ Dudálj, hajó!, ✅ Kacsakaraván, ✅ Gesztenye a zsebben, ✅ Komp a túlpartra, ✅ Pumpapálya-bajnok), ✅ a napló (`MISCHIEFS4`, mentés `petyus.r4.csibeszsegek`, „A biciklitúra” oldal), ✅ ⭐ a HUD-on és a csempén, ◐ pályaleírás (`docs/palyak/4-bicikli.md`).
7. ⬜ Zene (`bike`), környezeti hangok (folyó, varjak, távoli hajókürt).

## Döntések

- A november: **biciklitúra** (a felhasználó választása, 2026. 12. 08.), a csempe képe szerint a család hármasban biciklizik.
- A csibészségek sorrendje (2026. 12. 14.): Tócsafröccs → horgászijesztés → Lapos gumi → Verseny a gáton → Dudálj, hajó! (a
  meglévő sétahajóval) → Kacsakaraván → Gesztenye a zsebben → Komp → Pumpapálya. Az „Eltűnés a ködben” helyett **horgászijesztés**
  (legalább 3 horgász, a vízbe esnek, a csónakos menti ki őket); a „Csengőkoncert” ebbe olvadt (az ijesztés: csengő hátulról), a
  2. helyére új ötlet jön. A Tócsafröccs ★★★-a kocogó helyett túrázóval (kocogó nincs a pályán).
- A 2. hely (2026. 12. 15.): **„Búú a kukoricásban”** – a felhasználó ötlete: a kukoricásban véletlen időnként kakiló bácsi, Petyus
  mögé oson, BÚÚ-val megijeszti, a bácsi sikoltozva pörög (többször is ijeszthető), végül kakis fenékkel a Dunába menekül.
- ~~A novemberi rész csillag nélkül nyílik~~ – felülírva (2026. 12. 14.): **összesen 35 ★ után nyílik** (az 1–3. részből, `need: 35, from: 3`); fejlesztői szerveren mindig nyitva.

## Javítandók (felvéve: 2026. 12. 08.)

- [x] **Köd határolja a pályát** ✅ – a 3. rész `fps3.js` köde most közös (`setFpsSource`, `initFps3(…, { from, to, far, near })`):
  a pálya szélén a köd 4 m-rel belül kezd sűrűsödni; felülnézetben ezen felül lágy ködfalak a pálya négy szélén (`buildFogBanks` a
  `world4.js`-ben – két réteg, alul-fölül áttetsző, lassan „lélegzik”; a kamera felőli déli / keleti oldalon alacsonyak).
- [x] **Belső nézet (FPS)** ✅ – V / 👁, a 3. rész kódjával (`fps3.js`: `G.episode >= 3`); ← → fordul, a mozgás a nézés irányába.
- [x] **Angin is túraruha** ✅ – `dressHike(rigs.angi, 'angi')`: lila kabát, mustársárga sapka (`HIKE_WEAR.angi` az `outfit.js`-ben;
  vékonyabb karjához keskenyebb kézfej-határ: `hand`).
- [ ] **Biciklis sisak** ◐ – kész a sisak mindhármuknak (`setHelmet(rig, on)` az `outfit.js`-ben: a sapka helyett; Petya sötétszürke,
  Angi rózsaszín, Petyus sárga); a bicikliző járókelőkön már rajta van. Amint a család biciklire ül (2. fejlesztési lépés), bekapcsoljuk.
- [x] **Szélesebb töltés** ✅ – a gát teteje 4,5 m (`DIKE.z0…z1`), az aszfalt csak `path0…path1`, mellette füves padka; a padok a
  folyó felőli padkán állnak, a folyó felé nézve.
- [x] **Élet a pályán** ✅ – `life4.js`: 5 biciklista a gáton (sisakban, jobbra tartanak, csengetnek, lassítanak, kikerülik, aki
  útban van, köszönnek; a pálya szélén a ködben megfordulnak), 2 túrázópár az erdei ösvényen oda-vissza (köszönnek, Petyus előtt
  megállnak), 3 horgász (a két stég végén és a parton: úszó, kapás, kirántott hal; ha Petyus szaladgál, pisszegnek), 3 falatozó a
  büfé rönkasztalainál; a büfé mellett udvar 3 rönkasztallal és padokkal (`KIOSK_YARD`, `LOG_TABLES`), biciklitároló, szemetes.
- [x] **Az autók a parkolóhelyeken** ✅ – a felfestés és az autók egy helyről számolnak (`BAY`, `BAYS` a `layout.js`-ben): minden
  autó egy állás közepén áll (a családi kombi a harmadikban), nem a vonalon.
- [x] **A büfé a folyó felé néz** ✅ – `KIOSK.rot = π`: a pult és a ponyva északra, az ösvény és a Duna felé; a murvás tér a pult
  előtt, a gátról lejövő ösvény a büfé mellett (`KIOSK.pathX`), a kémény füstje és a szemetes is a forgatással együtt került helyre.
- [x] **Több fa, a szántóföld körül is** ✅ – sűrűbb ártéri erdő (400 elem a 260 helyett); a szántó körül fasorok (`treeRow` a
  `world4.js`-ben): a dűlőút mentén (két bejárattal), a nyugati és a keleti szélén aljnövényzettel, középen egy fasor sövénnyel,
  a déli szélén (a kamera felől) csak bokrok és alacsony fák; magányos tölgyek a földön.
- [x] **Büfés bácsi** ✅ – `fryer4.js`: nagy pocak, szakáll, bajusz, piros baseballsapka, kötény; a büfé melletti szabadtéri
  sütőpultnál (`FRY_STAND` – a bódéban a tető és a ponyva alatt nem látszana) felváltva halat forgat a sütőlapon (sistereg) és sült
  krumplit ráz az olajsütőben (gőz); a kéményből füst száll; ha Petyus a közelben van, kiszól. A pult fölött „HALSÜTŐ” tábla.
- [x] **A horgászok átadják a fogást** ✅ – minden második hal után a horgász felkel, a parton és a horgászcsapáson (`ANGLER_PATH`)
  elviszi a halat a büfé melletti nagy haltartó teknőhöz (`FISH_TUB`); a bácsi elé megy, átveszi, a teknőbe dobja, majd mindketten
  visszamennek. A teknőben a halak úszkálnak, időnként felugranak (csobbanás). Egyszerre egy horgász visz halat (`requestDelivery`).
- [x] **Nyitójelenet** ✅ – `intro4.js`: a fekete kombi a tetőcsomagtartón három biciklivel a dűlőúton begurul, tolatva beáll az
  állására; kiszállnak, apa egyenként leszedi a bicikliket (Angié a málnaszínű kosaras, Petyusé a kis sárga, apáé a kék), mindenki
  megkapja a sajátját, sisakot vesznek; Enter / Kihagyás → a végállapot. Utána a játékban tolják a biciklit (`holdBike`,
  `pushPose`) – a felülés és a tekerés a 2. fejlesztési lépés.
- [x] **A nyitójelenet végén nincs ugrás** ✅ – a jelenet végén mindenki a saját biciklijét tolja a játék kezdőhelyére (Petyus
  elöl, apa és anya mögötte), és onnan folytatódik a játék; csak átugráskor (Enter / Kihagyás) kerülnek oda egyből.
- [x] **A biciklik sorrendben jönnek le a tetőről** ✅ (2026. 12. 15.) – a tartón kívülről befelé állnak abban a sorrendben,
  ahogy apa leveszi őket (anyáé a kocsi bal oldalához legközelebb, középen Petyusé, belül apáé: `FAM` az `intro4.js`-ben).
- [x] **A nyitányban senki sem megy át a másikon, a biciklijén vagy az autón** ✅ (2026. 12. 15.) – a gazdája apa mellé áll
  (`HAND`), a bicikli egyenesen a kezébe ereszkedik (`heldSpot`, nincs a földön álló, útban lévő bicikli); a többiek nyugatabbra
  várnak (`WAIT`); a biciklit mindenki az autó orra előtt (`LANE_X`) a saját kezdőhelyére tolja, egymás után, külön sávon; a
  sisak már ott kerül fel. Ellenőrizve: a jelenet végigléptetve a testek, a biciklik és az autó közt nincs átfedés.
- [x] **A csónak élei zártak** ✅ (2026. 12. 15.) – a csónak teste (`makeRowingBoat` a `river4.js`-ben) újraépítve: az
  oldalfalak a fenékre állnak, és a peremig érnek, a tat lapjába futnak; az orr egymásba lógó lépcsőkben keskenyedik az
  orrtőkéig – nincs él, ahol két lap csak összeér.
- [x] **Hulló levelek és szél** ✅ (2026. 12. 15.) – `leaves4.js`: a fákról (`BIKE.trees`) Petyus környékén levelek válnak le,
  pörögve, libegve hullanak; a szél (`WIND`: lassan forduló irány, 8–20 mp-enként 2–4 mp-es széllökés – hang: `windGust`)
  sodorja őket; a földön egy darabig megmaradnak, egy erős lökés tovább görgeti vagy felkapja őket; a vízen úsznak, a folyó
  viszi őket. Egy `InstancedMesh` (asztalon 240, mobilon 150, minimális minőségben 70 levél).
- [x] **Szélesebb Duna** ✅ (2026. 12. 15.) – a pálya északi széle −40 helyett −54 (`BOUNDS.z0` a `layout.js`-ben): a víz
  13,5 helyett 27 m széles a ködfalig; a sétahajó beljebb, a folyó közepe felé jár (`bankZ − 13`).
- [x] **A büfé pultján nem lehet átmenni** ✅ – a büfé modelljének ütközője csak a bódé volt; a kiálló pult is ütközőt kapott
  (`buildKiosk` a `world4.js`-ben).
- [x] **Fel lehet szállni a biciklire** ✅ – E: fel / le, tekerés, kanyarodás, csengő, a felület szerinti gurulás; a szülők is
  felülnek és biciklin követik (`ride4.js`, lásd „A biciklizés”).
- [x] **Belső nézetben látszik a test és a bicikli** ✅ – a 4. részben belső nézetben Petyus teste látható marad, a feje (és a
  sisak) eltűnik, a szem az arca elé kerül: lefelé nézve a karja, a kormány, a bicikli.
- [x] **A bicikli felülnézetben nehezen kormányozható** ✅ – hiba volt: a kanyarodás korlátja (rad/s) után a fordulást még egyszer
  csillapította a kód, így alig ~0,5 rad/s-mal fordult. Most a korlát egyenesen az irányra hat: lassan ~4 rad/s (szűk kanyar),
  gyorsan ~2,5 rad/s (tágabb ív); a kanyarban Petyus és a bicikli bedől (`ride4.js`).
- [x] **A nyitójelenetben a lábak és apa feje kilógott az autóból** ✅ – az ülők talpa az út szintjén volt (az autó padlója
  alatt), apa pedig az autóban állt fel (a feje a tetőn át). Most a padlólemezen ülnek (`CAR_FLOOR`), és kiszálláskor ülve
  csúsznak ki az ajtón, kint állnak fel (`slideOut` az `intro4.js`-ben).
- [x] **Fel lehet menni a kilátóba** ✅ – a 3. rész kilátójának járható deszkái (`BIKE.decks`: két lépcsősor, pihenő,
  kilátószint; `deckStep`, `levelAt` az `ep4.js`-ben), csak a négy oszlop ütköző; fent a tető áttetsző, Petyus kiszól. A
  biciklit a lépcső aljánál hagyja, lefelé jövet visszaveszi; a szülők a lépcső aljánál várnak. Biciklivel nem lehet felmenni.
- [x] **Madarak: gólyák, sirályok** ✅ – `fauna4.js`: 14 sirály (köröz a folyó fölött, leszáll a vízre és a stégek cölöpjeire,
  rikolt), 6 gólya a szántón (lépked, csipeget; ha Petyus közel ér, felszáll, vitorlázik, máshol leszáll) és egy gólyapár a
  faluszéli villanyoszlop fészkében (kelepel – `STORK_NEST`), 10 vadkacsa a nádas szélén (úszik, bukózik, hápog), 7 varjú a
  szántón. Hangok: `gullCry`, `storkClatter`, `quack`.
- [x] **Sűrű nádas** ✅ – nyolc nádfolt a part mentén a sekély vízben (`REED_BEDS`, `buildReedBeds`): sűrű, 1,5–2,5 m-es
  szárak, bugák, itt-ott gyékény.
- [x] **Részletesebb halak** ✅ – `fishModel` (`river4.js`): fej, mélyebb törzs, sötét hát, világos has, hát-, farok- (villás),
  mell- és farokalatti úszó, kopoltyú, oldalvonal, szem; fajták: ponty, keszeg, hekk, csuka (pöttyös), harcsa (bajusszal) és
  a sült hal (aranybarna, morzsás). Ezt használja a teknő, a sütőlap és a horgászok fogása.
- [x] **Halak a folyóban** ✅ – kis halak rajokban a part közelében (ha valaki a vízbe gázol, szétrebbennek), nagy pontyok,
  csukák, harcsák mélyebben; időnként egy nagy hal kiugrik (csobbanás, gyűrűző víz).
- [x] **Csónak és kis hajó** ✅ – egy zöld csónak a csónakos bácsival (evez, megáll, pecázik), és egy kis fehér-kék sétahajó
  kabinnal, utasokkal, zászlóval, habzó nyommal és kürttel – fel-alá jár (a komp kötele előtt megfordul). Hangok: `shipHorn`,
  `shipEngine`.
- [x] **Még mindig kilógtak a fejek a kocsiból** ✅ – menet közben a jelenet nem animálta a szereplőket, így az ülő póz sosem
  állt be: az autóban álltak (apa sapkája 2,36 m-en, a tető 1,8 m-en). Most a `seatAll` minden képkockán beállítja az ülő
  pózt; apa 8 cm-rel lejjebb ül (magas, sapkában). A fejek teteje: apa 1,73, Angi 1,64, Petyus 1,55 m.

### Felvéve: 2026. 12. 09.

- [x] **A csónakos nem fogta az evezőt** ✅ – a keze most a lapátok nyelén van: egyszerű inverz kinematika (`src/ik.js` –
  `reachArm`, `solveIK`: a kar szögeit a végpont valódi helyzetéből igazítja); a doboz-figurának nincs könyöke, ezért a
  teste előre-hátra dől, amíg a keze eléri a nyelet (`holdOars` a `river4.js`-ben). Pecázáskor a bot végét fogja.
- [x] **Bárhol le lehet támasztani a biciklit** ✅ – F (tolás közben): letámasztja ott, ahol áll (kitámasztva, megdöntve); E a
  közelében – újra tolja. Ilyenkor apa és anya is letámasztja a magáét egy szabad, száraz helyre a közelében (`freeSpot`), és
  gyalog jönnek; ha visszaveszi, ők is visszamennek a sajátjukért (`park4.js`: `parkBike`, `takeBike`, `parentPark`).
- [x] **A biciklin a kormányt fogják** ✅ – a kezek a markolaton, IK-val (`onTheBike` a `life4.js`-ben – a család és a
  biciklisták is); a kormány magasabb és szélesebb lett (`makeBicycle`: `barY`, `grips`). Toláskor a bal kéz a közeli markolaton.
- [x] **A láb a pedállal együtt mozog** ✅ – a talp a pedálon (IK: `reachLeg` – a csípő és a térd szöge), a pedál a hajtókarral
  körbejár; a boka is dolgozik.
- [x] **Nem lehet a vízbe bemenni** ✅ – se gyalog (a part mentén csúszik, „Hű, de hideg a víz!”), se biciklivel (megáll):
  `wetAt` a `park4.js`-ben, a `ridePetyus`-ban ugyanígy.
- [x] **Felhők az égen** ✅ – a közös `clouds.js` (24 felhő a pálya fölött).
- [x] **A belső nézetben látszik Petyus teste – minden pályán** ✅ – a 3. részben is (`setFpsSource({ body: true })`, az
  avarkupacból kiugorva is), a 2. részben is (`fpsBody` az `ep2.js`-ben: a fej összezsugorodik, a szem az arc elé kerül).
- [x] **Le lehet ülni a padokra** ✅ – gyalog E a gát padjai és a büfé szabad rönkpadjai mellett (`seatNear`, `sitOn`); a
  biciklit a pad mellé támasztja, a szülők mellé ülnek, ha van hely; E – felállás.
- [x] **Több ember a parton** ✅ – `shore4.js`: öt sétáló a víz és az erdő közti sávban (köszönnek, megvárják Petyust), egy
  néni a kutyájával (ugat), egy pár plédon, nagypapa és unokája kavicsot dob (csobbanás, vízgyűrű), egy fotózó néni.
- [x] **Traktor és kukoricatörők** ✅ – `farm4.js`: kukorica a szántó keleti felén (példányosított szárak, `CORN`), a déli
  szélén letört sáv; piros traktor pótkocsival lassan halad benne, négy ember töri a csöveket és bedobja (repülő csövek, a
  kupac nő), a sor végén a traktor visszamegy a kukorica északi szélén; ha Petyus elé áll, megáll és dudál. Hang: `tractor`.
- [x] **Gólyák a parton is** ✅ – négy gólya gázol a sekély vízben / lépked a parton (`shore: true`, `shoreSpot`).
