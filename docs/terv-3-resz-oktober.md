# 3. rész (Október – Túra a szurdokban): terv

Petyus és apa (Petya) túrázik egy szurdokvölgyben, a Rám-szakadék hangulatára: patakparti ösvény, lépőkövek, erdei tisztás a
büfével, via ferrata egy sziklafalon, a fennsíkon kilátó. Angi csak telefonon lesz hallható.

**Állapot:** ✅ a helyszín (bejárható pálya, mozgás, apa követése, hangok, zene, túraruha, állatok, túrázók, parkoló a fekete kombival, filmes nyitány, büfé, fa WC, erdei gegek: kakiló túrázók, lekakiló varjú, a kilátó távcsöve) · ◐ a 10 csibészség megtervezve, kész: 1. Béka a budiban, 2. Mókus a hátizsákban, 3. Apa a sárban, 4. Patakgát, 5. Avarszörny, 6. Pogácsatolvaj, 7. Visszhang, 8. Amíg apa telefonál, 9. Fordított túratábla, 10. Apa a via ferratán (mind a 10); Angi első telefonhívása; a napló és a csillagok működnek · ✅ megnyitás: csillag nélkül, a végleges változatban is (nincs csibészségpont-feltétel).

## Röviden

- **Helyszín:** egyetlen szabadtéri pálya (120 × 90 m, `src/ep3/layout.js`): a parkoló (DNy, a családi fekete kombi) → erdei ösvény → háromszor át a
  patakon → tisztás (rönkasztalok, rönkpadok, tűzrakó, faházikós büfé, virágok) → a sziklafal alja → via ferrata → sziklás
  fennsík (9 m) → kilátó (ÉK).
- **Napszak:** egy októberi délután (napos, meleg színek).
- **Csibészségek:** 10 (terv lent; egyik sincs még kész) – a tisztáson 4, a patak és az ösvény mentén 3, a sziklafalnál, a fennsíkon és a kilátóban 3.
- **Szereplők:** Petyus (irányítható), Petya (a nyomában jön) – mindketten túraruhában –, a büfés néni, túrázók (párok, család, idősek, fiatalok), piknikező család; állatok: madarak, békák, mókusok; Angi csak telefonon (később).
- **Nézet:** a megszokott izometrikus, Q / R-rel forgatható; a kamera követi Petyus magasságát.

## Pontozás és csibészség-napló

Mint az 1. és a 2. részben: csibészségenként legfeljebb 3 csillag (★ teljesítés, ★★ / ★★★ mérhető eredményért, a legjobb
számít), összesen ⭐ 30. Saját lista (`MISCHIEFS3` a `mischief.js`-ben) és mentés (`petyus.r3.csibeszsegek`); a napló (📒 / N)
a 3. részben is megnyílik, az elvégzettek csillagokkal, a hátralévők „???” + tipp. ⭐ x/30 a HUD-on és az októberi csempén.
Megnyitás: összesen **25 ★** után az 1–2. részből (`need: 25, from: 2` az `EPISODES`-ban; zárva „🔒 25 ⭐ kell (most: x)”); fejlesztői szerveren mindig nyitva.

| # | Csibészség | Helyszín | ★ | ★★ | ★★★ | Tipp a naplóban | Állapot |
|---|---|---|---|---|---|---|---|
| 1 | Béka a budiban | patakpart → fa WC | a béka megijeszti a WC-ben ülőt | rázártad az ajtót: összedől a budi | apa nem látta, ki zárta be | „A patakparton brekeg valaki… a budiban is jól mutatna.” | ✅ |
| 2 | Mókus a hátizsákban | büfé → tisztás | egy mókus bemászik apa hátizsákjába | apa legalább 3-szor körbepörög | 5 pörgés: a mókus elviszi apa szendvicsét a fára | „A mókusok imádják a pogácsát. Vajon apa hátizsákját is?” | ✅ |
| 3 | Apa a sárban | ösvény, sáros foltok | apa sárba lép | beragad a bakancsa, fél lábon ugrál | beleül a sárba | „Apa mindig pont ott lép, ahol te.” | ✅ |
| 4 | Patakgát | patak, egy átkelő | felépül a gát, a víz ellepi a köveket | egy túrázó vizes lesz | apa is vizes lesz | „Pár nagyobb kő a mederben… és a víz szintje megemelkedik.” | ✅ |
| 5 | Avarszörny | avarkupacok az ösvény mellett | egy túrázót megijesztesz | 3 különböző embert | apát: „MEGADOM MAGAM!” | „Egy avarkupacban kényelmesen el lehet bújni.” | ✅ |
| 6 | Pogácsatolvaj | büfé | 1 pogácsa lebukás nélkül | 3 pogácsa | 5 pogácsa | „A büfés néni néha háttal áll – a teafőzőnél.” | ✅ |
| 7 | Visszhang | kilátó | kiáltasz, felel a visszhang | felrebben a madárraj | lent mindenki visszakiabál | „A kilátóból messzire hallatszik minden.” | ✅ |
| 8 | Amíg apa telefonál | tisztás → via ferrata → kilátó | felérsz a via ferratán, amíg apa beszél | integetsz a kilátóból | visszaérsz, mielőtt leteszi | „Ha anya hívja apát, az hosszú beszélgetés…” | ✅ |
| 9 | Fordított túratábla | túratábla (parkoló) | egy csoport rossz felé indul | egy csoport a patakba gyalogol | három csoport tanakodik a táblánál | „A túratábla nyila elfordítható…” | ✅ |
| 10 | Apa a via ferratán | a sziklafal | apa elindul felfelé | félúton megdermed, te bátorítod | felér, a túrázók megtapsolják | „Fentről könnyű csúfolódni: »Csak nem félsz, apa?«” | ✅ |

---

## 1. Béka a budiban  ✅ kész

- **Megvalósítás:** `frogwc.js` – a béka a kézben (`me.carry`, a bal kezében vergődik), elengedés a budiban (`OUT.onFrogDrop`,
  `OUT.frogIn`) vagy bárhol (F – visszaugrál a partjára: `freeFrog`); a brekegés a túrázó leülése után 10 mp-cel (`OUT.occupantT`);
  rázárás nélkül `wcEvent('panic')` (kirohan) és `award('r3-budi', 1)`; rázárva jelenet: `cineStart`, rázkódás (`shakeOuthouse`),
  recsegés, sikítás, a négy fal és a tető ledől (`OUT.walls` – csuklópánt a talpukon, `setWalls`, `setRoof`), porfelhő, a falak
  ütközői kikapcsolnak, `wcEvent('flee')`, `award('r3-budi', 2, { seen })` (★★★: apa nem látta – `setOutLock` méri: 14 m-en belül
  és felé néz); a büfés néni az oldalajtón (`HIKE.kioskDoor`) kalapáccsal kijön, falanként visszaszögeli (`vendorTick`), és visszamegy.
  A túrázók WC-használata: `hikers3.js` (`wcSchedule`, `wcStep`: go → enter → sit → leave; rázárva `trapped`: dörömböl, 14 mp
  után kitöri), a fa WC: `outhouse3.js` (külső forgóretesz `setOutLock`, `OUT.occupant`, a falak külön darabok). Békafogás:
  `fauna3.js` (`frogNear`, `takeFrog`; lassan közelítve nem ugrik el, futásra igen).
- **Menet:** a patak partján E – béka elkapása (Petyus a kezében viszi: 🐸); a fa WC-ben F / E – a béka elengedése (a pad alá
  bújik). A túrázók időnként maguktól is használják a WC-t: bemennek, becsukják az ajtót, leülnek, egy idő múlva kijönnek.
  Ha valaki bent van és a béka is, Petyus kívülről **rá tudja zárni az ajtót** (az ajtónál Szóköz – retesz, kívül egy fa
  forgóretesz). ~10 mp múlva a béka brekegni kezd → bentről sikítás, kiabálás („BÉKAAA!!”, „Segítség!”). Ha az ajtó be van
  zárva, jelenet indul: a budi rázkódni kezd, recseg, majd nagy porfelhő közepette kidőlnek a falai – csak a pad marad, rajta a
  WC-n ülő túrázó (letolt nadrággal, rémült arccal). Felugrik és elrohan. Ezután a büfés néni kijön a büféből (ehhez a büfének
  ajtó kell, hátul vagy oldalt), kalapáccsal odasétál, és – kopácsolva, porfelhőben – újra összeszögeli a budit.
- **Poén:** a pucér meglepetés a kidőlt falak között; a büfés néni rutinja („Már megint…”), mintha ez naponta megtörténne.
- **Mire épül:** `outhouse3.js` (ajtó, retesz, pad; a falak külön darabok legyenek, hogy ki tudjanak dőlni), `fauna3.js`
  (békák – elkapható példány), `hikers3.js` (egy túrázó elindul a WC-hez, bemegy, ül), a büfés néni mozgatása (`Actor.walkTo`),
  porfelhő (`spawnFx`, `poof`), hang: brekegés, sikítás, recsegés, dőlés, kalapálás (`sfx`).
- **Csillagok:** ★ a béka megijeszti a WC-ben ülőt · ★★ rá is zártad az ajtót: a budi összedől · ★★★ közben apa nem látta,
  hogy te zártad be (apa messze volt, vagy háttal állt).

## 2. Mókus a hátizsákban  ✅ kész

- **Megvalósítás:** `dadscenes.js` – a büfében E: pogácsa a kézbe (`me.carry = { kind: 'pogacsa' }`, `move3.js` `kiosk`; F – megeszi);
  apa mögött (közelről nem fordul Petyus után) F – morzsa a zsákba (`DS.bait`); a legközelebbi földön lévő mókus (`squirrelNear`,
  `takeSquirrel`) odaszalad, felmászik, eltűnik a zsákban (a zsák vonaglik); apa pörög (2 kör + Petyus minden kiáltása, Szóköz
  4,5 m-en belül, legfeljebb 6); <3: kiugrik (★), 3–4: kirázza (★★), 5+: elszédül, leül, leveszi a zsákot (`packOff` / `packOn`
  az `outfit.js`-ben), a mókus a szendviccsel fel a fára (`freeSquirrel`; ★★★). `award('r3-mokus', 1–3)`.
- **Menet:** a büfében pogácsát lehet kérni (E a pultnál – Petyus kezében: 🥐). Ha apa ül vagy áll (pl. a tisztáson, a via
  ferrata alján), mögé lopakodva F – pogácsamorzsa apa hátizsákjába. Egy közeli mókus megérzi, odaszalad, felmászik apára, és
  bebújik a hátizsákba.
- **Poén:** apa érzi, hogy valami mozog a hátán: pörögni kezd a saját tengelye körül, hogy meglássa („Mi mozog a hátamon?!”),
  végül leveszi a zsákot – a mókus pedig apa szendvicsével felszalad a fára, és onnan rágcsál.
- **Mire épül:** `fauna3.js` (mókusok: cél felé futás, fára mászás), apa követő AI (`followDad` – ilyenkor egy jelenet-állapot),
  a hátizsák (`outfit.js` – a mókus a hátizsák helyére kerül), egy egyszerű „egy tárgy a kézben” rendszer (`carry`).
- **Csillagok:** ★ a mókus bemászik a hátizsákba · ★★ apa legalább 3-szor körbepörög · ★★★ a mókus elviszi a szendvicset a fára.

## 3. Apa a sárban  ✅ kész

- **Megvalósítás:** `dadscenes.js` – `dadStepped` (a `followDad` minden lépése után): ha apa sétálás közben sáros cellára lép,
  jelenet: lassan → megáll, rázza a bakancsát (★); sietve (`speed ≥ 3`: Petyus messze előreszaladt) → beragad, fél lábon ugrál,
  rángatja, időnként kiabál Petyus után (★★, 13 mp után kiszabadul); közben Petyus 6 m-en belül Szóköz – „Apa, nézd, egy mókus!” → megfordul, megbillen,
  beleül a sárba (`sitTarget` alacsony üléssel, sárfröccs; ★★★). A sár a nadrágon marad (`setMuddy` az `outfit.js`-ben).
  `award('r3-sar', 1–3)`.
- **Menet:** apa Petyus nyomait követi (`followDad`, morzsa-ösvény). Ha Petyus a sáros folt **szélén** ugrik át (Szóköz),
  apa a nyomokat követve egyenesen belegázol.
- **Poén:** cupp-cupp… beragad a bakancsa: fél lábon ugrál, kirántja – a bakancs bent marad. A legjobb, ha egyensúlyát veszti,
  és fenékkel beleül. („Petyus!! Ezt szándékosan csináltad!” – „Én átugrottam, apa…”)
- **Mire épül:** `MUD` / `MAT.MUD` (`terrain.js`), `followDad` (a morzsák a sáron át vezetnek), apa pózai (fél lábon ugrálás, ülés a földön).
- **Csillagok:** ★ apa sárba lép · ★★ beragad a bakancsa (fél lábon ugrál) · ★★★ beleül a sárba.

## 4. Patakgát  ✅ kész

- **Megvalósítás:** `dam3.js` – mindhárom átkelőnél ~7 laza kő a partokon (`buildDam`, a parttól 1,5–3,4 m-re, nem az ösvényen,
  nem fa mellett); E – felvétel (`me.carry = { kind: 'rock' }`, két kézben – `frogwc.js`, 🪨 a HUD-on), F – lerakás (a vízbe:
  csobbanás). A gát helye a lépőkövek alatt, folyásirányban 1,8 m-re, keresztben 5 hely: 2 m-en belül F – a kő a gátba
  (`damAction`, `intoDam`, „(n/5)”). Kész gátnál (★) a víz 4 mp alatt 22 cm-t emelkedik a gát fölötti ~7 m-es szakaszon: a
  `T.water` cellái átíródnak (mindenki gázol ott, a középső lépőkövek víz alá kerülnek), külön vízháló emelkedik (`buildWater`
  egy csak az elárasztott cellákból álló rácsra). Túrázó a vízben → „Ez tegnap még nem volt itt!” (★★); apa → `setWet`, „Na most
  már mindketten vizesek vagyunk. Gratulálok.” (★★★; a bakancsa 150 mp alatt szárad). 2 perc múlva a gát átszakad (`breakDam`):
  a kövek a mederbe gurulnak (onnan újra felvehetők), a víz visszahúzódik. Hangok: `stoneClack`, `stonePlunk`, `waterRise`,
  `damBreak`.
- **Menet:** a patak partján nagyobb kövek vannak: E – felvétel, F – lerakás. A lépőkövek alatt 5 kő keresztben: a víz
  megemelkedik, és ellepi a lépőköveket.
- **Poén:** a túrázók csak gázolva tudnak átmenni („Ez tegnap még nem volt itt!”), apa is – végül ketten cuppognak vizes
  bakanccsal: „Na most már mindketten vizesek vagyunk. Gratulálok.”
- **Mire épül:** `terrain.js` (víz a mederben – helyi emelés), `terrainMesh.js` (víz háló frissítése), `hikers3.js` (átkelés:
  ha nincsenek kövek, gázolnak), `setWet` a túrázókra is (sötétebb lábbeli), `followDad`.
- **Csillagok:** ★ a gát felépül, a víz ellepi a köveket · ★★ egy túrázó vizes lesz · ★★★ apa is vizes lesz.

## 5. Avarszörny  ✅ kész

- **Megvalósítás:** `leaves3.js` – az avarkupacok helye `HIKE.leafPiles` (az erdőiek, és még legfeljebb 16 nagyobb kupac
  közvetlenül az ösvény mellett, 1,7–2,6 m-re – `world3.js`; méretük 1,4×, ill. 1,7×: kb. 1,7–2 m széles); E (1,3 m-en belül) –
  Petyus eltűnik, helyette nagyobb levélkupac (1,8 m széles, ~1 m magas) két pislogó szemmel a kamera felé (`me.hide`); amíg
  bent van, a kamera alacsonyabbról néz: felülnézetben laposabb szögből (~31° → ~25°), közelebbről és kicsit ránagyítva
  (`leafCam`; az előtte álló fák szinte eltűnnek – `G.camDir` az `occlude.js`-ben), belső nézetben a szem a kupac szélén,
  ~60 cm magasan (`fps3.js`); mozgás / E – kibújás; Szóköz – kiugrás (`burst`): „BÚÚÚ!”, repülő levelek,
  3 m-en belül mindenki megijed – a túrázók (`scareHiker` a `hikers3.js`-ben: a csoport megáll, hátraugrás, kéz fel, sikítás,
  a botos bácsi/néni elejti a botját, aztán felveszi; a gyerekek nevetnek: „Még egyszer!”). Elbújva a túrázók nem térnek ki
  előle és nem köszönnek; apa keresi („Petyus? Hová tűntél?”). Apa ijedtsége: `leafDadTick` (a `followDad`-ben) – felugrik,
  kéz fel: „MEGADOM MAGAM!!”, majd kéz a szívén: „Petyus! Majdnem szívrohamot kaptam!”. ★ egy ijedt túrázó, ★★ 3 különböző,
  ★★★ apa. Hangok: `leafRustle`, `leafBurst` (+ `boo`).
- **Menet:** az ösvény menti avarkupacokba (`leaf_pile`) E – bebújás (Petyusból csak a szeme látszik ki a levelek közül).
  Ha valaki elhalad mellette (3 m-en belül): Szóköz – kiugrás, levelek repülnek szét.
- **Poén:** a túrázók sikítanak, a bácsi elejti a botját, a kislány nevet. És apa, aki a nyomában jön: „MEGADOM MAGAM!” –
  vissza a 2. rész lepedős kísértetére (`ghost.js`).
- **Mire épül:** `voxels-hike.js` (avarkupac), `hikers3.js` (ijedt reakció: megtorpanás, hátraugrás), részecskék (levelek),
  apa reakciója (`dad`).
- **Csillagok:** ★ egy túrázót megijesztesz · ★★ 3 különböző embert · ★★★ apát is.

## 6. Pogácsatolvaj  ✅ kész

- **Megvalósítás:** `kiosk3.js` – a büfés néni állapotai (`KS.st`): `front` (10–18 mp, Petyus felé néz) → `turn` → `back`
  (5–7 mp: hátralép a teafőzőhöz – kis asztal az urnával a pult mögött –, teát tölt, gőz) → `peek` (0,9 mp: hátrapillant a
  válla fölött – figyelmeztetés) → `front`. A pultnál a Szóköz (`kioskKick`, a büfé E-je mellé): `back`-ben egy pogácsa a zsebbe
  (fordulónként egy; `award('r3-pogacsa', sorozat)`); `peek`-ben, szemből, vagy ugyanabban a fordulóban másodszor → lebukás:
  „Na de kisfiam!”, a sorozat elölről; ha apa 16 m-en belül van, jelenet: a néni szól neki, apa fizet („Mennyivel tartozunk?”),
  morog, vesz egy zacskóval: „Tessék, Petyus. Ne mondd, hogy sosem kapsz semmit.” Amíg tart, a néni nem fordul el.

- **Menet:** a büfés néni időnként hátat fordít (a teafőzőnél tölt, a hűtőbe hajol, a pogácsás tepsit hozza). Ilyenkor a pultnál
  Szóköz – egy pogácsa elcsenése. Ha meglátja: „Na de kisfiam!” – és apát szólítja meg (apa fizet, morog).
- **Poén:** a végén apa vesz egy zacskó pogácsát, és odaadja Petyusnak: „Tessék, ne mondd, hogy sosem kapsz semmit.”
- **Mire épül:** a büfés néni állapotgépe (háttal / szemben, figyelmeztető jel: fejfordítás előtt), a pult áruja (`buildCounterGoods`).
- **Csillagok:** ★ 1 pogácsa lebukás nélkül · ★★ 3 · ★★★ 5.

## 7. Visszhang  ✅ kész

- **Megvalósítás:** `echo3.js` – a kilátó tetején (`HIKE.lookoutY` + 3,2 m fölött, a deszkán) Szóköz: Petyus tölcsért formál a
  kezével (1 mp, `echoKidTick`), és kiált (hat kiáltás sorban: „HAHÓÓÓ!”, „APA HORKOL!” …); a visszhang háromszor felel
  (0,9 / 1,65 / 2,4 mp múlva), egyre halkabban és furcsábban („…horkol… orrrrkol…”) – nagy, lebegő, betűnként hullámzó
  felirat a kép mélyén (`CAM_FWD` felé, belső nézetben a nézés irányában; `echoText`: felszáll, ritkul, elmosódik, elhalványul),
  körülötte táguló hanghullám-gyűrűk (`wave`, a kiáltásnál Petyus körül is), Petyus hangja (`sVoice`) és a visszhang zengése
  (`sfx.echoCall` a kiáltásra, `sfx.echoBack(i)` – egyre mélyebb, halkabb csengés) onnan szól. A 30 m-en belüli madarak felrebbennek (`scareBirds` a `fauna3.js`-ben;
  a kilátónál 8 madár). Ha 25 mp-en belül harmadszor kiált: a kilátó 60 m-es körében a túrázók felnéznek és öklüket rázzák
  (`applaud(…, 'shout')` a `hikers3.js`-ben), a büfés néni és apa is visszakiabál. Kiáltásonként egy pontozás, a visszhang
  végén.
- **Menet:** a kilátó tetején Szóköz – kiáltás („HAHÓÓÓ!”); a szurdok visszhangja kétszer-háromszor visszafelel – egyre
  furcsábban: „…apa horkol… horkol… orrrrkol…”. A kiáltástól a környéken felrebbennek a madarak, a lenti túrázók felnéznek.
- **Poén:** a harmadik kiáltásra lentről mindenki visszakiabál („CSEND LEGYEN!”), a büfés néni a pult mögül („Ki kiabál?!”), apa
  pedig a via ferrata aljáról: „Petyus, ne szégyeníts meg!”
- **Mire épül:** kilátó (`HIKE.decks` – a kilátószint), `fauna3.js` (madarak felrebbenése távolról is), `hikers3.js` (felnézés, bekiabálás),
  hang: visszhang (késleltetett, halkuló ismétlés – a hangmotorban `delay` / zengetés).
- **Csillagok:** ★ kiáltasz, felel a visszhang · ★★ legalább 5 madár rebben fel egy kiáltásra · ★★★ lentről mindenki visszakiabál.

## 8. Amíg apa telefonál  ✅ kész

- **Megvalósítás:** `phone3.js` – ha Petyus és apa 20 mp-ig a tisztáson van (más jelenet nélkül; utána 150 mp-enként újra),
  csörög apa telefonja (`sfx.phoneRing`); apa előveszi, a tisztás szabad rönkpadjai közül a sziklafalnak leginkább háttal állóra
  ül (`pickBench`; ha már ül, marad), a telefon a fülénél – azon a kezén, amelyik a kamera felé esik (`earSide`; a túlsó fülnél a
  feje eltakarná) –, a póz a csuklóra illesztve (`posePhone`), a nagyobbra szabott, piros tokos, világító kijelzős telefon a
  kézcsonton, kissé előre-felfelé kilógva (`holdPhone`); a másik kezével gesztikulál. A hívás **120 mp** (a tervezett 60 helyett: a via ferrata és a
  kilátó oda-vissza ennyi idő alatt futva fér bele), a HUD-on 📞 visszaszámlálás és a megszerzett ★. A beszélgetés: apa sora,
  majd Angié hanghatás-buborékként a telefonból, halk `sVoice`-szal (`TALK`); ha Petyus épp a falon van: „…és Petyus?” –
  „Itt van mellettem. Végig itt volt!”. A kilátó tetején Szóköz – integetés (`phoneAction`, `phoneKidTick`: két kar a
  magasban) – apa: „valami gyerek integet a kilátóból… Nem, nem Petyus”. Ha Petyus fent járt, és 2,6 m-re visszaér apához, apa
  azonnal leteszi („Mit lihegsz így?”); ha lejár az idő, és nincs ott: „Petyus?! …PETYUS!!”. Hívásonként egy pontozás. Közben
  apa követése szünetel (`phoneDadTick` a `followDad` elején), a mókus és a sár (`dadSceneAction`) és a varjú nem jön, a B-re
  „Psszt! Anyáddal beszélek!”.
- **Menet:** valamikor a tisztáson **Angi felhívja apát** (csengőhang, apa leül, „Szia, drágám!”). A beszélgetés kb. 60 mp,
  apa közben nem figyel (háttal ül, gesztikulál). Ennyi idő alatt Petyus elszökik: fel a via ferratán, a kilátóba, onnan
  integet, majd vissza – mielőtt apa leteszi.
- **Poén:** a telefonbeszélgetés apa oldalról hallatszik: „Igen, minden rendben… Nem, nem lett vizes… Petyus? Itt van mellettem,
  végig itt volt.” – miközben Petyus éppen a sziklafalon lóg. Angi csak a telefonból szól (a hangja kicsiben).
- **Mire épül:** Angi telefonhívása (a rész terve szerint: csak hang), apa „telefonál” állapota (`followDad` szünetel), egy
  időzítő a HUD-on, a via ferrata és a kilátó (`move3.js`).
- **Csillagok:** ★ felérsz a via ferratán, mielőtt apa leteszi · ★★ integetsz a kilátóból · ★★★ vissza is érsz apa mellé, mielőtt leteszi.

## 9. Fordított túratábla  ✅ kész

- **Megvalósítás:** `signs3.js` – a túratábla tetején sárga irányjelző nyíl (piros-fehér-piros jelzéssel), E – elforgatás:
  az ösvény → a parkoló → a patak felé (`SG.state`), apa 10 m-en belül rászól. A `hikers3.js` horgai (`hikerHooks`): a
  túrakezdéshez érő csoport rossz nyílnál `ponder` – a tábla előtt félkörben áll, két tagja felváltva vitatkozik, a gyerek
  nyűgös, a botos bácsi a nyílra mutat (12–15 mp; ha közben újabb csoport érkezik, mindenki tovább vár) –, aztán `astray`: a nyíl
  szerint körbe a parkolóban, vagy az erdőn át (`findWay` a `move3.js`-ből: kerülő, A* rácson) a patak egy lépőkő nélküli pontjáig,
  bele a vízbe; ugyanazon az úton vissza, és indulnak az ösvényen. A tagok egymás után indulnak (`m.hold`).
  ★ egy csoport rossz felé indul · ★★ egy csoport a patakba gyalogol („Hé! Itt nincs is híd!”) · ★★★ egyszerre három csoport tanakodik.
- **Eltérés a tervtől:** a sárba nem visz a nyíl (a sár az ösvényen van – oda a helyes irány is vezet).

- **Menet:** a parkolónál álló túratáblán E – a nyilak elforgatása. A tábla mellett elhaladó túrázócsoportok a nyíl szerint
  indulnak – rossz felé: körbe a parkolóban, a sárba, vagy egyenesen a patakba (lépőkövek nélkül).
- **Poén:** a csoportok a tábla előtt tanakodnak, térképet forgatnak, vitatkoznak („Biztos, hogy erre?” – „A tábla szerint!”),
  a bácsi a botjával a nyílra bök. Apa közben: „Petyus, nem nyúlunk a táblához!”
- **Mire épül:** `hikers3.js` (a csoportoknak egy mellékútvonal a sávjuk mellett), `voxels-hike.js` (túratábla elforgatható nyíllal),
  a sár és a patak (`MUD`, gázolás).
- **Csillagok:** ★ egy csoport rossz felé indul · ★★ egy csoport a patakba gyalogol · ★★★ egyszerre három csoport tanakodik a táblánál.

## 10. Apa a via ferratán  ✅ kész

- **Megvalósítás:** `ferrata3.js` – a via ferrata tetején (Petyus 4,5 m-en belül, apa lent vár: `dadSt.waiting`) Szóköz: a
  csúfolódás; apa felnéz, odamegy a létra aljához, bekattint, és lassabban mászik, mint Petyus (0,55 m/s – a `move3.js`
  közös `railAt`, `climbPose`, `makeLanyards` függvényeivel, saját kantárral). A pihenőpárkány közepén megdermed (`hug`:
  széttárt karok a sziklán, remegő térd, `sfx.shiver`), és motyog; ha Petyus a tetején Szóközt nyom, indul a bátorítás:
  ütemenként (1 mp) egy gomb ← ↑ → a dekázás felületén (`#juggle`, a gombokat a `G.jugAlt` tereli ide – `jugPress`,
  `input.js`), ±0,22 mp-es ablak; 6 jó ütem → apa végigmászik, rossz / korai / késő → visszacsúszik 0,35 m-t, 3 hibánál
  feladja (25 mp bátorítás nélkül is). Fent: „Pff. Gyerekjáték.”, remegő térd; 30 mp-en belül (az indulástól) a 28 m-en
  belüli túrázók megállnak és tapsolnak (`applaud` a `hikers3.js`-ben, `sfx.applause`), a büfés néni füttyent
  (`sfx.wolfWhistle`). Utána apa lemászik, és lent vár tovább. Amíg tart, apa követése szünetel, a varjú nem célozza
  (`ferrataOn`), a B-hívás nem hat.
- **Menet:** apa a via ferrata alján vár. Ha Petyus fent van, Szóköz – lekiabál: „Apa, gyere fel! Csak nem félsz?” Apa
  sértődötten elindul a létrán. Félúton megdermed, átöleli a sziklát („Nem nézek le! Nem nézek le!”). Ilyenkor Petyus fentről
  bátoríthatja: a megjelenő gombokat ütemre kell nyomni (mint a dekázásnál), és apa minden jó ütemre feljebb lép.
- **Poén:** apa félelme és büszkesége; ha felér, a túrázók lentről megtapsolják, a büfés néni füttyent – apa pedig úgy tesz,
  mintha semmi sem történt volna („Pff. Gyerekjáték.”), miközben remeg a lába.
- **Mire épül:** `move3.js` (a via ferrata útja apára is), a dekázás ritmusjátéka (`juggle.js` – a gomb-megjelenítés és ablak),
  `hikers3.js` (taps), apa pózai a falon.
- **Csillagok:** ★ apa elindul felfelé · ★★ félúton megdermed, és te felbátorítod a tetejéig · ★★★ 30 mp-en belül felér, és megtapsolják.

---

## Közös hozzávalók a csibészségekhez  ⬜

- **Egy tárgy a kézben** (`carry`): béka, pogácsa, kő – E felvétel, F lerakás / elengedés / odaadás (a 2. rész gombjai).
- **A túrázók WC-használata**: időnként egy túrázó leválik a csoportjáról, bemegy a budiba, becsukja az ajtót, leül, majd kijön
  és visszamegy (a csoport megvárja).
- **A büfé ajtaja**: a büfés néni ki tud jönni a büféből (a hátsó vagy oldalsó falon nyíló ajtó; jelenetekhez: kalapálás,
  bekiabálás), és vissza tud menni.
- **Kívülről zárható WC-ajtó**: forgóretesz kívül is (1. csibészség).
- **Apa jelenet-állapotai**: telefonálás, sárban ragadás, mászás – a követés ilyenkor szünetel.
- **Napló, csillagok**: `MISCHIEFS3`, `award(id, érték, extra)`, a HUD ⭐ x/30, a napló megnyitása a 3. részben is.

## A domborzat  ✅ kész

- **Megvalósítás:** `src/ep3/terrain.js` (tiszta számítás, Node-tesztekkel: `tests/ep3/`) – 0,5 m-es oszlopok, 0,25 m-es
  lépcsőkben: hullámzó erdőtalaj, a patak völgye (a mederben −1,2 m, 20 cm víz), sík tisztás, földút az ösvényen, a fennsík
  függőleges sziklaperemmel; `canStep` (legfeljebb 0,5 m-es lépés), `jumpTarget` (1 m előre, 0,6 m fel), `moveStep` (falnál
  csúszik). A hálók: `terrainMesh.js` (összevont tetők, sávos sziklafalak, 32 m-es darabok; áttetsző, hullámzó víz).

## A pálya berendezése  ✅ kész

- **Megvalósítás:** `src/ep3/world3.js` `buildHike()` és a „Túra” kellékei a `src/voxels-hike.js`-ben (őszi lombos fák, bokrok,
  sziklák, lépőkövek, kidőlt rönkök, avar, gombák, rönkpad, rönkasztal, tűzrakó, büfé, túratábla, létra, kapaszkodó vas,
  kötéltartó, pihenőpárkány, via ferrata tábla, láncoszlop, kilátó és a teteje). Az erdő a minőségszint szerint ritkul; a kamera felőli sávban (az ösvénytől délkeletre) nincs fa, hogy
  ne takarja Petyust.
- **Ködös pályaszél:** a pálya határán túl a talaj 24 m-en át folytatódik (`buildRim` a `terrainMesh.js`-ben: a szélső cellák
  magasságán, nyugodt színnel, a patak vize is kifut), északon és nyugaton fák, délen és keleten – a kamera felől – csak
  alacsony bokrok (`buildRimForest`). A köd (`edgeFog` az `fps3.js`-ben: a three köd-shaderdarabjai felülírva) a határtól
  1,5 m-rel beljebb kezdődik, és 17 m-rel kívül teljes – a színe az égé, így a pálya széle beleolvad a ködbe, felülnézetben
  és belső nézetben is.

## Mozgás és apa  ✅ kész

- **Megvalósítás:** `src/ep3/move3.js` – járás, futás, gázolás (lassabban, csobbanva), a lépőkövek tetején szárazon; Szóköz:
  ugrás (a közeli kőre igazít); E: mászás a via ferratán (W / S), leülés a rönkpadra, a büfé; a kilátóra felsétál (a lépcsők,
  a pihenő és a kilátószint járható deszka: `HIKE.decks`, `levelAt`, `deckStep`); apa Petyus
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
  az ugrást, a mászást is követi, ülve lejjebb van; távolban köd – felülnézetben nincs, a köd mindig megvan, csak a távolsága változik). A kamera nem mehet a
  sziklába: a körülötte lévő 3×3 cellából a szemmagasságnál magasabbak 0,24 m-re kitolják (`keepOutOfRock`).

## A fa WC  ✅ kész

- **Megvalósítás:** `outhouse3.js` – deszkabudi a tisztás nyugati szélén (`OUTHOUSE`, a talaja sík, fák nem nőnek rá),
  féltető, szív alakú kivágás az ajtón; az ajtó nyílik-csukódik (E; csukva az ütközője zár), bent pad lyukkal és fedéllel:
  E – leülés (fedél fel, felálláskor le), Szóköz – pisilés a 2. rész `pee.js`-ével (a WC-objektum adja a méreteket: `dims` –
  lyuk, a pad mint „ülőke”, magasságok; a `pee.js` már nem függ a lakástól: az otthoni WC-t az `ep2.js` állítja be –
  `setHomeToilet`); bent a tető eltűnik, a kamera felőli falak és az ajtó áttetszők; a HUD-on „A fa WC”.
- **A nyitány csúszása:** lassítás helyett a második kő szélén megbillen (szélmalomként forgó karok), aztán oldalra lerepül –
  a levegőben kapálózik, rugdalózik, hátradől –, és csobban.

## Erdei gegek  ✅ kész

Nem csibészségek (nincs értük csillag), csak a hangulathoz: maguktól történnek az erdőben.

- **Megvalósítás:** `gags3.js` (`buildGags`, `gagsTick` – a nyitányban is, `gagDadTick` – a `followDad`-ben, a `dadSceneTick`
  után; debug: `__game.ep3.GAGS`: `bird('dad' | 'kid')`, `PP`). Új hangok: `sfx.strain`, `caw`, `splat`.
- **Bokor mögött:** az ösvény mellett (2–6,5 m-re, nem a tisztáson, nem a büfé, a budi, a kilátó és a túratábla mellett)
  három véletlen bokor mögött egy-egy túrázó guggol letolt nadrággal (`trousers`: bőrszínű comb és ülep, a nadrág a bokánál;
  `squatPose`), arccal az ösvény felé, csak a feje látszik ki; időnként nyög (`strain`), néha egy puki. Az ösvény mellé
  ezért a `world3.js` is ültet bokrokat (`HIKE.bushes` – minden bokor helye). Ha Petyus vagy apa 7 m-en belülre ér:
  kiabál („HÉ! FOGLALT!!”, „Menjetek innen! Hadd végezzem a dolgom nyugodtan!” …) és hessegeti őket; Petyus és apa
  bocsánatot kér („Petyus, gyere, hagyd a bácsit!”). Ha elmennek (3 mp), megnyugszik; ha nem (~7,5 mp), vagy Petyus egészen
  odamegy, felpattan, és letolt nadrággal, apró lépésekkel, totyogva elszalad – az ösvénytől és Petyustól el, a fák, kövek
  között (`keepOut` a fákra is: `maxH`), szakadék nélküli irányba (`startFlee`). Petyus nevet, apa szégyenkezik. 1–2 perc
  múlva egy másik bokor mögött bukkan fel, Petyustól messze (35 m+).
- **A kilátó távcsöve:** a kilátó tetején, a távcső mellett **E** – belenézés (`telescope3.js`). Kerek távcsőkép (szűk,
  4,5°-os perspektív kamera a távcső fejéből – `view.cam` –, 3 m-es közeli vágósík, hogy a korlát ne takarjon), lent a
  tisztás bal (délnyugati) széle, ahol egy bokor (`POOP_BUSH` a `layout.js`-ben) előtt egy bácsi guggol letolt nadrággal,
  háttal a kilátónak (`POOP_SPOT`; a bokros geg negyedik embere – `wcManOn` / `wcManOff` / `wcManTurn` a `gags3.js`-ben –,
  csak a távcsőtől bukkan fel, utána 30 mp-ig ott marad, aztán eltűnik, ha senki sincs a közelében; ha Petyus lemegy hozzá,
  a szokásos módon kiabál, elszalad). A helyét úgy választottuk, hogy semmi ne legyen a távcső és közte – nem kell semmit
  eltüntetni (az első változat a büfé mögé tette, ott a köztes fákat el kellett rejteni). A messzi túrázók nézés közben
  kirajzolódnak (`HIKE.viewAt` a `hikers3.js` takarékos rajzolásában).
  Kis történet: nyögés („Hmmm… mmmh…”), Petyus kuncog („Hihi… az a bácsi a bokorban kakil!”), „Foglalt volt a budi…”, a
  bácsi hátrafordul („Valaki figyel?…”), Petyus: „Nem lát… Hihihi!”, majd vissza; ha apa a közelben van, megkérdezi, mit
  kuncog. A–D / W–S (érintőn húzás) kicsit fordítja a távcsövet; **E** vagy Szóköz – vissza. A kilátó tetején a felirat
  egyszerre kínálja a távcsövet (E) és a kiáltást (Szóköz).
- **A madár:** 50–90 mp után, majd 80–150 mp-enként egy varjú repül át 7 m magasan (károg), és lekakálja apát vagy
  Petyust (véletlen; apát csak ha a közelben áll, nem ül, és épp nincs más jelenetben). A piszok a jobb vállára esik, a
  gallérja mellé (`onShoulder` az `outfit.js`-ben – ide ér el a jobb keze): nagy, rétegzett fehér kupac szürkészöld
  csíkokkal és fröccsökkel, a kabát elején és hátán lefolyó csíkokkal (2,5 mp alatt nyúlnak meg, `splatMesh`), becsapódáskor
  fehér cseppek fröccsennek szét és „PACCS!” felirat. **Apa:** megáll, lenéz („Mi a…?! Ez most
  komoly?!”), öklendezik (`gag`), aztán ~6 mp-ig dörzsöli a vállát, közben öklendezik (`gagSmall`) és szidja a madarat
  („Repülő patkány! ŐKH!”, „Az egész erdő a tiéd, és pont rám?!”) – a folt fogy, végül eltűnik; Petyus: „Fúúj, apa! Ne gyere
  a közelembe!”. **Petyus:** „FÚÚJ!! Lekakilt egy madár!!”, aztán a madárnak kiabál; apa odafordul, öklendezik, és öklét
  rázva szidja a varjút; a folt kb. 35 mp-ig marad Petyuson.
- **Angi hívogat:** `phone3.js` (`nag`, `nagTick` a `phoneDadTick` elején; debug: `__game.ep3.PHONE3.NAG`) – 70 mp után, majd
  70–160 mp-enként csörög apa telefonja (`sfx.phoneRing` kétszer), ha apa épp nem ül, nincs más jelenetben, és nem a valódi
  hívás (8. csibészség) megy. Apa megáll, a piros tokos telefont a szeme elé tartja (`posePeek`, a kijelző felé fordítva),
  a másik keze a csípőjén; ránéz, és háborog – nem veszi fel („Már megint anyád…” – „Most nem veszem fel. Úgyis csak azt
  kérdezi, rajtad van-e a sapka.”, hat változat, sorban). Néha Petyus is beszól („Apa, nem veszed fel?”). ~6 mp múlva elteszi.
  Utána legalább 12 mp-ig a valódi hívás sem jön.
- **Apa pukizik, és másra keni:** a közös `src/dadfart.js` (minden részben ugyanaz) – lásd a 2026. 12. 08-i javítandókat.

## Fejlesztési lépések

1. ✅ A pálya adatai és a domborzat (tesztekkel)
2. ✅ A domborzat és a víz hálói
3. ✅ Új voxel-kellékek (Túra)
4. ✅ A pálya felépítése
5. ✅ Mozgás a domborzaton, apa követése
6. ✅ Bekötés: októberi csempe (összesen 25 ★ után nyílik), betöltés külön fájlban, HUD, súgó, zene, hangok, pályaleírás
7. ✅ Túraruha, az erdő állatai, túrázók
8. ✅ Parkoló a fekete kombival, filmes nyitány, vizes bakancs, sár
9. ◐ A történet: ✅ Angi első telefonhívása (8. csibészség), ✅ a csibészségek; ⬜ további hívások
10. ✅ Csillagok, napló (✅ `MISCHIEFS3`, `petyus.r3.csibeszsegek`, ⭐ a HUD-on és a csempén), megnyitási feltétel: összesen 25 ★ (1–2. rész) ✅
11. ✅ Nagyobb büfé kéménnyel és árukkal, belső nézet (V)
12. ✅ Fa WC (ajtó, leülés, pisilés); a nyitányban kapálózás a levegőben lassítás helyett
13. ✅ A 10 csibészség terve (ez a dokumentum) és a megvalósításuk (10/10)
14. ◐ Közös hozzávalók: ✅ a túrázók WC-használata, a büfé ajtaja, kívülről zárható WC-ajtó, napló és csillagok (`MISCHIEFS3`); ◐ egy tárgy a kézben (a béka és a pogácsa kész; kő ⬜)
15. ✅ 1. Béka a budiban (a felhasználó ötlete – elsőként)
16. ✅ 2–10. a többi csibészség: ✅ 2. Mókus a hátizsákban, ✅ 3. Apa a sárban, ✅ 4. Patakgát, ✅ 5. Avarszörny, ✅ 6. Pogácsatolvaj, ✅ 7. Visszhang, ✅ 8. Amíg apa telefonál, ✅ 9. Fordított túratábla, ✅ 10. Apa a via ferratán
17. ✅ Erdei gegek: kakiló túrázók a bokrok mögött, a lekakiló varjú (`gags3.js`); a kilátó távcsöve a tisztás szélén guggoló bácsival (`telescope3.js`)

## Döntések

- A 3. részben is 10 csibészség lesz. Az egyik a felhasználó ötlete: „Béka a budiban” (a túrázók is használják a WC-t,
  béka a WC-ben, ráreteszelt ajtó, brekegés, sikítás, összedőlő budi, elfutó túrázó, a büfés néni kalapáccsal megjavítja –
  ehhez a büfének ajtó kell). A többit Claude tervezte (2026. 12. 03.).
- A túrán Petya és Petyus vesz részt; Angi csak telefonon hallható.
- Egyelőre csak a környezet készül; a megnyitáshoz most nem kell csillag (később fog számítani – felülírva, lásd a következő pontot).
- ~~A megnyitáshoz nem kell csillag, a végleges változatban sem (2026. 12. 08.)~~ – felülírva: **az októberi rész összesen 25 ★ után nyílik** (az 1–2. részből; 2026. 12. 14.); fejlesztői szerveren mindig nyitva.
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
- [x] A WC falain át lehetett menni ✅ – az ugrás (Szóköz) csak a domborzatot nézte: most a tárgyak ütközőit is (fal, fa, büfé,
  autó – ami 0,7 m-nél magasabb, azon nem lehet átugrani: `jumpBlocked` a `move3.js`-ben); apa nem követi be Petyust a WC-be,
  kint vár az ajtó előtt.
- [x] A WC ajtaját belülről nem lehetett kinyitni ✅ – bent a hely dönt (nem a nézés iránya): az ajtó előtt E – ajtó / Szóköz –
  retesz, beljebb a pad előtt E – leülés / Szóköz – pisilés.
- [x] Ha valaki bent van, más is be tudott menni ✅ – amíg túrázó van bent (`OUT.npcIn`), az ajtónyílás zárva marad (kívülről:
  kopogás); ha Petyus van bent, túrázó nem indul be.
- [x] A WC nem az ajtóval szemben volt ✅ – nagyobb budi (1,6 × 1,6 m), a pad a hátsó falnál, szemben az ajtóval; a pisilés ilyenkor
  belső nézetben látszik (Petyus háttal áll a kamerának), utána vissza a felülnézet.
- [x] A kezdőképernyőn az „Indítás ▶” / „Folytatás ▶” túl sok helyet foglalt ✅ – kis kerek gomb a kép jobb felső sarkában
  (▶ indítás · ↻ folytatás · … betöltés; a szöveg a buboréksúgóban), a „DEV: nyitva” jel a bal alsó sarokba került.
- [x] A nyitányban a csobbanás utáni kamerarázás néha megmaradt, és onnan folyamatosan rezgett a felülnézet ✅ – a rázás
  lecsengetését eddig egy másik lépés (`tickCine`) végezte, mint ami alkalmazta: ha az kimaradt vagy (fejlesztés közbeni
  újratöltés után) a modul másik példányán futott, a rázás megmaradt. Most a rázás az indulása óta eltelt valós idő függvénye
  (`shakeNow` a `cine.js`-ben – a kamera maga kérdezi le), és legfeljebb 2 mp-ig tart; ez minden részre érvényes.
- [x] A sárba ragadás után kevés volt az idő visszafutni ✅ – 13 mp-ig rángatja a bakancsát, 4 mp-enként kiabál Petyus után, a
  kiáltás 6 m-ről is elér.
- [x] Apa néha teljesen lemaradt, és Petyus korábbi útjait járta be újra ✅ – apa útja: egyenesen, ha szabad (nincs fal, víz,
  perem – `straightOk`), különben Petyus nyomain, de a hozzá legközelebbi *legfrissebb* nyomtól (`dadRoute` a `move3.js`-ben).
  Petyus **B**-vel magához hívhatja (`callDad`, a `G.ballHereHook`-on át – másutt ez a „labda ide”; telefonon 👋 APA gomb):
  apa siet; ha messze és a képen kívül van, Petyus mögött tűnik fel az ösvényen; a fennsíkra nem jön fel.
- [x] A via ferrata legyen részletesebben kidolgozva ✅ – hosszabb útvonal: létra, emelkedő átmenet kapaszkodó vasakkal, félúton
  vasrácsos pihenőpárkány korláttal és konzolokkal (`ferrata_grate`; ott Petyus megpihen), újabb átmenet, létra a peremig. A
  sodronykötél végig fut (a létrák mellett oldalt), csavarozott szemeken; Petyus mászás közben két kantárral be van akasztva
  (`showLanyards` a `move3.js`-ben, a kötél helye: `ferrataCable`). Az alján tábla (`ferrata_sign`: nehézség, hossz, „Sisak,
  beülő, kantár kell!”), fent lánckorlát a peremen, az átjáró nyitva (`chain_post`); a fal elé nem nő fa.
- [x] A kilátó legyen részletesebben kidolgozva, és egyszerűbb legyen fel- és lemenni ✅ – új modell: kőalapok, keresztmerevítés,
  deszkapadló, korlát, pad, távcső, panorámatábla, külön zsindelyes tető zászlóval (`lookout_roof` – áttetsző, amíg Petyus fent
  van). A lépcső két szakasz, köztük pihenő, kétoldalt kapaszkodó. Nincs többé E: a lépcsők, a pihenő és a kilátószint járható
  deszka (`HIKE.decks` a `world3.js`-ben, `levelAt` / `deckStep` a `move3.js`-ben) – egyszerűen fel- és lesétál, a korlát és az
  oszlopok megfogják, a deszka alá nem lehet bemenni, onnan nem lehet leugrani.
- [x] A szereplők (apa, a túrázók) ne menjenek át a kinti bútorokon – padokon, asztalokon, tűzrakón ✅ – `keepOut` a
  `world3.js`-ben: a 0,25–1,2 m magas ütközőkből (rönkpad, asztal, tűzrakó, büfépult…) kitolja a szereplőt; csak a saját padjára
  ülhet le hátulról (`detour(…, near)`), felálláskor hátrafelé lép ki és onnan kerül vissza az ösvényre. Ha elakad egy asztalnál,
  új kerülőutat keres (`detour` két oldalpontos kerülővel is), néhány sikertelen próba után feladja a pihenést. A budihoz menők
  is kerülnek (`walkWc`); apa követés közben szintén (`followDad`, elakadásnál új útvonal).
- [x] Apa elakadt a padokban, és utána végigjárta Petyus egész addigi útját ✅ – a `straightOk` a padokat, asztalokat is
  akadálynak veszi; a `dadRoute` Petyus nyomaiból a kanyarokat levágja (a legtávolabbi, egyenesen elérhető nyomig megy,
  nem járja be a köröket); ahol a nyomok egy asztalon át vezetnek (Petyus átugrotta), kerül: `detourDad` (egy-két oldalpont),
  ha az sem elég, A* 0,5 m-es rácson (`gridRoute`: bútorok, fák, víz, lépcsők zárva). Elakadáskor (0,6 mp) ugyanígy kerülőt
  keres ugyanahhoz a ponthoz. A felállás a padról: előbb hátra, ki a pad mögé, onnan számolja az utat.
- [x] Belső nézetben az avarból kiugrás után Petyus saját modellje a kamera előtt maradt ✅ – kibújáskor csak felülnézetben lesz újra látható (`leaves3.js`), és elbújva a nézetváltás sem hozza elő (`fps3.js`)
- [x] A madárkaka nyoma alig látszott (a fej eltakarta) ✅ – nagyobb, rétegzett kupac, a kabát elején és hátán lefolyó csíkok, fröccsenés és „PACCS!” (`gags3.js` `splatMesh`, az `onShoulder` építőfüggvényt is kaphat)
- [x] Belső nézetben a via ferratán / a sziklafal mellett át lehetett látni a falon ✅ – a szem 0,1 m-rel a fej előtt van, a lépcsős sziklacellák ennél közelebb jöttek; a kamerát a magasabb cellákból 0,24 m-re kitoljuk (`keepOutOfRock` az `fps3.js`-ben)
- [x] A visszhang alig látszott, nem volt saját hangja ✅ – lebegő, hullámzó felirat a kép mélyén, hanghullám-gyűrűk, zengő hangeffekt (`sfx.echoCall`, `sfx.echoBack`)
- [x] Nem látszott a telefon apa kezében ✅ – nagyobb, piros tokos, világító kijelzős telefon, kilóg a markából; mindig a kamera felőli fülénél tartja (`earSide` a `phone3.js`-ben)
- [x] **Apa pukizik, és másra keni** (minden részben – csillag nélküli geg). ✅ `src/dadfart.js` (`dadFartTick(dt, ok, suspects, env)`): 45–90 mp után, majd 70–160 mp-enként, ha apa épp nincs jelenetben: puki-hang (`sFart`), felirat („PRRRT!”, „BRÖTTYH!” …), zöld szagfelhő a csípője mögül (ülve is); 1,3 mp múlva a legközelebbi (6,5 m-en belüli) gyanúsítottra keni – Petyusra, túrázóra, mókusra, békára –, aki tud, tiltakozik; ha senki sincs a közelben, a mocsár szagát hibáztatja. A `followDad`-ben, a jelenetek (via ferrata, telefon, sár, mókus, varjú, avarszörny) után – ezek közben nem.
- [x] A telefont furán tartotta apa a füléhez, a könyöke fordítva hajlott ✅ – a felkar a feje fölé lendült, és az alkar onnan hajlott vissza (a könyök a test mögött, befelé). Új illesztés (`posePhone`): a kéz a fülnél, a felkar előre-fel áll, a könyök a váll előtt és a kéz alatt, az alkar a természetes irányba hajlik vissza a fülhöz (apa felkarja rövid, ezért a könyök kb. vállmagasságban van); a hívás végén a felkar csavarása is visszaáll (`endCall`).
- [x] Az avarkupac legyen nagyobb; ha Petyus benne van, a kamera alacsonyabbról nézzen ✅ – nagyobb kupacok (az erdőben 1,4×, az ösvény mellett 1,7×) és nagyobb rejtekdomb, 1,3 m-ről lehet belebújni. Felülnézetben bújás közben a kamera simán leereszkedik (~31° → ~25°), közelebb jön (a mögötte maradó fák nem rajzolódnak) és kicsit ránagyít; a kupac és a kamera közti fák szinte teljesen eltűnnek (`occlude.js`: `G.camDir` – a valódi nézési irány, kétszer akkora körzet; a koronák teteje +0,35 m ráhagyással). Belső nézetben a szem a kupac szélén, ~60 cm magasan. Kibújáskor minden visszaáll.
- [x] **Távcső a kilátóban** (felvéve: 2026. 12. 08.): a kilátó tetején lévő távcső használható legyen (E); belenézve a kép a tisztás WC-je felé fordul, ahol egy ember épp egy bokorban kakil. ✅ `telescope3.js`: a távcső mellett E – kerek távcsőkép, a tisztás bal (délnyugati) szélén egy bokor előtt guggoló bácsi (`POOP_BUSH`, `POOP_SPOT`, `wcManOn` a `gags3.js`-ben); a helye szabad rálátású, semmit nem kell eltüntetni (javítva: 2026. 12. 09. – először a büfé mögött volt); A–D / W–S fordít, E / Szóköz vissza (lásd: Erdei gegek).
- [x] **A via ferrata jobb oldali (felső) létrája belelógott a sziklába** (felvéve: 2026. 12. 09.) ✅ – a fal a 0,5 m-es oszlopok miatt átlósan lépcsős, a felső létránál 0,3–0,4 m-rel kijjebb áll, mint az él vonala, így a létra (0,18 m-en) belecsúszott. A `terrain.js` `buildFerrata` most mindkét létránál megméri a valódi sziklafalat (a létra szélességében), és elé teszi: a mászó 0,47 m-re a faltól (a létra 0,15 m-re), legalább 0,5 m-re az éltől; a traverzek a létráktól a pihenőig átmenetesen jönnek vissza (`L.FERRATA.out`).
