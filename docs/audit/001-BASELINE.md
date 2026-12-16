# Genesis induló audit, 2026. december 16.

## Forrás és határ

A Drive Game Design Foundation v0.2 az ADR-001 fejlesztési sorrendjét rögzíti. Elsőként izometrikus 2D prototípust építünk. A négy játékirány és az öt elem közös világmodellje hosszú távú cél. A további perspektívák és a 32 elméleti állapot tartalma kívül esik ezen a sprinten. A Trello audit-, hatásrendszer- és prototípuskártyái kapcsolódnak a munkához. Privát tervezési linket és személyes adatot a nyilvános forrásba nem másolunk.

A GitHubon az audit kezdetén csak a `main` ág létezett. Az Attila314dev/eldermoss nyilvános tároló négy bejegyzése időrendben `bedd180`, `c81cf48`, `4113389`, `d0854d8`. A kiinduló teljes azonosító `d0854d800aa7886a80362150dfa4fb0c1e60aa6a`, a helyben és a GitHubon ellenőrzött fájlfa `55316bae87a759e191c7f828dbf98e839b8422b4`. Az API-val szinkronizált helyi Git-előzmény eltér, a tartalom azonos. Erről a pontról ágazik le a `development/genesis`. A Render [éles oldala](https://eldermoss.onrender.com/) a main változatot szolgálja ki. A legutóbbi telepítés állapota live. A GitHub Actions munkafolyamat fájlja létezik, az induló SHA-hoz a csatlakozó nem adott vissza távoli futást.

## Mit igazolt az induló próba?

- Node 24.24.0, npm 11.21.3, TypeScript 5.9.3 strict, Vite 7.3.8, Vitest 3.2.7. Az npm ci, a 14 teszt, a build és a három szimuláció sikerült. A Playwright teszt Chromium 143 alatt eljutott a második fejezethez. A 360, 390 és 430 pixeles vizsgálat, az import és a hálózat nélküli újratöltés is lefutott.
- Az alfa Canvas 2D-t használ. Az egyjátékos kampány, a hat rövid régió, a harc, a társak, a gyűjtés és az expedíciók már működnek. A meglévő mentés három IndexedDB-profilt és a 3-as sémát használja. Az új játékalap külön buildet, adatbázist, origin-t és gyorsítótárat kap.
- Az útkeresés, a harc és a mentés részben levált a felületről. Az 1792 soros src/main.ts még együtt kezeli az állapotot, a bemenetet, a megjelenítést és a mentés időzítését. A kampány Game típusa konkrét küldetésekhez kötött. A mag újrahasznosítását akadályozná, ha ezt a típust bővítenénk tovább.
- Megtartjuk a régit, újrahasználjuk az eredeti grafikát, a betűket, az offline tesztek mintáját és a build-eszközöket. A régi pálya képpont-alapú ütközését és a DOM-függő mentést nem másoljuk át a közös magba.

## Kockázatok és válaszok

| Megfigyelés | Intézkedés |
| --- | --- |
| A zárolt fejlesztői tesztláncra az npm audit két kritikus és egy közepes bejegyzést adott a Vitest, tinypool és @vitest/mocker csomagokra. | Kompatibilis Vitest-frissítés, ismételt audit és alfa-regresszió. |
| A követett fájlok célzott titokmintakeresése nem adott találatot. Ez nem teljes előzmény- vagy biztonsági audit. | Nincs kliensoldali hitelesítő adat. Az éles mentések nem kerülnek be a tesztbe. |
| A helyi JSON és az importált adatok nem megbízhatók. A régi felület több helyen HTML-t állít össze. | A Genesis importnál szigorú séma, méretkorlát, pozíció- és referenciavizsgálat kell. Megjelenítés csak adatként. |
| Külön lapokon történő mentés vagy sérült tároló adatvesztést okozhat. | Verzióellenőrzött írás, külön visszaállítás és mentéspróba. |
| A grafikai atlaszokat korábbi projektmunka hozta létre. A tárolónak nincs általános nyílt licence. | A játék saját képeihez ne rendelj külső licencet. A Fontsource Alegreya, Nunito Sans és Cinzel OFL-szövegeit, a Phaser és eventemitter3 MIT-szövegét a preview is szolgálja ki. |
| A valódi telefonok képkockaideje és memóriaterhelése ismeretlen. | Mobilméretek és helyi mérés, majd készülékes ellenőrzés. A további perspektívákhoz csak az adatmodell hordozhatóságát vizsgáljuk. |

A választott motor [Phaser 4.3.0](https://phaser.io/download/release/v4.3.0). Az npm nyilvántartásban elérhető stabil csomag, a projekttel való kompatibilitást külön fordítás és böngészős próba dönti el. A mag önálló, DOM nélküli TypeScript-csomag. A pályaadatok egyszerű JSON-rácsot használnak. A naprakész bizonyítékokat a [sprintjelentés](../reports/SPRINT-001-GENESIS.md) tartalmazza.

## Kiegészítés a távoli futások vizsgálata után

A GitHub Actions felületén azonosított és a feladatnaplóból ellenőrzött [eredeti main futás](https://github.com/Attila314dev/eldermoss/actions/runs/49669804428) és a [11. futás](https://github.com/Attila314dev/eldermoss/actions/runs/49754998684) ugyanott bukott el. Az ubuntu-latest az Ubuntu 26.04 képet adta, amelyen a rögzített Playwright 1.56.0 nem tudta telepíteni a Chromiumot. A push eseményt megadva a csatlakozó a futásokat is visszaadta. A Genesis ágon Ubuntu 24.04, Node 24, a v7-es hivatalos GitHub-műveletek és a Chromium headless shell használatával a [12. futás](https://github.com/Attila314dev/eldermoss/actions/runs/49755478060) minden lépése sikerült. A main workflow-ját ez a sprint nem írta át.

A Vitest 4.1.12-re frissítés és a teljes újratelepítés után az npm audit 0 ismert sérülékenységet jelzett. A követett fájlok célzott titokmintakeresése az implementáció után sem adott találatot. A Genesis-alpha határon a két külön fordítás és mindkét böngészőteszt sikerült.
