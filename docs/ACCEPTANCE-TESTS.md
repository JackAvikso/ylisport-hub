# Vastuvõtutestide kontrollnimekiri

Enne pärisvõistlust tehakse anonüümse demo või kopeeritud testkeskkonnaga vähemalt järgmised rajad.

- Administraator loob ürituse, muudab avalikku aadressi, laadib logo ning kontrollib PNG/PDF QR-koodi.
- Administraator avab eelregistreerimise: esindaja saab registreerida, kuid üritus jääb olekusse „Ettevalmistamisel“ ja avalik tulemuste püsilink ei avane. Seadete nupuga „Ava üritus“ muutub üritus aktiivseks ning püsilink avaneb. „Lõpeta üritus“ töötab alles avatud üritusel.
- 2000 osaleja import lõpetab ka vigaste ridade korral; duplikaat-ID, puuduv kool ja vigane sugu on parandatavad osalejate lehel.
- Sisestaja loob kõik tulemusetüübid, sealhulgas Non-Stopi,, individuaal- ja võistkonnaala ning mõlemad sooarvestused.
- Esindaja limiitide 0/2, 2/2 ja 3/2 olekud, tähtaja saabumine, vale kooli individuaalosaleja, eri kooli tiim ning sama osaleja kordus läbivad kinnitatud loogika.
- Esindaja ülevaade, registreerimine, väärtuslik osaleja, majutus ja kõrgkooli tulemused järgivad [kinnitatud kujundusjuhist](ESINDAJA-VAATE-DISAIN.md): ühine kuni 1180 px sisu, õhukesed raamid, loetavad olekud ja toimiv kitsas vaade. „Märkasid tulemustes viga?“ aknal on bännerialune värviriba; pärast akna sulgemist saab menüüs liikuda salvestamata muudatuste hoiatuseta.
- Administraatori ja sisestaja menüüs ega marsruudis ei ole paralleelset „Esindaja vaade“ moodulit. Esindajana sisselogides toimivad tema ülevaade, registreerimine, majutus, väärtusliku osaleja valik, tulemused ja oma kõrgkooli Exceli eksport endiselt.
- Kaks kasutajat avavad eri alad; sama ala teine avamine blokeeritakse. Katkenud ühenduse lukk aegub umbes kahe minuti järel.
- Punkti-, aja-, koha- ja kombineeritud tulemused järjestuvad; viik, DSQ, DNS, puuduv start/lõpp ja poolik tiim kuvatakse õigesti.
- Paremuspunktid on 12/10/8/7/6/5/4/3/2/1; sama kool ei hoia kohti kinni ja eri koolide viik keskmistatakse.
- Avaliku tulemusarvestuse „Poodiumite TOP“ kuvab meeste ja naiste eraldi tabelid, loeb ainult avaldatud alade kehtivad esikolmikutulemused ning annab igale võistkonnaliikmele tema soo tabelis 3/2/1 punkti. Kontrolli võrdset punktisummat ja kümnenda koha viiki; tulemus ei tekita eraldi autasustamist.
- Aktiivsus loeb ühe inimese alal üks kord, DSQ loeb ja DNS ei loe; eri kooli tiimiliikme aktiivsus läheb tegelikule koolile.
- Ürituse üldandmetes seatud aktiivsusarvestuse osalejate alampiir eraldab väiksemad koolid teise tabelisse. Kontrolli kohapunkte 24/20/16/14/12/10/8/6/4/2 ning väljaspool arvestust 2 punkti. Kõrgkoolide tulemus- ja aktiivsusaruanded avaldatakse eraldi; sisestaja ei saa neid avaldada ega avalikust vaatest eemaldada.
- Osalejate halduses saab käsitsi lisada ainult vaba ID, kustutamise mõju kuvatakse rakenduse kinnitusaknas ja „Kuva kõik osalejad“ näitab kuni 2000 osaleja koguvaadet. Auditilogi näitab 50 kirjet korraga; sisestaja pääseb seda lugema, majutuse haldusse mitte.
- Majutuse kokkuvõte eristab kõrgkoolide, reservi ja korraldajate tube; sponsoril on oma vaade. Korraldaja majutuse tasu on 0 €, suurem tuba kuvab nimes „L“ ja alusnimekirja ruumivalikud salvestuvad automaatselt.
- Esialgne avaldamine lubab puuduvaid tulemusi, lõplik kinnitamine mitte; käsitsi kohtade vigane jada blokeerib avaldamise.
- Avalik mobiilivaade, ID/nimeotsing, 50 kategooriaga koondid, 2000 osaleja lehitsemine ning Excel/PDF ekspordid kontrollitakse Chrome'is, Edge'is ja mobiilses Safaris/Chrome'is.
- Osaleja soo/kooli muutus ja kustutamine taasavavad mõjutatud lõpliku ala, eemaldavad avaliku versiooni ning arvutavad kohad ja koondid uuesti.
- Üritust ei saa lõpetada enne kõigi alade kinnitamist; lõpetamine lukustab muutmise ja lõplik PDF-pakett avaneb.
- Varukoopia taastatakse eraldi testandmebaasi ja selle avalik tulemus võrreldakse lähteandmetega.

Automaatne alus: `pnpm check`, `pnpm build`, `pnpm test:e2e`. Koormuse siht on vähemalt 1000 samaaegset avaliku vaate lugejat; see mõõdetakse tootmisega võrreldavas testkeskkonnas.

## 28.10.2026 täienduste kontrollrajad

Need on veel läbiviidavad vastuvõtukontrollid; loend ei tõenda nende läbimist. Kasuta eraldi testandmeid.

### Kõrgkoolid, üritus ja võistkonnad

- Loo täis- ja lühinimega kool, lisa lubatud logo, kontrolli vale failitüübi ja üle 2 MB faili tagasilükkamist. Avalikus tabelis on täisnimi/logo, sisestuses lühinimi.
- Vali koolid ürituse loomisel ja muuda valikut hiljem; seotud andmetega kooli ei tohi vaikselt eemaldada.
- Impordi ühe valitud kooli ID/nimi/sugu/kommentaar; sama ID ja vigase soo tagasiside peab säilima.
- Määra ürituse algus/lõpp. Ala loomine täpselt piiril õnnestub; väljaspool ebaõnnestub nii vormis kui serveris. Ürituse vahemiku kitsendamine ei tohi jätta ala väljapoole.
- Kontrolli kalendrit, 24 h kellaaega ja kooloni lisamist. Ära võrdsusta ajakava kellaaega tulemuse kestusega.
- Võistkonna maksimum on algul tühi. Naiste miinimumi puudumine ei piira; seatud miinimum rakendub loomisel, eelregistreerimisel ja liikmete muutmisel.
- Segatiimide keeluga ei saa lisada eri koolide liikmeid. Lubatud segatiimil saab punktide saaja valida ainult liikmete koolide hulgast; esindaja tiim kasutab tema kooli.
- Segatiimi tulemuspunktid lähevad tiimi koolile, liikmete aktiivsus nende enda koolidele. Viimase punktide saaja kooli liikme eemaldamine ei tohi jätta vastuolulist seost.

### Sisestamine, avaldamine ja finaal

- Katseta punkte, vahetulemusi, käsitsi kohta, aega, punkte+aega, Non-Stopi ja finaali. Kirjutamise ajal ei salvestata taimeriga; muudetud lahtrist lahkumine salvestab.
- Liigu kiiresti Tab-klahviga järgmisse välja, sisesta sinna väärtus enne varasema vastuse saabumist. Varasem salvestus ei tohi uut väärtust või fookust kustutada; kontrolli eriti Non-Stopi.
- Muutmata välja blur ei tee uut salvestust. Paranda väärtus poolelioleva päringu ajal tagasi algväärtusele ja kontrolli lõppväärtust pärast värskendamist.
- Katkesta ühendus, lase lukul aeguda ja tekita versioonikonflikt: väärtus jääb vormi, viga on nähtav, korduskatse toimib. Kontrolli täislehe sulgemise hoiatust ning eraldi rakendusesisest navigeerimist.
- Ajaosade tühjad lahtrid võivad tähendada nulli. Veendu, et poolelioleva sisestamise ajal ala ei oleks avalik; lõpeta kõik ajaosad enne avaldamist.
- Avatud sisestamise ajal pole avaldamisnuppu ja ka otsene serveritoiming keeldub. Pärast peatamist ilmub nupp. Avaldatud ala ei saa uuesti sisestamiseks avada enne avalikust eemaldamist.
- Märgi eelvooru järel finalistid, peata ja avalda: nime juures on „Finaali“. Võta ala maha, sisesta finaal; eelvooru arvud säilivad.
- Ühe finalisti ootel/puuduliku finaali korral säilib kategooria eelvoorujärjestus. Kõigi lahendamisel tulevad finalistid ette. Mittefinalist ja puudunud finalist järjestuvad omavahel eelvooru järgi.
- Kontrolli võrdset finaalitulemust, kõigi finalistide puudumist, eri sooarvestusi, punktide mõlemat suunda ning käsitsi kohti. Ühesugune finaali- ja eelvooruarv ei tekita rühmadevahelist viiki.
- Lõplik kinnitamine ei luba lahendamata finalisti. Avalik tabel ning Excel/PDF näitavad eelvooru ja finaali õigetes veergudes ja lõppjärjestusega kooskõlas punktidega.

### Kustutamine ja kujundus

- „Kustuta ainult sisestatud tulemused“ säilitab sama ala ID-d ja võistkonnad, kuid tühjendab eelvooru/finaali, kohad ja punktid. Vorm ei tohi pärast serveri värskendust näidata vanu sisestusväärtusi.
- „Kustuta kõik sisestatud tulemused ja ID-d“ eemaldab ainult valitud ala osalused. Ürituse osalejate nimekiri ja teised alad säilivad.
- „Kustuta võistkond“ küsib kinnitust; pärast kustutamist puudub tiim ka esindaja eelregistreerimises. Loobumine ei muuda andmeid.
- Üks raam iga tulemusekaardi ümber; hoiatused ja tegevused selle sees. Nupud on samas stiilis, väike koha lahter ei laiene selgituse tõttu, pikk tiiminimi ei kata tulemust.
- Katseta heledat/tumedat teemat ja kitsaid kaarte kõigil tulemusetüüpidel. Arvuvälja kohal kerimine ei muuda väärtust.
- Detailaruande ülemine/alumine horisontaalne kerimine on sünkroonis; veerulaiused kohanduvad nime, filtri ja akna muutmisel. Kõikide ridade vahejooned säilivad sticky-veergudes ja suumimisel.
- Aktiivsusarvestuse põhitabeli ja väljaspool arvestust tabeli veerud joonduvad; koolinimi on vasakul, arvud keskel. Meeste/naiste TOP-tabelid on samade veergudega.
- Kõrgkooli koondaruande avalikust eemaldamine ei kaota teiste avalike kategooriate navigeerimist. Avaliku nimeotsingu tulemuses on spordiala ja avaldatud osaluste arv.
- Kahe ürituse kasutaja- ja süsteemiveateated ei segune. Lisainfo salvestamine sulgeb selle akordioni; süsteemiteadete filtrid/sortimine toimivad.
- Majutuse alusnimekirjas kontrolli automaatsalvestust ja ebaõnnestumise tagasisidet. Teiste majutusvormide salvestusloogikat ei tohi selle alusel automaatselt eeldada.

## Ala korraldajate linkide eksport

- Ava eelregistreerimisest „Lingid ala korraldajale” ja vali „Prindi”. Kontrolli heledas/tumedas vaates akna, ala valikute ja failivormingute kujundust.
- Kontrolli üksiku ala valikut, „Vali kõik”, „Tühjenda” ning seda, et tühja valikuga ei saa faili laadida.
- Laadi alla PDF, Excel ja Word. Võrdle spordialasid ja linke lehel kuvatuga, ava failides hüperlingid. Kontrolli ka sama nimega alasid mitmes ürituses.
- Pika nimekirjaga kontrolli korduvat tabelipäist, teksti murdmist, reavahede ja veergude joondust ning PDF-i lehenumbreid. Exceli prindivaates peab tabel mahtuma ühe lehe laiusele.
- Teise ürituse ala ID või administraatori õiguseta päring ei tohi anda linkide eksporti.

## E-postiga kasutajad ja paroolitaastamine

- Loo adminina nime ja e-postiga konto; määra kutselingiga parool ja logi e-postiga sisse.
- Telli taastamislink, määra uus parool; varasemad seansid peavad lõppema.
- Kontrolli aegunud ja juba kasutatud linki ning uue kutse järel vana lingi kehtetust.
- Puuduva ja blokeeritud konto taastamisvormi vastus peab olema sama mis aktiivsel kontol.
- Lisa vanale kontole e-post; õigused peavad säilima ja sisselogimine toimima e-postiga.
- SMTP saatmist kontrolli eraldi enne avaldamist; kohalik testpostkast ei saada päris e-kirju.

## Olemasoleva ala seadistuse muutmine

1. Registreeri tiim, peata ala sisestamine ja muuda tulemuse tüüpi enne tulemuste lisamist: tiim ja liikmed peavad säilima.
2. Muuda sisestatud ajatulemustega ala käsitsi kohtadeks: enne kinnitust ei tohi andmed muutuda; kinnitades tühjenevad sobimatud väärtused, kuid tiimid säilivad.
3. Muuda eelvaate järel andmeid teises seansis: vana kinnitus ei tohi kehtida.
4. Muuda stardi/lõpuaja sisestus kestuseks: kestus peab säilima. Vastupidine muutus ei tohi oletada stardiaega.
5. Tõsta naisosalejate miinimumi või muuda sooarvestust: vastuolulised registreeringud peavad olema nähtavad ning avaldamine blokeeritud kuni parandamiseni.
6. Eemalda finaal: eelvooru tulemused jäävad alles; finaaliandmete eemaldamine vajab kinnitust.
7. Avaldatud ala, aktiivse sisestamise ja lõpetatud ürituse seadeid ei saa selle vormiga muuta.
8. Olemasolevate registreeringute korral individuaal-/võistkonna vormi muutmine annab selgituse eraldi jaotamise vajadusest ega kustuta kirjeid.

Valikulised andmebaasitestid: RUN_LOCAL_SETTINGS_TESTS=1 ja kohalik DATABASE_URL, seejärel vitest run src/sports/settings.test.ts. Test loob ja eemaldab oma ürituse ning konto.

## Autasustaja ja direktor (28.10.2026)

- Määra ürituse kasutajale autasustaja roll: menüüs üldvaade, avalikud tulemused ja autasustamine; muud halduslehed keelatud ka otse-URLiga.
- Muuda autasustamise olekut: auditisse lisanduvad muutja, aeg ja vana/uus olek. Korda päringut direktori või sisestaja seansiga: andmed ja audit ei tohi muutuda.
- Direktor näeb ürituse administreerimise lugemisvaateid ning saab filtreerida ja eksportida. Sisestus-, kustutus-, avaldamis- ja rollimuutmise vormid puuduvad.
- Proovi direktorina POST-päringuga avada tulemuste sisestamine, muuta registreeringut või lahendada veateadet: server peab keelama muudatuse.
- Kumbki roll ei anna ligipääsu teise ürituse haldusele ega süsteemi kasutajate ja alusnimekirjade haldusele.
- Rolli vahetamisel direktoriks ei tohi kasutaja varasem muutmislukk jätta talle nähtavaks muutmisvorme.

## Lisamine tulemuste lehel

- Ava sisestamine eelregistreeritaval ja käsitsi lisataval alal. Lisa osaleja/tiim samal lehel; URL ei muutu.
- Jäta tulemus tühjaks: registreering ja liikmed tekivad, tulemus jääb sisestamata.
- Täida vabatahtlik tulemus: kirje, tulemus ja järjestus tekivad koos. Kontrolli koha-, punkti-, vahetulemuste, aja-, punktide ja aja ning Non-Stopi vorme.
- Muuda tiimi nime/liikmeid selle tulemusekaardil: tulemus ja registreeringu ID peavad säilima, eelregistreerimine näitab samu liikmeid.
- Vigased ajad/arvud ja sobimatu koosseis ei tohi luua osalist kirjet. Eelregistreerimislimiidi ületamine vajab kinnitust.
- Vaatamisroll, aegunud/võõras lukk ning avaldatud või peatatud ala ei tohi lisamis- või liikmemuudatust lubada.

## Segatiimi pehme hoiatus

- Segatiimide valik märkimata: lisa eri koolide liikmed ja vali nende seast punktide saaja. Lisamine ja liikmete muutmine peavad õnnestuma.
- Kuva koosseisust kollane hoiatus, mitte punane viga; ainult koolide erinevus ei tohi suurendada „Vigadega” loendurit.
- Täieliku tulemusega segatiimi saab avaldada ja lõplikult kinnitada ka varasema `SPORT_SETTINGS_CONFLICT` märkega.
- Liikmete arv, sooarvestus ja naisosalejate miinimum jäävad eraldi kontrollideks.

## Süsteemikonto kustutamine

- Süsteemi administraator avab „Kustuta konto”: kinnitus peab näitama nime ja e-posti; loobumine jätab konto alles.
- Kustutamisel eemaldatakse konto, ürituste õigused, esindajaseosed, seansid ja paroolitokenid. Senine seanss ja taastamislink ei tohi enam töötada.
- Registreeringud ja tulemused säilivad. Auditikirjed säilitavad kustutatud kasutaja identiteedi ning ei muutu „Süsteemi” kirjeteks.
- Enda konto, õigusteta kasutaja ja aegunud nime/e-posti kinnitusega päringud peavad ebaõnnestuma. Paralleelsed administraatorite kustutamised peavad jätma vähemalt ühe aktiivse administraatori.
- Ürituse administraator ei saa süsteemikontot kustutada. Blokeerimine ja ürituselt eemaldamine jäävad eraldi toiminguteks.
- Tehingutestid: `RUN_LOCAL_ACCOUNT_TESTS=1` koos kohaliku `DATABASE_URL`-iga, `pnpm exec vitest run src/auth/account-deletion.test.ts`.

## Lahenduse ootel rollikontroll

- Admin näeb lisainfo muutmise, lahendatuks märkimise ja arhiveerimise tegevusi.
- Sisestaja ja direktor näevad kasutaja- ja süsteemiteateid ning filtreid, kuid mitte muutmisvorme.
- Sisestaja/direktori otsepäringud lisainfo muutmiseks, lahendamiseks või arhiveerimiseks peavad ebaõnnestuma andmeid muutmata.
- Autasustaja ja kõrgkooli esindaja ei saa veateadete haldusvaadet avada.
