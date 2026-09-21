# Edenemislogi

## Hetkeseis

- Aktiivne kontrollpunkt: 8 – tugevdamine ja kasutuselevõtuks ettevalmistamine. Kontrollpunktide 1–7 rakenduskood on valmis; päris PostgreSQL-i integratsiooni-, koormus- ja täielikud sisselogitud E2E-testid ootavad selles arvutis Dockeri/PostgreSQL-i olemasolu.
- Funktsionaalsed ja tehnilised nõuded on kinnitatud.
- Püsiv arenduseesmärk ja tunnine jätkamiskontroll on aktiivsed.
- Keskkonnas on Node.js 24 ja Codexi komplekti kuuluv pnpm.
- Docker ei ole hetkel süsteemi käsureal leitav; Docker Compose'i fail on loodud ning rakenduse puhas domeeniloogika ja kasutajaliides on testitavad enne Dockeri paigaldamist.

## Järgmised sammud

1. Käivitada migratsioonid, anonüümne demo ja sisselogitud põhiradade E2E-testid PostgreSQL-iga keskkonnas.
2. Teha 2000 osaleja / 50 kategooria jõudlusproov ja vähemalt 1000 avaliku päringu koormustest tootmisega võrreldavas testkeskkonnas.
3. Läbida `docs/ACCEPTANCE-TESTS.md` proovivõistlus ning testida varukoopia taastamist eraldi andmebaasi.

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
- Spordialalukul on ühe ala / ühe kasutaja reegel, 45-sekundiline südamelöök, umbes kaheminutiline aegumine, „Salvesta ja sule“ vabastamine ning auditeeritud administraatori sundvabastus.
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
- Avalik spordiala detail kuvab tingimuslikud veerud, M/N eraldi jaotised või ühisarvestuse koos sooga ning võistkonnaliikmed eraldi ridadel.
- Avaldatud tulemused on allalaaditavad vormindatud Excelina; PDF on saadaval ainult lõplikele tulemustele ja sisaldab A4 horisontaalpaigutust ning leheküljenumbreid.
- Exceli tulemuste import jätkab vigadest hoolimata, ei kirjuta sama ID olemasolevat tulemust üle ning salvestab vigased read eraldi parandamisloendisse.
- Individuaal-ID-sid ja võistkonnatabeleid saab otse kleepida; maksimumi ületav või tundmatu ID-ga rida jääb veana nähtavaks.
- Migratsioon `drizzle/0006_pretty_rattler.sql` lisab parandamist vajavate impordiridade tabeli.
- Hetkeseis: 64 testi, lint ja tüübikontroll läbivad ning 27 Next.js marsruudi tootmisbuild valmib.
- Kõrgkoolide paremusarvestus summeerib spordiala/kategooria punkte, jätab punktita lahtri tühjaks, järjestab kogusumma järgi ning kuvab viigid kohavahemikuna.
- Individuaalne aktiivsus loeb sama inimese ühe ala kohta ainult ühe korra, arvestab DSQ-d ja mitte DNS-i, järjestab osalejad ID järgi ning toetab ID/nime otsingut ja 100-realisi lehti kuni 2000 osaleja jaoks.
- Kõrgkoolide aktiivsus summeerib iga liikme osalemise tema tegelikule kõrgkoolile. Kõik koondid kasutavad nummerdatud ala/kategooria veerge ja horisontaalselt keritavat külmutatud päistega tabelit.
- Paremus- ja aktiivsusarvestust saab eraldi avaldada ning avalikust maha võtta; avalik arvutus kasutab ainult avaldatud spordialasid.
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
- Spordiala- ja kasutajapõhised PostgreSQL-i tehingulukud välistavad sama ala luku ülekirjutamise ning esindajate limiidi viimase koha topeltsalvestuse.
- Lõpliku ala PDF on sisekasutajale kohe allalaaditav ka enne avaldamist; PDF-i tingimuslikud veerud, kategooria, kuupäev, koht ja genereerimisaeg vastavad Exceli ning ekraanivaate loogikale.
- Suurtel paremus- ja aktiivsustabelitel on nähtava kategooriavahemiku indikaator ning eelmise/järgmise veeruploki nupud.
- Avalehe isiklik otsing näitab nüüd leitud osaleja ala, kohta, tulemust ja esialgse/lõpliku avaldamise olekut ning viib otse vastava tulemuse reale.
- Avalik tulemustabel eristab puuduvate aja- ja kombineeritud tulemuste täpset põhjust, sh puuduvat starti, lõppu või punkte.
- Järjestusmootori testid katavad nüüd ka ajapõhist kombineeritud viigilahendust, sisestusjärjekorrast sõltumatust ning kolme kooli jagatud kohtade punktisumma säilimist.
- Ühendatud lõpp-pakett sisaldab lisaks spordialadele, paremusarvestusele ja koolide aktiivsusele kogu individuaalset aktiivsusaruannet.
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
