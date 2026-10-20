# Edenemislogi

## Töövooru kokkuvõte (21.10.2026)

- Ürituse ülevaate, üldandmete, kustutamise, rollide, auditilogi, osalejate, spordialade, autasustamise, majutuse ning avalike tulemuste selle töövooru muudatused on koondatud faili [docs/MUUDATUSED-2026-10-21.md](docs/MUUDATUSED-2026-10-21.md).
- Avaliku tulemusarvestuse „Poodiumite TOP“ arvutab meeste ja naiste esikümne avaldatud alade 1.–3. kohtadest punktidega 3/2/1; vaade on informatiivne. Aktiivsusarvestuses on eraldi kõrgkoolide alampiir ja sellest välja jäävate koolide tabel.
- Uute andmemudeli väljade migratsioonid `0018`–`0022` on lähtekoodis. Selle dokumenteerimise käigus ei kinnitatud nende rakendamist kõigile andmebaasidele.
- Poodiumite TOP-i kaks ühiktesti, TypeScripti tüübikontroll ja sihitud ESLint läbisid kontrolli; täielikke brauseri- ja andmebaasiteste selles töövooru lõpus uuesti ei tehtud.

## Nimevahetus (19.10.2026)

- Rakenduse nähtav nimi, brauseri pealkiri, menüü, Exceli looja metaandmed, näidisürituse nimi, paketitunnus ja projektidokumentide pealkirjad on „Ylisport Hub“. Olemasoleva näidisürituse nimi uuendati andmebaasis; osalejaid ega tulemusi ei muudetud.
- Taastatud PostgreSQL-i andmebaasi, kasutaja ja Dockeri andmemahu tehnilised tunnused ning seansiküpsise nimi säilitati ühenduse ja sisselogimiste ühilduvuseks.

## Non-Stop (19.10.2026)

- Lisatud individuaalala tulemusetüüp Non-Stop: sama päeva stardi- ja lõpuaeg sajandiksekundi täpsusega, kuulitõuge ja kaugushüpe sentimeetri täpsusega. Iga ala punktid ümardatakse allapoole enne summat; puuduva alaosa punktid on null, kogupunktide viik jagab koha.
- Tulemusi saab sisestada käsitsi või importida jooksu, kuulitõuke ja kaugushüppe eraldi Exceli failidest. Import asendab ainult failis olevate ID-de vastavat alaosa. Ühine Exceli eksport sisaldab toortulemusi, alaosade punkte, summat ja kohta.
- Avalikus tabelis kuvatakse kõik kolm alaosa ja koguskoor. Lisanduv migratsioon `drizzle/0014_non_stop.sql` rakendati olemasolevale andmebaasile; enne ja pärast oli 2 üritust, 1006 osalejat, 183 registreeringut ja 183 tulemust.
- Tüübikontroll ja ESLint läbivad; kogu testikomplektis läbis 112 testi ja üks test oli vahele jäetud. Avalik leht vastas HTTP 200. `drizzle-kit generate` andis selles Windowsi keskkonnas `uv_os_get_passwd ... ENOMEM` tõrke, seetõttu lisati SQL-migratsioon, metaandmete hetkeseis ja migratsioonipäevik käsitsi ning rakendati olemasolevale andmebaasile.
- Jooksu Exceli näidisfaili lisati netoaja veerud. Import ja käsitsi vorm toetavad stardi- ja lõpuaega või ainult netoaega; mõlema kellaaja korral arvutatakse netoaeg nende vahena. Pärast importi saab tulemusi käsitsi muuta. Muudatus ei vaja uut andmebaasimigratsiooni.
- Non-Stopi ala import ei nõua enam eelregistreeringut. Olemasoleva ürituse osaleja ID järgi luuakse ala kirje esimesel impordil; tundmatud või vigased ID-d salvestatakse vigade loendisse, teised read imporditakse. Kasutaja kuulitõukefailis oli 105 ID-d: 66 vastasid Talimängude osalejate nimekirjale, 39 puudusid sealt. Andmebaasi andmeid faili uurimisel ei muudetud.
- Non-Stopi sisestusvaate tulemuste eelvaade näitab nüüd iga alaosa toortulemust ja punkte ning koguskoori; avalikus tabelis olid need veerud juba olemas.
- Impordivigade pikk loend on vaikimisi suletud ja avamisel sama osaleja ID kaupa koondatud. Grupi sees jäävad iga faili algsed read ja eraldi lahendamise nupud alles.
- Sama kasutaja võib nüüd eri spordialasid korraga muutmiseks avada. Lukustus kehtib endiselt iga spordiala kohta eraldi: teine kasutaja või seanss ei saa sama ala samaaegselt muuta.
- Registreeringu kustutamiseks on üks kinnitusega nupp; seotud tulemus kustub koos registreeringuga. Võistkonna „Muuda“ avab nüüd alati valitud võistkonna liikmed ning lubab neid eemaldada või osalejate nimekirjast juurde otsida.
- Registreeringute loend kuvab ainult nime, kõrgkooli, liikmed ja hoiatused; tehniline kategooria ja tulemuse olek eemaldati. „Muuda“ ja „Kustuta“ paiknevad kompaktselt samas reas.
- Registreerimisvormi salvestusnupp paikneb valitud osalejate arvu ja miinimumi selgitusega samal real; kitsas vaates võivad need mähkuda kaheks reaks.
- Registreeringute loendi eksitav „Salvesta ja sule“ eemaldati. Lisamine ja muutmine salvestatakse ainult vastava vormi nupuga; „Tagasi ülevaatesse“ vabastab avatud muutmisluku ning küsib salvestamata muudatuste korral kinnitust.
- Võistkonnaala registreeringute lehe päises saab võistkonnad koos liikmete, ID-de ja kõrgkoolidega Excelisse eksportida. Esindaja ekspordib ainult talle määratud kõrgkooli võistkonnad. Failinimi sisaldab võistlusala nime.
- Registreeringute loendi nime, kõrgkooli, liikmete, hoiatuste ja toimingunuppude teksti suurused ühtlustati, et osalejate read oleksid loetavamad.
- Võistkondade Excelis on üks kõrgkooliveerg nimega „Kõrgkool“, mis näitab iga osaleja tegelikku kõrgkooli; võistkonna esindatavat kõrgkooli eraldi ei ekspordita.

## Hetkeseis

- Viimati valminud: Non-Stopi tulemusetüüp koos migratsiooni, kolme eraldi impordi ja ekspordiga. Olemasolev PostgreSQL-i andmebaas ja avalik veebileht vastasid 19.10.2026 tehtud kontrollis.
- Funktsionaalsed ja tehnilised nõuded on kinnitatud.
- Püsiv arenduseesmärk ja tunnine jätkamiskontroll on aktiivsed.
- Keskkonnas on Node.js 24 ja Codexi komplekti kuuluv pnpm.
- Docker Engine'i olekut Non-Stopi töö käigus uuesti ei kontrollitud; andmebaasi ühendus ja veebileht töötasid.

## Järgmised sammud

1. Käivitada migratsioonid, anonüümne demo ja sisselogitud põhiradade E2E-testid PostgreSQL-iga keskkonnas.
2. Teha 2000 osaleja / 50 kategooria jõudlusproov ja vähemalt 1000 avaliku päringu koormustest tootmisega võrreldavas testkeskkonnas.
3. Läbida `docs/ACCEPTANCE-TESTS.md` proovivõistlus ning testida varukoopia taastamist eraldi andmebaasi.
4. Kontrollida Non-Stopi sisselogitud kasutajateekonda olemasolevas rakenduses ning läbida majutusmooduli rollipõhised kasutajateekonnad.

## Kontrollitud tulemused

- Dokumentide olemasolu ja pealkirjad kontrollitud 21.09.2026.
- Next.js 16 / React 19 / TypeScript 6 projektialus paigaldatud.
- PostgreSQL-i 16 tabeliga algskeem ja migratsioon `drizzle/0000_steady_robin_chapel.sql` genereeritud.
- Paremuspunktide skaala, jagatud kohtade, käsitsi kohtade ja koolide punktide 17 automaattesti läbivad.
- ESLint ja TypeScripti kontroll läbivad vigadeta.
- Next.js tootmisbuild kompileerub ja genereerib avalehe ning tervisekontrolli API.
- Docker Compose'i PostgreSQL 17 teenus ja rakenduse mitmeetapiline Dockerfile loodud; käivitust ei saanud selles arvutis veel kontrollida, sest Docker pole paigaldatud.
- Argon2id parooliräsimine, 12-tunnised serverisessioonid, turvaline sessiooniküpsis ja kohustuslik esmase parooli vahetus lisatud.
- Rollide õiguste maatriks ning üritusepõhine ligipääsu kontroll lisatud.
- Süsteemiadministraatori kasutajakontode loomisvaade ja ajutise parooli töövoog lisatud.
- Ürituse loomine, ürituste nimekiri ja ürituse töölaud lisatud; loomine salvestab auditikirje.
- Kontrollpunkti 1 vaheversioon: 29 testi, lint ja tüübikontroll läbivad ning 9 Next.js marsruudi tootmisbuild valmib.
- Kasutaja blokeerimine, sessioonide lõpetamine, ajutise parooli lähtestamine ja kontotoimingute audit lisatud.
- Üritusepõhiste administraatori, sisestaja ja ühe kõrgkooliga seotud esindaja rollide määramine lisatud.
- Ürituse auditivaade ning kasutajanime ja võrguaadressi põhine 5 katse / 15 minuti sisselogimispiirang lisatud.
- Osalejate vormindatud Exceli näidisfail ning päiste, M/N soo, kohustuslike väljade ja duplikaatide kontroll lisatud.
- Import säilitab vigased ja korduva ID-ga read; osalejaandmete skeem lubab neid enne parandamist talletada.
- Osalejate leht toetab otsingut, veafiltrit, 50-realisi lehti ja administraatori parandamist; sisestaja näeb andmeid kirjutuskaitstult.
- Hetkeseis: 36 testi, lint ja tüübikontroll läbivad ning 13 Next.js marsruudi tootmisbuild valmib.
- Spordiala loomise vaade toetab ainult kahte kinnitatud sooarvestust, individuaal-/võistkonnaala, 2–10 liikme maksimumi, nelja tulemusetüüpi, punktisuunda, kombineeritud tulemuse esmast näitajat, aja sisestusviisi ning paremus- ja esindajalüliteid.
- Individuaalalal võistkonna suurust ei kuvata ega salvestata; registreerimistähtaeg arvutatakse 15 minutit enne ala algust.
- Administraator saab alasid üles/alla järjestada ja nime täpse sisestamisega lõplikult kustutada; sisestaja saab ala luua, kuid mitte kustutada ega järjestada.
- Spordialale lisati eraldi sisemine tulemuse elutsükkel `empty/editing/locked/final`, et avaldamine ja alusandmete muudatuste mõju ei oleks sama väli.
- Hetkeseis: 41 testi, lint ja tüübikontroll läbivad ning 16 Next.js marsruudi tootmisbuild valmib.
- Osaleja ID, soo ja kõrgkooli muutmine ning kustutamine kontrollib aktiivset sisestuslukku; nime ja kommentaari saab muuta lukustatud ala mõjutamata.
- Soo või kõrgkooli muutmisel ning osaleja kustutamisel avatakse mõjutatud lõplik ala uuesti, võetakse avalikust maha ja aegunud spordiala- ning ürituseekspordid märgitakse kehtetuks.
- Kustutamisel eemaldatakse individuaalne osalus; võistkond jääb ühe liikmega poolikuks ja null liikmega kustutatakse. Toiming nõuab täpset kinnitust ning salvestab auditi.
- Migratsioon `drizzle/0005_silent_iron_patriot.sql` lisab pooliku osaluse staatuse ja ekspordi kehtetuks muutmise väljad.
- Hetkeseis: 45 testi, lint ja tüübikontroll läbivad ning 17 Next.js marsruudi tootmisbuild valmib.
- Spordiala põhiseadeid saab administraator või sisestaja muuta kuni esimese osaluseni; server kontrollib lukku ja osaluste tegelikku arvu ka otsepäringu korral.
- Algusaega saab operatiivselt muuta ka pärast põhiseadete lukustumist. Kui uus aeg avaks möödunud registreerimistähtaja uuesti, nõuab süsteem eraldi kinnitust.
- Ürituse registreerimise pealüliti ja administraatori alapõhine peatamine/jätkamine on kasutajaliideses ning auditeeritud.
- `datetime` domeeniteenus teisendab Eesti talve- ja suveaja serveri ajavööndist sõltumatult.
- Hetkeseis: 49 testi, lint ja tüübikontroll läbivad ning 17 Next.js marsruudi tootmisbuild valmib.
- Eelregistreerimise ülevaade, kooli- ja M/N-kategooria põhised limiidid ning administraatori limiidihaldus on lisatud.
- Esindaja saab lubatud ajal otsida osalejat nime või ID järgi, luua individuaal- või võistkonnaregistreeringu ning näha alusandmeid kirjutuskaitstult.
- Server blokeerib tundmatu/puuduliku osaleja, vale kooli individuaalosaleja, võistkonna vale suuruse, segasoolise M/N-võistkonna, korduva tiiminime, esindaja limiidiületuse, tähtaja ning suletud või peatatud registreerimise.
- Teise kooli võistkonnaliige, sama ala korduvosalus ja töötaja teadlik limiidiületus salvestatakse kollaste hoiatustena.
- Registreering loob samas tehingus puuduva tulemuse, lukustab ala põhiseaded ning muudab tulemuse elutsükli sisestamiseks avatuks.
- Spordialalukul on ühe ala / ühe seansi reegel, 45-sekundiline südamelöök, umbes kaheminutiline aegumine, „Salvesta ja sule“ vabastamine ning auditeeritud administraatori sundvabastus. Sama seanss võib eri alasid korraga muuta.
- Hetkeseis: 53 testi, lint ja tüübikontroll läbivad ning 21 Next.js marsruudi tootmisbuild valmib.
- Olemasolevat registreeringut saab muuta sama rangete osaleja-, soo-, kooli-, nime-, tähtaja- ja limiidikontrollidega; esindaja ei saa tulemusega kirjet muuta.
- Esindaja vorm lukustub tähtaja saabudes brauseris automaatselt ja server jätab pärast tähtaega saadetud salvestuse rakendamata; viimase 30 minuti jooksul kuvatakse loendur.
- Registreeringu struktuurimuutus avab lõpliku ala uuesti, eemaldab avaliku tulemuse ja märgib seotud ekspordid aegunuks.
- Osaleja soo muutus arvutab kirjete kategooria uuesti; M/N eraldi ala segasooline koosseis saab blokeeriva veakoodi.
- Spordialapõhine vormindatud Exceli näidisfail kohandab ID-, tiimi-, punkti-, koha- ning aja veerud ala põhiseadete järgi.
- Hetkeseis: 56 testi, lint ja tüübikontroll läbivad; järgmine kontrollpunkt on tulemuste sisestamine.
- Tulemuste töölaual on vasakul otsitav ja filtreeritav sisestusloend ning paremal kogu ala reaalajas „Esialgsed tulemused“ / „Lõplikud tulemused“ eelvaade.
- Punkti-, aja-, käsitsi koha- ja „Tulemus + aeg“ read toetavad puuduva tulemuse, DSQ ja DNS olekut ning optimistlikku versioonikontrolli.
- Järjestusmootor rakendab suunda, kombineeritud tulemuse esmast näitajat ja viigikohti; paremuspunktid arvutatakse kooli parima tulemuse järgi skaalal 12, 10, 8, 7, 6, 5, 4, 3, 2, 1.
- Sisestus toetab lukustamist, esialgset avaldamist, avalikust mahavõtmist ja muutmist, lõplikku kinnitamist, lõpliku taasavamist ning lõpliku tulemuse eraldi avaldamist.
- Esialgne avaldamine lubab puuduvaid tulemusi, kuid ebaloogiline käsitsi kohtade jada blokeeritakse. Lõplik kinnitamine blokeerib kõik puuduva tulemuse, pooliku võistkonna ja soolise kategooria vead.
- Iga tulemusrida on kustutatav; tulemusega rea puhul tuleb kinnitada ka tulemuse kustutamine.
- Hetkeseis: 61 testi, lint ja tüübikontroll läbivad ning 23 Next.js marsruudi tootmisbuild valmib.
- Avalik mobiilisõbralik ürituse leht kuvab kõik eelloodud alad kompaktselt, eristab puuduvaid/esialgseid/lõplikke tulemusi ja sisaldab isiklikku ID- või nimeotsingut.
- Avalik spordiala detail kuvab tingimuslikud veerud, M/N eraldi jaotised või segaarvestuse koos sooga ning võistkonnaliikmed eraldi ridadel.
- Avaldatud tulemused on allalaaditavad vormindatud Excelina; PDF on saadaval ainult lõplikele tulemustele ja sisaldab A4 horisontaalpaigutust ning leheküljenumbreid.
- Exceli tulemuste import jätkab vigadest hoolimata, ei kirjuta sama ID olemasolevat tulemust üle ning salvestab vigased read eraldi parandamisloendisse.
- Individuaal-ID-sid ja võistkonnatabeleid saab otse kleepida; maksimumi ületav või tundmatu ID-ga rida jääb veana nähtavaks.
- Migratsioon `drizzle/0006_pretty_rattler.sql` lisab parandamist vajavate impordiridade tabeli.
- Hetkeseis: 64 testi, lint ja tüübikontroll läbivad ning 27 Next.js marsruudi tootmisbuild valmib.
- Kõrgkoolide tulemusarvestus summeerib spordiala/kategooria punkte, jätab punktita lahtri tühjaks, järjestab kogusumma järgi ning kuvab viigid kohavahemikuna.
- Individuaalne aktiivsus loeb sama inimese ühe ala kohta ainult ühe korra, arvestab DSQ-d ja mitte DNS-i, järjestab osalejad ID järgi ning toetab ID/nime otsingut ja 100-realisi lehti kuni 2000 osaleja jaoks.
- Kõrgkoolide aktiivsus summeerib iga liikme osalemise tema tegelikule kõrgkoolile. Kõik koondid kasutavad nummerdatud ala/kategooria veerge ja horisontaalselt keritavat külmutatud päistega tabelit.
- Tulemus- ja aktiivsusarvestust saab eraldi avaldada ning avalikust maha võtta; avalik arvutus kasutab ainult avaldatud spordialasid.
- Kõik kolm koondvaadet eksporditakse täieliku Exceli ja mitmele A4-lehele jaotatud PDF-ina.
- Ürituse lõpetamine nõuab kõigi alade lõplikku olekut, lukustab muutmise, muudab avaldatud koondid lõplikuks ning avab ühendatud spordialade ja koondite PDF-paketi. Administraator saab ürituse uuesti avada.
- Ürituse loomine toetab PNG/JPG logo salvestamist; logo kuvatakse avalikul lehel ja lõplikes spordiala PDF-ides.
- Hetkeseis: 65 testi, lint ja tüübikontroll läbivad ning 35 Next.js marsruudi tootmisbuild valmib.
- Osaleja kooli/soo muutmine, osaleja kustutamine ning registreeringu muutmine või kustutamine arvutavad mõjutatud ala kohad ja paremuspunktid nüüd samas andmebaasitehingus uuesti.
- Tulemuste sisestusvaates on aja-, kombineeritud tulemuse-, võistkonna-, kooli- ja soofiltrid, sortimine, puudulike ridade ette tõstmine ning järgmise sisestamata/vigase reani liikumine.
- Avaliku spordiala lehel on ID/nimeotsing, mitme vaste vahel liikumine ja tingimuslik „Esindatav kõrgkool“ veerg.
- Ürituse administraator saab muuta üldandmeid, logo ja avalikku aadressi, laadida QR-koodi PNG/PDF-ina ning kustutada ürituse täpse nime kinnitusega.
- Individuaalse aktiivsusaruande töövaade toetab kõrgkooli, ala/kategooria ja osalemise oleku filtreid.
- Serveritoimingute failipiir on tõstetud 12 MB-ni, et 10 MB Exceli import ja 2 MB logo jõuaksid rakenduse valideerimiseni; lisatud on põhilised HTTP turvapäised.
- Anonüümne demoandmestik, Playwrighti raam, käitusjuhend, vastuvõtutestide nimekiri, varundus-/taastamisskriptid ja avaliku vaate koormustesti skript on lisatud.
- Playwrighti kaks andmebaasist sõltumatut suitsutesti läbivad Chromiumis; täielikud sisselogitud E2E-testid ootavad PostgreSQL-i.
- Tulemuste sisevaade kasutab autentitud SSE-kanalit ning ühenduse tõrke korral kümnesekundilist varuvärskendust, et teises arvutis avatud kirjutuskaitstud vaade püsiks ajakohane.
- Spordialapõhised PostgreSQL-i tehingulukud välistavad sama ala luku ülekirjutamise; eraldi tehingulukud välistavad esindajate limiidi viimase koha topeltsalvestuse.
- Lõpliku ala PDF on sisekasutajale kohe allalaaditav ka enne avaldamist; PDF-i tingimuslikud veerud, kategooria, kuupäev, koht ja genereerimisaeg vastavad Exceli ning ekraanivaate loogikale.
- Suurtel tulemus- ja aktiivsustabelitel on nähtava kategooriavahemiku indikaator ning eelmise/järgmise veeruploki nupud.
- Avalehe isiklik otsing näitab nüüd leitud osaleja ala, kohta, tulemust ja esialgse/lõpliku avaldamise olekut ning viib otse vastava tulemuse reale.
- Avalik tulemustabel eristab puuduvate aja- ja kombineeritud tulemuste täpset põhjust, sh puuduvat starti, lõppu või punkte.
- Järjestusmootori testid katavad nüüd ka ajapõhist kombineeritud viigilahendust, sisestusjärjekorrast sõltumatust ning kolme kooli jagatud kohtade punktisumma säilimist.
- Ühendatud lõpp-pakett sisaldab lisaks spordialadele, tulemusarvestusele ja koolide aktiivsusele kogu individuaalset aktiivsusaruannet.
- Individuaalse aktiivsuse PDF kordab igas ala- ja leheplokis ID, nime, soo, kõrgkooli ning kogusumma veerge; jätkulehtedel korduvad pealkiri ja veerupäised.
- Suure aruande regressioonitestid kontrollivad Exceli alusveerge ning PDF-i lehe- ja kategooriaplokkideks jagamist.
- 2000 osaleja ja 50 kategooria sünteetiline ekspordiproov valmis selles arvutis: Excel 0,5 s / 325 kB; PDF 4,8 s / 3,85 MB / 414 lehekülge; tippmälu 727 MB.
- Tootmissõltuvuste audit ei leia teadaolevaid turvanõrkusi; ExcelJS-i kaudne `uuid` sõltuvus on lukustatud parandatud 11.1.1+ versioonile.
- Prettieri vorminduskontroll on nüüd kohustusliku `pnpm check` kvaliteedivärava osa.
- Individuaalse aktiivsuse sisevaade on üks kuni 2000 reaga vertikaalselt ja horisontaalselt keritav koguvaade; DOM-is hoitakse jõudluse jaoks ainult nähtavaid ridu koos puhverridadega.
- Aktiivsus- ja paremuskoondi serveriarvutus kasutab nüüd ühekordselt ehitatud lahtriindekseid, vältides iga 2000 × 50 lahtri jaoks kogu osalusloendi korduvat läbimist.
- Aktiivsuse regressioonitestid kinnitavad, et sama ala korduvosalus loetakse üks kord, kehtiv tulemus on DNS-ist ülimuslik, DSQ loeb ning puuduv tulemus mitte.
- Kõrgkooli esindaja ei pääse enam otseaadressiga osalejahaldusse, spordiala seadetesse, sisemistele tulemustele, SSE-kanalile, koondaruannetesse ega töötajate eksportidesse; server kontrollib töötajaõigust igas vastavas vaates ja API-s.
- Esindaja üritusetöölaud kuvab ainult tema registreerimispaneeli. Vajalik nime/ID otsing jääb registreerimisvormis alles ning individuaali ja võistkonna koolireegleid rakendatakse endiselt salvestamisel.
- Üldisest külgribast eemaldati olematutele globaalsetele osaleja-, spordiala-, tulemuse- ja aruandemarsruutidele viinud lingid; moodulid avatakse valitud ürituse töölaualt.
- `/api/health` kontrollib nüüd ka PostgreSQL-i ühendust ja tagastab andmebaasi tõrke korral HTTP 503, mitte eksitava `ok` vastuse.
- Dockeri build kopeerib pnpm 11 tööruumiseaded enne sõltuvuste paigaldust, välistab Windowsi `node_modules`/`.next` buildikontekstist, sisaldab nõutud `public` kausta ning käivitab rakenduse mitte-root kasutajana.
- Dockerit ja PostgreSQL-i teenust selles arvutis ei leitud ning port 5432 ei vasta; konteineri päris build ja andmebaasi terviktest jäävad seetõttu väliskeskkonnas kontrollitavaks.
- GitHub Actionsi CI-rada käivitab puhta PostgreSQL 17 teenuse, migratsioonid, demoandmete külvi, kvaliteedikontrolli, tootmisbuild'i ja Playwrighti brauseritestid.
- Lisatud on kolm andmebaasiga rollipõhist E2E-testi: administraatori täisvaade, sisestaja töövood ilma adminiseadeteta ning esindaja ainult oma registreerimispaneel koos otseaadresside blokeerimisega. Kohalikus andmebaasita jooksus jäetakse need teadlikult vahele.
- Migratsioon `drizzle/0007_nervous_riptide.sql` eemaldab võimaliku varasema avaldamisduplikaadi ning lisab ühe ala/kategooria ja ühe ürituse koondaruande kohta osalised unikaalindeksid.
- Spordiala ja koondaruande avaldamine võtab enne oleku lugemist PostgreSQL-i tehinguluku, et kaks samaaegset käsku ei saaks luua duplikaati ega teineteise olekut teadmata ümber lülitada.
- Täielik tootmis- ja arendussõltuvuste audit ei leia teadaolevaid turvanõrkusi; Drizzle Kiti vana laaduri `esbuild` on piiratud parandatud versioonile 0.25.12 ning migratsioonigeneraator töötab pärast override'i.
- Hetkeseis: 72 ühiktesti ja 2 brauseri suitsutesti läbivad; vormindus, lint, tüübikontroll ja 39 marsruudiga tootmisbuild on korras.
- Enne 21.09.2026 tagasisidemigratsiooni salvestati taastatav Git-bundle ja PostgreSQL-i kohandatud vormingu varukoopia lokaalsesse `outputs/backups` kausta.
- Tulemuste töölaud kasutab nüüd suurel ekraanil kuni 1600 px laiust, väldib tulemusekaartide ülevoolu ning kuvab võistkonna iga liikme eraldi real koos otseteega liikmete muutmiseks.
- Tulemuste sisevaatest saab igas elutsükli olekus eksportida täieliku Exceli; operatiivne eksport sisaldab liikmeid eraldi ridadel, staatust, stardi-/lõpuaega ja hoiatusi.
- Stardi- ja lõpuaja sisestus jagab tunni, minuti, sekundi ja sajandiku neljaks väljaks. Kõik kuupäeva-kellaaja vormid kasutavad nähtavat Eesti kuju `pp.kk.aaaa` ja 24 tunni kellaaega.
- Registreerimise sulgemise nihe on nüüd alaspetsiifiline valik 10 minutist 2 tunnini, vaikimisi 15 minutit; eelregistreerimise töölaual kuvatakse ainult positiivse limiidiga alad.
- Andmesisestusvormid väldivad veateate korral brauseri automaatset lähtestamist, nii et sisestatud väärtused, valikud, kleebitud tabelid ja liikmed jäävad parandamiseks alles.
- Esindaja registreeringu loomise ja muutmise kinnitustekst on lühidalt „Salvestatud.“. Migratsioon `drizzle/0008_mixed_odin.sql` lisab spordialale registreerimistähtaja minutid.
- Administraatoril ja sisestajal on kõrgkooli järgi filtreeritav kirjutuskaitstud „Esindaja vaade“, mis kuvab esindajad, limiidid, registreeringud, liikmete alusandmed ja hoiatused.
- Kõrgkooli esindaja saab valida ühe oma kõrgkooli väärtuslikema osaleja ja eksportida kogu oma kõrgkooli osalejate alusnimekirja Excelisse. Valik lukustub ürituse esmakordsel lõpetamisel ning jõuab seejärel avalikku vaatesse ja autasustamise väljunditesse.
- Autasustamise vaade kuvab iga ala viimase avaldamisaja, toetab viimati muudetud järjestust ning rühmitab võistkonna koha, nime ja tulemuse veebis üle liikmeridade; Excel kordab neid väärtusi igal real.
- Administraatori, sisestaja ja esindaja menüüsse lisati tulevase funktsionaalsuse kohatäitja „Majutus – Loomisel“.
- Migratsioon `drizzle/0009_windy_celestials.sql` lisab kõrgkoolide väärtuslikemate osalejate valikud ja nende püsiva lukustusaja.
- Autasustamise väärtuslikemate osalejate plokk paikneb alati spordialade järel ning kuvab jooksva täituvuse võrreldes osalejate alusnimekirjas esindatud kõrgkoolide arvuga.
- Väärtuslikemate plokk loetleb ka kõik kõrgkoolid, kelle valik on veel puudu.
- Majutusmoodul lisab globaalse hotelli, kahe majutusmaja ja viie maja alusnimekirja: 132 tuba ning 350 põhivoodikohta. Süsteemiadministraator saab üksusi ja tube lisada, kasutusest välja võtta ning suure toa märkust muuta.
- Ürituse administraator loob majutuse kõrgkoolid, määrab hinnagrupid, jagab hotelli/hosteli tube või terveid maju, määrab reservi ja lisavoodi ning avab või sulgeb esindajate sisestuse. Sisestajal on kogu majutusest kirjutuskaitstud vaade.
- Majutuse kõrgkooli esindaja saab täita ainult oma koolile määratud tubade nimed, info ja neljapäevast saabumise valiku. Majutuse kõrgkooli seos on osalejate kõrgkoolidest sõltumatu ja määratakse ürituse kasutajate halduses.
- Majutuse töölaud kuvab täituvuse, määramata üksused, koolipõhise kokkuvõtte eraldi toatüüpide ridadena, hinnad ning iga toa voodikohad. Maja hind kuvatakse tervikuna ainult ühe korra.
- Hotellile jagatav tühistatav link on kirjutuskaitstud, ei kuva hindu ja aegub ürituse lõppedes. Majutuse Excel sisaldab eraldi lehti Hotell, Hostel ja Majad, kõiki tühje voodikohti, info veergu, lisavoodeid ning kollast neljapäeva tähistust.
- Migratsioon `drizzle/0010_deep_killmonger.sql` lisab majutuse üksused, toad, kõrgkoolid, esindajaseosed, seaded, hinnad, broneeringud, toainfo ja ööbijad.
- Hetkeseis: 86 ühiktesti, lint, tüübikontroll ja 45 marsruudiga Next.js tootmisbuild läbivad. Majutuse uus Exceli regressioonitest kontrollib kolme töölehte, tühje kohti, lisavoodit, infot ja neljapäeva märgistust.
- Docker Desktop 4.89 ja PostgreSQL 17 töötavad kohalikult; migratsioonid kuni `0010_deep_killmonger.sql` on päris andmebaasile rakendatud ning `/api/health` kinnitab andmebaasiühendust.
- Kohalikust andmebaasist kontrolliti Majutuse tegelik maht: 8 majutusüksust, 132 tuba, 350 põhivoodikohta ja ürituse kohta 107 jagatavat üksust.
- Kõik kolm rollipõhist Playwrighti testi läbivad. Lisatud Majutuse brauseritest kontrollib administraatori 107 üksusega töölauda, hotelli, mõlemat majutusmaja, maju ning autentitud Exceli eksporti.
- Demoandmete taastamise skript eemaldab enne ürituse uuesti loomist sõltuvad osalused ja osalejad, vältides kõrgkooli välisvõtme konflikti. Demo-paroolide kontrollimiseks ei muudeta päris ürituse andmeid.
- Majutuse tubade koolile määramine kuvab nüüd rea peal olekud „Salvestan…“ ja „Salvestatud.“ ning veateate. Tubade loend on püsivalt hoone ja numbrilise toanumbri järgi järjestatud, et serveri järelrenderdus ei jätaks muljet valiku kadumisest.
- Administraatori Majutuse töölaud on jagatud URL-is säilivateks vaadeteks „Tubade jaotamine“, „Kõrgkoolide kokkuvõte“ ja „Majutujate nimekiri“. Tubade jaotamise sees vahetatakse eraldi Hotelli, Hosteli ning Majade loendeid.
- Majutuse kolm põhivaadet on kompaktses kõrvutises nupureas. Harva muudetav hinnavorm on vaikimisi suletud „Muuda hindu“ paneelis ja avaneb ainult vajadusel.
- Esindajate sisestuse, hotellilingi ja majutuse kõrgkoolide haldus on administraatori vaates kolmes kompaktses kõrvutises kiirkaardis põhivaadete lüliti kohal. Kiirkaardid jäävad nähtavaks tubade jaotamise, kõrgkoolide kokkuvõtte ning majutujate nimekirja vaadetes.
- 19.10.2026: lisatud punktiala 2–30 vahetulemuse automaatne summa, sisestus, Exceli import, avalik tabel ja Exceli eksport. Lõplik kinnitamine ootab kõiki vahetulemusi.
- 19.10.2026: lisatud võistkonna kohustuslik miinimum ja kuni 50 liikmega maksimum; olemasoleva võistkonnaga vastuolus olevat piiri muutmist ega alla miinimumi viivat liikme kustutamist ei lubata.
- 19.10.2026: osalejate import korrastab kirjapildi; eelregistreerimise ülevaade näitab koolide täituvust; esindaja avaldatud tulemuste vaade ja Excel arvestavad ka mitme kõrgkooli liikmetega võistkondi.
- 19.10.2026: enne migratsiooni `0011_team_limits_and_point_segments.sql` tehti 28 avaliku skeemi tabeli andmeid sisaldav kohalik varukoopia. Migratsioon rakendati; kõigi 28 tabeli ridade arv jäi samaks. Ühiktestid, andmebaasiga esindaja tulemuste integratsioonitest, tüübikontroll, lint ja tootmisbuild läbivad.
- 19.10.2026: avaliku ürituse ja spordiala tulemuste vaates saab saata spordiala, probleemi ja osaleja ID-ga veateate. Halduses on eraldi „Teavitatud vead“ leht, sisemine lisainfo, lahendatuks märkimine ning menüüs lahendamata teadete arv. Migratsioon `0013_worried_energizer.sql` rakendati olemasolevale PostgreSQL-i andmebaasile; tootmisbuild ja avalik leht läbivad kontrolli.
- Eelregistreerimise halduses on „Lingid ala korraldajale“. Avalik nimepõhine link avab ilma sisselogimiseta ajakohase kirjutuskaitstud registreeringute tabeli; võistkonnaandmed tulevad samast päringust kui Exceli eksport. Eri ürituste sama nimega alad saavad ürituse nimega täpsustatud aadressi. Varasemad juhusliku võtmega lingid toimivad edasi. Migratsioon `0015_sport_organizer_links.sql` rakendati olemasolevaid registreeringuid muutmata.
- 19.10.2026: „Lahenduse ootel“ vaates on eraldi kasutajate teated ja kõigi töötajale ligipääsetavate ürituste süsteemi hoiatused. Registreeringu, osalejate impordi, tulemuste impordi ja topeltosaluse teated avavad seotud kirje ning neid saab arhiivida algset hoiatust kustutamata. Tulemuste sisestamisel kuvatakse mitteblokeeriv „Topeltosalus“ märk. Lisatud ja olemasolevas PostgreSQL-is rakendatud aditiivne migratsioon `0016_system_issue_archives.sql`.
- 19.10.2026: üritusel on kolm valitavat teemavärvi (`#594388`, `#24C9C5`, `#29B473`). Värvi saab määrata loomisel ja muuta koos logo ning teiste üldandmetega ülevaate lehe lõpus. Teema kehtib ürituse halduse, avalike tulemuste ja jagamisvaadete jaoks. Migratsioon `0017_event_theme_color.sql` lisas värviveeru olemasolevatele üritustele vaikimisi rohelise valikuga; olemasolevaid kirjeid ei lähtestatud.
- 19.10.2026: esindajate eelregistreerimise pealüliti asub nüüd eelregistreerimise lehe ülemises nupureas koos ala korraldaja linkide ja registreerimislimiitidega; ürituse ülevaatest eemaldati eelregistreerimise plokk. Avamise ja sulgemise õigused ning mõju jäid samaks.
- 19.10.2026: Non-stopi käsitsi muudetavate tulemuste loend kasutab nüüd sama nime, ID, kõrgkooli ja võistkonna otsinguvälja nagu muud spordialad. Otsing peidab mittevastavad read, säilitades pooleli olevad käsitsi sisestused samal lehel.
- 19.10.2026: esindajatele registreerimiseks avamata ala käsitsi osalejate või võistkonna lisamine toimub tulemuste sisestamise lehel ürituse olemasolevate osalejate otsinguga. Eelregistreerimise üksikala leht ja selle lisamise/muutmise toimingud on ainult esindajatele registreerimiseks määratud aladele. Olemasolevaid tulemusi ega osalejaid ei muudetud.
- 19.10.2026: avalike tulemuste ürituse avaleht kasutab Ylisporti festivalikujundust, ürituse logo, kohapeal salvestatud Bebas Neue ja Archivo fonte ning kompaktseid olekuridu. Alade kuupäevad ja koguarv on eemaldatud. Lühiaadress `/tulemused` suunab esmalt aktiivse, selle puudumisel viimati alanud ürituse avalikule lehele; lühiaadressi ja ürituse püsilinki saab kopeerida ürituse avaliku aadressi seadete juures.
- 20.10.2026: avalike tulemuste ürituse avalehelt eemaldati spordialaotsing ning ülemised tulemuste ja esindaja vaate nupud. Tulemusarvestus, aktiivsusarvestus ja üksikalade tulemused kasutavad nüüd sama päist, ürituse bännerit, fonte, värviriba, kandilisi nuppe ning tabelikujundust. Ürituse üles laaditud logo kuvatakse ilma täiendava ringi või taustata.
- 20.10.2026: avaliku tulemuste otsing pakub nime või ID sisestamisel avaldatud alade osalejaid koos ID ja kõrgkooliga. Vaste valimine avab ainult selle osaleja tulemused; soovitused töötavad ka klaviatuuriga.
- 20.10.2026: avalike tulemuste kolme koondvaate vahel liigutakse ühtse „Spordialade tulemused / Tulemusarvestus / Aktiivsusarvestus“ nupureaga. Eraldi „Avaleht“ tagasinupp eemaldati arvestuslehtedelt.
- 20.10.2026: sisselogitud kõrgkooli esindaja töölaud kasutab avalike tulemuste festivalikujunduse fonte, triibulist bännerit, ürituse logo, kandilisi kaarte ja nuppe. Vasak menüü jääb kõigil esindaja lehtedel nähtavale ning kasutab sama kujunduskeelt; registreeringute tabel mahub keskmise laiusega tööalale.
- 21.10.2026: töövooru funktsioonid ja kujundus on koondatud faili `docs/MUUDATUSED-2026-10-21.md`. Railway jagatud testkeskkond on dokumenteeritud failis `docs/RAILWAY-TEST.md`; viimane aktiivne juurutus on `6e3fb17a-c4d8-4684-b2d9-8a510a2a6ee0`. Avalik juuraadress suunab sisselogimisele. Pilves kontrolliti demo- ja uue proovikasutaja sisselogimist; proovikonto blokeeriti pärast testi.
- 21.10.2026: kasutaja lõpetas selle arendusvooru. Edaspidi tuleb enne iga uut muudatust küsida eraldi, kas töö jääb lokaalseks või avaldatakse. Praegune avalik Railway aadress on testkeskkond; eraldi tootmiskeskkond ei ole loodud. Tööreegel ja avaldamiskontrollid on `AGENTS.md` ning `docs/AVALDAMISE-TOOVOOG.md` failides.
