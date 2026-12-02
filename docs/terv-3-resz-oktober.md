# 3. rész (Október – Túra a szurdokban): terv

Petyus és apa (Petya) túrázik egy szurdokvölgyben, a Rám-szakadék hangulatára: patakparti ösvény, lépőkövek, erdei tisztás a
büfével, via ferrata egy sziklafalon, a fennsíkon kilátó. Angi csak telefonon lesz hallható.

**Állapot:** ✅ a helyszín (bejárható pálya, mozgás, apa követése, hangok, zene) · ⬜ a történet, a csibészségek, Angi telefonhívásai,
a csillagok és a megnyitási feltétel (most csillag nélkül indítható).

## Röviden

- **Helyszín:** egyetlen szabadtéri pálya (120 × 90 m, `src/ep3/layout.js`): a túra kezdete (DNy) → erdei ösvény → háromszor át a
  patakon → tisztás (rönkasztalok, rönkpadok, tűzrakó, faházikós büfé, virágok) → a sziklafal alja → via ferrata → sziklás
  fennsík (9 m) → kilátó (ÉK).
- **Napszak:** egy októberi délután (napos, meleg színek).
- **Csibészségek:** még nincsenek (később).
- **Szereplők:** Petyus (irányítható), Petya (a nyomában jön), a büfés néni; Angi csak telefonon (később).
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

## Fejlesztési lépések

1. ✅ A pálya adatai és a domborzat (tesztekkel)
2. ✅ A domborzat és a víz hálói
3. ✅ Új voxel-kellékek (Túra)
4. ✅ A pálya felépítése
5. ✅ Mozgás a domborzaton, apa követése
6. ✅ Bekötés: októberi csempe (csillag nélkül), betöltés külön fájlban, HUD, súgó, zene, hangok, pályaleírás
7. ⬜ A történet: Angi telefonhívásai, csibészségek
8. ⬜ Csillagok, napló, megnyitási feltétel

## Döntések

- A túrán Petya és Petyus vesz részt; Angi csak telefonon hallható.
- Egyelőre csak a környezet készül; a megnyitáshoz most nem kell csillag (később fog számítani).
- A domborzat lépcsős voxel-magasságtérkép (nem sima felület).

## Javítandók (felvéve: 2026. 12. 02.)

- [ ] A kezdőpontnál a lombok még részben eltakarhatják a szereplőket elforgatott nézetben (a fa-mentes sáv csak az alapnézetre készült).
