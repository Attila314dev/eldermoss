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
- A böngészőtesztben az automatikus ütés be volt kapcsolva. A 2–6. fejezet teljes érintéses végigjátszása még hátravan.

