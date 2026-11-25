# Avalik dashboard ja tulemuste QR-kood

## Jagamine

- Ava halduses **Ürituse seaded → Avalik aadress → Avalik dashboard**. Kopeeri sealt ürituse aadress kujul `/dashboard/<ürituse-aadress>`.
- Dashboard kasutab korraldaja ülevaatega samu komponente. Avalikul lehel on ürituse päis, näitajakaardid, graafikud ja kõrgkoolide koondtabelid.
- Avalik vaade avaneb aktiivse või lõpetatud ürituse puhul sisselogimiseta. Koondtabelid kasutavad avaldatud alade tulemusi ja ilmuvad pärast vastava arvestuse avaldamist. Haldus jääb sisselogimise taha.
- Ürituse seadetes nähtav ja PNG- või PDF-failina allalaaditav QR-kood avab üldise avalike tulemuste aadressi `/tulemused`. See suunab aktiivse ürituse tulemustele. Dashboardil on eraldi jagatav link.
- Railway keskkonnas moodustatakse QR-koodi aadress teenuse avaliku domeeni põhjal.

## Sama väljalaske parandused

- Korraldaja ürituse ülevaates on kaks koondtabelit kõigi ürituse kõrgkoolidega. Tabelite ülanurgast eemaldati olekusildid ja kõrgkoolide arv. Aktiivsusarvestuse tabeli all on selgitus ainult juhul, kui mõni kõrgkool jääb arvestusest välja.
- Ülevaate graafikute teksti suurendati, eemaldati registreerimise olek ja enim osalejaid kogunud alade alapealkiri ning lühendati avaldamise edenemise silti.
- Avaliku aktiivsusarvestuse silt muutub automaatselt lõplikuks, kui kõikide ürituse alade tulemused on lõplikuna avaldatud.
- Tumeda vaate avalike aadresside kastidel on loetav kontrast ja aadressiplokis kuvatakse kaks jagatavat linki.

Uusi andmebaasimigratsioone ei ole.

Railway live-juurutus `a60ddefe-6c3c-4625-b052-9e187fbed8ab` õnnestus. Tootmises kontrolliti YLIPALL IX 2026 dashboardi kahte 12 kõrgkooliga tabelit, avaliku aktiivsusarvestuse lõplikku silti, halduse sisselogimisnõuet, andmebaasi tervist ja QR-koodi sihtaadressi nii PNG- kui ka PDF-vormingus.
