# Kohaliku versiooni koond – 28.10.2026

See dokument koondab 28.10.2026 valminud muudatused ning varasemate töövoorude seni dokumenteerimata täiendused. Varasemate täienduste täpset valmimispäeva ei tuletata vestluse järjekorrast. Kirjeldus põhineb kohaliku tööpuu koodil ja töövoorude kontrollidel, mitte Railway versiooni võrdlusel.

## Keskkond ja dokumentatsiooni järjepidevus

- Kasutaja püsikorraldus: arendus toimub ainult lokaalselt; iga ülesande eel sihtkeskkonda enam üle ei küsita. Avaldamine vajab uut selget korraldust.
- Selles dokumenteerimistöös ei tehtud juurutust, andmete kustutamist ega varunduse taastamist.
- 21. ja 22. oktoobri muudatuste failid jäävad ajaloolisteks kirjeldusteks. Neist hiljem muutunud töövoogude puhul kehtivad käesolev koond ning [tulemuste töövoog](TULEMUSTE-TOOVOOG.md).

## Üritused ja kõrgkoolide alusnimekiri

- Kõrgkoolide alusnimekiri on ürituseväline. Koolil on täisnimi, lühinimi ja valikuline logo; ürituse koolid seotakse alusnimekirjaga.
- Ürituse loomisel valib administraator koolid; valikut saab hiljem muuta. Seotud osalejate, tulemuste, esindajate või majutusega kooli eemaldamine on piiratud.
- Avalikes tulemustes ja eksportides kasutatakse täisnime, sisestamisel lühinime. Ürituse koolivaliku vaates kuvatakse lühinimed; sealt eemaldati osalejate impordi, majutuse ja esindaja määramise otseteed.
- Osalejate import käib ühe valitud kooli kaupa: ID, nimi, sugu ja valikuline kommentaar. Kooli ei pea igal impordireal kordama.
- Alusnimekirjale saab lisada PNG-, JPEG- või WebP-logo, kuni 2 MB. Avalikus tulemuste vaates kuvatakse olemasolev logo kooli nime kõrval; puuduva logo korral jääb nimi alles. Failivaliku kujundus järgib rakenduse vorme.
- Üritusel määratakse algus- ja lõpuaeg. Spordiala algus peab mahtuma sellesse vahemikku; sama kontroll kehtib serveris. Ürituse ajavahemikku saab muuta ainult siis, kui kõik alade algused jäävad uutesse piiridesse.
- Kalendripäevad valitakse kalendrivaates; kellaajad on 24 tunni kujul. Kellaaega saab sisestada automaatselt lisatava kooloniga. See on ajakava kellaaeg, mitte võistlustulemuse kestuse vorming.

## Võistkonnad ja koolide arvestus

- Uue võistkonnaala maksimumsuurus ei ole enam automaatselt 5; see tuleb sisestada. Miinimumi ja maksimumi kontrollitakse loomisel ning liikmete muutmisel.
- Valikuline minimaalne naisosalejate arv kehtib nii eelregistreerimisel kui ka käsitsi lisamisel ja liikmete muutmisel. Puuduv väärtus ei sea lisapiirangut.
- Eri koolide liikmetega võistkonnad lubatakse spordiala seadest. Ühe kooli võistkonna kool tuletatakse liikmetest.
- Segavõistkonna tulemusarvestuse kooliks saab valida liikmete hulgas esindatud kooli. Esindaja loodud tiim kasutab tema registreerivat kooli ja tiimis peab olema selle kooli osaleja. Sisestaja valib segavõistkonna loomisel punktide saaja liikmete koolide hulgast.
- Liikme aktiivsus jääb tema enda koolile. Võistkonna tulemusarvestuse punktid lähevad võistkonna koolile. Andmemudelis on need kaks seost seetõttu endiselt vajalikud.
- Avalikus võistkonnatulemuses on üks kõrgkooliveerg. Võistkonna ühised tulemuse-, koha- ja punktirakud ulatuvad üle liikmete ridade; võistkondade vahel on tugevam eraldusjoon, eraldi taustavärve ei kasutata.
- Uut segavõistkonda ei saa impordiga vaikimisi suvalise kooli alla luua: see tuleb esmalt luua koolivalikuga vormis. Olemasoleva tiimi import säilitab tiimi kooliseose. Varasemaid erandlikke tiime ei määrata automaatselt ümber.

## Tulemuste sisestamine ja finaal

Üksikasjad on [tulemuste töövoos](TULEMUSTE-TOOVOOG.md).

- Käsitsi määratud võrdne koht tähendab jagatud kohavahemikku: kolm 15. kohta kuvatakse 15.–17.; järgmine koht on 18.
- Spordiala seadetes saab valida „Eelvoor ja finaal“. Sisestamisel on vahelehed „Eelvoor“ ja „Finaali valik ja tulemused“.
- Täieliku eelvoorutulemusega osaleja või võistkonna saab märkida „Finaali“. Avaldatud spordiala tabel näitab märget nime juures. Finaali mittetulnule märgitakse „Ei osalenud finaalis“.
- Finaaliandmed ei kirjuta eelvooru üle. Kui kõik vastava sooarvestuse finalistid on lahendatud, tulevad finaalitulemusega osalejad ette oma finaalitulemuse järgi. Ülejäänud, sealhulgas puudunud finalistid, järjestuvad ühiselt eelvooru järgi.
- Avalik tabel ning spordiala Excel/PDF eristavad eelvooru ja finaali tulemust. Punktid arvutatakse lõplikust järjestusest.
- Käsitsi tulemused salvestuvad lahtrist lahkumisel, mitte taimeriga. See hõlmab tava-, Non-Stopi ja finaalivorme. Eduka salvestuse teadet ega eraldi salvestusnuppu pole; veal säilib sisestus ja saab uuesti proovida.
- Sama rea salvestused on järjestatud ning kasutavad serveri kinnitatud versiooni. Non-Stopi rida ei looda iga salvestuse järel uuesti, et järgmise välja sisestus ja fookus säiliksid.
- Numbriväljade kerimine ei tohi muuta tulemust; arvuväljades tõkestatakse ka eksponendikirjaviisi sisestamine.
- Sisestamise päises on „Sisestamiseks avatud“ või „Sisestamiseks suletud“, eraldi avaldamise olekust ja kasutajapõhisest muutmislukust.
- „Avalda esialgsed tulemused“ on nähtav alles pärast „Peata sisestamine“. Server keeldub avaldamisest avatud sisestamise ajal. Avaldatud tulemust tuleb enne muutmist avalikust eemaldada.
- Üldine „Kustuta“ pakub tulemuste ja ID-de kustutamist või ainult tulemuste kustutamist. Teine valik säilitab osalused ja võistkonnad; mõlemad tühjendavad ka finaaliandmed.
- Võistkonnakaardil on üks kinnitusega „Kustuta võistkond“ toiming. See eemaldab osaluse, liikmeseosed ja tulemused ning seega ka sama võistkonna esindaja eelregistreerimise vaatest. Ürituse osalejate alusnimekirja ei kustutata.

## Avalikud tulemused ja aruanded

- Eraldi meeste/naiste arvestusega spordiala avalikus vaates saab vahetada „Mehed“ ja „Naised“ vaadet.
- Avalik osalejaotsing näitab osaluste arvu ning iga tulemuse spordiala. Otsingu loendus lähtub avaldatud tulemustest, mitte kõigist avaldamata registreeringutest.
- Kõrgkoolide tulemus- ja aktiivsusarvestuse avaldamine juhib neid konkreetseid koondtabeleid. See ei peida kogu tulemuste/aktiivsuse navigeerimist ega teisi avalike tulemuste kategooriaid.
- Halduses „Üldtulemused“ kasutab avalike aruannetega kooskõlas menüüd ja nimetusi. Avaldamise, avalikust eemaldamise ning ekspordi toimingud jäävad halduse päisesse; osalejate detailaruanne on halduse lisavaade.
- Täispikad koolinimed saavad tabelites murduda mitmele reale. Meeste/naiste TOP-tabelite ja aktiivsusarvestuse põhi- ning väljaspool arvestust tabelite veerud ja joondused on ühtlustatud.
- Laiades aruannetes on spordialade veerud pealkirja järgi kompaktsemad. Osalejate detailaruandes mõõdetakse nimede ja koolide veerulaiused tegeliku teksti järgi; need lahtrid ei murdu, sest virtualiseeritud ridade kõrgus peab säilima.
- Osalejate detailtabelil on sünkroonsed ülemine ja alumine horisontaalne kerimine. Paigal püsivate lahtrite eraldusjooned joonistatakse ka lahtri siseküljele.
- Ürituse ülevaate spordialade statistikas on ala järjekorranumber; osalejate arv ja ühik on eraldi joondatud. Avalikus alade loendis on olekud lihttekstina ning vaatamisnuppudelt eemaldati dekoratiivsed nooled.
- Poodiumite TOP-i selgitusest eemaldati lause võrdsete punktide kohta; võrdsete punktide jagatud kohtade arvutus ise säilis.

## Autasustamine, majutus ja veateated

- Autasustamise pealkiri, kolm olekut „Töös“, „Valmis“, „Autasustatud“, akordionid ja prindivalikud on kirjeldatud ka 22.10 koondis. Olekud on üksteist välistavad.
- „Prindi“ aknas valitakse alad/arvestused, järjestus, autasustamise olek ja PDF/Excel/Word. Spordialad on enne aktiivsemaid, väärtuslikke ja koondarvestusi. PDF-i toiming on allalaadimine.
- Majutuskohtade alusnimekirja ruumivalikud salvestuvad automaatselt. Endine rea- ja kõikide muudatuste salvestamise juhis on asendatud; see ei tähenda kõigi majutuse vormide automaatsalvestust.
- Majutuse vahelehed, heleda/tumeda vaate kontrast ning statistikanumbrid on ühtlustatud. Tubade ja majade jagamise üleliigsed eraldusjooned eemaldati.
- Kasutaja ja süsteemi veateated piiratakse konkreetse üritusega; avalik teavitus seotakse selle üritusega. Süsteemiteadetele lisati sortimis-/filtreerimisvõimalused.
- Teavitatud vea lisainfo salvestamine sulgeb lisainfo akordioni. Veateadete vahelehed ja nupud järgivad ühist kujundust.
- Kasutajate eemaldamisel kasutatakse kinnitust. Osalejate halduses ei näidata tervel real „Korras“ märget, vaid tuuakse esile probleemid.
- Esmase paroolivahetuse leht kasutab sisselogimisega ühist kujundust. Ürituse värvivalikute juures ei näidata tehnilisi värvikoode.

## Sisestusvaate kujundus

- Ühel tulemuse-/võistkonnareal on üks väline raam. Hoiatused, liikmete muutmine ja kustutamine on sama kaardi sees.
- Võistkonna nime ees on „Võistkonna nimi:“. Eelvaate pikk nimi kuvatakse kuni kahel real; ülejäänu lõigatakse ning täisnimi on pealkirja vihjena nähtav.
- Individuaal-, võistkonna-, aja-, punktide, vahetulemuste, kombineeritud ja Non-Stopi sisestusvormid kasutavad ühiseid kompaktseid vahesid, välju ja tekstivärve. Finaalivorm järgib sama loogikat.
- Kustutamise avamisnupp on tulemusridades neutraalne; kustutamise kinnitus jääb ohtlikku toimingut tähistavaks. Kitsas vaates liiguvad väljad alla, laiemas paiknevad identiteet, väljad ja võimalusel tegevused kõrvuti.

## Migratsioonid ja kontrollide tõendus

| Migratsioon | Muudatus                                                            |
| ----------- | ------------------------------------------------------------------- |
| 0025        | Kõrgkoolide alusnimekiri ning ürituse/majutuse kooliseosed          |
| 0026        | Alusnimekirja seoste ja ürituse lühinime kohustuslikkus             |
| 0027        | Kõrgkooli logo                                                      |
| 0028        | Võistkonna minimaalne naisosalejate arv                             |
| 0029        | Eri koolide liikmetega tiimide lubamine                             |
| 0030        | Spordiala finaalivalik ning tulemuse finaalimärge ja finaalitulemus |

0030 rakendati selles töövoorus kohalikule PostgreSQL-ile. Railway migratsiooniseisu sellest ei järeldata. Avaldamise eel kontrollida sihtkeskkonda ja varundada selle andmebaas.

Viimane kogu ühiktestikomplekti käivitus selles töövoorus: 161 läbis, 1 jäeti vahele. Tüübikontroll ja muudetud komponentide sihitud lint läbisid; hilisemad kujundusparandused kontrolliti tüübikontrolliga. Kohaliku tervisekontrolli ja ühe olemasoleva avaliku spordiala lehe HTTP vastus oli 200. Finaali testid katavad järjestuse, jagatud kohad, puudunud finalistid, poolelioleva finaali, kinnitamise kontrolli ning avaliku tabeli ja Excel/PDF väljundi. Salvestusjärjekorra testid katavad järjestamise, versioonid, paranduse tagasi algväärtusele ja vea järel korduskatse.

Täielikku brauserite vastuvõturingi, koormustesti ja tootmisbuildi ei ole nende viimaste muudatuste järel kinnitatud. [Vastuvõtutestide loend](ACCEPTANCE-TESTS.md) on kontrollimisjuhis, mitte väide, et kõik selle punktid on läbitud.

## Ala korraldajate linkide printimine ja eksport

- Eelregistreerimise lehel „Lingid ala korraldajale” on nupp „Prindi”, mis avab autasustamisega sama kujundusloogikaga valikuakna.
- Kasutaja saab valida alad ning PDF-, Exceli- või Wordi vormingu. Kõik kolm laaditakse failina alla.
- Ekspordis on ürituse nimi ning spordiala ja täispika klikitava lingi veerud. Päis kordub printimisel, pikad tekstid murduvad ning read on vahelduva heleda taustaga. PDF-il on leheküljenumbrid; Excelil külmutatud päis.
- Leht ja eksport kasutavad sama nimekattuvusi arvestavat linkide koostamist. Ekspordi päring kontrollib ürituse administraatori õigust ning valitud alade kuulumist lubatud nimekirja.
- Kontroll: ekspordi- ja lingitestid, TypeScript, sihitud ESLint; kahe lehekülje näidis-PDF-i esimese lehe visuaalne kontroll ning Wordi tabeli, hüperlinkide ja korduva päise struktuurikontroll. Wordi/Exceli visuaalset kontrolli vastavas töölauarakenduses ei tehtud.
- Muudatus on ainult lokaalne.

## Kõrgkoolide vormide nupud

Kõrgkoolide alusnimekirja lisamise ja muutmise vormide „Lisa kõrgkool” ning „Salvesta” nupud paiknevad eraldi real all paremal. Nupud on sisulaiusega ja kompaktsemad (36 px miinimumkõrgus), säilitades ühise heleda/tumeda teema kujunduse. Sama paigutus kehtib kitsal ekraanil. Muudatus on ainult lokaalne.

## Ainult logod avalikes tulemustes ja üldtulemustes

Avalikes tulemuste tabelites, osalejaotsingus ning halduse üldtulemuste tabelites tähistab kõrgkooli ainult logo. Logo puudumisel kuvatakse kõrgkooli lühend. Logo alternatiivtekst säilitab kooli nime ekraanilugejale. Teised sisestamisvaated säilitavad senise nimekuvamise. Üldtulemuste koolifilter kasutab lühinimesid; osalejate detailtabeli kooliveerg on 100 px laiune. Failiekspordi sisu selle kuvamismuudatusega ei muudeta. Ainult lokaalne muudatus.

### Logode suurus tulemuste lahtrites

Logo kasutab avalike tulemuste ja üldtulemuste tabelis kogu lahtri sisepinda, jättes servadesse 3 px vaba ruumi. Proportsioon säilib (`object-fit: contain`), logo ei lõigata ning tabelirea kõrgust ei muudeta. See kehtib ka ühendatud võistkonnalahtrites ja osalejate virtualiseeritud detailtabelis; fikseeritud kooliveerg jääb kerimisel paigale. Väljaspool tabelit on logo ala kuni 100 × 48 px. Logo puudumisel kuvatakse kõrgkooli lühend.

## Prindi ala avalikus registreeringute vaates

Ala korraldaja registreeringute lehel (näiteks `/registreeringud/mudamaadlus`) on „Prindi” nupp PDF-, Exceli- ja Wordi valikuga. Eksport kasutab samu jooksvaid registreeringuid nagu leht: individuaalaladel ID, nimi, sugu ja kõrgkool; võistkonnaaladel lisaks võistkonna nimi ja liikme number. Tabelites murduvad pikad tekstid, kordub päis ning PDF-is on leheküljenumbrid. Ükski eksport ei vaja sisse logimist, kuid server lubab ainult sama avaliku korraldajavaate jaoks lubatud alasid; failid ei ole vahemällu salvestatavad ega otsingumootorile indekseeritavad.

Kontrollitud lokaalselt: mudamaadluse leht ja kõik kolm allalaadimist vastasid 200, olematu ala eksport 404; kolm eksporditesti, tüübikontroll ja sihitud lint. Mudamaadluse PDF renderdati kujunduse kontrolliks. Muudatus kehtib ka üritusepõhiste ja vanade juhutokeniga korraldajalinkide ühises vaates. Railway juurutust ei tehtud.

## Täpsustus: valitud alade eelregistreeringute koondeksport

„Lingid ala korraldajale” lehe „Prindi” akna valitud alad määravad nüüd allalaaditava eelregistreeringute nimekirja, mitte korraldajalinkide tabeli. See asendab eespool kirjeldatud algse linkide ekspordi käitumise. PDF, Excel ja Word sisaldavad ainult valitud alade ridu: spordiala, võistkonna nimi, liikme number, osaleja ID, nimi, sugu ja kõrgkool. Individuaalalade võistkonnaveerud jäävad tühjaks; registreeringuteta valitud ala on failis vastava märkusega. Server kontrollib endiselt ürituse administraatori õigust ja alade valikut. Üksiku ala avaliku vaate „Prindi” ekspordib selle ühe ala nimekirja. Tüübikontroll ning neli eksporditesti läbitud; ainult lokaalne muudatus.

## Aktiivsusarvestuse logode ülekatte parandus

Varasem absoluutne logopaigutus sõltus lahtri `position` väärtusest; aktiivsusarvestuse reegli `position: static` tõttu võis logo ankurda suurema leheküljeosa külge. See paigutus on eemaldatud. Logo asub nüüd tavavoo piiratud kõrgusega konteineris (40 px; virtualiseeritud osalejatabelis 31 px), proportsioon säilib ja logo ei pääse lahtrist välja. See asendab varasema 3 px absoluutse sisestuse kirjelduse. Puuduva logo asemel jääb lühend. Kontrollitud Chromiumis tegeliku CSS-iga aktiivsusarvestuse ja osalejatabeli lahtripiire 1280 ja 390 px ekraanilaiustel. Ainult lokaalne parandus.

### Logode kuvamisala vähendamine

Kasutaja soovil vähendati logode kuvamisala mõlemas mõõtmes 25%: tavakõrgus 40 → 30 px, osalejate detailtabelis 31 → 23,25 px ja laius 100% → 75%. Proportsioonid säilivad ning logod jäävad lahtrisse. Ainult lokaalne muudatus.

## E-postiga kasutajad, kutsed ja parooli taastamine

Konto luuakse nime ja e-postiga, parooli määrab kasutaja ühekordse 30-minutilise lingiga. Lisatud on unustatud parooli vorm, administraatori korduskutse, e-posti muutmine ja kohalik testpostkast. Uus link tühistab vana; parooli taastamine, blokeerimine ja e-posti muutmine lõpetavad seansid või tühistavad lingid vastavalt juhendile. Olemasolevad e-postita kontod saavad jätkata kasutajanimega; rollid säilivad. Migratsioon 0031 rakendati ainult lokaalselt pärast varundamist.

Kontroll: TypeScript ja sihitud ESLint läbitud; põhitestides 173 läbitud testi, eraldi kohaliku andmebaasiga 7 autentimise/domain testi läbitud. Chromiumis kontrollitud kutse, parooli määramine, e-posti suur-/väiketähtedest sõltumatu sisselogimine, taastamine, seansside lõpetamine ja lingi korduskasutuse keeld. Testkontod eemaldatud. SMTP pärissaatmist ei testitud. Lisatud Nodemailer; olemasolevate latest-sõltuvuste senised versioonid kinnistati, et paigaldus ei tooks kaasa juhuslikku raamistiku uuendust.

Kasutus- ja SMTP juhend: [KASUTAJAD-JA-PAROOLID.md](KASUTAJAD-JA-PAROOLID.md). Railway juurutust ei tehtud.


## Ala põhiseadete parandamine pärast registreeringuid

Esimene registreering ei lukusta enam põhiseadete vormi. Registreeringud, nende ID-d, liikmed ja esindatav kõrgkool säilivad tulemuse tüübi, sooarvestuse, tiiminõuete, punktisuuna, arvestuses osalemise ja voorude muutmisel. Individuaal-/võistkonna vormi saab olemasolevate registreeringute puudumisel muuta; olemasolevate kirjete puhul vajab see eraldi jaotusotsust ja automaatset teisendamist ei tehta.

- Avaldatud ala tuleb esmalt avalikust maha võtta; sisestamine peab olema peatatud. Aktiivne registreeringute/tulemuste muutmislukk ning lõpetatud üritus takistavad muudatust.
- Stardi- ja lõpuajalt kestusele vahetamisel säilib arvutatud kestus. Vastupidises suunas stardiaega ei oletata.
- Sobivad tulemuse osad säilivad; sobimatute andmete eemaldamine vajab mõju eelvaadet ja eraldi kinnitust. Finaali eemaldamine säilitab eelvooru. Vahetulemusi ei tuletata olemasolevast punktisummast.
- Kinnitus on seotud seniste seadete, tulemuste, registreeringute, liikmete ja soovitud muudatusega. Vahepeal muutunud andmed nõuavad uut kinnitust.
- Liiga väikese/suure tiimi, naisosalejate miinimumi, kõrgkoolide või sooarvestuse vastuolu kuvatakse parandamist vajava registreeringuna. Liikmeid ei kustutata ega jagata ise ümber; vastuolulist ala ei saa avaldada. Liikmete parandamisel kontrollitakse vastavust uuesti.
- Järjestus ja punktid arvutatakse uuesti, varasemad ekspordid märgitakse aegunuks. Auditis säilivad muudatuse-eelsed seaded, registreeringud ja tulemused.
- Eemaldati eraldi vana tiimisuuruse muutmise tee; ühine põhiseadete vorm kasutab ühtset kontrolli.

Kontroll: TypeScript, sihitud ESLint, 9 uut domeenitesti ja 3 päris kohaliku andmebaasi tehingutesti; kogu tavakomplektis 182 testi läbitud ja 8 valikulist testi vahele jäetud. Andmebaasitest kontrollis kinnituse värskust, liikmete säilimist, hoiatusi ning avaldamise ja sisestamise lukustust. Testkirjed eemaldati. Ainult lokaalne muudatus; migratsiooni ega Railway juurutust ei olnud.

Brauseris kontrollitud olemasolevate registreeringutega ala: põhiseadete väljad ja salvestamisnupp on kasutatavad. Tegelikke alaandmeid brauserikontrollis ei muudetud.

## Kasutajakontode vaate paigutus

Kontode tabeli tegevusveerule anti rohkem ruumi, kõik tegevusnupud kasutavad ühtset kompaktset teisese nupu kujundust. Nime ja e-posti muutmise vorm kohandub vaba laiusega; selgitus ja salvestamine asuvad eraldi ridadel. Kitsamas paneelis liiguvad tegevused kogu rea laiusele ning mobiilivaates paigutuvad andmed ühte veergu. Muudatus kasutab olemasolevaid teemavärve.

Brauseris kontrollitud avatud muutmisvormi 1440, 1200, 900 ja 390 px ekraanilaiusel: kontode paneelis ei ole horisontaalset ülevoolu ning väljad/nupud jäävad selle piiridesse. Töölauavaate ekraanipilt kontrollitud, tüübikontroll ja sihitud ESLint läbitud. Ainult lokaalne muudatus.

## Autasustaja ja direktor

Lisatud üritusepõhised rollid `awarder` ja `director`, määratavad ürituse kasutajate halduses. Autasustaja menüüs on üldvaade, avalikud tulemused ja autasustamine. Autasustamise olekumuudatused on lubatud ainult administraatorile ja autasustajale; audit sisaldab muutjat, aega ning vana/uue oleku väärtust.

Direktorile avanevad ürituse halduse lugemisvaated ja ekspordid. Muutmisnupud/vormid peidetakse ning serveri kontrollid keelavad kirjutamise, sealhulgas registreerimise, tulemuste sisestamise avamise ja veateadete haldamise. Üks kasutaja saab üritusel ühe rolli; õigusi ei liideta. Üldiste alusnimekirjade ja süsteemi kontode haldus ei avane nende rollidega.

Migratsioon `0032_open_shotgun.sql` rakendatud lokaalselt. Enne migratsiooni salvestati olemasolevate rolliseoste kohalik varukoopia. Brauseris kontrollitud direktori 17 ürituse lehte, autasustaja piiratud marsruute, mõlema rolli Exceli eksporti ning autasustaja edukat olekumuutust. Sama serveripäring direktori ja sisestajana ei muutnud olekut ega auditit; direktori otsene sisestamise avamise päring ei muutnud ala olekut. Ajutised testkasutajad ja testüritused eemaldatud. Testikomplekt: 185 läbitud, 8 valikulist vahele jäetud. Railway juurutust ei tehtud.

## Osalejate ja võistkondade lisamine tulemuste lehel

„Lisa osaleja” / „Lisa võistkond” avab tulemuste lehel kohaliku vormi nii eelregistreeritavatel kui ka muudel aladel. Tulemuse väljad on kohe nähtavad ja vabatahtlikud: koht, punktid/vahetulemused, aeg, punktid koos ajaga või Non-Stopi jooks/kaugused. Kirje ja võimalik algtulemus salvestatakse ühes tehingus; täiesti tühja tulemusega kirje jääb sisestamata olekusse. Pärast lisamist saab tulemusi tavapäraselt lahtrist lahkumisel salvestada.

„Muuda liikmeid” avab võistkonna kaardi sees vormi. Nime ja liikmete parandamine säilitab olemasoleva tulemuse ning sama registreeringu ID; muudatus on nähtav ka eelregistreerimises. Auditis säilivad eelmine ja uus liikmete nimekiri. Säilivad liikmete arvu, naisosalejate miinimumi, sooarvestuse, kõrgkoolide, topeltosaluse ja nime kontrollid ning eelregistreerimislimiidi teadliku ületamise kinnitus. Server nõuab admin-/sisestajarolli, enda sisestuslukku ja muutmiseks avatud avaldamata ala.

Kontrollitud kohaliku andmebaasi ajutiste kirjetega brauseris kõiki viit tulemuse tüüpi: ilma tulemuseta lisamine, tulemusega lisamine ning tiimi liikmete muutmine samal URLil. Testandmed eemaldati. Tüübikontroll ja sihitud ESLint läbitud. Ainult lokaalne muudatus, migratsiooni ega juurutust ei olnud.

## Eri kõrgkoolide liikmed: pehme hoiatus

Segatiimi koosseis ei ole enam blokeeriv seadistusviga. Eri koolide liikmeid saab otsida ja lisada nii eelregistreerimise kui ka tulemuste vormis; kollane hoiatus säilib. Segatiimi puhul tuleb endiselt määrata punktide saajaks mõni liikmete kõrgkool, esindaja registreering kasutab tema kooli.

Kõrgkoolide erinevus ei takista esialgsete tulemuste avaldamist ega lõplikku kinnitamist. Vana `SPORT_SETTINGS_CONFLICT` märge ei blokeeri kinnitamist, kui kehtivate seadete järgi puuduvad tegelikud vead. Liikmete arvu, sooarvestuse ja naisosalejate miinimumi nõuded jäävad kehtima. Ala vormi segatiimi valiku sõnastus muudeti „Eri kõrgkoolide liikmetega võistkonnad on ette nähtud”, sest märkimata valik ei ole enam keeld.

Lisatud regressioonitestid pehme hoiatuse, vanast veamärkest hoolimata lõpliku kinnitamise ning ülejäänud koosseisunõuete säilimise kohta. Ainult lokaalne muudatus; andmebaasimigratsiooni ei ole.
Brauseris kontrollitud ajutise segatiimiga: lisamine, kollane hoiatus, esialgsete tulemuste avaldamine ja lõplik kinnitamine õnnestusid. Testkirjed eemaldati. Kogu testikomplekt: 188 läbitud, 8 valikulist vahele jäetud.

## Süsteemi kasutajakonto kustutamine

Lisatud süsteemi administraatorile nimelise/e-postiga kinnitusega konto kustutamine. Server kontrollib administraatori aktiivsust, enda konto keeldu, viimase aktiivse administraatori kaitset ja kinnituses näidatud andmete värskust. Konto kustutamine ning blokeerimine on tehingulukuga järjestatud.

Olemasolevad välisvõtmed eemaldavad ligipääsud, seansid, paroolitokenid ja lukud; ürituse andmetes seatakse kasutajaviited tühjaks. Enne kustutamist kopeeritakse auditikirjete metaandmetesse kustutatud tegija ID, nimi ja e-post, säilitades muu metadata. Auditivaade eristab teda süsteemist ja samanimelistest kasutajatest. Kustutustoiming lisatakse globaalsesse ning kasutaja ürituste auditisse.

Kontroll: neli sihitud testi, sh päris kohaliku andmebaasi tehingud; konto ja ligipääsude kadumine, tulemuse/registreeringu/auditi säilimine, enda konto ja õigusteta kustutamise keeld, aegunud kinnitus ning kahe administraatori samaaegne kustutamine. Brauseris kontrollitud nime/e-posti kinnitus, loobumine, enda konto kustutusnupu puudumine ning testkonto eemaldamine. Kõik ajutised testandmed eemaldati. Migratsiooni pole vaja; muudatus ainult lokaalne.

## Lahenduse ootel õigused

Lisatud `issue:view` ja `issue:manage` õigused. Teate lisainfo muutmine, lahendatuks märkimine ja süsteemiteate arhiveerimine on lubatud ainult administraatorile. Sisestaja ja direktor saavad lugemisvaate koos filtrite ning sortimisega; muutmisvormid peidetakse. Server kontrollib haldusõigust enne andmete laadimist ja muutmist. Kasutajaõiguste tabelis on eraldi veateadete rida.

Kontroll: TypeScript ja 15 sihitud testi läbitud; rollimaatriks ning keelatud rollide otsepäringud mõlemale muutmistoimingule. Ainult lokaalselt, migratsiooni ega juurutust ei tehtud.

## Õiguste tabeli kujundus

Kõik viis rolliveergu kasutavad ühist õiguse märgise komponenti: sama tähendus saab sama tausta, äärise ja tekstivärvi. Autasustaja ja direktori märgised ei jää enam kujundamata tekstiks. Veergude järjekord: Admin, Sisestaja, Autasustaja, Direktor, Esindaja. Õigusi ei muudetud. Tüübikontroll, sihitud ESLint ja brauseris veerujärjekorra ning märgiste ühtluse kontroll läbitud. Ainult lokaalselt.

## Tulemuste impordi vaikimisi olek

Tühi või tühikutega olekulahter tähendab Exceli impordis Tulemus; vaikimisi väärtus on parseris selgesõnaline. Olemasolev käitumine säilib: ilma tulemusväärtuseta või poolikute vahetulemustega rida jääb sisestamata ning DSQ/DNS säilivad. Kontrollitud nelja tulemustüübi ja võistkondadega, sh null punkti; impordi ja näidisfailide 17 testi läbitud. Ainult lokaalselt.

## Tubade jaotamise automaatsalvestus

Tubade jaotamise saaja- ja olekuvalikud salvestatakse rippmenüüst lahkumisel. AppSelect toetab lahkumiskutset, mis ei käivitu oma menüü valikute vahel liikudes. Muutmata väärtusi ei salvestata uuesti ning järjestikused salvestused täidetakse järjekorras. Tavaline Salvesta nupp eemaldati; vea korral jäävad valikud alles ja pakutakse uuesti proovimist. Enne brauserist lahkumist hoiatatakse salvestamata või poolelioleva salvestuse eest. Serveri administraatoriõiguste kontroll säilib.

Kontroll: TypeScript ja sihitud ESLint läbitud. Kohalikus brauseritestürituses kontrollitud, et Sponsor ei salvestu enne lahtrist lahkumist, Tab salvestab saaja ja Reservis oleku, valik säilib taaslaadimisel ning Salvesta nupp puudub. Ajutine testüritus ja kontod eemaldatud. Ainult lokaalselt.

## Majutuse kõrgkoolide kiirvalik

Majutuse lehe kastist eemaldatud kõrgkoolide nimekiri. Alles jäävad pealkiri ja administraatori nupp Muuda ürituse kõrgkoole. Ainult lokaalselt; sihitud ESLint läbitud.

## Autasustamise olekud õiguste tabelis

Lisatud eraldi rida Autasustamise olekud: administraatoril ja autasustajal Lubatud, sisestajal, direktoril ja esindajal Puudub. Kõik lahtrid kasutavad ühist olekumärgise kujundust. Korduv selgitus tabeli alt eemaldatud. Tegelikke õigusi ei muudetud. TypeScript ja sihitud ESLint läbitud; ainult lokaalselt.

## Dokumentatsiooni koondamine

Viimased impordi, majutuse automaatsalvestuse ja kasutajaõiguste tabeli muudatused on lisaks käesolevale muudatuste ajaloole kirjeldatud püsijuhendites KASUTAJAD-JA-PAROOLID.md, TULEMUSTE-TOOVOOG.md ja SISEVAATE-DISAIN.md. Täpsustatud, et ilma tulemusväärtuseta imporditud osaleja/tiimi rida säilib olekuga Sisestamata. Töö jääb lokaalseks.

## Avalike tulemuste logode joondus

Avaliku ürituse paigutusele lisatud ühine public-event-results kujunduspiir. Kõrgkoolilogode konteinerid ja pildid joondatakse vasakule kõigis avalikes alamvaadetes. Suuruse piirangud säilivad. Sihitud ESLint läbitud; ainult lokaalselt.

## Logode kontrast tumedas vaates

Kõrgkoolilogodele lisatud tumedas haldusvaates hele ühtlane alus ja väike sisevahe. Logod on vasakule joondatud, failid ja originaalvärvid säilivad. Brauseris kontrollitud rakenduse laaditud CSS-iga tausta, pildi joondust, 30px kõrgust ning heleda vaate ja logota lühendi muutumatust. Ainult lokaalselt.

## Tumeda vaate hoiatusriba loetavus

Tulemuste row-warning teated kasutavad tumedas vaates tumedat merevaigutooni tausta, heledat kollast teksti ja nähtavat äärist. Parandatud üldise paneeliteksti värvireegli ülekirjutus. Brauseris kontrollitud tegelikku arvutatud teksti- ja taustavärvi paneeli sees. Ainult lokaalselt.

## Osalejate valiku tumeda vaate kontrast

Valitud osalejate heledad kaardid asendatud tumeda pinnaga, teksti värv määratud selgelt heledaks ning Eemalda nupu kontrast kohandatud tumedale vaatele. Hoiatusriba värvireegel hõlmab selgesõnaliselt ka vormide teateid. Brauseris kontrollitud vormisisese hoiatuse ja valitud osaleja kaardi arvutatud stiile. Ainult lokaalselt.

Segatiimi kõrgkooli valiku küsimus: Millisele kõrgkoolile lähevad tulemusarvestuse punktid? Ühine komponent kasutab uut sõnastust kõigis kasutuskohtades. Ainult lokaalselt.

## Üldarvestuste logode keskjoondus

Aktiivsus- ja tulemusarvestuse tabelite kõrgkoolilogod joondatud keskele nii avalikus kui halduse üldtulemuste vaates. Logo konteiner kasutab automaatseid külgservi ning pilt keskjoondust; tumeda vaate hele alus säilib. Spordiala üksiktulemuste vasakjoondus säilib. Brauseris kontrollitud üldaruande tumeda teema arvutatud stiile. Ainult lokaalselt.

Üldarvestuste tabelites kuvatakse logota kõrgkooli lühend keskele joondatult ja paksu kirjaga (700). Kehtib avaliku ja halduse aktiivsus- ning tulemusarvestuse vaadetes. Ainult lokaalselt.

Spordiala tulemuste public-results-table tabelitele lisatud selgesõnaline kõrgkoolilogode vasakjoondus nii avalikus kui haldusvaates. Üldarvestuste keskjoondus säilib. Mõlema tabelitüübi arvutatud joondus kontrollitud brauseris. Ainult lokaalselt.

## Aktiivsusarvestuse keskjoonduse parandus

Aktiivsusarvestus kasutab spordiala tabeliga ühist public-results-table põhiklassi. Vasakjoonduse reegel piiritletud uue sport-results-table klassiga ainult spordialade tulemustele, et see ei kirjutaks aktiivsusarvestuse keskjoondust üle. Mõlemad aktiivsusarvestuse tabelid kasutavad taas keskjoondust. Brauseri stiilikontroll läbitud nii aktiivsus- kui spordialatabeli klassidega; sihitud ESLint läbitud. Ainult lokaalselt.

## Üldtulemuste paigutuse ühtlustus

Üldaruannete logokonteiner kasutab nüüd mõlemas teemas flex-paigutust, et automaatsed külgservad tsentreeriksid logo ka halduse heledas vaates. Avaliku ja halduse üldarvestuste joondus on ühine: logod keskel, puuduvate logode lühendid keskel ja paksus kirjas. Brauseris kontrollitud heleda vaate konteineri tegelikku keskpunkti ning lühendi joondust ja kirjapaksust; tumeda teema stiilikontroll samuti läbitud. Ainult lokaalselt.

Viimased logode joonduste, üldtulemuste paigutuse ning tumeda vaate hoiatusribade ja osalejakaartide parandused koondatud ka juhendi SISEVAATE-DISAIN.md jaotisesse „Kõrgkoolilogode ja teadete lõplik paigutus (28.10.2026)”.
