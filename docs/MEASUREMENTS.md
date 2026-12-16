# Genesis 001 mérései

2026. december 16. A mérés egy tiszta Git-fájlfából készült, helyi HTTP-szerverrel. Node 24.24.0, npm 11.21.3, TypeScript 5.9.3, Phaser 4.3.0 Canvas, Vite 7.3.8, Vitest 4.1.12, Biome 2.6.11, Zod 4.6.7. A helyi böngésző Python Playwright 1.62.0 és Chromium 143.0.7499.0. A CI saját zárolt Playwright-csomaggal és annak Chromium-verziójával fut.

A kész jelzésig eltelt idő a navigáció megkezdésétől a játéktér, a betűk és a mentési visszajelzés betöltéséig tart. A képrögzítés előtti 250 ms várakozást is tartalmazza. Méretenként egy friss profil futott. Ezek helyi minták, hálózati vagy telefonos sebességre nem általánosíthatók.

| Nézet | Indulás | Ellenőrzés |
| --- | ---: | --- |
| 360 × 700 | 739 ms | Érintés, kamera, gyógyítás, Lab |
| 390 × 844 | 796 ms | A három próba, hat reakció, mentéscsere, két lap, offline, sérült mentés és helyreállítás |
| 430 × 932 | 685 ms | Érintés, kamera, gyógyítás, Lab |
| 1280 × 800 | 781 ms | Billentyűzet, ütközés, gyorsbillentyűk |

A Genesis böngészőtesztben 0 konzolhiba és 0 kezeletlen oldalhiba volt. A képek a docs/screens/genesis mappában keletkeznek. A dist-genesis 27 fájlból áll, összesen 3 399 103 bájt. A 26 előre tárolt fájl mellett a service worker tartozik hozzá. Az azonos tartalmú ismételt build gyorsítótárkulcsa `genesis-7f7d754755076c4f`. A Phaser külön csomagja 1572,96 kB, gzip után 430,03 kB. A Lab HTML nem hivatkozik a motorcsomagra, az offline tár az első teljes letöltéskor mindkét oldalt előkészíti.

A 35 Vitest-próba közül 14 az eredeti alfát, 13 közvetlenül a magot, 8 a szimulációt, a pályaadatot, a vetítést és a réteghatárokat ellenőrzi. Az alfa három szabályszimulációja, első fejezetének böngészőtesztje és offline HTML-próbája is sikerült. A következő méréshez valódi telefonon a képkockaidő, a memóriahasználat és az első önálló célba érés ideje szükséges.

# Első alfateszt

A kiértékelés helyi Node 24 és Chromium 143 környezetben történt. A böngészőteszt mobilnézeteket emulál.

## Játékszabályok

A 14 automatikus teszt ellenőrzi a mentést, átállást az 1-es és 2-es sémáról, hibás bemeneteket, készletfogyást, gondozást, gyűjtést, harcot, útkeresést, a zsilipállások megoldhatóságát és az expedíció elszámolását. A 100 kezdőértékből futtatott expedícióteszt megszakítás után ugyanazokat az utakhoz tartozó kockázatokat kapja.

## Szimuláció

| Útvonal | Megnyitott kapuk | Szint | Számolt művelet | Kitérés | Társ | Kérés |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Fő történet | 6 | 8 | 281 | 46 | 1 | 1 |
| Társgyűjtés | 6 | 9 | 356 | 43 | 24 | 1 |
| Kézműves | 6 | 10 | 290 | 29 | 1 | 30 |

A szimulátor közvetlenül hívja a szabályokat. Lelőhelyeknél előrelépteti az időt, az emléket aktiválja és a küzdelmek elején a megfelelő pozícióba teszi a játékost. A számolt műveletek gyűjtések, kézműves akciók, etetések, bizonyos feladatok, ütések és kapcsolások. Ezekből nem számítunk tényleges játékidőt.

## Böngésző

- 390 × 844 pixel mellett a teszt megnyitotta és visszatöltötte a mellékutat, legyőzte a két őrszemet és a Gyökérőrt, megoldotta a három kapcsolást, helyreállította a malmot, majd újratöltés után a második fejezetben folytatta. Új, üres második profilt is ellenőrzött.
- 360 × 700, 390 × 844 és 430 × 932 esetén ellenőrizte a kezdést, etetést, műhelyt, mentés exportját, importját és a hálózat nélküli újratöltést.
- 392 × 852 pixel mellett a külön HTML hálózat nélkül angol nyelven indult. A teszt eljutott az első etetésig és a mentés visszatöltéséig.
- Az automatikus ütés mindkét böngészős végigjátszásban be volt kapcsolva.

## Teljes kampány a böngészőben

A külön `python tests/campaign.py` próba új profillal indult. A látható gombokon keresztül, gyorsított órával járta végig mind a hat fejezetet. Készített felszerelést és házat, elültetett és betakarított egy bogyót, teljesített egy kérést, fejlesztette Mosslingot, a tizenkét őrszem és a hat főellenfél után helyreállította mind a hat kaput. Az epilógus után a csapat visszatért Mohafalvára. A teszt közvetlenül nem írja a játékállapotot. Ez a próba az előrehaladás lehetőségét ellenőrzi. Az időméréshez és a tényleges érintési célpontok vizsgálatához valódi telefonos próba is kell.

A [12. GitHub-futás](https://github.com/Attila314dev/eldermoss/actions/runs/49755478060) Ubuntu 24.04, Python 3.12, Playwright 1.56.0 és Chromium 141.0.7390.37 mellett szintén átment. Az azonos mérési pontok 360, 390, 430 és 1280 px-en rendre 612, 630, 597 és 679 ms értéket adtak. A gyorsítótárkulcs megegyezett a helyi eredménnyel.
