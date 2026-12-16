# Döntési napló
* 2026-12-15. Statikus, kliensoldali TypeScript és Canvas 2D. A determinisztikus szimuláció a rajzolás nélkül is futtatható. A kis bejárható területekhez saját útkeresés és rétegezés elegendő, a DOM adja a szöveg és az érintőfelület nagy részét.
* Vite, Vitest, Chromium és Python Playwright. Az utóbbi már elérhető a tesztgépen. A gyártási csomaghoz nincs szükség Pythonra.
* Közös adatmodell és két nyelv. Három önálló IndexedDB profil, forgó másolat, kézi JSON. Nincs fiók vagy fizetős szolgáltatás.
* A tulajdonos által létrehozott publikus eldermoss GitHub repó a cél. A Render cél statikus szolgáltatás. Önállóan megnyitható HTML is készül a hálózat nélküli kipróbáláshoz.

## Genesis 001 · 2026. december 16.

Az ADR-001 alapján az izometrikus tesztvilág az első új megjelenítés. A fejlesztési sorrend nem rögzíti a kampány nézőpontjainak sorrendjét. A motorfüggőséget a kliensnél állítjuk meg. A világ és a hatások egy önálló npm-munkaterületen belül külön modulok. A működő második adapter előtt nincs külön engine-api csomag.

A Tiled pontobjektumának neve a mentett azonosító. A tárgy képe a kliens választása. A szimuláció egész mezőkkel dolgozik. Az új reakciók adatvezéreltek, összetett új viselkedéshez ellenőrzött művelet szükséges. A próbacélok levezetett állapotok, nincs külön jutalomrendszer.

Külön build, Render-oldal és mentési séma teszi lehetővé az alfa érintetlen üzemét. Az új sémában a regisztrált elemek, komponensek, napló és a véletlengenerátor állapota együtt utazik. A döntések részleteit a [kézikönyv](GENESIS.md) tartalmazza.
