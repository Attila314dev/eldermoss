# Genesis 001

| Terület | Ellenőrzött működés | Határ |
| --- | --- | --- |
| Mag | Entitás, komponensek, seed, eseménysor, önálló Node-futtatás | Kis világokhoz készült, nincs nagyméretű terheléspróba |
| Hatások | Hat szabály, határértékek, ismeretlen eset változtatás nélkül | A további kombinációk és a balansz tervezés alatt |
| Tér | Tiled pontobjektumok, vetítés, útkeresés, akadályok, kamera, érintés és billentyűzet | Egy véges, izometrikus pálya és egy tó |
| Lab | Állapot, nyers komponensek, napló, hatások, öt teszttípus létrehozása, seedelt új világ | A pályával egy profilt használ |
| Mentés | 1-es séma, IndexedDB, JSON-csere, konfliktusjelzés, sérült adatok védelme | Egy böngésző helyi adatai, nincs szerveres szinkron |
| Kliens | Magyar és angol kezelőfelület, offline újratöltés, külön Render-cím | A telefonos nézet emulált Chromium, fizikai készüléken még mérendő |

# Funkciók az első alfában

| Terület | Ellenőrzött működés | Hátralévő munka |
| --- | --- | --- |
| Mozgás | Érintés, húzás, célhoz séta, útkeresés, billentyűzet | Valódi telefonos teljesítmény és elérhetőség mérése |
| Felfedezés | Hat régió, falu, romok, gyorsutazás, ládák | A régiók egyelőre színezett, részben tükrözött pályaváltozatok. Egyedi földrajz és titkos átjárók kellenek. |
| Történet | Hat helyi próba, két válasz a vezetőknél, emlékek és lezárás két nyelven | Hosszabb párbeszédágak, következmények, teljes történeti és fordítási átolvasás |
| Műhely és készlet | Nyolc jártasság, erőforrások, felszerelés, régiós javítások, lelőhelykereső | Egyedi szerszámok, bővebb receptek, fejlődési görbe |
| Társak | 24 megszerezhető társ, etetés, két alakváltás, aktív és gyűjtő szerep | Az alakok méretben, fényben és értékekben változnak. Egyedi fejlett illusztrációk és több képesség hiányzik. |
| Küzdelem | Fenyegetett terület, kitérés, három ütés utáni erő, aktív társ, választható automatikus ütés | Eltérő főellenfélmechanikák, animációk, balansz |
| Romok | Két őrszem, három kapcsolási feladvány, hat főellenfél és helyi javítás | A 18 kezdőállás közös feladványcsaládra épül. Új szobák és feladványok kellenek. |
| Falu | Ház, kert, szüret, műhely, 30 leadható kérés | A kérések öt mintát ismételnek. Saját következmények, szereplőmozgás és egyedi feladatok hiányoznak. |
| Expedíció | Menthető hétszakaszos, elágazó út, választható visszatérés, kockázat és társfüggő jutalom | Több esemény, külön bejárható helyszínek |
| Mentés | 3 hely, IndexedDB, localStorage tartalék, ellenőrző összeg, előző mentés, fájlcsere, két régi séma beolvasása | Hosszú távú migráció és több eszköz közötti kézi teszt |
| Offline | Helyi betűk, telepíthető webalkalmazás, egyfájlos kiadás, maximum 8 órányi passzív gyűjtés | Android telepítés és iOS Safari ellenőrzése |
| Játékidő | A kampány rövid változata végigszimulálható | A 20–30 perces első kaland és a 12 órás teljes játék nem igazolt. |
