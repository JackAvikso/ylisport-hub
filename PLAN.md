# Ylisport Hubi rakenduse teostusplaan

Lähteallikad:

- `outputs/nouete-vahekokkuvote-v0.2.md`
- `outputs/rakenduse-tehniline-ettevalmistus-v0.1.md`

## Kontrollpunktid

- [x] 0. Projektialus, lokaalne käivitus, andmebaas, kvaliteedikontrollid ja edenemislogi
- [x] 1. Üritused, kasutajakontod, sessioonid, rollid ja audit
- [x] 2. Osalejate Exceli import, vigade aruanne ja haldus
- [x] 3. Spordialad, ajakava, sooarvestus ja tulemuse tüübid
- [x] 4. Kõrgkooli esindajate eelregistreerimine ja limiidid
- [x] 5. Tulemuste sisestamine, lukud, filtrid ja reaalajas eelvaade
- [x] 6. Järjestamine, tulemus- ja aktiivsusarvestus
- [x] 7. Avaldamine, avalik mobiilivaade, otsing ja ekspordid
- [x] 7a. Non-Stopi tulemusetüüp, kolm eraldi Exceli importi, koondpunktid, avalik tabel ja ühine Exceli eksport
- [ ] 8. Koormus-, turbe-, taastamis- ja vastuvõtutestid ning kasutusjuhend

Iga kontrollpunkt on valmis alles siis, kui kood, migratsioonid, automaattestid ja kasutusjuhendi asjakohane osa on uuendatud.

## Esimene vertikaalne rada

Esimese tervikliku kasutusrajana valmib:

1. administraator loob ürituse;
2. administraator impordib osalejad;
3. sisestaja loob individuaalse punktiala;
4. sisestaja lisab tulemused;
5. süsteem arvutab järjestuse ja paremuspunktid;
6. sisestaja avaldab tulemused;
7. vaataja näeb tulemusi;
8. tulemus eksporditakse Excelisse ja PDF-i.

Pärast selle raja valideerimist lisatakse aja-, koha-, võistkonna-, kombineeritud tulemuse ja eelregistreerimise harud.
