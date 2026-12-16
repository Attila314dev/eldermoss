# Eldermoss · Echoes of the Hollow

## Genesis · 001 fejlesztői előnézet

[Nyisd meg a tisztást](https://eldermoss-genesis.onrender.com/) · [Developer Lab](https://eldermoss-genesis.onrender.com/lab/) · [Fejlesztői kézikönyv](docs/GENESIS.md) · [Sprintjelentés](docs/reports/SPRINT-001-GENESIS.md)

A fejlesztői ág egy bejárható izometrikus próbapályát, grafikus motortól független játékmagot és külön tesztfelületet tartalmaz. Érintsd meg a felső próbasávot, majd válaszd a Gyógyítás gombot. Eira életereje 60-ról 80-ra nő. A Lab ugyanazt a helyi világot nyitja meg. A mentés a böngészőhöz és a webcímhez tartozik.

Node 24 alatt az `npm ci` után az `npm run dev:genesis` indítja a fejlesztői verziót. Az `npm run headless` önállóan futtatja a szimulációt. Az `npm run build:genesis` eredménye a dist-genesis mappa. Az `npm run smoke:genesis` friss profillal ellenőrzi a kész buildet. A tesztelési környezetet az [AGENTS.md](AGENTS.md) írja le.

## Korábbi [játszható alfa](https://eldermoss.onrender.com/)

Az alábbi leírás és a sima `npm run build` a korábbi alfához tartozik. Az alfa és a Genesis külön mentési sémát használ.

Egy levélfülű társ, egy fordítva járó malomkerék és hat lezárt kapu. Álló képernyős, magyarul és angolul játszható böngészős kalandjáték.

**0.1.0-alpha.1** · Rövid, játszható változat. A 12 órás történet még fejlesztési cél. A jelenlegi hat fejezet közös pályaszerkezetre és rövid próbákra épül.

## Első lépések

- Érints meg egy szereplőt vagy lelőhelyet. A vándor odasétál és interakcióba lép vele. Húzással közvetlenül irányíthatod.
- A felső küldetéssáv odavezet a következő lépéshez. A Zsák és a Műhely iránytűje megkeresi a nyersanyagot.
- Három ütés után jöhet az erőtámadás. A piros körből lépj ki, vagy közvetlenül becsapódás előtt térj ki. Az automatikus ütést a fogaskeréknél kapcsolhatod be.
- Eira után a Térkép menü Mellékgyökerek pontján külön expedíció indulhat. Hét elágazás vár. A már hazavitt zsákmány biztonságban marad.
- A Térképen hazatérhetsz a faluba. Vess el egy bogyót, majd szüretelj. Egy második, csalival megszelídített lény anyagot gyűjthet.

Asztali vezérléshez használd a WASD-t vagy a nyilakat. Az E és a szóköz végrehajtja a közeli műveletet, a Shift kitér, a Q erőtámadást indít.

## Mentés és offline játék

Három helyi profil van. A játékmentés az adott böngészőhöz és webcímhez tartozik. A fogaskeréknél JSON-ba exportálhatod, majd másik eszközön importálhatod. Böngészőadatok törlése előtt készíts másolatot. A letöltött HTML és a weboldal külön tárhelyet használhat.

Az első teljes online betöltéskor a service worker gyorsítótárazza a játékot. A build az önálló, fájlból is megnyitható `standalone/Eldermoss.html` változatot is elkészíti.

## Fejlesztés

Node 24 alatt futtasd a következőket.

```sh
npm ci
npm run dev
```

A kiadás ellenőrzéséhez Python 3 és Playwright Chromium is kell.

```sh
npm test
npm run build
npm run simulate
python -m pip install playwright
python -m playwright install chromium
npm run e2e
python tests/campaign.py
```

A `CHROMIUM_BIN` környezeti változóval külön Chromium bináris választható. A böngészőteszt saját helyi szervert indít. A képernyőképek a `docs/screens/` mappába kerülnek.

A Render statikus webhelyként a `dist` könyvtárat szolgálja ki. A játék nem használ külső API-t, adatbázist, hirdetést vagy fizetési rendszert.

## Projektállapot

- [Aktuális állapot és következő feladatok](PROJECT_STATE.md)
- [Funkciók és hiányosságok](docs/FEATURE_MATRIX.md)
- [Mérések](docs/MEASUREMENTS.md)
- [Világszabályok](docs/WORLD_BIBLE.md) és [történeti időrend](docs/STORY_TIMELINE.md)
- [Változásnapló](CHANGELOG.md)
