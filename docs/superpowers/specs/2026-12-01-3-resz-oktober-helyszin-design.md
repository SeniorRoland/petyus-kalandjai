# 3. rész (Október – túra): a helyszín – terv

## Szándék

A 3. rész egy őszi túra Petyával (apa) és Petyussal, a Rám-szakadék hangulatában: patakvölgy, sziklás szurdok, vaslétrás „via ferrata”, kilátó, tisztás büfével. Angi később csak telefonon szól bele. **Most csak a helyszín készül**: bejárható, hangulatos, élő környezet, amire később a történet és a csibészségek épülnek. A pálya a térbeli kihívásokat (patakon átkelés, mászás, a kilátó) a domborzatból kapja – ezért kell valódi szintkülönbség.

## Célok

- Egy végigjárható túraútvonal: **túrakezdő pont** (tábla) → **patakparti ösvény** (2–3 átkelő: köveken átugrálva vagy a sekély vízben gázolva) → **tisztás** (farönk padok és asztalok, tűzrakó hely, kis faházikós büfé, virágok) → **sziklás rész** (via ferrata: vaslétrák, kapaszkodó vasak, sodronykötél a peremen) → **kilátó** fent.
- Őszi erdő: lombos fák sárga-narancs-vörös lombbal, fenyők, bokrok, kövek, kidőlt rönkök, avar; a tisztáson virágok.
- A patakban kevés, folyó víz; a patak közelében csobogás (térhangként: ahogy közeledsz, hangosabb).
- Petya követi Petyust az úton (2–4 m-re), a kamera és a vezérlés olyan, mint eddig.

## Nem cél most

- Csibészségek, csillagok, napló-bejegyzések, történet / átvezetők, Angi telefonhívása, mentés (napszakok nincsenek – egy délelőtt).

## Ami kudarc lenne

- Sík pálya, „díszlet” sziklákkal; túl sok víz (folyó helyett patak kell); a park vagy a 2. rész lassabb betöltése vagy hibája; olyan mászás, ami a falon átcsúszik.

## Kötöttségek

- Three.js, voxel (kockás) stílus, minden szöveg magyar.
- **Külön töltődő rész** (mint a 2. rész): `src/ep3/…`, a parkkal nem töltődik le; a lakás- és iskolakódot nem használja.
- **Egységes gombok** (a `CLAUDE.md` „Vezérlés” szabálya): E – használat (mászás indítása, leülés a rönkpadra, a büfé), Szóköz – a hely második művelete (itt: **ugrás**), Shift – futás, Q / R és , . – nézet, B – (labda nincs), N, L, O, M, H mint eddig; érintőn ugyanez a HASZNÁL / RÚGÁS (UGRÁS) / FUTÁS gombokkal.
- Telefonon is gördülékeny: összevont hálók, példányosított kellékek, a minőségszint (`quality.js`) szerint ritkább díszítés.

## A választott megoldás (a felhasználó döntése)

**Lépcsős voxel-domborzat.** A talaj 0,5 m-es oszlopokból áll, a magasságuk lépcsőzetes (0,25 m-enként). A patak mélyedésben folyik, a sziklás rész meredek, a tisztás sík. Elvetve: a sima, lankás háló (kilóg a kockás stílusból, a sziklák nem élesek) és a sík talaj tárgyakkal (nincs szurdok-érzés, a via ferrata csak díszlet lenne).

## Felépítés (a többi az építő döntése – lent)

- **Magasságtérkép:** 0,5 m-es rács, a magasság függvényekből: a patak kanyargó vonala körül völgy, a partok lejtenek, északon / északkeleten 8–10 m-rel magasabb sziklás fennsík függőleges sziklafalakkal, a tisztás sík, az ösvény (földút) végig. `groundH(x, z)` a térképből (a karakterek, a kamera, a kellékek mind ebből).
- **Járhatóság:** egy lépés legfeljebb 0,5 m-t léphet fel / le; ennél nagyobb a fal (ütköző). **Szóköz – ugrás** (kb. 1 m előre, 0,6 m fel): így lehet kőről kőre átkelni, vagy egy kis peremre feljutni. A patakban a sekély vízben gázolni is lehet (lassabban, csobbanással).
- **A patak:** áttetsző, mozgó vízfelszín a mederben (10–30 cm mély), a mederben kavics; átkelőknél lapos kövek 0,7–1 m-enként.
- **Via ferrata:** a sziklafalon rögzített útvonal (függőleges vaslétra, kapaszkodó vasak ferdén, a peremen sodronykötél, egy kis híd). Az alján **E – mászás**: Petyus a pályán halad (fel: W / ↑ / a botkormány előre, le: S / ↓), mászó mozdulattal; a tetején kilép a fennsíkra. A kilátó egy faépület lépcsővel a fennsík szélén.
- **Tisztás:** sík fű virágokkal, farönk padok és asztalok (E – leülés), kövekkel körbe rakott tűzrakó hely, kis faházikós büfé pulttal és táblával (egy büfés néni / bácsi).
- **Élet:** Petya követi Petyust; néhány madár, mókus; a lombok lassan hullanak.
- **Hang:** a patak csobogása (térbeli, a legközelebbi patakpont szerint), madarak, szél; saját zene („Őszi túra”, akusztikus / fuvolás); zengetés: szabadtér, a szurdokban több.
- **Beépítés a sorozatba:** az októberi csempe nyitható (egyelőre csillag nélkül, a kiadott változatban is), saját pályaleírás (`docs/palyak/3-tura.md`, a 📖-ban), súgó, a felhők, a 🏠 vissza a menübe.

## Az építőre bízva (az én döntéseim, javíthatók)

- A pálya mérete kb. 120 × 90 m; a túrakezdő pont délnyugaton, a kilátó északkeleten (a délkeleti kamera így a sziklafalakat szemből látja, nem takarják a játékot).
- A sziklák, a büfé, a létrák, a farönkbútor, az őszi fák új voxel-kellékek (külön katalógusban, mint a lakásé); a színek, méretek.
- Petya most csak követi Petyust (a via ferratán is utána mászik vagy lent vár – az építő választ, a történet később dönti el).
- Mentés most nincs (a 🏠 után elölről indul).
