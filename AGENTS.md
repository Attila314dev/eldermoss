# Eldermoss fejlesztési rend

Munkakezdés előtt olvasd el a PROJECT_STATE.md, a docs/FEATURE_MATRIX.md és a docs/MEASUREMENTS.md aktuális változatát. Az új játékszabályokat vesd össze a Game Design Foundation v0.2, az ADR-001 és a docs/WORLD_BIBLE.md állításaival. Tervezési forrás a Drive, megvalósítási forrás a GitHub, feladatkövetés a Trello. A privát munkafelületek tartalmát és linkjeit ne másold ki a nyilvános tárolóba.

## Vízió és határok

Mobilra szánt fantasy RPG. Easy to learn. Hard to master. Impossible to fully predict.
A Life & Settlement, Adventure, Chronicles és Mastery közös világban működik. A Neutral kiinduló környezet. A Water, Fire, Air, Light és Shadow az öt elem. Az első fejlesztési perspektíva az izometrikus 2D. A platformer későbbi, a 3D opcionális. A Genesis hat kísérleti reakciója próbához készült, a végleges világ törvényeiről külön döntés kell.

A main ágon kiadott 0.1.0-alpha.1 és a Genesis külön cél. A meglévő alfa saját kliensét, három profilját, 3-as sémáját, domainjét és Render-beállítását őrizd meg. A Genesis az 1-es sémát, saját domaint és saját IndexedDB-adatbázist használ. Az alfa és a Genesis mentése nem felcserélhető.

## Függőségek

| Réteg | Feladata és megengedett függősége |
| --- | --- |
| packages/core/src/model.ts | Adattípusok és Zod-sémák. Csak JSON-ban ábrázolható értékek. |
| packages/core/src/world.ts | Világállapot, komponensek, azonosítók, események és véletlengenerátor. Csak a mag modelljét használja. |
| packages/core/src/effects.ts | A szabályok értelmezése a modell és a World használatával. A szabályokat a hívó adja át. |
| packages/content | Tiled JSON, sablonok és reakciók. Nem tartalmaz futtatható kódot. |
| packages/simulation | A magot és a tartalmat kapcsolja össze. Ide tartozik a lépés, az útkeresés, a világ indítása és betöltése. |
| apps/isometric/src | Phaser-adapter, vetítés, terep, HUD, bemenet, Lab és az IndexedDB-adapter. A felület a szimulációt hívja. |

A mag nem ismeri a tartalomfájlok helyét. A szimuláció nem ismeri a kamerát vagy a mentés helyét. A Lab ugyanazt a Session osztályt használja, mint a pálya. A későbbi nézetek a szimulációhoz kapcsolódjanak.

## Kötelező konvenciók és tiltások

- Strict TypeScript, explicit importok, stabil gépi azonosítók, magyar és angol felület. Tartsd meg a fájl környezetének stílusát. A mag Node 24-ben közvetlenül futtatható TypeScript legyen.
- A magba és szimulációba tilos Phaser-, DOM-, böngészőtár-, renderelő- és hálózati függőséget vinni. Tilos ott képpontokkal, képkockaszámmal, faliórával vagy Math.random használatával játékszabályt meghatározni.
- Tilos a szabályokat a Labban, a HUD-ban vagy második fizikai motorban újra megvalósítani. Tilos lefordított szöveget, függvényt vagy grafikus objektumot menteni. Ismeretlen reakciónál maradjon érintetlen a célpont.
- A mentés külső adat. Betöltés előtt teljes ellenőrzés szükséges. A sérült mentést sose írd felül automatikusan. Sémaváltáshoz migráció, hibás bemeneti és visszatöltési teszt is kell. Játékosmentés ne kerüljön a tárolóba.
- A többletköltség kerete 0 Ft. Csak az eldermoss repót és az ahhoz tartozó fejlesztői statikus szolgáltatást kezeld. Hitelesítő adat, környezeti fájl, node_modules, generált build vagy valódi felhasználói adat ne legyen commitban.
- Csak eredeti vagy igazolt licencű képet, hangot és betűt használj. Dokumentáld a forrást, a felhasználási feltételeket, a szükséges szövegeket a build is tartalmazza.

## Munkafolyamat és ellenőrzés

A Genesis célága `development/genesis`. Kis, önálló értelmű commitokat készíts. Ellenőrizd a távoli fejet és a diffet. Ne használj kényszerített push-t. A main kiadásáról külön döntés kell. A Genesis build célja dist-genesis, az alfáé dist. Figyelj arra, hogy a gyökér render.yaml az alfához tartozik.

Az alábbi parancsokat a tároló gyökeréből futtasd Node 24 és Python Playwright Chromium mellett.

```sh
npm ci
npm run typecheck
npm run lint
npm run test:core
npm test
npm run headless
npm run build:genesis
npm run build
npm run simulate
npm run smoke:genesis
npm run e2e
```

Nézd meg a 360, 390 és 430 px széles képeket, ellenőrizd a billentyűzetet, az offline újratöltést, a mentést, a Labot és a konzolt. Hibát a forrásánál javíts. Teszt elhagyása vagy a hibák elnyelése nem javítás. Éles vagy személyes profilt sose használj írásos teszthez.

Záráskor frissítsd az állapotot, a mátrixot, a változásnaplót, a méréseket és a sprintjelentést. Jelöld külön a mért, szimulált és még ismeretlen eredményeket. A Trellóban csak ellenőrzött feladatot zárj le. A v1.0.0 csak teljes tartalom, igazolt végigjátszhatóság és ellenőrzött éles telepítés után adható ki.
