# Munkarend
Először olvasd el a PROJECT_STATE.md és az AGENTS.md aktuális változatát. Az új játékszabályokat vesd össze a docs/WORLD_BIBLE.md állításaival.
* Csak az eldermoss repót és az ahhoz tartozó új statikus szolgáltatást kezeld. A keret nulla forint. Ne commitolj titkot, felhasználói mentést, node_modules-t vagy dist-et.
* Stabil azonosító helyett sose tárolj lefordított szöveget. Új állapothoz migráció és visszatöltési teszt is kell. Egy korábbi sérült profilt sose írj automatikusan felül üres mentéssel.
* A felület és a történet mindkét nyelven készüljön. A 360, 390, 430 px-es képernyőképet nézd meg. Használj eredeti grafikát.
* Ellenőrzés Node 24 alatt npm ci, npm test, npm run build, npm run simulate, npm run e2e. Python Playwright és Chromium szükséges a böngészőteszthez.
* A munkamenet végén frissítsd az állapotot, a mátrixot, a változásnaplót és a méréseket, majd commitolj. A v1.0.0 csak teljes tartalom, igazolt végigjátszhatóság és ellenőrzött éles telepítés után adható ki.
