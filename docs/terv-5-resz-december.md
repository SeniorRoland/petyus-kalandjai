# 5. rész (December – Szánkódomb és adventi vásár): terv

Egy havas decemberi szombat: a család – Petya, Angi és Petyus – délelőtt a Tököl melletti szánkódombon szánkózik, este
az adventi vásárba megy a főtérre; mindkét helyen ott van **Lili**, Petyus osztálytársa, akinek Petyus nagyon szeretne imponálni.

**Állapot:** ◐ a szánkódomb helyszíne (váz: havas domborzat, befagyott tó, fenyők, büfé, parkoló; Petyus gyalog bejárja, apa és
anya a nyomában, Lili a domb tetején) · ✅ élet a pályán: szánkózó gyerekek, pihenő felnőttek a büfé körül, tüzek, a büfés sütőpultja · ✅ szánkózás · ✅ utazás a domb és a vásár között (kombi, átvezető, kártya) · ◐ az adventi vásár (esti napszak): a tér, a bódék, a fények, az élet kész, a csibészségei hátravannak · ⬜ filmes nyitány · ⬜ a 10 csibészség ·
✅ megnyitás: összesen 45 ★ után az 1–4. részből (`need: 45, from: 4`).

## Röviden

- **Helyszínek – két napszak, mint a 2. részben:**
  - **Délelőtt: a szánkódomb** (`src/ep5/`, „domb”) – Tököl szélén egy hosszú, havas domb; a teteje északon (a délkeleti kamera
    felé lejt, így a lecsúszás jól látszik), két szánkópálya (egy szelíd és egy meredek, buckával), fenyves a domb oldalán, a domb
    lábánál befagyott tavacska, egy kis büfé (tea, forralt bor, kürtőskalács), a parkoló DNy-on (rajt).
  - **Este: az adventi vásár** a főtéren – faházas bódék (lángos, kürtőskalács, forralt bor, célbadobó), nagy karácsonyfa,
    adventi koszorú, kis korcsolyapálya, élő betlehem a szamárral, fényfüzérek, Mikulás. A dombról a parkolóban az autónál
    (E) lehet átmenni – rövid átvezető, napszak-kártya –, és onnan ugyanígy vissza; a vásár kódja csak ott töltődik le
    (lent: „Utazás a domb és a vásár között”).
- **Napszak:** a domb napsütéses, havas délelőtt (alacsony, fehér nap, kék ég); a vásár sötét, a fények adják a hangulatot
  (mint a 2. rész esti otthona: `setEvening`).
- **Csibészségek:** 10 – 5 a dombon, 5 a vásárban (lent).
- **Szereplők:** Petyus (irányítható), Petya (apa – dirigál és pórul jár), Angi (anya – nevet, filmez), **Lili** (Petyus
  osztálytársa a 6. b-ből: szőke copf, piros kabát, fehér sapka; a dombon a szánkójával, este a szüleivel a vásárban);
  járókelők: szánkózó családok, hóembert építő gyerekek, a büfés, este árusok, a Mikulás, a betlehem szamara.
- **Nézet:** a megszokott izometrikus, Q / R-rel forgatható, V – belső nézet (a 3–4. rész `fps3.js`-ével); szánkózás közben a
  kamera kissé lejjebb és kijjebb.

## Pontozás és csibészség-napló

Mint az előző részekben: csibészségenként legfeljebb 3 csillag (★ teljesítés, ★★ / ★★★ mérhető eredményért, a legjobb
számít), összesen ⭐ 30. Saját lista (`MISCHIEFS5` a `mischief.js`-ben) és mentés (`petyus.r5.csibeszsegek`); a napló
(📒 / N) két pályaoldallal: „A szánkódomb” (`5-domb`) és „Az adventi vásár” (`5-vasar`). ⭐ x/30 a HUD-on és a decemberi
csempén. A megnyitáshoz összesen 45 ★ kell az 1–4. részből (`need: 45, from: 4`).

| # | Csibészség | Helyszín | ★ | ★★ | ★★★ | Tipp a naplóban | Állapot |
|---|---|---|---|---|---|---|---|
| 1 | Hógolyó-orvlövész | domb | eltalálod apát egy hógolyóval | 3 találat lebukás nélkül | leveri apa sapkáját | „Egy fa mögül senki sem látja, ki dobta… (Szóköz – hógolyó)” | ✅ |
| 2 | Apa a kisszánkón | domb, szánkópálya | apa lecsúszik a kisszánkón | ugrat a buckán | belecsapódik a hóemberbe | „Apa szerint a kisszánkó gyerekeknek való. Vajon?” | ✅ |
| 3 | Havas fenyő | fenyves | megrázod: apa nyakába hullik a hó | apa és anya is | apa, anya és egy idegen egyszerre | „A fenyőágakon rengeteg hó van… (E egy fenyő mellett)” | ✅ |
| 4 | Hóember apa ruhájában | a domb lába | megépül a hóember | apa sálja, sapkája rajta | apa ráköszön a hóemberre | „Apa leteszi a sálját, ha melege lesz…” | ✅ |
| 5 | Szánkóverseny Lilivel | szánkópálya | lecsúsztok együtt | megnyered | apa is beszáll, és a befagyott tavon pörög ki | „Lili szerint ő a leggyorsabb szánkós a 6. b-ben.” | ✅ |
| 6 | Rénszarvas apa | vásár | agancs apa fején (észrevétlenül) | + piros orr | gyerekek sorban fotózkodnak vele | „A vásárban rénszarvas-agancsot is árulnak…” | ⬜ |
| 7 | Korcsolyázó apa | korcsolyapálya | apa elesik a jégen | a palánkig csúszik | magával rántja a Mikulást | „Apa szerint ő fiatalon jól korcsolyázott.” | ⬜ |
| 8 | Fagyöngy | vásár, a fagyöngyös bódé | apa és anya a fagyöngy alatt – puszi | a tömeg tapsol | apa a lángosos néni mellett is alá kerül – Angi féltékeny | „Aki a fagyöngy alatt áll, annak puszi jár…” | ⬜ |
| 9 | Szamár a betlehemben | élő betlehem | a szamár kijön a répáért | megeszi apa sálját | végigvonul a vásáron, te vezeted | „A betlehem szamara nagyon szereti a répát.” | ⬜ |
| 10 | Maci Lilinek | célbadobó bódé | nyersz egy macit | odaadod Lilinek | apa is próbálkozik, és mindent elveszít | „A célbadobónál nagy plüssmacit lehet nyerni…” | ⬜ |

---

## 1. Hógolyó-orvlövész  ✅

- **Megvalósítás:** `src/ep5/snowball5.js` (`SB`): Szóköz a havon (nem a jégen, nem a büfében) – `snowballInput` a
  `movePetyus5` elején: lehajol, gyúr (0,6 mp, `throwPose`), dob; célzás a menetirány ±30°-ában 18 m-en belüli emberre
  (`petyusAim`, kis szórással – néha fejre), különben egyenesen előre; egyszerre legfeljebb 3 golyó. A golyó szétporlik
  fenyőn (`HILL.pines`), a büfén, a földön (`snowTop`), emberen (apa, anya, a `LIFE5` emberei, Lili, a korcsolyázók – felkiáltanak).
  Apa: `dadHit` – ha szemből jött és látja Petyust (`dadSees`: 12 m, előtte ±70°, `lineClear` – fenyő, büfé takar), lebukás és
  visszadobás (`payback`); különben odafordul a dobás helye felé, 1 mp múlva újra néz – ha akkor sem látja, Angit gyanúsítja,
  és a találat számít (`SB.streak`). Fejtalálat: `rig.beanie` lerepül, 7 mp múlva visszakerül. Amíg tart, apa követése szünetel
  (`dadBusy` a `followParents`-ben).
- **Játék:** a dombon bárhol, ahol hó van, **Szóköz** – Petyus lehajol, gyúr egy hógolyót (0,6 mp), majd eldobja arra, amerre néz
  (íves pálya, `ball.js`-szerű egyszerű fizika). Ha apát a hátán vagy a sapkáján találja, apa megpördül, keresi a tettest: ha Petyust
  dobás közben vagy 2 mp-en belül látja (szemből, 12 m-en belül), lebukik („PETYUS!! Na megállj!”), és apa visszadob.
  Fák, fenyők, hóbuckák mögött nem látja.
- **Poén:** apa először Angit gyanúsítja („Angi, ez nem vicces!”), Angi nevet; a harmadik találatnál a sapkája lerepül, apa
  kopasz fejtetején olvad a hó.
- **Mire épül:** a dekázás / labda röppályája, a 4. rész `sees`-e (`flat4.js`), apa követése.
- **Csillagok:** ★ egy találat · ★★ 3 találat lebukás nélkül · ★★★ a sapkáját leveri (fejtalálat).

## 2. Apa a kisszánkón  ✅

- **Megvalósítás:** `src/ep5/sled5.js` (`PS`, `startDadSled`, `dadSledTick`): a domb tetején apánál E – apa leül Petyus
  szánkójára (felhúzott térd), 2,6 mp-ig Szóköz – lökések (`sc.n`), a kezdősebesség ebből; a közös csúszás (`slide`) viszi,
  a buckán elrugaszkodik (★★). Legalább 8 lökés után a meredek pálya alján nem tud kitérni: a gyerekek hóemberébe csapódik
  (`PS.snowman`, `snowmanBurst` – 45 mp múlva újra áll), fejjel benne, a lába kapálózik, utána havas (★★★); Angi nevet. A lesiklást
  átvezető követi (`cineStart` / `cineEnd`), utána a szánkó ott marad, ahol apa leszállt (`PS.st = 'left'`, E – a kötél).
  Eltérés a tervtől: a lökés nem ütemes, csak a lökések száma számít. Ha a sík tetőn megáll, apa csillag nélkül feláll; ülés és
  lökés közben E – mégse.
- **Játék:** Petyus a domb tetején E-vel odaadja apának a saját kis műanyag szánkóját („Apa, próbáld ki!”); apa leül rá (nem fér
  el, a térde a füléig ér), Petyus **Szóköz**-zel meglöki. A lökés ereje (ütemre, mint a komp kötélhúzása) dönti el, melyik pályán,
  milyen gyorsan megy le.
- **Poén:** apa „Ez gyerekeknek való…” – aztán sikítva száguld le; a buckán ugrat, a domb alján a hóemberbe csapódik, csak a lába
  lóg ki belőle. Angi filmez.
- **Mire épül:** a szánkózás fizikája (lent), a 4. rész ütemes felülete (`G.jugAlt`).
- **Csillagok:** ★ lecsúszik · ★★ ugrat a buckán · ★★★ a hóemberbe csapódik.

## 3. Havas fenyő  ✅

- **Megvalósítás:** `src/ep5/pine5.js` (`PN`): egy fenyő (`HILL.pines`) törzsétől 1,4 m-en belül E – `pineInput`, rázó póz
  (`shakePose`), 0,35 mp múlva `avalanche`: hópelyhek a koronáról, por a földön; aki a törzs körüli gyűrűben (0,75 m … 2,5 m × a
  fa mérete) áll, havas lesz – `splatter` havas színekkel (az `outfit.js` `splatter`-e színt is kap) –, apa ugrál, prüszköl
  (`sfx.sneeze`, `pineDadBusy`), anya nevet / sikít, az idegenek kiabálnak. A fa 40 mp-ig üres. Kinek: a hívott szülők (B)
  egészen Petyus mellé jönnek (`followParents`: 1,3 / 2,0 m), a fotós néni (`buildPine5`, `ladyTick`) a fenyves alján fáról fára
  jár, és mindegyik alatt fényképez.
- **Játék:** a fenyves fái alatt sokan megállnak (a szülők pihennek, szánkózók húzzák fel a szánkót). Egy fenyő mellett **E** –
  Petyus megrázza a törzsét, a fa ágairól a hó lezúdul (2,2 m-es körben); aki alatta áll, hófehér lesz.
- **Poén:** apa prüszköl, hóember-formájú lesz, a gallérjába csúszott hótól ugrál; Angi először nevet, aztán őt is eléri.
- **Mire épül:** a fenyők listája (`HILL.pines`), a szülők megállásai, a 4. rész `splatter`-e (fehér foltokkal).
- **Csillagok:** ★ apa havas · ★★ apa és anya is (egy rázással vagy külön) · ★★★ apa, anya és egy idegen egy rázással.

## 4. Hóember apa ruhájában  ✅

- **Megvalósítás:** `src/ep5/snowman5.js` (`SM`): a domb lábánál a friss hóban E – golyó gurítása (`snowmanInput`): Petyus előtt
  gördül, forog, a friss havon métereként 1,5 cm-rel nő (legfeljebb 1 m átmérő), lassítja Petyust (`snowmanSlow`); E – otthagyja
  (ütközővel), egy nem nagyobb golyót a nagyobbhoz gurítva E – ráteszi (kicsit összenyomódik); a harmadiknál arc, répaorr, gallykarok,
  gombok (`finishMan`) – ★. Apa sálat kapott (`addScarf` az `outfit.js`-ben); `WARM_FIRST` (150 mp) után, egy szánkózás után
  (`dadWarmSoon` a `sled5.js`-ből) 6 mp múlva melege lesz: a legközelebbi padra teszi a sálat és a sapkát, a büfébe megy forralt borért
  (32 mp), visszajön. A padnál E – elvenni, a hóember mellett F – ráadni (★★). Ha a holmija a hóemberen van: körülnéz, odamegy,
  „Angi, láttad a sálamat?” – Angi: „Én itt vagyok, drágám.” (★★★), visszaveszi; ha Petyusnál van, elkéri; ha a padon, felveszi.
  A golyó gurítása és a hóember elsőbb az E-nél, mint a szánkó (a `sledPrompts` `busy`).
- **Játék:** a domb lábánál a hógolyók görgetésével hóember építhető (E a hóban: golyó gurítása – nő, ahogy gördül; három golyó
  egymásra). Ha apának melege lesz (szánkóhúzás után), leveszi a sálját és a sapkáját, a padra teszi: Petyus felveheti (E) és a
  hóemberre adhatja (F).
- **Poén:** apa visszajön, és a hóemberhez beszél: „Angi, láttad a sálamat?” – Angi a háta mögül: „Én itt vagyok, drágám.”
- **Mire épül:** felvehető tárgyak (`carry`), apa sétái.
- **Csillagok:** ★ a hóember kész · ★★ apa sálja és sapkája rajta · ★★★ apa ráköszön.

## 5. Szánkóverseny Lilivel  ✅

- **Megvalósítás:** `src/ep5/sled5.js`: Petyus szánkója (`buildSled5`, kötélen húzza – `tow`; a domboldalon E – ráül,
  `sledTakeover` / `ride`: A / D kormányoz, Shift hason gyorsabb, S fék, W lökdösés a sík tetőn, indulásnál magától ellöki magát;
  ütközés fenyővel, ütközővel, emberrel, hóemberrel – felborul; a sík lábnál a hó fékez, a jégen a szánkó a mozgás irányába csúszik
  tovább). Lilinél E – `startRace`: rajtvonal a meredek pálya tetején, 3-2-1-RAJT (`bigText`, `sfx.countdown`), Lili a pálya
  vonalán, kis véletlen végsebességgel; a cél a zászló vonala (`raceCross`). Ha apa 15 m-en belül van, nejlonzacskón beszáll, a
  lábnál a tó felé kanyarodik, a jégen pörög (★★★), Angi filmez (`filmPose`). Utána Lili visszasétál a helyére a szánkójával
  (`liliSledTick`), újra lehet versenyezni. F – a szánkó letétele (`PS.st = 'left'`), mellette E / F – fel.
- **Játék:** a domb tetején Lilinél **E** – „Versenyezzünk!”; visszaszámlálás, mindketten lecsúsznak a meredek pályán. Kormányzás
  (A / D), Shift – hasra fekve gyorsabb, de nehezebb kormányozni; a fenyők és a buckák lassítanak. Aki előbb ér a célzászlóhoz, nyer.
- **Poén:** ha Petyus nyer, Lili: „Csak hagytalak!”; apa beszáll („Most megmutatom!”), a tóra csúszik, és körbe-körbe pörög a
  jégen, amíg Angi filmez.
- **Mire épül:** a szánkózás, a 4. rész versenye (`race4.js`).
- **Csillagok:** ★ lecsúsztok együtt · ★★ megnyered · ★★★ apa is beszáll, és a tavon pörög ki.

## 6. Rénszarvas apa  ⬜

- **Játék:** a vásárban a játékbódénál **E** – rénszarvas-agancs (és világító piros orr) vehető. Ha apa egy bódénál sorban áll
  (háttal), mögé osonva **F** – a fejére kerül; észrevétlenül kell (mint a gesztenye a 4. részben).
- **Poén:** apa nem veszi észre, gyerekek mutogatnak rá, sorba állnak, hogy fotózkodjanak vele; apa azt hiszi, a Mikulásnak
  nézik („Hát… boldog karácsonyt!”).
- **Csillagok:** ★ agancs a fején · ★★ piros orr is · ★★★ gyerekek sorban fotózkodnak vele.

## 7. Korcsolyázó apa  ⬜

- **Játék:** a korcsolyapálya mellett Petyus rábeszéli apát (E: „Apa, gyere korcsolyázni!”); apa magabiztosan indul, Petyus
  korcsolyán körözve (Szóköz – „Apa, nézd!”) eltereli a figyelmét: ha apa utánafordul, megcsúszik.
- **Poén:** pingvintartás, kalimpálás, hasra esés; a palánkig csúszik, végül a Mikulást is magával rántja („Ho-ho-HOOPPÁ!”).
- **Csillagok:** ★ apa elesik · ★★ a palánkig csúszik · ★★★ magával rántja a Mikulást.

## 8. Fagyöngy  ⬜

- **Játék:** a vásár egyik bódéja fölött fagyöngy lóg. Ha Petyus odahívja apát (B, „Apa, gyere ide!”) és anyát is, és mindketten a
  fagyöngy alatt állnak, a tömeg rájuk szól („Puszi! Puszi!”).
- **Poén:** apa elpirul, Angi nevet; ★★★-hoz apát a lángosos néni mellé kell csalni a fagyöngy alá – a néni csücsörít, Angi
  féltékenyen: „PETYA!!”
- **Csillagok:** ★ puszi · ★★ a tömeg tapsol · ★★★ apa a lángosos nénivel – Angi féltékeny.

## 9. Szamár a betlehemben  ⬜

- **Játék:** az élő betlehem karámjánál a szamár bóbiskol; a büfében répa kérhető (E). A répával a karám kapujánál **E** – a szamár
  kijön, és követi Petyust (mint a kacsák a 4. részben).
- **Poén:** a szamár apa sálját kezdi rágni („Ez KASMÍR!!”), aztán Petyus után végigvonul a vásáron, az árusok kiabálnak, a
  Mikulás szánja elé áll.
- **Csillagok:** ★ a szamár kijön · ★★ megeszi apa sálját · ★★★ végigvonul a vásáron.

## 10. Maci Lilinek  ⬜

- **Játék:** a célbadobó bódénál (E) labdával dobozpiramist kell ledönteni (íves dobás, időzítés – a hógolyó célzása); három
  piramis = nagy plüssmaci. Lilinél **F** – odaadja.
- **Poén:** Lili elpirul („Köszi… de ezt el ne mondd senkinek!”); apa is megpróbál nyerni Anginak, minden pénzét elkölti, és egy
  kulcstartót kap.
- **Csillagok:** ★ nyersz egy macit · ★★ odaadod Lilinek · ★★★ apa is próbálkozik, és mindent elveszít.

---

## A szánkódomb  ◐

- **Megvalósítás (váz):** `src/ep5/layout.js` (a pálya adatai: `BOUNDS`, `HILL`, `RUNS`, `BUMP`, `POND`, `KIOSK`, `PARKING`,
  `START`), `src/ep5/terrain5.js` (`buildTerrain5`: a 3. rész rácsán – 0,5 m-es oszlopok, 0,25 m-es lépcsők –, új anyagok a
  `MAT`-ban: `SNOW`, `ICE`, `TRACKS` – letaposott hó), `src/ep5/world5.js` (`buildHill`, `HILL`: a domborzat és a 3. rész hálói,
  fenyők, kopasz fák, bokrok, a büfé, padok, a parkoló a családi kombival), `src/ep5/ep5.js` (`startEp5`, `stepEp5`: Petyus
  gyalog, a szülők a nyomában – B: odasietnek –, Lili a domb tetején, a helyek neve a HUD-on, belső nézet V).
- **A pálya:** kb. 120 × 90 m; a domb teteje északon (z ≈ −40, 9 m magasan), dél felé lejt a domb lábáig (z ≈ 10); két
  szánkópálya: nyugaton a szelíd, keleten a meredek, buckával; a fenyves a domb két oldalán; a domb lábánál a befagyott tavacska
  (DK), a büfé és a padok (D), a parkoló (DNy, rajt).
- ✅ Havas fenyők (hósapka az ágakon: `snow_pine`), kopasz fák, havas bokrok (`voxels-winter.js`).
- ✅ **Szánkózó gyerekek** (`life5.js`): hat gyerek a két pályán – a pálya mellett, a szánkót maguk után húzva felsétálnak, fent
  beállnak, ráülnek, és ha szabad előttük az út (`clearBelow`), lecsúsznak: a sík tetőn kézzel lökik magukat, a lejtő szerint
  gyorsulnak (`hillH` – a sima domborzat), a meredek pálya buckáján elrugaszkodnak (`air`), lent kifutnak, egy pillanatig még ülnek, aztán felállnak, egy lépést oldalra lépnek (ki a szánkóból), lehajolnak a szánkó orrán lévő kötélért, oldalt indulnak, majd fel – a szánkót az orránál kötött, látható kötél húzza, utánfutóként fordul be mögéjük (`sledFollow`, `ropeTo`); fent a szánkót körbeemelik maguk elé, lefelé fordítva leteszik, és ráülnek (`place`). A feljáró sáv a célzászlók rúdján kívül van. Felfelé menet kitérnek az útjukban állók elől, a szánkó sem megy át senkin és semmin.
  Ha Petyus a pályán áll, kikerülik és kiabálnak; aki elé kerül, azt félrelökik. Hang: `sledRun`, `snowThump`.
- ✅ **A büfé körül** (`world5.js` `buildRestArea`, `L.REST`): több pad, tábortűz rönkpadokkal (`FIRE_PIT`), három tűzkosár
  (`fire_basket`, `FIRE_BASKETS`), két állóasztal (`stand_table`); a tüzek lobognak, szikráznak, füstölnek, pattognak (`fire5.js`,
  `sfx.fireCrackle`); letaposott hó körben.
- ✅ **Pihenő felnőttek** (`life5.js`): a padokon, rönkpadokon ülnek bögrével / kürtőskaláccsal, kortyolnak; a tűzkosaraknál a
  kezüket melengetik, dörzsölik; az állóasztaloknál beszélgetnek; hárman időnként a pulthoz mennek egy újabb italért
  (`requestServe`); megszólítják Petyust.
- ✅ **A büfés sütőpultja** (`stall5.js`, `L.STALL`): Marika néni (kendő, kötény) a ponyvás pult mögött: kürtőskalács-sütő
  (parázs, három forgó nyárs, a tészta lassan aranybarnára sül), gesztenyesütő (rázott serpenyő, ugráló gesztenyék, füst), forralt
  boros fazék (gőzölög, merőkanál), teás üst, kávéfőző, poharak; felváltva dolgozik az állomásokon, a vevőknek tölt és átad;
  krétás árlap (forralt bor, tea, kávé, kürtőskalács, sült gesztenye). Hang: `chestnutShake`, `ladle`.
- ✅ **Hóesés** (`snow5.js`): pelyhek a kép körül (belső nézetben Petyus körül), imbolyogva hullanak, a szél sodorja őket,
  időnként sűrűbben esik; egy `InstancedMesh`, a minőség szerint 600–2200 pehely.
- ✅ **Állatok** (`fauna5.js`): varjak a havon a domb lábánál – ugrálnak, csipegetnek, kárognak, ha valaki közel jön, felrebbennek,
  máshol szállnak le; mezei nyulak a fenyves szélén – ülnek, fülelnek, odébb ugrálnak, közelről cikázva menekülnek; mókusok a
  fenyők alatt – közelről felszaladnak a törzsön, onnan cserregnek. Riasztja őket Petyus, a szülők, a gyerekek és a felnőttek.
- ✅ **Fák a parkoló körül** (`buildParkTrees` a `world5.js`-ben): mögötte (észak) havas fenyves, nyugaton a ködbe nyúló fenyők,
  keleten kopasz fák sora bokrokkal (a büfé felé vezető út szabad), délen (a kamera felől) csak alacsony bokrok.
- ✅ **Téli ruha** (`makePerson({ winter: true })` a `rigs.js`-ben): steppelt kabát cipzárral combközépig, sál, bojtos kötött
  sapka, kesztyű, hótaposó; behajlítható alkar (`rig.fore`). Minden ember a dombon így öltözik (gyerekek, felnőttek, Lili;
  Marika néni kendővel, kötény a kabátján).
- ✅ **Bögrék** (`life5.js`: `CUPS`, `holdCup`, `cupArm`, `cupTick`): forralt bor piros, fehér csíkos bögrében, tea fehér
  bögrében kilógó filccímkével, kávé papírpohárban fedővel, kürtőskalács szalvétában. A jobb kesztyűben, behajlított alkarral,
  derékmagasságban tartják, mindig függőlegesen; kortyoláskor a szájukhoz emelik és megdöntik. A forró ital gőzölög.
- ✅ **A büfé belül** (`hut5.js`): a gerendaház (`kiosk`) három hálóra bontva – alja + hátsó falak · kamera felőli falak ·
  tető a mennyezettel –; bent a tető és a kamera felőli falak eltűnnek, ha a ház takarja Petyust, áttetsző. Nyitható ajtó a
  nyugati falon (E – `toggleDoor`, csukva ütköző). Konyhabútor (alsó és felső szekrények, munkalap, mosogató csappal,
  szárító, fűszerpolc, kelő tészta, vízforraló), hűtő mágnesekkel, munkapad a pultablak alatt (kinyújtott tészta, sodrófa,
  kürtőstálca, ládák), mennyezeti lámpa, tűzifa; öntöttvas kályha üvegajtóval – lobogó láng, parázs, pislákoló fény –, a
  füstcső a kéménybe megy, a kéményből füst száll. A padló 10 cm-rel a hó fölött (`hutFloor`).
- ✅ **Mély hó** (`terrain5.js`: `SNOW_DEPTH` 16 cm, `T.snow`, `snowView`, `snowTop`): a talaj (`T.h`) marad, a friss hó
  felszíne fölötte rajzolódik – a letaposott részek (pályák, ösvények, parkoló, a büfé környéke) szélén hófal; aki a friss hóban
  jár, bokáig belesüllyed; a varjak, nyulak, mókusok és a hópelyhek a hó tetején.
- ✅ **Lábnyomok** (`prints5.js`, `PRINTS`): aki a friss hóban lép (Petyus, a szülők, Lili, a gyerekek, a felnőttek), annak
  felváltva bal és jobb nyoma marad, a haladás irányába fordítva; a húzott szánkó két talpa csíkot húz (a szánkó félig
  belesüllyed). A nyom kékes árnyék, lassan a hó színébe fakul, `PRINT_LIFE` (150 mp) múlva eltűnik; egy `InstancedMesh`,
  2500 nyomos körpuffer.
- ✅ **A tó és a korcsolyázók:** a tó nagyobb (`POND` 12 × 8 m sugár) és szabálytalan partú (`pondR`: a sugár a szög
  szerint hullámzik – öblök, kiszögellések; `inPond(L, x, z, margó)`). Hat korcsolyázó (`skate5.js`, `SKATE`) köröz a jégen,
  mindenki a maga kisebb, a partot követő hurkán, a maga irányában és tempójában; korcsolyapenge a bakancs alatt, oldalra
  lökő lábak, hajlított térd; karlengetés / hátratett kéz / a kezdő (Tomi) kitárt karral billeg és időnként elesik; aki az
  útjukba áll, azt kikerülik, lassítanak. Petyus korcsolya nélkül alig tapad a jégen (`grip` 0,45: nehéz elindulni, megállni,
  kanyarodni; a lába oldalra csúszkál, kitárt karral egyensúlyoz); gyors futásból hirtelen visszafordulva elesik (`me.fall`,
  leül a jégre).
- ⬜ Hóembert építő gyerekek.

## Utazás a domb és a vásár között  ✅

- **Megvalósítás:** `src/ep5/meta.js` (könnyű, a kezdőképernyőnek: `PLACES`, `savedPlace` / `savePlace` – `petyus.r5.hely` –,
  `leaveNote` / `takeEp5Next` – `petyus.r5.tovabb`, `sessionStorage` –, `showPlaceCard`, dev `devPlace` – `?hely=vasar`);
  `src/ep5/travel5.js` (`initTravel5({ car, to, exit, busy, fade })`, `travelPrompt` – E a kombi bal első ajtajánál –,
  `#tripDlg` kérdés, `travelTick`: `gather` – a szülők odasétálnak, átvezető – → `board` – ajtók nyitva, beszállnak – →
  `drive` – tolatás, kihajtás a pálya szélén túl, a dombon közben alkonyodik (`duskFade`) – → `goPlace`: mentés, `#filmDip`,
  újratöltés; érkezéskor `arrive5`: kiszállás, ajtócsukás, egy mondat); `main.js`: `loadEp5(place)` – a domb (`ep5.js`) vagy
  a vásár (`market/market5.js`) csomagja –, a kártya a `takeEp5Next` szerint, a decemberi csempe „Folytatás ▶”, ha van
  mentett hely; a közös rész: `src/ep5/common5.js` (Petyus járása – `walkPetyus5` –, a szülők laza követése –
  `followParents5` –, B – `callParents` –, kamera, takarás, buborékok – `stepView5` –; a helyszín a `W5` horgokon adja a
  saját részét: domborzat, akadályok, szövegek, mit néznek), `src/ep5/cups5.js` (a bögrék, a `life5.js`-ből kiemelve);
  a hóesés (`snow5.js`) a helyszín rácsát kapja (`buildSnow5(T)`).

A két helyszín között **szabadon lehet oda-vissza járni**, a családi kombival (a felhasználó döntése, 2026. 12. 16.).

- **Indulás a dombról:** a parkolóban, a kombi bal első ajtajánál **E** → kérdés (`#backDlg` stílusú kis ablak):
  „Indulunk a vásárba?” – *Igen* / *Maradunk*. Bármikor lehet indulni, nincs feltétele. Ha a szülők messze vannak, Petyus
  kiabál („Apa! Anya! Menjünk a vásárba!”), és csak akkor indul, ha mindketten odaértek (B-vel is hívhatók).
  - Ha Petyus épp szánkót húz, a szánkó a csomagtartóba kerül (nem kell letenni).
  - Csibészség közben (pl. apa a kisszánkón, verseny Lilivel) az autó nem használható: „Előbb fejezzük be!”.
- **Átvezető (kb. 6 mp, Enterrel átugorható):** mindenki beszáll (a 4. rész `intro4.js` kiszállásának fordítottja: az ajtók
  nyitva, a szereplők becsúsznak), a kombi kitolat és elindul; közben gyorsított alkonyat – a nap lebukik, az ég narancs →
  sötétkék, kigyulladnak a fényszórók. Apa: „Na, irány a vásár! De csak egy lángos, megbeszéltük!”
- **Napszak-kártya** (a 2. rész `showPhaseCard`-ja szerint): „Az adventi vásár” · „Szombat este · 17:30” · alatta egy sor
  (pl. „A főtéren már égnek a fények.”), Tovább ▶; a vásár betöltése alatt „Betöltés…”.
- **Érkezés:** a vásár parkolójában (a tér nyugati szélén) a kombi beáll, kiszállnak – a dombi nyitány kiszállása, rövidítve
  (kb. 4 mp) –, Angi: „Jaj, de szép! Nézd, Petyus, a karácsonyfa!”. Innen szabad a játék.
- **Vissza a dombra:** a vásár parkolójában ugyanígy, E a kombinál → „Visszamegyünk szánkózni?” → átvezető (beszállás,
  indulás) → kártya: „A szánkódomb” · „Vasárnap délelőtt · 10:00” · „Éjjel esett egy kis friss hó.” → érkezés a domb parkolójába.
  Másnap délelőtt van, így a domb világos változata marad (nem kell sötét domb). A friss hó: a lábnyomok, a letaposott
  sávok szélei, a hóember a „tegnapi” helyén nincs (a domb mindig tiszta lappal indul).
- **Csillagok:** a két helyszín csillagai közösek (`MISCHIEFS5`, `petyus.r5.csibeszsegek`), oda-vissza járva bármelyik
  hiányzó bepótolható.
- **Megvalósítás (terv):**
  - mint a 2. rész napszakváltása (`goPhase` → mentés, újraindulás, kártya, `takeEp2Next`): `src/ep5/meta.js` (könnyű, a
    kezdőképernyőnek): `PLACE_KEY = 'petyus.r5.hely'` (`'domb' | 'vasar'`), `NEXT_KEY = 'petyus.r5.tovabb'` (a kártya adatai,
    `sessionStorage`), `takeEp5Next()`, `savedPlace()`; `goPlace(place)` az `ep5.js`-ben: ment, `#filmDip`, újratölt.
  - `main.js`: a boot a `takeEp5Next()` szerint a kártyát mutatja, majd `startEp5(place)`; a domb kódja (`ep5.js` és társai)
    és a vásáré (`src/ep5/market/*.js` – `market5.js` belépési pont) külön csomag, mindig csak az egyik töltődik le.
  - Közös rész (Petyus mozgása, a szülők követése, belső nézet, hóesés, lábnyomok, napló): ami a vásárban is kell, az
    `ep5.js`-ből kiemelve egy közös modulba (`ep5/common5.js`), hogy a vásár ne húzza be a domb kódját.
  - A decemberi csempe: ha van mentett hely, „Folytatás ▶” – ott folytatódik, ahol abbahagyta (domb vagy vásár); dev
    szerveren `?resz=5&hely=vasar` egyből a vásárba visz.
  - A 🏠 gomb (vissza a főmenübe) a helyet menti (`G.saveHook`).

## Az adventi vásár  ◐

- **Megvalósítás:** `src/ep5/market/` – külön csomag, a domb kódja nélkül. `mlayout.js` (a tér adatai: `BOUNDS` 92 × 70 m,
  `SQUARE`, `CHURCH`, `STAGE`, `WREATH`, `TREE`, `STALLS` – 12 bódé –, `RINK`, `SANTA`, `NATIVITY`, `PEN`, `PARKING`,
  `CAR`, `START`, `EXIT`, `LAMPS`, `WAYS` – a járókelők útjai: pontok és szabad élek); `mworld5.js` (`buildMarket`, `MKT`:
  a 3. rész rácsán sík tér – kockakő `MAT.COBBLE`, körben letaposott hó, a szélén friss hó, jég a pályán –, templom
  kivilágított ablakokkal és toronnyal, házsor homlokzatokkal északon, nyugaton, keleten – délen csak alacsony bokrok –,
  színpad, adventi koszorú, karácsonyfa spirális égősorral, gömbökkel, csillaggal, ajándékokkal, padok, 12 faházas bódé –
  tető hóval, csíkos előtető, cégér, áru, égősor –, korcsolyapálya palánkkal és kölcsönzővel, a Mikulás trónja, élő betlehem
  karámmal, parkoló a kombival, lámpaoszlopok, fényfüzérek a fáról a bódékhoz; a fények: világító anyagok – három csoport, kettő
  felváltva lüktet: `updateMarketLights` – és néhány pontfény, mobilon kevesebb); `mlife5.js` (`MLIFE`: járókelők a `WAYS`
  gráfon – sorba állnak a bódéknál, bögrével, kürtőssel mennek tovább, Petyusnak szólnak –, árusok, padon ülők bögrével, kórus,
  a Mikulás – megszólítja Petyust – és a hozzá sorban álló gyerekek, korcsolyázók, élő betlehem – Mária, József, szundikáló
  szamár, bárányok –, Lili a szüleivel – sétál, a bódéknál megáll, Petyussal beszélget; `marketBodies`); `market5.js`
  (`startEp5` / `stepEp5`: esti fény, köd, belső nézet, hóesés, a szülők követése, helynevek, az autó vissza a dombra).

**Tököl főtere, este** (a felhasználó döntése: közepes méret, 2026. 12. 16.). Egy áttekinthető tér, mint a domb: a délkeleti
kamera felől a közepe jól látszik, a magas dolgok (templom, karácsonyfa) északon és középen.

- **Méret és elrendezés:** kb. **90 × 70 m** (`BOUNDS` x −45…45, z −35…35); a tér burkolt (kockakő, havas szélekkel), körben
  alacsony házsor (földszintes / emeletes polgárházak kivilágított ablakokkal – csak a homlokzatuk, a pálya szélén).
  - **Észak:** a **templom** (tornyos, megvilágított homlokzat) a háttérben, előtte a **színpad** (kórus / kis zenekar este 18:00-tól,
    nagy adventi koszorú, mind a négy gyertyája ég).
  - **Közép:** a **nagy karácsonyfa** (kb. 12 m, fényfüzér, csúcsdísz), körülötte padok, a fa tövében ajándékdobozok; a fáról
    fényfüzérek futnak a bódék felé (sugárban, a tér fölött).
  - **Körben 12–16 faházas bódé** két sorban (a kamera felőli sor alacsonyabb, áttetszővé válik, ha takar – mint a büfé):
    lángos, kürtőskalács, forralt bor / puncs, sült gesztenye, mézeskalács, gyertya és dísz, **játékbódé** (rénszarvas-agancs,
    piros orr – 6.), **célbadobó** (plüssmaci – 10.), **fagyöngyös** bódé (8.), kézműves (kötött sapka, sál), sajt / kolbász,
    vattacukor. Mindegyik pult előtt 1–2 sorban álló vevő.
  - **Kelet:** kis **korcsolyapálya** (kb. 20 × 12 m, palánkkal, kölcsönzővel – 7.), a Mikulás a pálya mellett ül a trónján, a
    gyerekek sorban állnak hozzá.
  - **Nyugat:** a **parkoló** (a család kombija – érkezés és indulás) és mellette az **élő betlehem** (fa istálló, szalma, a
    szamár a karámban, bárányok; Mária, József a jászolnál – 9.).
  - **Dél (a kamera felé):** nyitott, alacsony: padok, egy-két lámpaoszlop, a tér bejárata az utcáról – nem takar.
- **Fények (az este a lényeg):** sötétkék ég, csillagok, alacsony holdfény; a fényt a dolgok adják: a fa fényfüzére (színes,
  lassan villódzó), a bódék meleg sárga lámpái és a tetőik fényfüzérei, a lámpaoszlopok, a templom megvilágítása, a színpad
  reflektora. Árnyékot csak a hold vet; a pontfények száma korlátozott (a 2. rész esti otthonának `setEvening` / `addFillLights`
  megoldása: néhány valódi fény + világító anyagok, `emissive`), mobilon kevesebb.
- **Élet:** sok járókelő (párok karonfogva, családok babakocsival, gyerekek vattacukorral, idősek), a bódéknál sorban állók,
  a padokon ülők bögrével (a domb `CUPS` / `holdCup` megoldása), a korcsolyapályán korcsolyázók (`skate5.js` hurkai), a kórus a
  színpadon; Lili a szüleivel sétál, időnként megáll egy bódénál – Petyus odamehet (E: köszön). Az árusok: a lángosos néni (8.),
  a játékbódés, a célbadobós, a kürtőskalácsos (a dombi Marika néni testvére?).
- **Hangulat, hang:** csengettyűk, a kórus (karácsonyi dal a mintás hangszerekkel), zsivaj, a bódékból sistergés, a korcsolyák
  csikorgása; enyhe hóesés (`snow5.js`), a tér szélein hó, a közepén letaposott, nedves kockakő.
- **Szülők:** a vásárban is Petyus nyomában (a domb laza követése: `FOLLOW`, `SLACK`), de időnként megállnak egy bódénál
  (apa sorba áll lángosért – háttal: a 6. csibészség alapja; Angi a dísztárgyakat nézi).
- **Mire épül:** a domb pályájának felépítése (`terrain5.js` rácsa – itt sík, enyhe lépcsőkkel a templom előtt), a bódéhoz a
  `hut5.js` faháza (nyitott pultos változat, `kiosk` voxelmodell), a `stall5.js` sütőpultjai, a `life5.js` felnőttjei, a
  `skate5.js` korcsolyázói, a `prints5.js` lábnyomai (csak a havas szélen).

## A szánkózás  ⬜

- E a szánkónál: fel / le; lejtőn gyorsul, sík terepen áll meg, A / D kormányoz, Shift – hasra fekve gyorsabb; Petyus felfelé húzza
  a szánkót (gyalog). Buckán ugrat, fának ütközve borul. A szülők a domb alján várnak, vagy maguk is lecsúsznak (nagy szánkón).

## Fejlesztési lépések

1. ◐ A szánkódomb helyszíne: ✅ `src/ep5/` váz (`layout.js`, `terrain5.js`, `world5.js`, `ep5.js`), `startEp5`, `loadEp5` a
   `main.js`-ben, dev `?resz=5`, a decemberi csempe (`need: 45, from: 4`, `sub: 'Szánkódomb és adventi vásár'`) · ⬜ havas
   fenyők ✅, élet a pályán ✅ (szánkózó gyerekek, felnőttek a büfénél, a büfés), hóesés ✅, állatok ✅, ⬜ lábnyomok.
2. ⬜ A szánkózás (`sled5.js`), Lili szánkója.
3. ⬜ Filmes nyitány: érkezés a dombhoz, Lili feltűnik.
4. ✅ A domb 5 csibészsége (Hógolyó-orvlövész, Havas fenyő, Apa a kisszánkón, Szánkóverseny Lilivel, Hóember apa ruhájában; Petyus szánkózása ✅), a napló (`MISCHIEFS5`, `petyus.r5.csibeszsegek`, „A szánkódomb” és „Az adventi vásár” oldal) ✅, ⭐ a HUD-on és a csempén ✅.
5. ✅ Utazás oda-vissza (`ep5/meta.js`, `travel5.js`, átvezető, napszak-kártya, `?resz=5&hely=vasar`), a közös rész kiemelése
   (`common5.js`, `cups5.js`) ✅, az adventi vásár helyszíne (`src/ep5/market/`, külön csomag): a tér, a bódék, a fa, a fények, az élet ✅.
6. ⬜ A vásár 5 csibészsége, „Az adventi vásár” oldal.
7. ⬜ Pályaleírások (`docs/palyak/5-domb.md`, `5-vasar.md`), zene (téli / karácsonyi), hangok (hó ropogása, szánkó súrlódása, csengők).

## Döntések

- A december (a felhasználó választása, 2026. 12. 15.): **szánkódomb + adventi vásár**, két napszakkal (délelőtt domb → este vásár),
  mint a 2. részben.
- Szereplők: Petya, Angi, Petyus, és **Lili** – Petyus osztálytársa, szőke copf (a felhasználó ötlete: „egy csinos kislány, Petyus
  ismerőse”). A nővér nem szerepel.
- A 10 csibészség a fenti listával jóváhagyva (2026. 12. 15.).
- Megnyitás: **összesen 45 ★ után** az 1–4. részből (`need: 45, from: 4`); fejlesztői szerveren mindig nyitva.
- Utazás (2026. 12. 16.): **autóval + napszak-kártyával**, bármikor indulhat; **szabadon oda-vissza** (vissza a dombra „másnap
  délelőtt”, így nincs sötét domb); a vásár **Tököl főterén, közepes méretű** (kb. 90 × 70 m).

## Javítandók (felvéve: 2026. 12. 15.)

- [x] **Élet a pályán** ✅ – szánkózó gyerekek mindkét pályán, a felnőttek a büfé körül pihennek (`life5.js`).
- [x] **Padok és melegedők a büfé körül** ✅ – több pad, tábortűz rönkpadokkal, tűzkosarak, állóasztalok (`buildRestArea`, `fire5.js`).
- [x] **A szánkóról leszállás (3.)** ✅ – a kötél felvételekor a szánkó egy pillanatra a levegőbe ugrott (a domb tetejéről beragadt magasságból esett vissza): a szánkó magassága most a saját helyéről indul. A szánkót húzó gyerek mindenen átment: most kitér az útjában állók elől (Petyus, szülők, Lili, a büfés, a többi gyerek, a felnőttek – `walkAround`), a rögzített tárgyakon (rúd, pad, fa) elcsúszik; a húzott szánkót is kitolja belőlük (`keepSledClear`).
- [x] **A szánkóról leszállás (2.)** ✅ – a gyerek a szánkó mellett állt fel, a szánkó a helyén pördült: most kilép, a kötélért hajol, a szánkó az orránál kötött kötélen utánfutóként fordul meg; a kötél látszik; fent a szánkót maga elé emeli és leteszi; a feljáró nem megy át a zászlórúdon.
- [x] **A szánkóról leszállás** ✅ – a gyerek nem a szánkóban áll fel és a szánkó nem ugrik mögé: oldalra kilép, a kötélért nyúl, a szánkót a kötél fordítja meg (`stop → getup → grab` a `life5.js`-ben).
- [x] **Téli ruha az embereken** ✅ – sapka, kabát, sál, kesztyű, hótaposó (`makePerson({ winter: true })`).
- [x] **A bögre felismerhető, jól fogják** ✅ – bögrék, papírpohár, kürtős; behajlított alkar, függőlegesen tartva, kortyoláskor a szájhoz (`cupArm`, `cupTick`).
- [x] **Gőzölgő ital** ✅ – a forró italokból gőz száll (`cupTick`).
- [x] **A büfé berendezése, ajtó, kályha** ✅ – `hut5.js`: konyhabútor, munkapad, mosogató, hűtő, nyitható ajtó, kályha tűzzel, füst a kéményből.
- [x] **A hónak legyen mélysége** ✅ – 16 cm-es friss hóréteg a letaposott részeken kívül, beléjük süllyedő lábak (`SNOW_DEPTH`, `snowView`).
- [x] **Maradjon meg a lábnyom a hóban** ✅ – `prints5.js`: lábnyomok és szánkócsík a friss hóban, kb. 2,5 perc alatt fakulnak el.
- [x] **Nagyobb, szabálytalan tó korcsolyázókkal; gyalog jobban csússzon** ✅ – `POND`, `pondR`, `skate5.js`; a jégen kisebb tapadás, csúszkáló láb, elesés éles fordulónál.
- [x] **Hóesés** ✅ – `snow5.js`.
- [x] **Varjak, nyulak, mókusok** ✅ – `fauna5.js`.
- [x] **Több fa a parkoló körül** ✅ – `buildParkTrees` a `world5.js`-ben.
- [x] **A büfé süt és főz** ✅ – gesztenye, kürtőskalács, forralt bor, tea, kávé (`stall5.js`).

## Javítandók (felvéve: 2026. 12. 16.)

- [x] **Apa sálja vibrál** ✅ – a sál felülete a kabátéval egybeesett (becsült méret): most a nyak körüli csúcsokból mért
  méretnél kicsit nagyobb, a vége a mellkas előtt lóg, egy kicsit lejjebb ül (`addScarf` az `outfit.js`-ben).
- [x] **Apa átment a tárgyakon a büféhez menet** ✅ – a sétái (pad, büfé, hóember, Petyushoz) most útkereséssel mennek:
  egyenesen, ha szabad, különben A* 0,5 m-es rácson az ütközők és a fenyők körül, a sarkok levágva (`src/ep5/route5.js`:
  `findWay5`, `walkRound`).
- [x] **Apa sálja a száját takarta** ✅ – a sál magassága a vállakhoz igazodik, a teteje az áll alatt marad (`addScarf`).
- [x] **Angi sapkája túl nagy, a szemébe lógott** ✅ – a konty miatt a fej mért mérete nagy volt: a sapka alatt a konty eltűnik (`bunZ` a `HIKE_WEAR.angi`-ban – a konty csúcsai a fejbe húzva), a sapka a koponyához illeszkedik, a szemöldök fölött ül (`hatFit`) – a 3–4. részben is.
