# Genesis fejlesztői kézikönyv

## Futtatás

A `development/genesis` ágat használd. Node 24 és npm szükséges. Az `npm ci` a gyökér zárolt függőségei mellett az önálló `@eldermoss/core` munkaterületet is beköti. Az `npm run dev:genesis` a http://localhost:5174/ és a http://localhost:5174/lab/ címeket szolgálja ki. A verziózott offline tár a kész buildben működik.

```sh
npm ci
npm run headless
npm run build:genesis
python -m http.server 4174 --directory dist-genesis
```

Másik terminálban a teljes böngészőteszt saját ideiglenes szervert és új, elkülönített böngészőprofilokat hoz létre.

```sh
python -m pip install playwright==1.56.0
python -m playwright install chromium
npm run smoke:genesis
```

Linuxon hiányzó rendszerkönyvtárak esetén használható a `python -m playwright install --with-deps chromium`. Meglévő Chromium bináris elérési útját a CHROMIUM_BIN változóval adhatod meg. A képek a docs/screens/genesis mappába kerülnek. A többi kötelező ellenőrzést az [AGENTS.md](../AGENTS.md) sorolja fel.

## Mozgás és a próba

Érints meg egy mezőt, hogy odasétálj. Kiválaszthatsz szereplőt, fát, követ, tavat vagy tábortüzet is. A vándor szabad szomszédos mezőt keres. A felső sáv a következő próbához vezet. A tisztáson a hatáserősség 20. A szereplők 60 életerőről indulnak, a tűz hőértéke 80. Kétszer gyógyítsd Eirát, kétszer használd a fizikai hatást az élőholton, majd négyszer a vizet a tábortűzön. Az aktuális állapotból számolt próbaszámláló 3/3-at mutat. A tölgyön a tüzet is kipróbálhatod. Ezek visszajelzések a hatásokról, küldetésjutalom nincs.

PC-n a WASD és a nyilak a képernyő szerinti irányokat, a Q, E, Z, C az átlókat adják. Az 1–4 a négy alsó hatás. A szóköz a következő célhoz visz, amikor nincs gombfókusz. Segítség a kérdőjel alatt. A HU/EN gomb a megjelenítés nyelvét váltja.

## Mit kell módosítani új tartalomhoz?

- A [pálya](../packages/content/neutral.json) véges, 17 × 17 mezős [izometrikus Tiled JSON](https://doc.mapeditor.org/en/stable/reference/json-map-format/). Két eltolás nélküli pontobjektum-réteget használ. Az entities réteg objektumneve lesz a mentett azonosító, típusa a sablon neve. A water réteg a tó egybefüggő mezőit adja. Az [izometrikus objektumok koordinátáinál](https://doc.mapeditor.org/en/stable/manual/layers/) mindkét tengely egysége a tileheight. A cella közepére igazítsd a pontot. Az adapter a pontot egész mezőre képezi, a vetítés az alkalmazás feladata. A fő kódban az azonosító nem függ a Tiled számozásától.
- A fájl [sablonjai](../packages/content/templates.json) adják az alaptulajdonságokat és a Lab által létrehozható típusokat. Az induló objektum áthelyezése mentéskompatibilitási döntés. A renderer egyetlen, lyukmentes tavat és az aktuális méretű tisztás díszítését kezeli.
- A [reakciólista](../packages/content/reactions.json) első illeszkedő szabálya érvényesül. Az illesztés feltételei együtt teljesülnek. A delta művelet a health vagy heat értéket módosítja, a status egyedi állapotot ad. A gyógyítás és a fizikai hatás létformát vizsgál, a tűz anyagot, a víz a tábortűz típusát. A jelenlegi erősség egész 1 és 100 között. Nincs automatikus égéssebzés, halál vagy újraéledés. A nulla életerő is mérhető próbaállapot. Új hatásnál adj címkét, ikont és pozitív, negatív, valamint határértéktesztet.
- A [szimuláció](../packages/simulation/index.ts) egyforma költségű lépéseknél szélességi keresést végez, lépésenként újra ellenőriz. Tilos sarkon átvágni. A Lab a távolságot kihagyva ugyanazt a hatásmotort hívja. Az útvonal, a kijelölt cél és a kamera nézetfüggő és eldobható.
- A [világ](../packages/core/src/world.ts) a komponenseket ellenőrzött másolatként adja ki. A seed és a generátor belső állapota külön mező. A véletlen a tesztentitások helyét választja ki, a próbaterep kötött. Egy hatás egyetlen alkalmazott vagy kihagyott eseményt rögzít. Az utolsó 200 esemény és a folyamatos sorszám menthető.

## Mentés, visszaállítás és telepítés

Az 1-es [séma](../packages/core/src/model.ts) JSON mezői a schema, map, seed, randomState, serial, sequence, elements, entities, events. A pozíció rácskoordináta. A mentésben nincs HTML, sprite vagy Phaser-hivatkozás. Az alfa 3-as sémája másik játékváltozat, itt importáláskor hibás formátumnak számít.

A Genesis pályája és Labja ugyanazon böngészőben és webcímen osztozik egy mentésen. IndexedDB, eldermoss-genesis adatbázis, worlds objektumtár, current kulcs. A [mentőadapter](../apps/isometric/src/storage.ts) sorban ír, és egy tranzakcióban veti össze az előző értéket az aktuálissal. Ha másik lap mentett, az elavult lap nem írhat rá. Mentsd ki az értékes állapotot JSON-ba, majd töltsd újra a lapot. Sérült mentésnél automatikus írás helyett figyelmeztetés jelenik meg. Érvényes exportot importálhatsz vagy megerősítés után új világot indíthatsz. A fájlméretkorlát 1 000 000 bájt. A sémaellenőrzés után a világ hivatkozásait és mezőit is megvizsgáljuk. A szerializált entitáslista legfeljebb 600 000 karakter lehet. Tárolóhiba esetén az állapot csak memóriában marad, lapváltáskor elveszhet.

A Render elkülönített statikus oldala a development/genesis ágat figyeli. A build parancsa `npm ci && npm run lint && npm test && npm run headless && npm run build:genesis`. A publikált mappa `./dist-genesis`. A NODE_VERSION értéke 24, a SKIP_INSTALL_DEPS értéke true. Külön adatbázis-szerver és titok nem kell. Az offline gyorsítótár a build tartalmából kap azonosítót. Új verzió ellenőrzésekor zárd be a régi füleket. A régi munkamenetet a várakozó service worker nem szakítja meg.

A grafika a projekt saját korábbi forest.webp és glade.webp képe, az alkalmazásikonok és a Genesishez készült, generált grove.webp atlasz. A terep és a felület ikonjai saját rajzolókóddal készülnek. A Phaser, eventemitter3 és Zod MIT-licence, valamint a Nunito Sans, Alegreya és Cinzel OFL-szövege [a futó buildben olvasható](https://eldermoss-genesis.onrender.com/NOTICE.txt). A repó saját kódjához és képeihez ez a sprint nem ad általános nyílt licencet.
