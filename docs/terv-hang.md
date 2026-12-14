# Hang és zene: terv

A játék hangja: pályánkénti aláfestő zene, izgalmas jelenetekben saját jelenetzene, rövid zenei jelzések, és minden hangeffekt újratervezve. Minden szintetizált (WebAudio, mintafájlok nélkül), így nincs letöltendő hangfájl, és offline is szól.

**Állapot:** ✅ kész – hangmotor (keverő, térhatás), 4 pályazene + 6 jelenetzene + 7 zenei jelzés, kb. 120 elnevezett hangeffekt (a régi, szétszórt hívások mind lecserélve), hangterv oldal (`/hangterv.html`, csak fejlesztői szerveren). ◐ Fülre hangolás: a hangerőket mérés alapján állítottam be; a végső finomhangolás a felhasználó meghallgatása után.

## Röviden

- **Meghallgatás:** `npm run dev` → http://localhost:5173/hangterv.html – minden zene (lejátszás, ütemszámláló), jelenetzene, zenei jelzés, beszédhang, hangeffekt és hangszer egy gombnyomásra; keverő (fő, zene, effekt), térhatás-választó (park, szoba, iskolai folyosó, fürdő), térbeli próba (bal ↔ jobb, közel ↔ távol), a park alapzaja. A kiadott változatban nincs benne (a `vite.config.js` nem építi).
- **A játékban:** M vagy 🔊 – **minden** → **csak effektek** (zene nélkül, 🔉) → **néma** (🔇); megjegyzi (`petyus.hang`). **Beállítások** (⚙️ jobb fent, **O**, a kezdőképernyőn „⚙️ Beállítások”; `src/settings.js`): a zene és az effektek (a beszéddel együtt) hangereje külön csúszkával (0–100 %; alap: zene 40 %, effektek 80 %), a hangmód, alapértékek – megjegyzi (`petyus.hangero`), nyitva a játék áll.
- **Fájlok:** `src/audio.js` (motor), `src/music.js` (zene), `src/sfx.js` (hangeffektek + katalógus), `hangterv.html` + `src/hangterv.js` (meghallgatás).

## A hangmotor (`audio.js`)  ✅ kész

- **Keverő:** `sfxBus` (effektek), `voiceBus` (beszédhangok), `musicBus` (zene), `outBus` (a külvilág: a park alapzaja, udvar, utca) → `master` → kompresszor (összefogja a keveréket, és véd a torzítástól) → hangszórók.
- **Térhatás (zengetés):** egy konvolver, a helyszínhez gyártott lecsengéssel (`setSpace`): **park** (rövid, puha), **szoba** (bútorozott lakás), **hall** (az iskola folyosója, hosszú, fényes), **fürdő** (csempe, csengő). A parkban mindig park; a 2. részben Petyus helye szerint (fürdő / WC → fürdő; a lakás többi része → szoba; erkély, udvar → park; az iskolában bent → hall, a WC → fürdő, az udvar → park).
- **Térbeli hang:** `soundAt(x, z, fn)` – sztereó helyzet és távolság szerinti halkulás a kamera nézőpontjától; távolabb a hang tompább is (a magasak előbb vesznek el).
- **Zaj:** három előre legyártott zajpuffer (fehér, rózsaszín, barna), véletlen helyről lejátszva – a régi motor minden zajos hanghoz új puffert gyártott (lassú volt).
- **Építőkockák:** `tone` (a négyszög és fűrész jelek aluláteresztővel szelídítve), `noise`, `sweep` (mozgó szűrő: suhanás, csobbanás), `fm` (harang, üveg, fém), `pluck` (pengetett húr), `trill` (sípgolyó, elektromos csengő).
- **Beszédhangok** (`sVoice`): szótagonként más magánhangzó-szűrő (formáns) – emberibb „gagyogás”; beszéd alatt a zene halkabb (ducking).

## A zene (`music.js`)  ✅ kész

Saját szekvencer (16-os rács, swing, akkordok ütemenként, minták, dallamsor), előretekintő ütemezéssel az audio órán (pontos ritmus akkor is, ha a képkockák akadnak). Váltáskor áttűnés. Hangszerek (hangmintákkal, lásd lent; eredetileg szintetizálva): ukulele, marimba, xilofon, elektromos zongora, csengettyű, fütty, fuvola, pizzicato, vonósok (tremolós is), réz, szintetizátor-dallam, akkord-ütés, basszus, nagybőgő, üstdob; dobok: lábdob, pergő, perem, taps, lábcin, nyitott cin, shaker, seprű, tam, cintányér, szívdobogás.

| Zene | Hol szól | Tempó · hangnem | Hangszerek | Állapot |
|---|---|---|---|---|
| **Napos park** | 1. rész, a park | 112 · C-dúr, swing | ukulele, fütty, marimba, nagybőgő, shaker | ✅ |
| **Reggeli kakaó** | 2. rész, otthon reggel | 86 · F-dúr, swing | elektromos zongora, csengettyű, basszus, seprű | ✅ |
| **Csengő után** | 2. rész, az iskola | 120 · G-dúr | pizzicato, xilofon, könnyű dob | ✅ |
| **Esti mese** | 2. rész, otthon este | 72 · d-moll | zongora-arpeggio, vonósszőnyeg, fuvola (dob nélkül) | ✅ |
| **Kergetőzés** | a macska kergeti Petyust; apa a szökőkútnál; apa Karcsi után; apa rohan a WC-re | 160 · a-moll | xilofon, akkord-ütés, galoppozó basszus | ✅ |
| **Lábujjhegyen** | bújócska; torony apa fején; a lepedős kísértet; Angi keresi a kulcsot; iskolai csibészségek (valami a kézben, a szék az óra alatt, a szemüveg keresése) | 96 · e-moll | pizzicato, halk vonósok | ✅ |
| **Száguldás** | rollerverseny; kutyaszán | 150 · D-dúr | szintetizátor-dallam, ütések, hajtós dob | ✅ |
| **Csibész-játék** | vízipisztoly, pénzhalászat, fotóbomba, lufi, dekázás, Fordított edzés, morzsás zacskó | 126 · C mixolíd | marimba, ukulele, funky basszus | ✅ |
| **Nyitány** | a park filmes nyitánya; a 2. rész ébresztése | 100 · d-moll | rézfúvósok, vonósok, pizzicato, üstdob | ✅ |
| **Tizenegyes** | a tizenegyes a tévében | 76 · e-moll | tremolós vonósok, szívdobogás | ✅ |

- **Zenei jelzések** (`stinger`): *Csibészség teljesítve* (marimba-futam + réz + cintányér; minden csillagnál csengettyű), *Hoppá* (wah-wah – ha nem lett jobb), *Ijesztés* (a macska fúj, Angi sikít, a béka, a kísértet a sötétben), *Leleplezés* (a vizes szivacs, a kísértet világosban), *Gól*, *Csillag*, *Lopakodás kezdete*.
- **Hangerő:** a dalok mérés alapján kiegyenlítve (a fő kimeneten ≈ −30 dB RMS az alapszinten; a lopakodó és a feszült kicsit alatta), a zene alapszintje (`musicLevel` 0,24) az effektek és a beszéd alatt van.
- **Mintás hangszerek** ✅ (2026. 12. 14., a felhasználó jóváhagyta a park zenéjén): a szintetizált hangszerek helyett a
  MuseScore_General hangkészletből (MIT) kivágott hangminták szólnak – `samples.js` (lejátszás: a legközelebbi felvett hang
  áthangolva, a felvett hangok 6 félhangonként; kitartott hangszereknél kiengedés a hang végén), `samples-data.js` (hangszerenként
  GM-program vagy dobhang, a felvett hangok, a hangerő a szintetizálthoz mérve), `public/zene/*.mp3` (26 fájl, ~1,6 MB, monó
  80 kbit/s); gyártás: `cd tools/promo && node minta.js [hangszer …]`. GM-ben nincs ukulele: nylonhúros gitár; a „lead”
  négyszögjel-szintetizátor, az „akkord-ütés” szintetizátor-réz. Egy zene indításakor a saját hangszerei töltődnek le, 8 mp múlva a
  többi; amíg nincs betöltve, a szintetizált szól. A szívdobogás szintetizált maradt. Összehasonlítás: `?minta=0` (a régi hang).
- **Bekötés:** park – `parkMusic()` a `main.js`-ben (`G.pstate` → jelenetzene, a nyitány `pro.on`); 2. rész – `ep2Sound()` az `ep2.js`-ben (napszak → alapzene; `wk.on`, `dadChasing()`, `cf.st`, `tm.st`, `gh.sheet`, `kh.phase`, az iskolában `SC.schoolCue()`).

## A hangeffektek (`sfx.js`)  ✅ kész

Minden hang „foley” módra rétegezve: test (puffanás, hangmagasság) + textúra (szűrt zaj: fa, víz, ruha, levegő) + részlet (kattanás, csengés, nyikorgás). Kategóriák (a hangterv oldalon is így):

- **Játék és felület:** felvétel, letétel, nem lehet, kapcsoló, sikerült, csillag, visszaszámlálás és rajt, ugrás, suhanás, fényképező.
- **Labda, park:** rúgás (bőr csattanás + puffanás), pattanás, kapufa (üreges fémes kongás), kortyolás, morzsa, érme, bírói síp (sípgolyós trilla), tömeg ujjong, lufi, porfelhő, tüsszentés, moped, turbó, parkőr.
- **Víz:** csobbanás, nagy csobbanás, csepp, vízsugár, csap, zuhany, vécélehúzás, pisilés, kiöntés, öblítés, fogmosás.
- **Lakás:** ajtó nyílik / csukódik (kilincs, nyikorgás, puffanás), ajtócsapás, szekrény, hűtő (a tömítés szív), fiók, széktolás, ruha / takaró / lepedő, kotorászás, kulcscsomó, WC-ülőke, kávéfőző, lépések padló szerint (fa, csempe, kő, fű).
- **Gépek:** sípolás, mikró (zúgás, csengő), vízforraló (melegszik → forr → kattan), odaégő serpenyő, számítógép, tévé (bekapcsol, csatornaváltás, szurkolók, gól, síp, a sorozat hegedűi), ébresztőóra.
- **Emberek:** sikítás, öklendezés, csípős, lihegés, KONG, BÚÚÚ, NEEE, gyomorkorgás, puki, horkolás, az osztály nevet, HŰŰŰ, Petyus fütyörészik.
- **Állatok:** kutya, macska (vokálszűrős nyávogás), fújás, dorombolás, madarak (négyféle), szárnycsapás, felrebbenő raj, béka, Karcsi.
- **Iskola:** elektromos csengő, kréta, a mutató tekerése, tornatanár sípja, pingpong, kosárlabda, gyerekzsivaj.
- **Utca, környezet:** biciklicsengő (FM-harang), autóduda, fékcsikorgás, drámai ütés, elhaladó autó; a park alapzaja (lombsusogás + távoli forgalom).

## Fejlesztési lépések

1. Hangmotor: buszok, kompresszor, térhatás, előre gyártott zaj, új építőkockák  ✅
2. Zene: szekvencer, hangszerek, 4 pályazene  ✅
3. Jelenetzenék és zenei jelzések, bekötés a parkba és a 2. részbe  ✅
4. A régi hangeffektek felmérése és cseréje elnevezett, rétegzett hangokra (`sfx.js`)  ✅
5. Háromállású hang gomb (minden / zene nélkül / néma)  ✅
6. Hangterv oldal (`hangterv.html`)  ✅
7. Hangerők kiegyenlítése mérés alapján  ✅ · fülre hangolás a visszajelzés után  ◐
8. Mintás hangszerek a szintetizáltak helyett (`samples.js`, `tools/promo/minta.js`)  ✅ · a hangerők fülre hangolása (a vonósok, rézfúvósok rövid hangokon mérve)  ◐

## Javítandók (felvéve: 2026. 11. 29.)

- [ ] Fülre hangolás a meghallgatás után (hangerők, tempók, egyes effektek).
- [x] **A zene picit halkabb legyen; beállítás felület a zene és az effektek hangerejére külön.** ✅ A zene alapszintje kb. 3,5 dB-lel halkabb (0,24 → 0,16 a zenebuszon = 40 %). Új ⚙️ Beállítások ablak (O, a kezdőképernyőn is): Zene és Effektek és beszéd csúszka, hangmód (Minden / Zene nélkül / Néma), Alapértékek; a játék megjegyzi.
