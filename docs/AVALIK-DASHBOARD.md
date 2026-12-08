# Avalik dashboard ja tulemuste QR-kood

## Jagamine

- Ava halduses **Ürituse seaded → Avalik aadress → Avalik dashboard**. Kopeeri sealt ürituse aadress kujul `/dashboard/<ürituse-aadress>`.
- Haldus ja avalik dashboard kasutavad ühist ülevaadet ning sama andmeallikat. Ülevaates on ürituse päis, korraldaja teadaanded, näitajakaardid, graafikud, kõrgkoolide koondtabelid ja viimati avaldatud tulemused. Teadaande muutmine on administraatorile haldusvaates; avalik vaade kuvab salvestatud teksti.
- Avalik vaade avaneb aktiivse või lõpetatud ürituse puhul sisselogimiseta. Koondtabelid kasutavad avaldatud alade tulemusi ja ilmuvad pärast vastava arvestuse avaldamist. Haldus jääb sisselogimise taha.
- Ürituse seadetes nähtav ja PNG- või PDF-failina allalaaditav QR-kood avab üldise avalike tulemuste aadressi `/tulemused`. See suunab aktiivse ürituse tulemustele. Dashboardil on eraldi jagatav link.
- Railway keskkonnas moodustatakse QR-koodi aadress teenuse avaliku domeeni põhjal.

## Korraldaja ülevaate näitajad

Ürituse ülevaate paremas ülanurgas kuvatakse „Korraldaja teadaanded“. Ürituse administraator saab samal lehel teksti lisada, muuta või välja tühjendades eemaldada.

Korraldaja vaate ülemisel real on kolm kaarti, mis laial ekraanil joonduvad allolevate paneelide veergudega: osalejad nimekirjas, sooritatud osalused ja spordialade arv. Osalejate kaart näitab meeste ja naiste arvu. Osaluste kaardil jagatakse kummagi soo osaluste arv sama soo osalejate arvuga nimekirjas, sh osaluseta osalejad. Iga osaleja arvestatakse ühe spordiala kohta üks kord. Puuduva soo korral jääb osaleja koguarvu sisse. Kui vastava soo osalejaid pole, kuvatakse keskmise asemel kriips. Lõplike tulemuste edenemist näeb plokis „Tulemuste staatus“.

Korraldaja ülevaates näitab „Tulemuste staatus“ lõplike alade osakaalu ning iga oleku alade arvu kõigi alade suhtes. Rõngas näitab lõplikke alasid rohelise, esialgseid kollase ja sisestamisel olevaid oranžiga. Punane „Tulemusi pole“ tähistab alasid, mille tulemuste sisestamist pole avatud. Esialgsete tulemuste loendur sisaldab ka lõplike tulemustega alasid. Rõngas kuvab iga ala ainult selle praeguse oleku värviga. „Viimati avaldatud tulemused“ järjestab esialgsed ja lõplikud avaldatud tulemused avaldamisaja järgi, uusim eespool. Iga avaldamise juures on aeg ja olek. „Näita esialgseid tulemusi veebis“ lüliti lisab ala loendisse esialgsena. Lüliti infomärk selgitab avaliku kuvamise ja lõpliku kinnitamise vahet. Aeg pärineb lüliti viimasest sisselülitamisest. Iga ala kuvatakse ühe korra. Lõplik avaldamine asendab sama ala esialgse avaldamise loendis. Kuvatakse iga arvestuse kohad 1–3 koos viikide, nime, kooli lühendi ja tulemusega.

Ülevaate lõpus on sisselülitatud individuaalarvestuste TOP 3 kaardid. Laial ekraanil on medalite ja aktiivsuse meeste ning naiste kaardid ühes reas. Avalikul dashboardil kasutatakse 16:9 ekraanidel kompaktsemat paigutust, et ülevaade mahuks paremini ühele ekraanile. Kasutatakse samu avaldatud alasid, järjestust, meeste ja naiste arvestust ning viike nagu tulemuste vaates. Medalikaardil on kulla, hõbeda ja pronksi arv eraldi ning punktisumma arvutatakse nagu tulemuste vaates (3/2/1). Igas arvestuses kuvatakse kuni kolm nime. Iga kaardi all kuvatakse kolme punkti märgis.

## Sama väljalaske parandused

- Korraldaja ürituse ülevaates on kaks koondtabelit kõigi ürituse kõrgkoolidega. Tabelite ülanurgast eemaldati olekusildid ja kõrgkoolide arv. Aktiivsusarvestuse tabeli all on selgitus ainult juhul, kui mõni kõrgkool jääb arvestusest välja.
- Ülevaate graafikute teksti suurendati, eemaldati registreerimise olek ja enim osalejaid kogunud alade alapealkiri ning lühendati avaldamise edenemise silti.
- Avaliku aktiivsusarvestuse silt muutub automaatselt lõplikuks, kui kõikide ürituse alade tulemused on lõplikuna avaldatud.
- Tumeda vaate avalike aadresside kastidel on loetav kontrast ja aadressiplokis kuvatakse kaks jagatavat linki.

Uusi andmebaasimigratsioone ei ole.

Railway live-juurutus `a60ddefe-6c3c-4625-b052-9e187fbed8ab` õnnestus. Tootmises kontrolliti YLIPALL IX 2026 dashboardi kahte 12 kõrgkooliga tabelit, avaliku aktiivsusarvestuse lõplikku silti, halduse sisselogimisnõuet, andmebaasi tervist ja QR-koodi sihtaadressi nii PNG- kui ka PDF-vormingus.

Korraldaja ülevaate aktsendid lähtuvad ürituse seadetes valitud teemavärvist. Olekuvärvid ja poodiumikohtade märgised on eristatavad.
