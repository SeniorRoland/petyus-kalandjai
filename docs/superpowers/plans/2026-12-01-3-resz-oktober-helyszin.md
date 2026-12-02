# 3. rész (Október – túra): a helyszín – építési terv

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Egy bejárható, őszi, Rám-szakadék-hangulatú túrapálya (patakvölgy átkelőkkel, tisztás büfével, sziklafal via ferratával, kilátó), amin Petyus jár, ugrik, mászik, leül, Petya követi.

**Architecture:** Külön töltődő rész (`src/ep3/`, mint a 2. rész): a pálya leírása tiszta adat (`layout.js`), a domborzat tiszta függvény (`terrain.js` – Node-ban tesztelhető), a megjelenítés three.js hálókból (`terrainMesh.js`, új kellékek a `voxels-hike.js`-ben), a mozgás a magasságtérképen (`move3.js`), a beépítés az `ep3.js`-ben (`startEp3`, `stepEp3`).

**Tech Stack:** Three.js r187, Vite 8, ES-modulok; tesztek: a Node beépített futtatója (`node --test`), böngészős ellenőrzés a fejlesztői szerveren.

**Spec:** `docs/superpowers/specs/2026-12-01-3-resz-oktober-helyszin-design.md`

## Global Constraints

- A játékban minden szöveg magyar.
- Voxel (kockás) stílus; a talaj 0,5 m-es oszlopokból, a magasság 0,25 m-enként.
- Egy lépés legfeljebb 0,5 m-t léphet fel / le; ennél nagyobb különbség fal.
- Szóköz – ugrás (kb. 1 m előre, 0,6 m fel); E – mászás / leülés / büfé; Shift – futás; Q / R és , . – nézet; N, L, O, M, H mint eddig; érintőn HASZNÁL / RÚGÁS (itt „UGRÁS”) / FUTÁS.
- A víz 10–30 cm mély; a patakban gázolni lehet (lassabban, csobbanással).
- A pálya kb. 120 × 90 m; túrakezdés délnyugaton, kilátó északkeleten (a sziklafalak a délkeleti kamerával szemben); a fennsík 8–10 m-rel magasabban.
- Az `src/ep3/` csak a 3. rész indításakor töltődik le (a park és a 2. rész nem húzza be); az októberi csempe csillag nélkül nyitható (a kiadott változatban is).
- Most nincs: csibészség, csillag, történet, Angi, mentés.

## Review Focus

- Petyus a fennsík pereméről lelépne a mélybe → nem lép le (a perem fal), nem esik át a talajon.
- Ugrás falnak / túl magas peremre → a helyén marad (vagy a legközelebbi járható ponton), nem kerül a talajba.
- A térkép szélén → nem megy ki (szél = fal).
- Petya Petyus után a patakon / a via ferrata alján → átgázol, a ferrata alján megáll és vár, nem megy át a sziklán.
- Telefon: a domborzat háromszögszáma korlátos (< 150 000), a kellékek példányosítva.

---

## Fájlok

| Fájl | Felelősség |
|---|---|
| `src/ep3/layout.js` | a pálya adatai (tiszta): `BOUNDS`, `TRAIL`, `STREAM`, `CROSSINGS`, `CLEARING`, `PLATEAU`, `FERRATA`, `LOOKOUT`, `KIOSK`, `TRAILHEAD`, `START` |
| `src/ep3/terrain.js` | magasságtérkép (tiszta): `buildTerrain(L)`, `heightAt`, `matAt`, `waterAt`, `canStep`, `jumpTarget` |
| `src/ep3/terrainMesh.js` | a domborzat és a víz hálói (three): `buildTerrainMeshes(T)`, `buildWater(T, L)`, `faceCount(T)` |
| `src/voxels-hike.js` | új kellékek (`HIKE_CATALOG`, magát beírja a `CATALOG`-ba), a `designterv.js` is importálja |
| `src/ep3/world3.js` | a pálya felépítése: domborzat, víz, kellékek (erdő, tisztás, büfé, ferrata, kilátó), ütközők |
| `src/ep3/move3.js` | Petyus mozgása a domborzaton, ugrás, gázolás, mászás, leülés; Petya követése |
| `src/ep3/ep3.js` | `startEp3()`, `stepEp3(dt)`, HUD, súgó, kamera, felhők, hang, zene |
| `src/music.js` | új dal: `hike` („Őszi túra”) |
| `src/sfx.js` | `streamLoop` helyett: `startStream()` (folyamatos, térbeli csobogás), `jump`, `wade`, `climbStep` |
| `src/state.js` · `src/menu.js` · `src/main.js` | az októberi csempe (`sub`, `lazy: true`), megnyitás, `loadEp3` / `EP3.stepEp3` a fő ciklusban |
| `src/guide.js` · `docs/palyak/3-tura.md` · `docs/terv-3-resz-oktober.md` · `CLAUDE.md` | leírás, terv, útmutató |
| `tests/ep3/*.test.mjs` · `package.json` | `npm test` → `node --test tests/` |

---

### Task 1: A pálya adatai és a domborzat (tiszta, tesztelt)

**Files:**
- Create: `src/ep3/layout.js`, `src/ep3/terrain.js`, `tests/ep3/terrain.test.mjs`
- Modify: `package.json` (`"test": "node --test tests/"`)

**Interfaces:**
- Produces:
  - `layout.js`: `BOUNDS = { x0: -60, x1: 60, z0: -45, z1: 45 }`; `TRAIL: [x, z][]` (töréspontok, a `START`-tól a ferrata aljáig, majd a fennsíkon a kilátóig); `STREAM: { pts: [x, z][], width: 2.2, depth: 0.2 }`; `CROSSINGS: { x, z, dir }[]` (3 db, ahol a `TRAIL` metszi a `STREAM`-et); `CLEARING = { x, z, r: 11 }`; `PLATEAU: { pts: [x, z][], h: 9 }` (sokszög, északkelet); `FERRATA: { pts: [x, y, z][] }` (alja a fal tövénél a talajon, teteje a fennsíkon); `LOOKOUT = { x, z }`; `KIOSK = { x, z, rot }`; `TRAILHEAD = { x, z }`; `START = { x, z, h }`.
  - `terrain.js`: `buildTerrain(L) → T = { x0, z0, cell: 0.5, cols, rows, h: Float32Array, mat: Uint8Array, water: Float32Array }` (anyagkódok: `MAT = { GRASS: 0, PATH: 1, ROCK: 2, BED: 3, LEAVES: 4 }`); `heightAt(T, x, z) → number` (a cella teteje); `matAt(T, x, z) → number`; `waterAt(T, x, z) → number` (vízfelszín magassága vagy `-Infinity`); `canStep(T, x0, z0, x1, z1) → boolean`; `jumpTarget(T, x, z, heading) → { x, z, y } | null`.

- [ ] **Step 1: Írd meg a teszteket** (`tests/ep3/terrain.test.mjs`)

```js
import test from 'node:test'; import assert from 'node:assert/strict';
import * as L from '../../src/ep3/layout.js'; import { buildTerrain, heightAt, canStep, jumpTarget, waterAt, matAt, MAT } from '../../src/ep3/terrain.js';
const T = buildTerrain(L);
test('a patak medre mélyebben van, mint a partja', () => { const [x, z] = L.STREAM.pts[3]; assert.ok(heightAt(T, x, z) <= heightAt(T, x + 4, z + 4) - 0.5); });
test('a patakban 10–30 cm a víz', () => { const [x, z] = L.STREAM.pts[3]; const d = waterAt(T, x, z) - heightAt(T, x, z); assert.ok(d >= 0.1 && d <= 0.3); });
test('a fennsík 8–10 m-rel magasabb, mint a tisztás', () => { const p = L.PLATEAU.pts, cx = p.reduce((s, q) => s + q[0], 0) / p.length, cz = p.reduce((s, q) => s + q[1], 0) / p.length; const d = heightAt(T, cx, cz) - heightAt(T, L.CLEARING.x, L.CLEARING.z); assert.ok(d >= 8 && d <= 10); });
test('a tisztás sík (±0,25 m)', () => { const c = L.CLEARING; const hs = [[0, 0], [5, 0], [-5, 3], [0, -6]].map(([dx, dz]) => heightAt(T, c.x + dx, c.z + dz)); assert.ok(Math.max(...hs) - Math.min(...hs) <= 0.25); });
test('az ösvény végig járható (a ferrata nélkül)', () => { const pts = L.TRAIL.slice(0, L.TRAIL_FERRATA_INDEX + 1); for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25); for (let k = 1; k <= n; k++) { const t0 = (k - 1) / n, t1 = k / n; assert.ok(canStep(T, ax + (bx - ax) * t0, az + (bz - az) * t0, ax + (bx - ax) * t1, az + (bz - az) * t1), `elakad: ${i}/${k}`); } } });
test('a fennsík pereméről nem lehet lelépni a mélybe', () => { const [x, z] = L.FERRATA.pts.at(-1); assert.equal(canStep(T, x, z, x, z + 3), false); });
test('a térkép széléről nem lehet kilépni', () => { assert.equal(canStep(T, L.BOUNDS.x1 - 0.3, 0, L.BOUNDS.x1 + 0.5, 0), false); });
test('az átkelőknél a kövek ugrással elérhetők', () => { for (const c of L.CROSSINGS) assert.ok(jumpTarget(T, c.x - Math.sin(c.dir) * 1.0, c.z - Math.cos(c.dir) * 1.0, c.dir) !== null); });
test('falnak ugorva nincs cél', () => { const [x, , z] = L.FERRATA.pts[0]; assert.equal(jumpTarget(T, x, z + 1.0, Math.PI), null); });
test('a ferrata folytonos és a fennsíkra visz', () => { const p = L.FERRATA.pts; for (let i = 1; i < p.length; i++) assert.ok(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2]) <= 0.6); assert.ok(Math.abs(p.at(-1)[1] - heightAt(T, p.at(-1)[0], p.at(-1)[2])) < 0.3); });
test('a kilátó és a sziklafal a pálya északkeleti részén (a kamerával szemben)', () => { assert.ok(L.LOOKOUT.x > 0 && L.LOOKOUT.z < 0); assert.ok(L.START.x < 0 && L.START.z > 0); });
test('az ösvény anyaga földút', () => { const [x, z] = L.TRAIL[2]; assert.equal(matAt(T, x, z), MAT.PATH); });
```

- [ ] **Step 2:** `npm test` → FAIL (nincsenek a modulok).
- [ ] **Step 3:** Írd meg a `layout.js`-t (az adatok a fenti nevekkel; `TRAIL_FERRATA_INDEX` = a ferrata aljának indexe a `TRAIL`-ben) és a `terrain.js`-t. A magasság: alap enyhe hullámzás (0–1,5 m) + a patak völgye (a `STREAM` vonalától mért távolság szerint: a mederben −1,2 m, 6 m-en belül lejt) + a fennsík (a sokszögön belül `PLATEAU.h`, a peremén függőleges) + a tisztás és az ösvény simítása (az ösvény 1,6 m széles, a lejtői legfeljebb 0,5 m / cella); minden érték 0,25-re kerekítve. `canStep`: a két pont magasságkülönbsége ≤ 0,5 és mindkettő a `BOUNDS`-on belül (0,5 m-es szegéllyel). `jumpTarget`: 1,0 m előre (fél méterenként mintázva), a cél legfeljebb 0,6 m-rel magasabb és legfeljebb 1,5 m-rel mélyebb, útközben nincs 0,6-nál magasabb akadály; különben `null`.
- [ ] **Step 4:** `npm test` → PASS (12 teszt).
- [ ] **Step 5:** Commit: `3. rész: a pálya adatai és a domborzat (tesztekkel)`.

### Task 2: A domborzat és a víz hálói

**Files:**
- Create: `src/ep3/terrainMesh.js`, `tests/ep3/mesh.test.mjs`

**Interfaces:**
- Consumes: `buildTerrain`, `MAT` (Task 1).
- Produces: `faceCount(T) → number` (tiszta: a látható oldal- és tetőlapok száma); `buildTerrainMeshes(T) → THREE.Mesh[]` (16 m-es darabok, vertex-szín, `vcMat`; a tetők anyag szerint: fű – őszies zöld-sárga foltokkal, ösvény – barna, szikla – szürke, meder – kavics, avar – narancsbarna); `buildWater(T, L) → THREE.Mesh` (áttetsző, a mederben, a felszín finoman hullámzik – `onBeforeCompile`-ben idő uniform: `waterTime`).

- [ ] **Step 1:** Teszt (`tests/ep3/mesh.test.mjs`): `faceCount(buildTerrain(L)) * 2 < 150000` (háromszögek).
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** `faceCount` + a hálók (csak a látható lapok; oldallap csak ahol a szomszéd alacsonyabb; a sziklafalak oldala `ROCK` színnel, réteges csíkokkal).
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit: `3. rész: a domborzat és a víz hálói`.

### Task 3: Új kellékek (`voxels-hike.js`)

**Files:**
- Create: `src/voxels-hike.js`
- Modify: `src/designterv.js` (import, mint a `voxels-home.js`)

**Interfaces:**
- Produces: `HIKE_CATALOG` (magát beírja a `CATALOG`-ba, „Túra” kategória), az azonosítók: `autumn_tree` (4 változat: sárga, narancs, vörös, rozsda – bükk / tölgy alak), `autumn_bush` (3), `rock_big` (4), `step_stone` (3, lapos), `fallen_log` (2), `log_bench`, `log_table`, `fire_pit`, `kiosk` (faházikó pulttal, ablakkal, „BÜFÉ” táblával), `trail_sign` (térképes tábla), `ladder` (1 m-es vaslétra-darab), `rung` (kapaszkodó vas), `cable_post` (sodronykötél-tartó), `lookout` (fa kilátó lépcsővel, ~5 m), `leaf_pile`, `mushroom` (2).

- [ ] **Step 1:** A buildereket és a katalógus-bejegyzéseket írd meg (ütközők: fák `r`, rönkpad `{hx, hz, h: 0.5}`, büfé `{hx, hz, h: 2.6}`, kilátó `{hx, hz, h: 5}`).
- [ ] **Step 2:** Ellenőrzés: `npm run dev` → `/designterv.html` → a „Túra” kategória minden eleme megjelenik, hibaüzenet nélkül (konzol üres).
- [ ] **Step 3:** Commit: `3. rész: új voxel-kellékek (Túra)`.

### Task 4: A pálya felépítése (`world3.js`)

**Files:**
- Create: `src/ep3/world3.js`

**Interfaces:**
- Consumes: Task 1–3; a `world.js` `addBoxCol`, `addCircleCol`, `colliders`, a `home.js` `put` mintájára egy saját példányosító (`put3(id, x, z, rot, v, o)` + `flush3()`), mert a `home.js` a 2. részé.
- Produces: `buildHike() → { T }` (felépít mindent, beállítja a `setGround((x, z) => heightAt(T, x, z))`-t); `HIKE` objektum: `{ T, benches: {x, z, h, seatH}[], ferrataBase: {x, z}, ferrataTop: {x, z}, streamPts }`.

- [ ] **Step 1:** Domborzat + víz + kellékek: erdő a lejtőkön (őszi fák, fenyők, bokrok, kövek, rönkök, avar, gombák – az ösvénytől ≥ 2 m-re, a patak partján sűrűbben; a minőségszint szerint ritkítva), az átkelőknél `step_stone`-ok 0,8 m-enként a víz fölött, a tisztáson rönkpadok és asztalok (3 asztal 2–2 paddal), tűzrakó, büfé (+ büfés néni `makePerson`), virágok (`wildflower`, `bed_*` nélkül), a túrakezdésnél tábla, a sziklafalon a ferrata (`ladder` / `rung` / `cable_post` a `FERRATA` pontjai mentén), fent a `lookout`.
- [ ] **Step 2:** Ellenőrzés a böngészőben (Task 6 után teljes): itt egy ideiglenes `?resz=3` dev-indítással képernyőkép a tisztásról, a patakról és a sziklafalról.
- [ ] **Step 3:** Commit: `3. rész: a pálya felépítése`.

### Task 5: Mozgás a domborzaton (`move3.js`)

**Files:**
- Create: `src/ep3/move3.js`, `tests/ep3/move.test.mjs`

**Interfaces:**
- Consumes: `canStep`, `jumpTarget`, `waterAt`, `heightAt` (Task 1); `HIKE` (Task 4); az `input.js` `keys`, `touch`; a `G.petike`, `G.petya` Actorok; az `appliances.js` `seating` helyett saját `seat3` objektum.
- Produces: `moveStep(T, pos, dx, dz) → { x, z }` (tiszta: csúszás a fal mentén – előbb x, aztán z); `movePetyus3(dt)`; `climb = { on, i, t }` (a ferrata pályáján: fel / le, a végén kilép); `followDad(dt)`; `action3() → { txt, use(), kick?() } | null` (a prompt és az E / Szóköz).

- [ ] **Step 1:** Teszt (`tests/ep3/move.test.mjs`): `moveStep` a fennsík peremén lefelé nem enged (a pozíció változatlan), a fal mentén elcsúszik (a falra merőleges komponens 0); egy patakmeder-pontban `waterAt` > `heightAt` (gázolás).
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** A mozgás: kamera-relatív irány (mint az `ep2.js`-ben), futás Shift, a talaj magassága `heightAt` (simítva a lépcsőknél), vízben 0,55× sebesség és csobbanó lépés (`sfx.wade`), Szóköz – ugrás `jumpTarget` szerint ívben (0,45 mp), E a ferrata aljánál – mászás (a `FERRATA.pts` mentén, W / ↑ fel, S / ↓ le, karok felváltva, a tetején kilépés), E a rönkpadnál – leülés (mozgás – felállás), E a büfénél – a büfés köszön („Szia! Forró tea, pogácsa?”). Petya 2–4 m-re követi Petyust (ugyanazzal a `canStep` szabállyal; a patakon átgázol; a ferrata aljánál megáll és vár, rászól: „Óvatosan, fogd a kapaszkodót!”).
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit: `3. rész: mozgás a domborzaton – ugrás, gázolás, mászás, leülés; Petya követi`.

### Task 6: A rész beépítése a sorozatba

**Files:**
- Create: `src/ep3/ep3.js`, `docs/palyak/3-tura.md`, `docs/terv-3-resz-oktober.md`
- Modify: `src/state.js` (október: `sub: 'Túra a szurdokban'`, `lazy: true`), `src/menu.js` (`open = ep.lazy || (ep.need && ep2Unlocked())`), `src/main.js` (`loadEp3`, `startEp3`, a fő ciklus `G.episode === 3 ? EP3.stepEp3`, az `ep3Btn` „Betöltés…”-sel, mint a 2. részé), `src/guide.js` (fül: `['3-tura', 'Túra']`, `G.guidePage = '3-tura'`), `src/music.js` (`hike`), `src/sfx.js` (`startStream`, `jump`, `wade`, `climbStep`), `CLAUDE.md`

**Interfaces:**
- Consumes: Task 4–5.
- Produces: `startEp3(): Promise<void>` (a park helyére a túra; `G.episode = 3`; nap, ég, fények: őszi délelőtt; HUD: „🍂 Október – Túra a szurdokban”, súgó (a `#help` a 3. rész gombjaival: WASD, Shift, Szóköz – ugrás, E – mászás · leülés · büfé, Q / R · , ., N, L, O, M, H), a hely neve: Túrakezdés / Patakpart / Tisztás / Via ferrata / Kilátó), `stepEp3(dt)`.

- [ ] **Step 1:** `ep3.js` + a beépítés (felhők a pálya fölött, `setSpace('park')`, a szurdokban `hall`-hoz közeli zengetés – új tér: `gorge` az `audio.js` `SPACES`-ében; zene `setBaseMusic('hike')`; a patak csobogása: egy folyamatos zajforrás, a hangereje és a panorámája a legközelebbi patakpont szerint).
- [ ] **Step 2:** Ellenőrzés a böngészőben (asztal és fekvő telefon 740×360): a csempéről indul („Betöltés…”, villanás nélkül), a park kódja / a 2. rész nem töltődik le; végigjárás: patak átkelés ugrással és gázolással, tisztás – leülés, büfé, ferrata fel-le, kilátó; Petya követ és a ferrata alján vár; a konzol hibátlan; képernyőképek.
- [ ] **Step 3:** `npm run build` → a `dist/assets`-ban külön `ep3-*.js`.
- [ ] **Step 4:** Leírások: `docs/palyak/3-tura.md` (a pálya, irányítás, „csibészségek: hamarosan”), `docs/terv-3-resz-oktober.md` (a terv-szerkezet szerint: Állapot, Röviden, Pontozás – később, Helyszín ✅, Fejlesztési lépések, Döntések, Javítandók), `CLAUDE.md` (fájltábla, modulok, Betöltés).
- [ ] **Step 5:** Commit: `3. rész: a túra beépítése (csempe, indítás, HUD, hang, zene, leírások)`.
