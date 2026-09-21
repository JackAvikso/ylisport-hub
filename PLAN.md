# Spordiarvestuse rakenduse teostusplaan

Lähteallikad:

- `outputs/nouete-vahekokkuvote-v0.2.md`
- `outputs/rakenduse-tehniline-ettevalmistus-v0.1.md`

## Kontrollpunktid

- [x] 0. Projektialus, lokaalne käivitus, andmebaas, kvaliteedikontrollid ja edenemislogi
- [ ] 1. Üritused, kasutajakontod, sessioonid, rollid ja audit
- [ ] 2. Osalejate Exceli import, vigade aruanne ja haldus
- [ ] 3. Spordialad, ajakava, sooarvestus ja tulemuse tüübid
- [ ] 4. Kõrgkooli esindajate eelregistreerimine ja limiidid
- [ ] 5. Tulemuste sisestamine, lukud, filtrid ja reaalajas eelvaade
- [ ] 6. Järjestamine, paremus- ja aktiivsusarvestus
- [ ] 7. Avaldamine, avalik mobiilivaade, otsing ja ekspordid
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
