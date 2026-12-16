# Eldermoss · Sprint 001 – Genesis

**2026. december 16.** A Neutral tesztvilág játszható, a Developer Lab és a mentés működik. A Genesis külön fejlesztői előnézet. A korábbi alfa továbbra is a saját címén érhető el.

[Játszható Genesis](https://eldermoss-genesis.onrender.com/) · [Developer Lab](https://eldermoss-genesis.onrender.com/lab/) · [GitHub fejlesztői ág](https://github.com/Attila314dev/eldermoss/tree/development/genesis) · [Korábbi alfa](https://eldermoss.onrender.com/)

## Átadás és gyors próba

Érintsd meg **A tisztás próbája** sávot, várd meg, hogy a vándor Eira mellé érjen, majd használd a Gyógyítást. Eira 60-ról 80 életerőre kerül. A Lab megnyitásakor válaszd ki Eirát. A naplóban és a komponensekben ugyanazt az eredményt találod. A fizikai hatás 20-as erősséggel 60-ra viszi vissza. A következő cél az élőholt, amelyre fordított szabály érvényes.

A [fejlesztői kézikönyv](../GENESIS.md) tartalmazza a futtatási parancsokat, a mentéscserét, a pályaszerkesztést és a három próba megoldását. A [kiinduló audit](../audit/001-BASELINE.md) a meglévő alfa állapotát és kockázatait, a [mérések](../MEASUREMENTS.md) a környezetenkénti eredményeket rögzítik.

## Elkészült funkciók

| Terület | Ellenőrzött eredmény |
| --- | --- |
| World Kernel | Önálló strict TypeScript-csomag. Egyedi azonosítók, létrehozás, eltávolítás, komponensmódosítás és törlés, pozíció, életerő, anyag, létforma, elemek, készlet, interakció, állapotok és hő. |
| Szimuláció | Seedelt véletlengenerátor folytatható állapottal. Feliratkozás az eseményekre, 200 bejegyzéses napló és folyamatos sorszám. Útvonal és ütközés a renderelőtől függetlenül. |
| Hatásmotor | Hat konfigurált reakció, alsó és felső határok, ismételt státusz és ismeretlen eset biztonságos kezelése. Az öt elem regisztrált, a kezdőterület Neutral. |
| Izometrikus kliens | 17 × 17 mező, 19 kiinduló entitás a játékossal együtt. Kamerakövetés, érintés, kattintás, billentyűzet, szereplők, fák, sziklák, tó és tábortűz. Három rövid próbafeladat magyarul és angolul. |
| Developer Lab | A célpont, hatás és erősség kiválasztható. Az állapot, a nyers komponensek és a napló együtt frissül. Ötféle új tesztentitás, megadható seed és megerősített világcsere. |
| Mentés | Saját IndexedDB-adatbázis, 1-es JSON-séma, automatikus és kézi mentés, betöltés, export és validált import. A hibás helyi rekord írásvédett, a második lap elavult írását a tranzakció elutasítja. |
| Kiadás | Külön Vite build, manifest, tartalomfüggő offline gyorsítótár, licencjegyzék, külön Render statikus oldal és GitHub Actions ellenőrzés. |

### Kísérleti reakciók

A Vitest közvetlenül a magot, a Playwright a pálya és a Lab közös munkamenetét vizsgálta. Az alábbi példák a böngészőtesztből származnak.

| Célpont | Hatás | Eredmény |
| --- | --- | --- |
| Ember | Fizikai, 17 | 100 → 83 HP |
| Ember | Gyógyítás, 11 | 83 → 94 HP |
| Élőholt | Gyógyítás, 20 | 100 → 80 HP |
| Élőholt | Fizikai, 13 | 80 → 93 HP |
| Fa | Tűz | Az állapotok közé bekerül a burning |
| Új tábortűz | Víz, 19 | A hő 80 → 61 |
| Szikla | Víz | Nincs reakció, az állapot változatlan |

## Tesztek és telepítés

- Tiszta Git-fájlfából az npm ci, a külön mag- és projekt-típusellenőrzés, a Genesis-lint, az önálló Node-próba és mindkét build sikerült. Az npm audit a korábbi három bejegyzés után 0 ismert sérülékenységet jelzett.
- **35/35 Vitest-próba sikeres.** A 13 magteszt külön is lefutott. A 35 tartalmazza a 14 korábbi alfatesztet. Az összes kiinduló objektum megközelíthető, a 289 mező vetítése visszaalakítható. A mag és a szimuláció importirányát automata teszt ellenőrzi.
- Mobilnézetek Chromiumban, 360 × 700, 390 × 844 és 430 × 932. Asztalon 1280 × 800. A karakter érintésre mozog, a kamera követi, billentyűzetről is irányítható. A próba elérte a 3/3-at. A Labon át az offline újratöltés, a JSON-csere, a hibás import, a kétlapos ütközés, a sérült helyi adat védelme és a visszaállítás sikerült. A Genesis tesztben nem volt konzol- vagy oldalhiba.
- Az eredeti alfa három szimulációja mind a hat térséget elérte. Az alfa böngészőtesztje az első fejezetet, a második fejezet mentését, az üres második profilt, a mobilos importot és az angol offline HTML-t igazolta.
- A [11. GitHub-futás](https://github.com/Attila314dev/eldermoss/actions/runs/49754998684) a böngészőtelepítésen állt meg. A Playwright 1.56.0 nem támogatta a futtató által választott Ubuntu 26.04 képet. Ubuntu 24.04-en a [12. futás](https://github.com/Attila314dev/eldermoss/actions/runs/49755478060) mindkét kliens böngészőtesztjével és a képernyőképek feltöltésével együtt sikeres volt. A [main korábbi hibáját](https://github.com/Attila314dev/eldermoss/actions/runs/49669804428) külön kell átvezetni a kiadási ágra.
- A Render a development/genesis ágról publikálja a dist-genesis mappát. Az ellenőrzött implementáció `f09d8746033b`, a telepítés `dep-dch4sfvb9u1s73c7kntg`, a státusz live. A nyilvános címen külön böngészőből is végrehajtottam a mozgást, a gyógyítást, a Lab fizikai hatását, az újratöltést és a visszalépést a pályára. Alkalmazáshiba nem látszott. A felhőböngésző saját bővítménye egy külön metaadatküldési hibát naplózott. A mobilméreteket a lefordított kliens helyi és CI-tesztjében ellenőriztem.

## Technikai döntések és eltérések

A Drive Game Design Foundation v0.2 és az ADR-001 alapján az első fejlesztési perspektíva az izometrikus 2D. A négy játékvonal és a kampány nézőpontjainak sorrendje változatlan. Az eredeti alfa kampányállapotának közvetlen átalakítása kockáztatta volna a meglévő profilokat. A Genesis saját buildet, webcímet és mentést kapott. Az alfa forrása, eredeti képei és render.yaml fájlja változatlan.

A [Phaser 4.3.0](https://phaser.io/download/release/v4.3.0) Canvas módban fut. A Node 24-ben önállóan működő mag npm-munkaterület. A világ és az események ennek külön moduljai. A szimuláció, a tartalom, a mentési adapter, a vetítés és a felület külön fájlokat kaptak. A javasolt könyvtárlista üres world és engine-api csomagjait kihagytam. A Tiled JSON-ból a szükséges két pontobjektum-réteget használjuk. Az import ellenőrzéséhez Zod, a linthez Biome, a böngészőhöz a meglévő Python Playwright illeszkedik. A régi Vitest fejlesztői lánc helyett a 4.1.12-es változat került a zárolt függőségek közé.

## Nem elkészült funkciók és ismert korlátok

- Ez egy rövid technikai próbapálya. A teljes kampány, az összes elemkombináció, a végleges világok, a teljes képességfa, a petfarm, a gazdaság, a többjátékos mód, a sorskockarendszer, a platformer és a 3D későbbi munka.
- A hat szabály kísérleti. A nulla életerő és az égés tesztállapot. Nincs végleges harci balansz, időalapú égési kár vagy halálrendszer.
- Fizikai telefonon, iOS Safariban és hosszú munkamenettel nem történt mérés. A Tiled JSON betöltőjét teszteltem, a grafikus szerkesztővel végzett teljes oda-vissza mentést még nem. A terep egy lyukmentes tóra és az aktuális díszítésre készült.
- A helyi tár kiesésekor lapváltáskor elveszhet a csak memóriában tartott állapot. A Lab ugyanazon profilban dolgozik, a módosításai hatnak a pályára. A Genesisnek egy profilja van. Felhőmentés és automatikus alfamigráció nincs.
- A Vite a Phaser 430 kB körüli gzipméretére és a Zod két, eltávolított optimalizációs megjegyzésére figyelmeztet. Ezek nem állították meg a fordítást. Az előtöltött fájlok összméretét, a teljes állapot gyakori másolását és a nagyszámú tesztentitás melletti útkeresést készüléken is mérni kell.

## Licencek és költség

A projekt eredeti erdei és tisztásgrafikáit a Genesishez készített saját, generált atlasz egészíti ki. Külső játékból származó képet, hangot vagy karaktert nem vettem át. A Phaser, eventemitter3 és Zod MIT-licence, valamint a három Fontsource betűcsalád OFL-szövege a [NOTICE.txt](https://eldermoss-genesis.onrender.com/NOTICE.txt) fájlban olvasható. A saját projekt általános terjesztési licencéről külön döntés szükséges.

**Többletköltség 0 Ft.** Külön statikus oldal készült a meglévő Render-munkaterületen. Nem indult fizetős szerver, adatbázis, külső API vagy előfizetésváltás. A build és a forgalom a meglévő szolgáltatási keretet használja.

## GitHub-előzmény

[Attila314dev/eldermoss](https://github.com/Attila314dev/eldermoss) · `development/genesis`. Kiindulópont a main `d0854d800aa7886a80362150dfa4fb0c1e60aa6a` változata. A táblázat a GitHub-azonosítókat használja. A szinkronizálás minden commitnál azonos Git-fájlfát ellenőrzött. A jelentést tartalmazó dokumentációs zárócommit a [fejlesztői ág naplójában](https://github.com/Attila314dev/eldermoss/commits/development/genesis/) követi az alábbiakat.

| Commit | Tartalom |
| --- | --- |
| [`639acfec072e`](https://github.com/Attila314dev/eldermoss/commit/639acfec072e162522d26631195b4e7ef997c006) | Kiinduló audit és elkülönítés |
| [`db7d394cf8b0`](https://github.com/Attila314dev/eldermoss/commit/db7d394cf8b0fbbedd0c5a33e072556ded7e05b6) | Önálló mag, validáció, események és reakciók |
| [`33b1af1cc1c4`](https://github.com/Attila314dev/eldermoss/commit/33b1af1cc1c48d2ece267c92e7df7d7e1100f52a) | Pályaszimuláció, ütközés, útvonal és seedelt létrehozás |
| [`d204619c8444`](https://github.com/Attila314dev/eldermoss/commit/d204619c844426a8e54e4b94fefb336bc126021d) | Kétnyelvű Developer Lab és IndexedDB-adapter |
| [`de963db5da98`](https://github.com/Attila314dev/eldermoss/commit/de963db5da980bd273e9f6ea83e863fc87bf9152) | Eredeti erdei atlasz |
| [`05c633ffe85c`](https://github.com/Attila314dev/eldermoss/commit/05c633ffe85c0d64dbc78e3f1eebd64c087bb499) | Izometrikus Phaser-kliens és offline build |
| [`c1c47d17ef2c`](https://github.com/Attila314dev/eldermoss/commit/c1c47d17ef2cc75dd51f38a03ef066f2c6cc01ec) | Kétklienses CI és érintéses regressziós teszt |
| [`b316ec3b96d5`](https://github.com/Attila314dev/eldermoss/commit/b316ec3b96d542d65ae1c085f69e38cfc580af42) | Tiled objektumrétegek és név szerinti mentésazonosítás |
| [`f09d8746033b`](https://github.com/Attila314dev/eldermoss/commit/f09d8746033bd59719588ea7aec42257f3ddd1a0) | Kompatibilis CI-környezet, réteghatárok, mentési korlátok és licencek |

## Következő sprint

1. Mérjük meg Androidon és iOS-en a célválasztás pontosságát, a képkockaidőt, a memóriát és a háttérből visszatérést. Figyeljük meg, hogy új játékos segítség nélkül megérti-e a fordított reakciót.
2. Vezessük át külön ellenőrzéssel az alfa CI-környezetének javítását. A két játék kódjának összevonásáról külön döntés kell.
3. Adjunk egy rögzített mentést és ismételhető eseménysort a következő perspektíva kísérletéhez. Ellenőrizzük, hogy az állapot nézetváltás után is azonos marad.
4. A következő tartalombővítés előtt legyen mentési migrációs próba és teljesítménykeret. A világ új reakcióit csak jóváhagyott tervezési döntés alapján vegyük fel.
