# Avalik dashboard ja tulemuste QR-kood

## Jagamine

- Ava halduses **Ürituse seaded → Avalik aadress → Avalik dashboard**. Kopeeri sealt ürituse aadress kujul `/dashboard/<ürituse-aadress>`.
- Haldus ja avalik dashboard kasutavad ühist ülevaadet ning sama andmeallikat. Ülevaates on ürituse päis, korraldaja teadaanded, näitajakaardid, graafikud, kõrgkoolide koondtabelid ja viimati avaldatud tulemused. Teadaande muutmine on administraatorile haldusvaates; avalik vaade kuvab salvestatud teksti.
- Avalik vaade avaneb aktiivse või lõpetatud ürituse puhul sisselogimiseta. Koondtabelid kasutavad avaldatud alade tulemusi ja ilmuvad pärast vastava arvestuse avaldamist. Haldus jääb sisselogimise taha.
- Ürituse seadetes nähtav ja PNG- või PDF-failina allalaaditav QR-kood avab üldise avalike tulemuste aadressi `/tulemused`. See suunab aktiivse ürituse tulemustele. Dashboardil on eraldi jagatav link.
- Railway keskkonnas moodustatakse QR-koodi aadress teenuse avaliku domeeni põhjal.

## Korraldaja ülevaate näitajad

Ürituse ülevaate paremas ülanurgas kuvatakse „Korraldaja teadaanded“. Ürituse administraator saab samal lehel teksti lisada, muuta või välja tühjendades eemaldada.

Ülemisel real on neli kaarti. Need näitavad osalejate ja sooritatud osaluste arvu, alade arvu ning avaldatud tulemuste osakaalu. Osalejate kaart näitab ka meeste ja naiste arvu. Osaluste kaardil jagatakse kummagi soo osaluste arv sama soo nimekirjas olevate osalejate arvuga, sealhulgas osaluseta osalejad. Iga osaleja arvestatakse ühe spordiala kohta üks kord. Puuduva soo korral jääb osaleja koguarvu sisse. Kui vastava soo osalejaid pole, kuvatakse keskmise asemel kriips.

„Avaldatud tulemusi“ loeb iga esialgse või lõpliku avaldamisega ala ühe korra. Kõigi alade avaldamisel on näit 100% ka siis, kui osa tulemusi on esialgsed. Riba on avaldatud aladel roheline, sisestamisel kollane ja ülejäänud avaldamata aladel punane. „Viimati avaldatud tulemused“ järjestab esialgsed ja lõplikud avaldatud tulemused avaldamisaja järgi, uusim eespool. Iga avaldamise juures on aeg ja olek. „Näita esialgseid tulemusi veebis“ lüliti lisab ala loendisse esialgsena. Lüliti infomärk selgitab avaliku kuvamise ja lõpliku kinnitamise vahet. Aeg pärineb lüliti viimasest sisselülitamisest. Iga ala kuvatakse ühe korra. Lõplik avaldamine asendab sama ala esialgse avaldamise loendis. Kuvatakse iga arvestuse kohad 1–3 koos viikide, nime, kooli lühendi ja tulemusega.

Ülevaate lõpus on sisselülitatud individuaalarvestuste TOP 3 kaardid. Laial ekraanil on medalite ja aktiivsuse meeste ning naiste kaardid ühes reas. Avalikul dashboardil kasutatakse 16:9 ekraanidel kompaktsemat paigutust, et ülevaade mahuks paremini ühele ekraanile. Kasutatakse samu avaldatud alasid, järjestust, meeste ja naiste arvestust ning viike nagu tulemuste vaates. Medalikaardil on kulla, hõbeda ja pronksi arv eraldi ning punktisumma arvutatakse nagu tulemuste vaates (3/2/1). Igas arvestuses kuvatakse kuni kolm nime. Iga kaardi all kuvatakse kolme punkti märgis.

## Sama väljalaske parandused

- Ülevaate aktiivsusarvestuse tabelis kuvatakse ainult arvestusse kuuluvaid kõrgkoole. Tulemusarvestus kuvatakse eraldi tabelis.
- Ülevaate graafikute teksti suurendati, eemaldati registreerimise olek ja enim osalejaid kogunud alade alapealkiri ning lühendati avaldamise edenemise silti.
- Avaliku aktiivsusarvestuse silt muutub automaatselt lõplikuks, kui kõikide ürituse alade tulemused on lõplikuna avaldatud.
- Tumeda vaate avalike aadresside kastidel on loetav kontrast ja aadressiplokis kuvatakse kaks jagatavat linki.

Uusi andmebaasimigratsioone ei ole.

Railway live-juurutus `a60ddefe-6c3c-4625-b052-9e187fbed8ab` õnnestus. Tootmises kontrolliti YLIPALL IX 2026 dashboardi kahte 12 kõrgkooliga tabelit, avaliku aktiivsusarvestuse lõplikku silti, halduse sisselogimisnõuet, andmebaasi tervist ja QR-koodi sihtaadressi nii PNG- kui ka PDF-vormingus.

Korraldaja ülevaate aktsendid lähtuvad ürituse seadetes valitud teemavärvist. Olekuvärvid ja poodiumikohtade märgised on eristatavad.

Avalik dashboard kuvab laiekraanil 16:9 paigutust ilma fikseeritud pikslilise maksimumlaiuseta. Päise all on neli mõõdikut, keskel kõrgkoolide arvestused ja paremal kuni viis järgmisena algavat ala, kolm viimati avaldatud ala ning viis populaarseimat ala. Individuaalsed TOP 3 tabelid on all. Kitsal ekraanil saavad kaardid liikuda üksteise alla. Haldusülevaade kasutab sama komponenti, andmestikku, paigutust ja loendite piiranguid. Jagatud aadress kohandab ühise vaate 16:9 teleekraani kõrguse ja laiusega. Haldusvaade kasvab sisu järgi ning administraator saab seal teadaannet muuta.
