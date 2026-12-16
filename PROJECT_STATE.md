# Eldermoss · Genesis 001

2026. december 16. A [fejlesztői előnézet](https://eldermoss-genesis.onrender.com/) és a [Lab](https://eldermoss-genesis.onrender.com/lab/) külön Render-szolgáltatásban fut. Forrás a development/genesis ág. A main és az éles alfa elkülönül.

A fejlesztés kiindulópontjai az [audit](docs/audit/001-BASELINE.md), a [kézikönyv](docs/GENESIS.md), a [mérések](docs/MEASUREMENTS.md) és a [sprintjelentés](docs/reports/SPRINT-001-GENESIS.md). A Genesis a packages/core, packages/content, packages/simulation és apps/isometric könyvtárakban van. Az új világ egyetlen helyi mentést használ 1-es sémával. A játékmag Node 24-ben önállóan tesztelhető. A korábbi alfát a lentebbi külön állapotlap írja le.

Következő lépés a valódi Android- és iOS-eszközös mérés, majd a rövid próbák megfigyelése segítség nélkül. A második nézethez először a mentés hordozhatóságát kell mérni. A végleges balansz, a teljes kampány, a platformer és a 3D nyitott kérdés marad.

# Eldermoss · 0.1.0-alpha.1

A projekt első játszható alfája. A következő munkamenetben az AGENTS.md után olvasd el a [funkciómátrixot](docs/FEATURE_MATRIX.md) és a [méréseket](docs/MEASUREMENTS.md). A jelenlegi mentésséma 3. A helyi profilok neve eldermoss, a gyorsítótár verzióját a build a tartalomból számítja ki.

## Ellenőrzés

Az npm ci, npm test, npm run build, npm run simulate és npm run e2e helyben lefutott. A kezdő kaland böngészőből teljesíthető. A hatodik kapuig és az epilógusig a szabályszimuláció mellett gyorsított böngészős teszt is eljutott. A teljes kampánypróbát a python tests/campaign.py indítja. A 12 órás változat és a v1.0.0 kiadás feltételei még nem teljesülnek.

## Következő munkamenet

1. A mentés megőrzése mellett játssz végig egy teljes útvonalat valódi telefonon, kézi harccal a 2–6. fejezetben. Mérd az aktív játékidőt és a képernyőn megjelenő akadályokat.
2. Bővítsd a malmot külön vízvezető és kerékszobával. Legyen visszanyitható rövidítés és egy választható mentőfeladat a falu számára. Ezek után mérd az első 20–30 percet friss játékossal.
3. Adj a lápnak egyedi pályát, főellenfélmintát és történeti következményt. Majd ugyanígy különítsd el a többi vidéket.
4. Készíts külön fejlődési grafikákat, és ellenőrizd a kézi harc nehézségét valódi mobilon is.
5. Új mentési mezőknél frissítsd az importot, a sérült példány kezelését és a verzióváltási teszteket.
