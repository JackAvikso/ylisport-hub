# Ylisport Hubi tarkvara nõuete vahekokkuvõte v0.2

Kuupäev: 21.09.2026  
Staatus: ühendatud tööversioon, sealhulgas kõrgkooli esindaja ja eelregistreerimise moodul

Esindaja vaate hiljem kinnitatud visuaalne lahendus on failis [`docs/ESINDAJA-VAATE-DISAIN.md`](../docs/ESINDAJA-VAATE-DISAIN.md). See täiendab siinset funktsionaalset tööversiooni kujunduse osas.

## 1. Eesmärk

Tarkvara koondab spordivõistluste tulemused ühte kesksesse süsteemi. Algandmed võivad tulla paberilt, Excelist või käsitsi sisestamisest. Tarkvara peab:

- võimaldama osalejate ja tulemuste importi ning käsitsi sisestamist;
- arvutama individuaalsed ja võistkondlikud tulemusjärjestused;
- arvutama kõrgkoolide tulemus- ja aktiivsusarvestuse;
- näitama sisestamise ajal reaalajas esialgseid tulemusi;
- võimaldama tulemuste avaldamist vaatajatele;
- eksportima tulemusi Excelisse ja PDF-i ning võimaldama lõplike tulemuste printimist.

Esimene versioon on internetiühendust nõudev veebirakendus ja kogu kasutajaliides on eesti keeles. Mitmekeelsust ega võrguühenduseta töörežiimi esimeses versioonis ei ole.

Kõigi ürituste kuupäevade ja kellaaegade ametlik ajavöönd on `Europe/Tallinn`. Lõpetatud üritusi säilitatakse tähtajatult, kuni administraator need teadlikult kustutab.

## 2. Üritus ja eelseadistus

Üritus on süsteemi põhiüksus. Eraldi „võistluse“ vahetaset ei ole. Hierarhia on:

```text
Üritus
├── Osalejad
├── Spordialad
│   ├── Registreeringud
│   └── Tulemused
├── Registreerimislimiidid
├── Tulemusarvestus
└── Aktiivsusarvestus
```

Ürituse üldandmed on vähemalt:

- nimi;
- logo;
- kuupäev või kuupäevavahemik;
- toimumiskoht;
- valikuline kirjeldus;
- esindajate eelregistreerimise pealüliti: avatud või suletud.

Administraator loob esmalt ürituse ja sisestab selle nime, logo ning muud üldandmed. Alles seejärel saab ürituse alla luua spordialasid.

Enne ürituse algust saab:

- importida osalejate nimekirja;
- luua kõik spordialad ja nende seadistused;
- laadida iga spordiala jaoks alla süsteemi loodud Exceli näidisfaili;
- laadida kõigi alade näidisfailid korraga alla ühe ZIP-failina.

Ürituse kopeerimise funktsiooni ei ole vaja.

Spordialade nimekirjas kuvatakse ala olek, näiteks „Tulemusi pole“, „Sisestamisel“, „Avaldatud“ või „Lõplik“.

Kui spordialale on tulemusi juba sisestatud või esindaja on loonud esimese registreeringu, ei saa selle põhiseadistusi muuta. Muutmiseks tuleb vana spordiala põhi kustutada ja uus luua. Registreerimise ajutine peatamine ja algusaja muutmine on eraldi operatiivsed toimingud ning ei nõua spordiala põhja kustutamist.

Ürituse või spordiala kustutamine on administraatori õigus ja pärast kinnitamist lõplik. Enne kustutamist:

- kuvatakse kustutatava objekti nimi ning seotud andmete arv, näiteks osalejate, tulemuste ja spordialade hulk;
- hoiatatakse selgelt, millised seotud andmed koos sellega kustuvad;
- peab administraator toimingu kinnitamiseks sisestama täpselt kustutatava ürituse või spordiala nime.

## 3. Kasutajad, samaaegne töö ja lukustamine

- Tarkvara kasutab korraga mitu kasutajat.
- Süsteem peab toetama vähemalt 30 samaaegset sisselogitud töötegijat.
- Ühte spordiala saab samal ajal muuta ainult üks kasutaja.
- Kasutaja saab korraga aktiivselt muuta ainult ühte spordiala.
- Teised kasutajad saavad samal ajal tulemusi vaadata.
- Vaates kuvatakse, kes ala parajasti sisestab.
- Nupp „Lõpeta sisestamine“ salvestab muudatused, vabastab muutmisluku ja viib kasutaja spordialade nimekirja.
- Registreerimisvaates täidab sama ülesannet nupp „Salvesta ja sule“.
- Pärast luku vabastamist saab sama või teine kasutaja jätkata teises arvutis samast kohast.
- Kui brauser või arvuti ootamatult sulgub, vabastatakse lukk automaatselt ligikaudu kahe minuti jooksul pärast ühenduse kadumist.
- Ühenduse säilimise ajal uuendab aktiivne sisestusvaade lukku automaatselt.
- Ainult administraator saab teise kasutaja aktiivse sisestamisluku sunniviisiliselt vabastada.
- Administraator ja sisestaja saavad lõplikult kinnitatud ala uuesti muutmiseks avada.

### 3.1. Kasutajarollid ja õigused

Süsteemis on neli rolli:

- administraator;
- sisestaja;
- kõrgkooli esindaja;
- vaataja.

Vaataja on dokumentatsioonis kirjeldatud roll, kuid ei vaja kontot ega sisselogimist. Ta kasutab avalikku tulemuste vaadet ja näeb ainult avaldatud andmeid.

Administraatori õigused:

- luua, muuta ja kustutada üritusi;
- importida osalejate Exceli põhinimekirja;
- lisada ja muuta osalejate andmeid;
- luua, seadistada, järjestada ja kustutada spordialasid;
- sisestada, importida, muuta ja kustutada tulemusi;
- avaldada tulemusi ja võtta neid avalikust maha;
- kinnitada lõplikke tulemusi ja neid uuesti muutmiseks avada;
- hallata kasutajaid ja rolle;
- luua üritusepõhiseid kõrgkooli esindaja kontosid ja siduda need kõrgkoolidega;
- avada ja sulgeda ürituse registreerimise pealülitit;
- määrata registreerimislimiite ning peatada ühe ala registreerimist;
- lisada, muuta ja kustutada kõigi kõrgkoolide registreeringuid ka pärast tähtaega;
- vabastada teise kasutaja sisestamislukk sunniviisiliselt;
- vaadata auditilogi;
- eksportida Excelit ning lõplikke PDF-e.

Sisestaja õigused:

- näha kõiki ürituse spordialasid ilma eraldi aladele määramiseta;
- luua uusi spordialasid ja määrata nende põhiseadistused;
- määrata ala loomisel, kas see avatakse esindajatele registreerimiseks;
- lisada, muuta ja kustutada kõigi kõrgkoolide registreeringuid ka pärast tähtaega;
- sisestada, importida, muuta ja kustutada tulemusridu;
- määrata DSQ ja DNS;
- lõpetada sisestamine ja vabastada enda muutmislukk;
- avaldada esialgseid tulemusi ning võtta neid avalikust maha;
- kinnitada lõplikke tulemusi ja neid uuesti muutmiseks avada;
- vaadata osalejate andmeid;
- eksportida Excelit ning lõplikke PDF-e.

Sisestaja ei saa:

- muuta osaleja nime, sugu, kõrgkooli, ID-d ega muid keskseid osalejaandmeid;
- importida osalejate Exceli põhinimekirja;
- kustutada spordiala;
- muuta spordialade avalikku järjestust;
- luua, muuta ega kustutada üritust;
- hallata kasutajaid või rolle;
- avada või sulgeda ürituse registreerimise pealülitit;
- määrata registreerimislimiite või peatada ühe ala registreerimist;
- vabastada teise kasutaja lukku sunniviisiliselt;
- vaadata auditilogi.

Kõrgkooli esindaja õigused:

- näha ainult oma kõrgkooli registreeringuid ja esindajatele avatud spordialasid;
- lisada, muuta ja kustutada enne tähtaega oma kõrgkooli võistkondi ning individuaalosalejaid;
- otsida osalejaid nime või ID järgi;
- vaadata alade algusaegu, tähtaegu, limiite, täitumust ja hoiatusi;
- vaadata registreeringuid lugemisrežiimis pärast tähtaja möödumist või registreerimise sulgemist.

Kõrgkooli esindaja ei saa:

- muuta osalejate keskseid andmeid ega tulemusi;
- hallata teise kõrgkooli registreeringuid;
- ületada registreerimislimiiti;
- muuta registreeringuid pärast tähtaega;
- hallata kasutajaid, limiite, pealülitit ega alapõhist peatamist;
- eksportida registreeringuid Excelisse või PDF-i.

Kui sisestaja proovib osaleja keskseid andmeid muuta, kuvatakse teade „Osaleja andmeid saab muuta ainult administraator“.

Kriitilised tegevused salvestatakse auditilogisse vähemalt kasutaja, aja ja tegevusega. Lõplike tulemuste taasavamise põhjuse sisestamine ei ole kohustuslik.

### 3.2. Kontod ja sisselogimine

- Administraator loob administraatori, sisestaja ja kõrgkooli esindaja kontod.
- Sisselogimine toimub kasutajanime ja parooliga.
- Uus kasutaja saab ajutise parooli ning peab selle esimesel sisselogimisel muutma.
- Administraator saab parooli lähtestada ja konto blokeerida.
- Kõrgkooli esindaja konto on üritusepõhine ja seotud ühe kõrgkooliga. Ühele kõrgkoolile võib määrata mitu esindajat, kuid üks esindaja ei saa sama ürituse piires esindada mitut kõrgkooli.
- Esindaja kõrgkool valitakse ainult ürituse osalejate failist pärinevate kõrgkoolide seast.
- Vaataja ei vaja kontot ega sisselogimist.
- Konto loomisel määrab administraator kasutajanime ja ajutise parooli. Automaatset konto- või parooliteavitust e-postiga esimeses versioonis ei saadeta.

## 4. Osalejad

### 4.1. Exceli import

Osalejate Exceli failis on veerud selles järjekorras:

1. ID – ühe ürituse piires unikaalne osaleja ID ja tulemuste sidumise alus; see ei ole isikukood ega ole seotud sama isiku ID-ga mõnel teisel üritusel;
2. ees- ja perekonnanimi;
3. sugu;
4. kõrgkool;
5. lisakommentaar – valikuline.

Import viiakse alati lõpuni. Vigade korral kuvatakse pärast importi veateateaken koos probleemide ja ridadega.

ID, nimi, sugu ja kõrgkool on kohustuslikud. Kommentaar on valikuline. Sugu võib olla ainult `M` või `N`; väike- ja suurtähed ühtlustatakse importimisel automaatselt. Kõrgkoolide nimetused tulevad ainult osalejate failist ja neid ei sisestata spordialade ega tulemuste juures uuesti.

### 4.2. Leht „OSALEJAD“

- Kõik imporditud osalejad kuvatakse eraldi lehel „OSALEJAD“.
- Seal saab muuta ID-d, nime, sugu, kõrgkooli ja kommentaari.
- Nime, sugu ega kõrgkooli ei saa muuta tulemuste sisestamise vaates.
- Lehel „OSALEJAD“ tehtud muudatused jõuavad automaatselt kõigi alade tulemustesse, eelvaadetesse ja järgmistesse eksportidesse.
- Kõrgkooli või soo muutmisel arvutatakse mõjutatud arvestused automaatselt uuesti.

### 4.3. Vigased osalejaandmed

- Puuduva või korduva ID-ga rida imporditakse ja kuvatakse osalejate lehel.
- Sellist osalejat ei saa spordialale ega võistkonda lisada ega talle tulemust sisestada.
- Blokeering kaob automaatselt pärast ID parandamist kehtivaks ja unikaalseks.
- Puuduva nime, soo või kõrgkooliga ning muu kui `M`/`N` soo väärtusega osaleja imporditakse, kuid teda ei saa tulemusse lisada enne, kui administraator vea parandab.
- Kommentaari puudumine ei ole viga.

### 4.4. Osaleja muutmine aktiivse sisestamise ajal

Osalejate parandamist peab saama teha sujuvalt ka ürituse toimumise ajal.

- Nime ja kommentaari saab administraator muuta ka aktiivse sisestamise ajal, sest need ei muuda arvutusi. Muudatus ilmub avatud vaadetes reaalajas.
- ID, sugu, kõrgkool ja osaleja kustutamine võivad mõjutada tulemusi ning vajavad seotud spordialade kontrolli.
- Kui osaleja ei ole seotud ühegi hetkel sisestamiseks avatud spordialaga, saab muudatuse kohe salvestada.
- Teised avatud spordialad, kus seda osalejat ei ole, muudatust ei takista.
- Kui osaleja on seotud alaga, mida keegi parajasti sisestab, blokeeritakse mõjutava muudatuse salvestamine.
- Administraatorile kuvatakse spordiala nimi ja seda sisestav kasutaja.
- Sisestaja peab valima „Lõpeta sisestamine“, mis salvestab andmed ja vabastab luku.
- Salvestamise hetkel kontrollitakse lukke uuesti.
- ID muutmisel kontrollitakse uue ID unikaalsust ning olemasolevate tulemuste seosed säilivad.
- Kõik seotud vaated ja arvestused uuendatakse ühe tervikliku toiminguna.

### 4.5. Osaleja kustutamine ja lõplike tulemuste mõju

Administraator võib osaleja kustutada ka siis, kui temaga on seotud tulemusi. Kustutamine on pärast kinnitamist lõplik; taastamisperioodi ei ole.

Enne kustutamist kuvatakse kõik mõjutatud spordialad ning seotud registreeringute ja tulemuste arv. Selge kinnitusega küsitakse, kas administraator soovib osaleja koos kõigi registreeringute ja tulemustega kustutada.

Kustutamisel:

- eemaldatakse kõik osaleja individuaalsed tulemused;
- eemaldatakse kõik osaleja individuaalregistreeringud;
- eemaldatakse osaleja kõigist võistkondadest;
- vähemalt kahe liikmega võistkond jääb alles;
- ühe liikmeni vähenenud võistkond muutub pooleliolevaks ja eemaldatakse arvestustest;
- vabastatakse kustutatud registreeringute kasutatud limiidikohad;
- mõjutatud lõplikud alad muutuvad automaatselt esialgseks ja võetakse avalikust maha;
- mõjutatud PDF-id muutuvad kehtetuks;
- tulemused, tulemusarvestus ja aktiivsusarvestus arvutatakse uuesti.

Soo või kõrgkooli muutmisel rakendatakse sama lõplike alade taasavamise, avalikust mahavõtmise ja ümberarvutamise loogikat. Nime või ID parandamine kandub automaatselt registreeringutesse ja tulemustesse. Kui sugu ei muutu, jääb registreering kehtima. Kommentaari parandamine ei muuda järjestust ega ava lõplikku ala; avalikud vaated uuenevad ja PDF genereeritakse uuesti.

Soo muutmisel kontrollitakse registreeringuid uuesti. Kui see muudab M/N eraldi arvestusega võistkonna segasooliseks või tekitab muu kategooriakonflikti, märgitakse registreering blokeeriva veaga ning ala lõplikke tulemusi ei saa enne vea parandamist kinnitada.

## 5. Spordiala seadistamine

Spordiala loomisel määratakse:

- spordiala nimi;
- sooline arvestus: „Segaarvestus – M ja N koos“ või „Mehed ja naised eraldi“;
- kas tegemist on individuaal- või võistkonnaalaga;
- võistkonnaala puhul maksimaalne liikmete arv vahemikus 2–10;
- tulemuse ja tulemusjärjestuse määramise viis;
- kas ala arvestatakse kõrgkoolide tulemusarvestuses: „Jah“ või „Ei“;
- alguskuupäev ja alguskellaaeg;
- kas ala avatakse kõrgkooli esindajatele registreerimiseks: „Jah“ või „Ei“.

Ühel spordialal on üks algusaeg sõltumata sellest, kas meeste ja naiste tulemused arvestatakse eraldi. Esindajatele avatud alal peab alguskuupäev ja -kellaaeg olema määratud, sest registreerimistähtaeg on alati 15 minutit enne ala algust.

Võistkonna minimaalne suurus on alati 2. Seadistuses valitud liikmete arv on maksimum, mitte kohustuslik täpne suurus.

Individuaalala valimisel ei kuvata välja „Võistkonna liikmete maksimum“. Süsteem kasutab individuaalala puhul sisemiselt alati osalejate arvu 1 ning kasutaja ei saa seda väärtust muuta. Väli ilmub alles siis, kui võistlusvormiks valitakse „Võistkond“.

Valikuid „Ainult mehed“ ja „Ainult naised“ ei ole. Kui valitud on „Mehed ja naised eraldi“, moodustab süsteem kategooriad automaatselt tegelikult sisestatud osalejate põhjal:

- kui tulemusi on ainult meestel, kuvatakse ainult meeste arvestus;
- kui tulemusi on ainult naistel, kuvatakse ainult naiste arvestus;
- kui tulemusi on mõlemal, kuvatakse meeste ja naiste arvestus eraldi;
- tühja kategooriat ei kuvata sisestuse eelvaates, avalikus vaates, Excelis ega PDF-is;
- kui hiljem lisatakse teisest soost osaleja, ilmub vastav kategooria automaatselt.

Individuaalalal määrab osaleja sugu automaatselt tulemuse kategooria. Segaarvestusega võistkonnaalal võib võistkond olla meeste, naiste või segasoolise koosseisuga. M/N eraldi arvestusega võistkonnaalal kasutatakse soolist seadistust ka osalemisõiguse kontrollimiseks: segasoolist võistkonda ei saa salvestada ükski kasutajaroll.

Tulemusjärjestuse määramise viisid:

1. punktiarvestus;
2. kohtade käsitsi määramine;
3. ajaline arvestus;
4. tulemus + aeg.

Kui „Kas arvestada tulemusarvestuses?“ väärtus on „Ei“:

- ala tulemused ja kohad arvutatakse tavaliselt;
- kõrgkoolide tulemuspunktide veergu ei kuvata;
- ala ei lisata tulemusarvestuse koondtabelisse;
- ala osalemiskorrad lähevad aktiivsusarvestusse tavapäraselt.

## 6. Tulemuse tüübid

### 6.1. Punktiarvestus

- Individuaalosalejale või tervele võistkonnale sisestatakse üks numbriline tulemus.
- Võistkonna tulemus kuulub kogu võistkonnale.
- Ala loomisel määratakse, kas parem on suurem või väiksem punktisumma.
- Kõigis numbrilistes tulemustes kasutatakse kuni kahte komakohta. Komakohti kuvatakse ainult vajaduse korral ning tarbetuid lõpunulle ei lisata.

### 6.2. Koha käsitsi määramine

- Pärast osalejate või võistkondade lisamist sisestab kasutaja kohad käsitsi.
- Kasutaja sisestab igale osalejale või võistkonnale saadud koha.
- Sama koha sisestamine mitmele tulemusele tähendab jagatud kohta. Näiteks `1, 1, 3` tähendab, et kaks esimest jagavad 1.–2. kohta ja järgmine on kolmas.
- Ebaloogiline järjestus, näiteks `1, 1, 2` või põhjendamatu kohavahe, märgitakse veaks.
- Ebaloogiline järjestus blokeerib nii esialgsete tulemuste avaldamise kui lõpliku kinnitamise.
- Tulemuste tabelis ei kuvata sellisel alal veergu „Tulemus“.

### 6.3. Ajaline arvestus

Ala loomisel valitakse:

- ainult lõpuaeg; või
- eraldi stardi- ja lõpuaeg.

Aja sisestus koosneb väljadest:

- tund;
- minut;
- sekund;
- sajandik.

Reeglid:

- ühe sisestatud ajagrupi tühi üksikväli võrdub nulliga;
- väljade vahel saab liikuda Tab-klahviga;
- stardi- ja lõpuaegu saab sisestada eri ajal;
- täiesti puutumata ajagrupp tähendab „aeg sisestamata“;
- kui kasutaja muudab vähemalt ühte ajavälja või aeg imporditakse, loetakse ajagrupp sisestatuks;
- kui nõutakse mõlemat aega, ei arvutata tulemust enne mõlema olemasolu;
- lõpuaeg ilma stardiajata ja stardiaeg ilma lõpuajata kuvatakse hoiatusena.
- kui lõpuaeg on stardiajast varasem, on tegemist veaga ja tulemust ei arvutata;
- esimeses versioonis ei toetata üle südaöö kestvaid alasid.

### 6.4. Tulemus + aeg

Tulemusetüüp „Tulemus + aeg“ kasutab tulemusjärjestuse määramisel kahte parameetrit: numbrilisi punkte ja aega. Seda saab kasutada nii individuaal- kui võistkonnaalal.

Ala loomisel määratakse:

- kumb näitaja on primaarne: „Punktid“ või „Aeg“;
- kas punktides on parem suurem või väiksem väärtus;
- kas aeg sisestatakse ainult lõpuajana või eraldi stardi- ja lõpuajana.

Kui primaarne näitaja on „Punktid“:

- esmane järjestus arvutatakse punktide järgi;
- võrdsete punktide korral otsustab aeg;
- väiksem aeg on parem.

Kui primaarne näitaja on „Aeg“:

- esmane järjestus arvutatakse aja järgi;
- võrdse aja korral otsustavad punktid vastavalt seadistusele „suurem parem“ või „väiksem parem“.

Kui nii punktid kui aeg on võrdsed, jagatakse kohta tavapärasel viisil.

Osaleja või võistkond peab tulemusjärjestusse pääsemiseks omama mõlemat nõutud näitajat. Kui punktid või aeg puudub, märgitakse tulemus pooleliolevaks ja paigutatakse järjestatud tulemuste järele puuduvate tulemuste rühma.

Sisestuses, avalikus vaates ja ekspordis kuvatakse kaks eraldi veergu „Punktid“ ja „Aeg“.

## 7. Tulemuste sisestamise viisid

Kõik andmed jõuavad samasse vasakpoolsesse sisestustabelisse. Sisestada saab:

1. süsteemi näidisfaili alusel Excelist;
2. ridu käsitsi lisades;
3. ID-sid või mitmeveerulist tabelit kleepides.

Põhinupud on:

- „Impordi Excel“;
- „Kleebi ID-d“ või võistkonna puhul „Kleebi tabel“;
- „Lisa rida“ või „Lisa võistkond“;
- „Laadi näidisfail“.

ID sisestamisel täidetakse nimi, sugu ja kõrgkool osalejate andmetest automaatselt ning need on tulemuste vaates kirjutuskaitstud.

Esindaja või töötaja eelregistreeritud võistkond ja individuaalosaleja ilmub vastava ala tulemuste sisestamise vaatesse automaatselt olekuga „Tulemus puudub“. Administraator ja sisestaja saavad ka pärast registreerimistähtaega sama registreerimisfunktsiooni kaudu uusi osalejaid ja võistkondi lisada.

Iga individuaalse tulemuse rea ja iga võistkonna juures on kustutamise nupp.

Exceli import ei katke vigade tõttu. Korrektsed read lisatakse ning vigased read jäävad parandamiseks nähtavaks. Import ei kirjuta olemasolevat sama ID tulemust automaatselt üle, vaid märgib duplikaadi punaselt.

## 8. Spordialapõhised Exceli näidisfailid

Tarkvara loob näidisfaili vastavalt ala seadistusele.

Näited:

- individuaalne punktiala: ID, tulemus, DSQ, DNS;
- ajavõistlus: ID, stardiaeg, lõpuaeg, DSQ, DNS;
- käsitsi kohad: ID, koht, DSQ, DNS;
- võistkonnaala: võistkonna nimi, „Liige 1 ID“, „Liige 2 ID“ jne, ühine tulemus, DSQ, DNS.

Võistkonnaala failis on üks võistkond ühel real. Liikmeveerge on täpselt nii palju kui seadistatud maksimum.

Maksimumi ei saa käsitsi ületada. Kui muudetud Exceli fail sisaldab lubatust rohkem liikmeid, jäetakse see konkreetne võistkond importimata, näidatakse viga ja ülejäänud import jätkub.

## 9. Tulemuste sisestamise vaade

Ekraan jaguneb kaheks:

- vasakul sisestus- ja muutmistabel;
- paremal reaalajas uuenev vaade pealkirjaga „Esialgsed tulemused“.

Vasakul saab muuta ID-sid, võistkonnaliikmeid, nende sisestusjärjekorda liikme eemaldamise ja asendamise kaudu, tulemusi ning DSQ/DNS olekut.

Parempoolne järjestus uueneb iga muudatuse järel automaatselt. Kui arvestus on sooliselt eraldi, kuvatakse meeste ja naiste tulemused eraldi jaotistes ning tühje jaotisi ei näidata. Segaarvestuses kuvatakse kõik ühes tabelis ning lisatakse veerg „Sugu“.

## 10. Võistkonnad

- Võistkonnal on sama spordiala piires unikaalne nimi.
- Võistkonnal eraldi ID-d ei ole.
- Liikmed seotakse nende unikaalsete osaleja ID-dega.
- Võistkonnas võib olla 2 kuni seadistatud maksimumarv liikmeid.
- Ühe liikmega võistkonda võib ajutiselt poolelioleva reana hoida, kuid see märgitakse punaselt ja jäetakse tulemustest, tulemus- ning aktiivsusarvestusest välja.
- Maksimaalset liikmete arvu ei saa ületada.
- Võistkonna esimene liige on esimesele liikmekohale sisestatud isik.
- Eraldi liikmete järjestamise funktsiooni ei ole vaja; järjekorda muudetakse liikme eemaldamise ja asendamisega.

### 10.1. Eri kõrgkoolide liikmed

- Ühes võistkonnas tohivad tavaliselt olla ühe kõrgkooli tudengid.
- Eri kõrgkoolide liikmetega võistkond lubatakse ning märgitakse sisestus- ja registreerimisvaates kollase mitteblokeeriva hoiatusega.
- Võistkonnal on eraldi „Esindatav kõrgkool“, mille nimel registreering loodi ja mille limiiti see kasutab.
- Võistkonna tulemuspunktid lähevad esindatavale kõrgkoolile.
- Aktiivsus läheb iga liikme tegelikule kõrgkoolile.
- Tulemuste vaates kuvatakse võistkonna tasemel esindatav kõrgkool ning liikmete juures nende tegelikud kõrgkoolid.
- Exceli ja täieliku PDF-i väljund sisaldavad vajaduse korral mõlemat kõrgkoolivälja; sisemist kollast hoiatust avalikus väljundis ei kuvata.

### 10.2. Sooline koosseis

Segaarvestusega alal lähevad kõik individuaalosalejad ja võistkonnad ühte tulemusjärjestusse. Võistkonnas võivad olla ainult mehed, ainult naised või mõlema soo esindajad ning soo tõttu hoiatust ei kuvata.

Eraldi meeste ja naiste arvestusega individuaalalal:

- M-sooga osaleja läheb automaatselt meeste arvestusse;
- N-sooga osaleja läheb automaatselt naiste arvestusse;
- kuvatakse ainult need arvestused, milles on vähemalt üks sisestatud tulemus.

Eraldi meeste ja naiste arvestusega võistkonnaalal:

- ainult meestest võistkond läheb meeste arvestusse;
- ainult naistest võistkond läheb naiste arvestusse;
- nii meestest kui naistest koosnevat võistkonda ei saa administraator, sisestaja ega kõrgkooli esindaja salvestada;
- võistkonna kategooria tuletatakse liikmete soo põhjal ning seda ei saa käsitsi valida.

Meeste ja naiste jaotistest kuvatakse ainult need, milles on vähemalt üks sisestatud tulemus. Kui vastava kategooria esimene tulemus lisatakse hiljem, ilmub kategooria automaatselt.

### 10.3. Sama osaleja mitmes võistkonnas

- Sama osaleja sattumine ühe spordiala mitmesse võistkonda ei ole soovitud, kuid süsteem ei eemalda tulemusi automaatselt.
- Kõik seotud registreeringud ja võistkonnad märgitakse sisestusvaates kollase mitteblokeeriva hoiatusega.
- Hoiatus ei blokeeri avaldamist ega lõplikku kinnitamist.
- Avalikus vaates hoiatust ei kuvata ja mõlema võistkonna tulemus avaldatakse.
- Aktiivsusarvestuses saab osaleja selle ala eest ainult ühe osalemiskorra.
- Kõrgkool saab tulemuspunktid endiselt ainult oma parima koha eest.

## 11. Kohtade jagamine

Võrdse tulemuse korral jagatakse kohad. Näiteks kahe parima viigi puhul kuvatakse mõlemale „1.–2.“ ning järgmine tulemus saab kolmanda koha.

Sama põhimõtet kasutatakse:

- individuaal- ja võistkondlikes tulemustes;
- kõrgkoolide tulemusarvestuse kogusummas;
- kõrgkoolide aktiivsusarvestuse kogusummas.

## 12. Tulemuste tabel ja eksport

Tulemuste tabel on parempoolse eelvaate ning Exceli/PDF-i ekspordi alus.

Veerud on tingimuslikult:

1. Koht;
2. ID;
3. Nimi;
4. Sugu – ainult segaarvestuses;
5. Kõrgkool;
6. Esindatav kõrgkool – võistkonnaalal juhul, kui see erineb liikme tegelikust kõrgkoolist või on vajalik täielikus ekspordis;
7. Võistkonna nimi – ainult võistkonnaalal;
8. Tulemus – puudub käsitsi määratud kohtade puhul;
9. Punktid ja Aeg – tulemusetüübi „Tulemus + aeg“ puhul kuvatakse ühe tulemuseveeru asemel kaks eraldi veergu;
10. Tulemusarvestus – kuvatakse ainult siis, kui ala seadistus „Kas arvestada tulemusarvestuses?“ on „Jah“.

Võistkonna iga liige kuvatakse eraldi real. Koht, võistkonna nimi ja ühine tulemus korduvad iga liikme real. Võistkonna kõrgkoolipunkt kuvatakse ainult esimese liikme real.

Sama kõrgkooli võrdselt parimate individuaaltulemuste korral kuvatakse kõrgkoolipunkt ainult järjestuses esimese osaleja real.

### 12.1. PDF ja printimine

PDF on A4-formaadis ning sobib allalaadimiseks ja printimiseks. PDF-is kuvatakse:

- ürituse nimi ja logo;
- kuupäev ja toimumiskoht;
- spordiala nimi ja arvestuskategooria;
- märge „Esialgsed tulemused“ või „Lõplikud tulemused“;
- tulemuste tabel;
- genereerimise kuupäev ja kellaaeg;
- leheküljenumbrid.

Logo laadib administraator üles ürituse loomisel ja seda kasutatakse ürituse avalikul lehel ning PDF-ides.

## 13. DSQ, DNS ja puuduvad tulemused

- DSQ saab määrata individuaalosalejale või tervele võistkonnale.
- DSQ ei saa kohta ega kõrgkoolide tulemuspunkti.
- DSQ annab aktiivsuses ühe osalemiskorra.
- DNS ei saa kohta, tulemuspunkti ega aktiivsuse osalemiskorda.
- Mitu DSQ või DNS tulemust omavahel ei järjestata.

Avaldatud tulemuste järjekord on:

1. koha saanud tulemused;
2. puuduvad või pooleliolevad tulemused;
3. DSQ;
4. DNS.

Kolme viimase rühma koht jääb tühjaks.

Puuduva tulemuse staatus võib olla näiteks:

- „Tulemus puudub“;
- „Stardiaeg puudu“;
- „Lõpuaeg puudu“;
- „Võistkond pooleli“.

Tundmatu ID ja sama ID-ga dubleeritud tulemusrida avalikus vaates ei kuvata. Sama osaleja kuulumine mitmesse võistkonda on eraldi mitteblokeeriv hoiatus ning nende võistkondade tulemused kuvatakse avalikult.

## 14. Kõrgkoolide tulemusarvestus

Tulemusarvestus toimub kõrgkoolide vahel. Iga ala ja arvestuskategooria eest saab kõrgkool punkte.

Arvestusse lähevad ainult spordialad, mille seadistus „Kas arvestada tulemusarvestuses?“ on „Jah“.

Punktiskaala:

| Kõrgkoolide koht | Punktid |
|---:|---:|
| 1. | 12 |
| 2. | 10 |
| 3. | 8 |
| 4. | 7 |
| 5. | 6 |
| 6. | 5 |
| 7. | 4 |
| 8. | 3 |
| 9. | 2 |
| 10. ja järgnevad | 1 |

Reeglid:

- iga osalenud kõrgkool saab vähemalt ühe punkti, välja arvatud juhul, kui tema ainus tulemus on DSQ/DNS;
- kõrgkool saab ühe ala ja arvestuskategooria eest punkte ainult ühe korra, oma parima koha eest;
- sama kõrgkooli järgmised tulemused ei hõiva kõrgkoolide järjestuses kohti;
- kui ühe kõrgkooli osalejad saavad näiteks üldkohad 1.–3. ja järgmine kõrgkool on üldkohal 4., on kõrgkoolide järjestuses need koolid esimene ja teine;
- sama kõrgkooli omavahel võrdseid tulemusi kõrgkoolide arvestuses ei keskmistata;
- erinevate kõrgkoolide viigi korral keskmistatakse jagatud kohtade punktid;
- kolme või enama kõrgkooli viigi korral keskmistatakse kõikide jagatud kohtade punktid;
- murdarv kuvatakse kuni kahe komakohaga;
- meeste ja naiste kategooriad annavad kõrgkoolipunkte eraldi.

Näide: kahe kõrgkooli jagatud 1.–2. koht annab mõlemale `(12 + 10) / 2 = 11` punkti.

### 14.1. Tulemusarvestuse koondtabel

- Kõrgkoolid on ridadel.
- Spordialad ja arvestuskategooriad on veergudes.
- Iga lahter sisaldab vastava ala tulemuspunkti.
- Punktita ala lahter on tühi, mitte 0.
- Veerg „Kokku“ summeerib punktid ning paikneb vasakul kõrgkooli järel külmutatud veeruna.
- Kõrgkoolid järjestatakse kogusumma järgi.
- Võrdse kogusummaga koolid jagavad kohta; järgmine koht jätkub pärast jagatud kohtade vahemikku.
- Tabel uueneb reaalajas ning on eksporditav Excelisse ja PDF-i.
- Sisemine koondtabel võib kasutada kõiki sisestatud tulemusi.
- Avalik koondtabel kasutab ainult avaldatud spordialade tulemusi, sõltumata sellest, kas ala on avaldatud esialgse või lõplikuna.

## 15. Aktiivsusarvestus

Aktiivsusarvestus on nii individuaalne kui kõrgkoolidevaheline.

### 15.1. Üldreeglid

- Üks inimene saab ühelt spordialalt maksimaalselt ühe osalemiskorra.
- Sama inimese kaks tulemust samal alal märgitakse eelvaates punase duplikaadina, kuid aktiivsusse arvestatakse ajutiselt ainult üks kord.
- Mitmel spordialal osalemine annab ühe osalemiskorra iga ala eest.
- Võistkonnaalal saab iga võistkonnaliige ühe osalemiskorra.
- Kõrgkooli aktiivsus on tema kõigi tudengite kõigi osalemiskordade summa.
- Eri kõrgkoolide liikmetega võistkonnas läheb aktiivsus iga inimese tegelikule kõrgkoolile.
- DSQ annab osalemiskorra; DNS ei anna.
- Meeste ja naiste eraldi kategooriad kuvatakse aktiivsustabelis eraldi veergudena.

### 15.2. Individuaalne aktiivsustabel

- Osalejad kuvatakse ID kasvavas järjekorras.
- Aktiivsuse järgi osalejatele tulemuskohti ei anta.
- Vasakul külmutatud veerud on ID, Nimi, Sugu, Kõrgkool ja Kokku; neile järgnevad horisontaalselt keritavad spordialad/arvestuskategooriad.
- Tavaline osalemine kuvatakse väärtusega 1.
- DSQ ja DNS kuvatakse tekstina; DSQ arvestub kogusummasse, DNS mitte.
- Mitteosaletud ala lahter on tühi.
- Vaates saab ühe nupuvajutusega liikuda individuaalse „Osalejad“ tabeli ja kõrgkoolide koondtabeli vahel.
- Otsinguväli „Otsi ID või nime järgi“ leiab osaleja ning tõstab leitud rea esile.
- Tabelit saab filtreerida vähemalt kõrgkooli, spordiala/arvestuskategooria ja osalemise oleku järgi.
- Osalemise oleku filter võimaldab eristada tavalist osalemist, DSQ-d, DNS-i ja mitteosalemist.
- Vaates kuvatakse osalejate koguarv, arvestuskategooriate koguarv ning hetkel kuvatav ridade vahemik.
- Individuaalse aktiivsustabeli saab eksportida Excelisse ja PDF-i ning avaldada eraldi kokkulepitud avaldamisloogika järgi.

### 15.3. Kõrgkoolide aktiivsustabel

- Kõrgkoolid on ridadel ja spordialad/kategooriad veergudes.
- Lahtris on vastava kõrgkooli osalemiskordade arv.
- Veerg „Kokku“ sisaldab kõiki osalemiskordi ning paikneb vasakul kõrgkooli järel külmutatud veeruna.
- Kõrgkoolid järjestatakse koguarvu järgi.
- Võrdse koguarvuga koolid jagavad kohta.
- Mõlemad aktiivsustabelid uuenevad reaalajas ja on eksporditavad Excelisse ning PDF-i.

### 15.4. Suure koondtabeli töövaade

Tulemus- ja aktiivsusarvestuse süsteemisiseses koguvaates võib olla ligikaudu 50 spordiala/arvestuskategooriat, aktiivsusarvestuses kuni 2000 osalejat ning kõrgkoolide tabelites ligikaudu 20 kõrgkooli.

- Tabelit saab kerida vertikaalselt ja horisontaalselt.
- Tabeli päis ning vasakpoolsed põhiandmete veerud jäävad kerimisel nähtavale.
- Tulemusarvestuses on vasakul külmutatud veerud Koht, Kõrgkool ja Kokku.
- Individuaalses aktiivsusarvestuses on vasakul külmutatud veerud ID, Nimi, Sugu, Kõrgkool ja Kokku.
- Üldiseid rühmapäiseid, näiteks „Kergejõustik“, „Mängualad“ või „Veesport“, ei kasutata.
- Iga spordiala/arvestuskategooria veerupäisele lisatakse järjekorranumber, näiteks „01. 100 m M“, „02. 100 m N“ ja „03. Korvpall M“.
- Vaate kohal kuvatakse kategooriate koguarv ja hetkel nähtav vahemik, näiteks „50 arvestuskategooriat“ ning „Nähtaval 1–10 / 50“.
- Nähtavate veergude vahel saab liikuda horisontaalse kerimise ja eelmise/järgmise vahemiku nuppudega.
- Suure andmemahu korral kasutatakse virtualiseeritud tabelit, et kuni 2000 reaga vaade püsiks kiire.
- Exceli täiseksport sisaldab kõiki ridu ja kõiki arvestuskategooriaid.
- Täielikus PDF-is jagatakse lai tabel mitmele lehele ning põhiandmete veerge korratakse igas leheplokis.

Avalikul aktiivsusarvestuse lehel on isikupõhine otsing ID või nime järgi. Otsing viib osaleja individuaalse aktiivsusrea juurde ja tõstab selle esile.

## 16. Filtrid ja suure osalejate arvu tugi

Tulemuste sisestamisel on vähemalt järgmised filtrid:

- Kõik;
- Tulemus sisestamata;
- Valmis;
- Vigadega;
- DSQ;
- DNS;
- Duplikaadid.

Ajavõistlusel lisanduvad:

- Stardiaeg puudu;
- Lõpuaeg puudu;
- Mõlemad ajad puudu;
- Stardiaeg olemas, lõpuaeg puudu;
- Lõpuaeg olemas, stardiaeg puudu.

Tulemusetüübi „Tulemus + aeg“ puhul lisanduvad:

- Punktid puudu;
- Aeg puudu;
- Mõlemad näitajad puudu.

Võistkonnaalal lisanduvad:

- Vähem kui 2 liiget;
- Eri kõrgkoolide liikmed;
- Segakoosseis eraldi soolise arvestusega alal;
- Korduv osaleja;
- Korduv võistkonna nimi.

Lisaks saab:

- otsida ID, nime või võistkonna nime järgi;
- filtreerida kõrgkooli ja soo järgi;
- sortida ID, sisestamise järjekorra, stardiaja või staatuse järgi;
- tuua puudulikud ja vigased read algusesse;
- kasutada nuppu „Järgmine sisestamata“ või „Järgmine vigane“.

Filtrinuppudel kuvatakse vastavate ridade arv. Filtrid mõjutavad ainult vasakpoolset sisestustabelit; parempoolne „Esialgsed tulemused“ näitab kogu ala seisu.

## 17. Avaldamine ja lõplik kinnitamine

Avaldamine ja lõplik kinnitamine on eraldi tegevused.

| Olek | Vaatajatele nähtav | Muudetav | Pealkiri | PDF/printimine |
|---|---:|---:|---|---:|
| Sisestamisel | Ei | Jah, ühel kasutajal | Esialgsed tulemused | Ei |
| Avaldatud esialgsed | Jah | Ei | Esialgsed tulemused | Ei |
| Kinnitatud, avaldamata | Ei | Ei | Lõplikud tulemused | Jah |
| Avaldatud lõplikud | Jah | Ei | Lõplikud tulemused | Jah |

### 17.1. „Avalda tulemused“

- Salvestab hetke seisu.
- Lukustab ala muutmise.
- Vabastab aktiivse kasutaja sisestamisluku.
- Teeb tulemused tavavaatajatele nähtavaks.
- Kinnitamata tulemused kuvatakse märkega „Esialgsed tulemused“ ja teatega, et need võivad muutuda.
- Puuduvad tulemused võib avaldada ning need kuvatakse järjestatud tulemuste lõpus.
- Ebaloogilise käsitsi määratud kohtade järjestusega ala ei saa avaldada enne vea parandamist.

### 17.2. „Võta avalikust maha ja muuda“

- Peidab esialgsed tulemused vaatajate eest.
- Avab ala uuesti sisestamiseks.
- Seda saab kasutada tavapärane sisestaja kinnitamata tulemuste puhul.

### 17.3. „Kinnita lõplikud tulemused“

- Kontrollib andmed.
- Muudab ala olekuks „Lõplik“.
- Asendab pealkirja „Esialgsed tulemused“ pealkirjaga „Lõplikud tulemused“.
- Lukustab tulemuste muutmise.
- Teeb kättesaadavaks PDF-i allalaadimise ja printimise.
- Exceli eksport jääb kättesaadavaks.

Lõplik kinnitamine ja avaldamine on alati eraldi tegevused. Kinnitamine ei avalda tulemusi automaatselt.

Lõplik kinnitamine blokeeritakse, kui leidub:

- tundmatu ID;
- alla kahe liikmega võistkond;
- M/N eraldi arvestusega ala segasooline võistkond;
- osaleja soo muutmisest tekkinud lahendamata registreeringu kategooriaviga;
- sisestamata tulemus või puuduolev nõutud tulemuse komponent ilma DSQ/DNS olekuta;
- puuduv nõutud stardi- või lõpuaeg;
- muu arvestamist takistav viga.

Eri kõrgkoolide liikmetega võistkond ja sama osaleja mitu registreeringut samal alal annavad kollase hoiatuse, kuid ei blokeeri kinnitamist. M/N eraldi arvestusega ala segasooline võistkond on blokeeriv viga.

Lõplike tulemuste taasavamisel:

- muutub ala olek „Lõplikud tulemused“ tagasi olekuks „Esialgsed tulemused“;
- tulemused võetakse automaatselt avalikust maha;
- sisestaja või administraator saab tulemusi muuta;
- PDF-i allalaadimise ja printimise võimalus kaob, kuni tulemused uuesti kinnitatakse;
- parandatud tulemused tuleb uuesti eraldi avaldada.

### 17.4. Tulemus- ja aktiivsusarvestuse avaldamine

- Tulemusarvestusel ja aktiivsusarvestusel on kummalgi eraldi nupp „Avalda tulemused“.
- Koondarvestused ei muutu automaatselt avalikuks.
- Mõlemal koondvaatel on nupp „Võta avalikust maha“.
- Avalik koondvaade kasutab ainult avaldatud spordialasid.
- Juba avaldatud koondvaade uueneb automaatselt, kui selle aluseks olev avaldatud spordiala muutub, avaldatakse või võetakse avalikust maha.
- Kui vähemalt üks arvesse minev ala on esialgne, kuvatakse koondvaade märkega „Esialgsed tulemused“.
- Koondvaade saab märke „Lõplikud tulemused“ pärast ürituse lõpetamist.

### 17.5. Ürituse lõpetamine

- Administraatoril on nupp „Lõpeta üritus“.
- Toiming kontrollib, et kõik spordialad oleksid lõplikud.
- Ürituse lõpetamine lukustab ürituse tervikuna.
- Pärast lõpetamist saab kõik spordialade tulemused ja koondtabelid alla laadida ühe PDF-paketina.
- Ürituse saab uuesti avada ainult administraator.

## 18. Kinnitatud kasutajaliidese põhimõtted

- Sisestus on vasakul, tulemuste visuaalne eelvaade paremal.
- Tulemuste eelvaade uueneb reaalajas.
- Kõik parandatavad sisestusprobleemid on nähtavad vastava rea juures.
- Punast kasutatakse vigade ja oluliste hoiatuste jaoks.
- Nimi, sugu ja kõrgkool tulevad alati kesksest osalejate nimekirjast.
- Tulemuste tabelite päised on „ID“ ja „Nimi“, mitte „Isiku ID“ ega „Isiku nimi“.
- Mitteasjakohaseid veerge ei kuvata.
- Punktita või mitteosaletud lahter jääb tühjaks, mitte nulliks.
- Administraatori, sisestaja ja kõrgkooli esindaja vaated optimeeritakse esimeses versioonis eelkõige arvutile.
- Kõrgkooli esindaja vaatele ei tehta esimeses versioonis eraldi telefonioptimeerimist.
- Vaataja avalik tulemusteleht optimeeritakse nii arvutile kui ka telefonile.

### 18.1. Avalik mobiilivaade

Avalik tulemuste vaade on mobiilisõbralik ja ei nõua vaatajalt sisselogimist.
Avaliku vaate kavandatud koormustase on vähemalt 1000 samaaegset vaatajat. Töövaadetes toetatakse Chrome'i ja Edge'i kahte viimast põhiversiooni ning avalikus mobiilivaates lisaks Safarit ja Chrome'i.

Avalehel kuvatakse:

- ürituse nimi, kuupäev ja toimumiskoht;
- kohe nähtav isiklik otsing;
- kõik eelloodud spordialad kompaktses nimekirjas;
- iga spordiala avaldamise olek.

Avalikus vaates on kolm põhiosa:

- „Spordialad“;
- „Tulemusarvestus“;
- „Aktiivsus“.

Tulemus- ja aktiivsusarvestuse koondtabelid on mobiilis kompaktsed ning kõrgkooli nime järgi otsitavad. Aktiivsusvaates saab lisaks otsida osaleja ID või nime järgi.

Spordiala avalikud olekud on:

- „Esialgsed tulemused“ – ala on avatav ning tulemused võivad veel muutuda;
- „Lõplikud tulemused“ – ala on avatav ning tulemused on kinnitatud;
- „Tulemusi pole“ – ala on nähtav, kuid mitte avatav; nupp ja link on keelatud olekus.

Spordialad kuvatakse vaikimisi loomise järjekorras. Igal alal on eraldi püsiv järjekorranumber. Administraator saab järjekorda muuta lihtsate „üles“ ja „alla“ nuppudega. Ala kustutamine ja uuesti loomine ei sunni seda nimekirja lõppu jääma, sest administraator saab selle soovitud kohale liigutada.

Avaliku spordiala tulemused kuvatakse mobiilis kompaktsete kahe-realiste tulemus­ridadena, mitte suurte kaartidena. Ühele tavapärasele mobiiliekraanile peab mahtuma ligikaudu 8–10 osalejat. Reas jäävad loetavaks vähemalt:

- koht;
- nimi;
- ID ja sugu;
- kõrgkool;
- tulemus;
- tulemusarvestuse punkt, kui see konkreetne rida tõi kõrgkoolile punkte.

Pooleliolevad tulemused, DSQ ja DNS kuvatakse eraldi kompaktsetes jaotistes vastavalt kokkulepitud järjestusele.

### 18.2. Isiklik otsing avalikus vaates

Avalehe otsingu pealkiri on „Leia enda tulemused“. Otsida saab osaleja ID või nime järgi.

Otsingureeglid:

- otsing hõlmab kõiki avaldatud spordialasid;
- täpset ID-vastet eelistatakse;
- nimevasteid hakatakse näitama pärast vähemalt kahe tähe sisestamist;
- vasteid näidatakse juba kirjutamise ajal;
- sama nimega inimesed eristatakse ID ja kõrgkooli abil;
- tulemused, mida pole avaldatud, otsingutulemustes ei kuvata;
- osaleja vaates kuvatakse kõik tema avaldatud spordialad koos koha, tulemuse ja avaldamise olekuga;
- iga leitud spordiala tulemus on otse avatav.

Ka konkreetse spordiala tulemuste lehel on otsinguväli „Otsi ID või nime“. Vaste valimisel kerib vaade vastava osalejani ja tõstab tema rea visuaalselt esile. Mitme vaste korral saab liikuda eelmise ja järgmise vaste vahel.

### 18.3. Avalik aadress ja QR-kood

- Igal üritusel on automaatselt loodav avalik veebiaadress.
- Administraator saab aadressi lõpuosa muuta.
- Süsteem loob avaliku aadressi põhjal QR-koodi.
- QR-koodi saab alla laadida PNG- või PDF-failina ning ürituse toimumiskohas välja printida.

### 18.4. Auditilogi

Auditilogisse salvestatakse vähemalt:

- spordiala loomine ja kustutamine;
- põhiseadete määramine;
- Exceli import;
- tulemuse lisamine, muutmine ja kustutamine;
- DSQ/DNS muutmine;
- osaleja kesksete andmete muutmine ja kustutamine;
- avaldamine ja avalikust mahavõtmine;
- lõplik kinnitamine ja taasavamine;
- luku sundvabastamine;
- kasutajakonto ja rolli muutmine;
- esindajakonto loomine, muutmine ja keelamine;
- ürituse registreerimise pealüliti avamine ja sulgemine;
- ala registreerimise avamine ja ajutine peatamine;
- registreerimislimiidi loomine ja muutmine;
- registreeringu loomine, muutmine ja kustutamine;
- võistkonna nime ning koosseisu muutmine;
- algusaja ja sellest tuleneva tähtaja muutmine;
- tulemusega registreeringu muutmine või kustutamine.

Iga kirje sisaldab kasutajat, aega, tegevust ning võimaluse korral vana ja uut väärtust. Auditilogi näeb ainult administraator.

## 19. Kõrgkooli esindaja ja eelregistreerimine

### 19.1. Eesmärk ja nähtavus

Pärast osalejate faili ja spordialade loomist saavad kõrgkoolide esindajad registreerida oma kõrgkooli võistkondi ning individuaalosalejaid administraatori lubatud aladele. Registreeringud ei ole avalikus vaates nähtavad. Neid näevad vastava kõrgkooli esindajad, administraator ja sisestaja.

Registreering muutub avalikkusele nähtavaks alles avaldatud tulemuse osana. Registreeringute Exceli importi ega esindajapoolset Exceli/PDF-i eksporti esimeses versioonis ei ole.

### 19.2. Avamine, peatamine ja tähtaeg

Esindaja saab registreeringuid lisada või muuta ainult siis, kui korraga on täidetud kõik tingimused:

1. ürituse registreerimise pealüliti on avatud;
2. spordialal on valik „Ava esindajale registreerimiseks“ sisse lülitatud;
3. administraator ei ole ala registreerimist ajutiselt peatanud;
4. registreerimistähtaeg ei ole möödunud;
5. ala ei ole teise kasutaja muutmislukus.

Registreerimistähtaeg on alati 15 minutit enne ala algusaega. Viimase 30 minuti jooksul kuvatakse kollane loendur. Tähtaja saabumisel muutub esindaja vaade automaatselt ainult loetavaks ja poolik salvestamata muudatus ei rakendu.

Pealüliti või alapõhise registreerimise sulgemine ei kustuta olemasolevaid registreeringuid. Pealüliti uuesti avamisel saab esindaja jätkata, kui alapõhine tähtaeg pole möödunud. Administraator ja sisestaja saavad registreeringuid hallata ka pärast tähtaega ning suletud pealüliti korral.

Algusaja muutmisel arvutab süsteem tähtaja automaatselt ümber. Kui muudatus avaks juba suletud registreerimise uuesti, peab administraator või sisestaja seda enne salvestamist kinnitama.

### 19.3. Registreerimislimiidid

Administraator määrab menüüs „Registreerimislimiidid“ igale kõrgkoolile ja avatud spordialale maksimaalse registreeringute arvu.

- Limiite sisestatakse ühe spordiala kaupa ja iga kõrgkooli jaoks eraldi.
- Vaates kuvatakse ainult esindajatele avatud alad.
- Tühi väärtus tähendab 0.
- Võistkonnaalal tähendab limiit võistkondade arvu.
- Individuaalalal tähendab limiit osalejate arvu.
- Segaarvestusega alal on üks ühine limiit.
- M/N eraldi arvestusega alal on meeste ja naiste limiit eraldi.
- Limiidimuudatus rakendub kohe.

Kui limiit vähendatakse alla olemasoleva registreeringute arvu, ei kustutata midagi automaatselt. Täitumus kuvatakse punasena, näiteks `3/2`, ja esindaja ei saa uusi registreeringuid lisada. Administraator või sisestaja otsustab, milline registreering eemaldada.

Administraator ja sisestaja võivad limiiti ületada ainult teadliku kinnitusega. Ületus kuvatakse punasena, kuid see ei blokeeri tulemuste sisestamist ega lõplikku kinnitamist. Esindaja limiiti ületada ei saa. Kustutatud registreering vabastab limiidikoha kohe.

### 19.4. Esindaja avaleht

Esindaja avalehel kuvatakse iga talle avatud ala kohta:

- spordiala nimi;
- alguskuupäev ja -kellaaeg;
- registreerimistähtaeg ja vajaduse korral järelejäänud aeg;
- registreerimise olek;
- registreeritud arv, limiit ja vabade kohtade arv;
- kollaste hoiatuste arv;
- nupp „Vaata ja muuda“ või suletud olekus „Vaata“.

Segaarvestuse näide on `Võrkpall 5/6`. M/N eraldi arvestuse näide on `Mehed 2/3 · Naised 3/3`.

Olekud on vähemalt „Registreerimine pole veel avatud“, „Registreerimine avatud“, „Registreerimine peatatud“, „Registreerimine suletud“, „Tähtaeg möödunud“ ja „Limiit täis“.

### 19.5. Võistkonna registreerimine

Esindaja valib spordiala, sisestab võistkonna nime ning lisab liikmed nime või ID järgi.

- Otsinguvastus kuvatakse kujul `Mari Maasik, 1042, Tartu Ülikool`.
- Nimi, ID, sugu ja tegelik kõrgkool tulevad osalejate põhinimekirjast ning neid ei saa registreerimisvaates muuta.
- Võistkonnas peab olema vähemalt 2 liiget ja liikmete arv ei tohi ületada ala maksimumi.
- Sama võistkonna juba lisatud inimest ei pakuta uuesti.
- Võistkonna nimi peab olema sama spordiala piires unikaalne, suur- ja väiketähti eirates.
- Teise kõrgkooli liige on lubatud kollase hoiatusega.
- Sama inimese teine registreering samal alal on lubatud kollase hoiatusega.
- Võistkonna sooline kategooria tuletatakse liikmete soo põhjal ja seda ei saa käsitsi valida.
- M/N eraldi arvestusega alal on segasooline võistkond blokeeritud kõigile rollidele.

Võistkonna registreering ja tulemuspunktid kuuluvad esindatavale kõrgkoolile. Iga liikme aktiivsuskord kuulub osalejate failis olevale tegelikule kõrgkoolile.

### 19.6. Individuaalosaleja registreerimine

- Esindaja otsib osalejat nime või ID järgi.
- Nimeotsingus kuvatakse nimi, ID ja kõrgkool.
- Esindaja saab individuaalalale lisada ainult oma kõrgkooli osaleja.
- Teise kõrgkooli individuaalosaleja lisamine blokeeritakse.
- Segaarvestuses kasutatakse ühist limiiti.
- M/N eraldi arvestuses kasutatakse osaleja soo järgi automaatselt meeste või naiste limiiti.
- Individuaalregistreeringul ei ole võistkonna nime ega liikmete arvu välja.
- Sama osaleja korduv registreering samal alal on lubatud kollase hoiatusega, kuid aktiivsusse läheb ainult üks osalemiskord.

### 19.7. Salvestamine ja tulemused

- Registreering salvestatakse eraldi ja ilmub kohe tulemuste sisestamise vaatesse olekuga „Tulemus puudub“.
- Eraldi lõplikku registreeringute kinnitamise sammu ei ole.
- Nupp „Salvesta ja sule“ salvestab muudatused ja vabastab ala luku.
- Tulemusega registreeringut ei saa kõrgkooli esindaja muuta ega kustutada.
- Tulemusega registreeringut saavad muuta ja kustutada administraator ning sisestaja.
- Tulemusega registreeringu kustutamisel küsitakse kinnitust, eemaldatakse ka tulemus ning tulemus- ja aktiivsusarvestus arvutatakse uuesti.

### 19.8. Vigade ja hoiatuste tähendus

Salvestamist blokeerivad vähemalt:

- tundmatu või puuduv ID;
- individuaalalal teise kõrgkooli osaleja;
- võistkonnas alla 2 või üle maksimumi liikme;
- M/N eraldi alal segasooline võistkond;
- sama ala piires juba kasutusel olev võistkonna nimi;
- esindaja täis limiit või möödunud tähtaeg;
- suletud pealüliti või peatatud ala;
- teise kasutaja lukk;
- esindaja katse muuta tulemusega registreeringut;
- soo muutmisest tekkinud lahendamata kategooriaviga lõplike tulemuste kinnitamisel.

Kollase mitteblokeeriva hoiatuse annavad vähemalt:

- võistkonnas teise kõrgkooli liige;
- inimene on samal spordialal juba teises kirjes;
- administraator või sisestaja ületab limiiti;
- limiit on vähendatud alla olemasolevate registreeringute arvu.

### 19.9. Alusandmete muutmine

Osaleja nime või ID muutus kandub automaatselt registreeringutesse ja tulemustesse. Segaarvestuses ei tekita soo muutmine kategooriaviga. M/N eraldi arvestuses kontrollitakse registreering ja limiit pärast soo muutmist uuesti. Lahendamata sooveaga ala lõplikke tulemusi kinnitada ei saa.

Osaleja kustutamisel näidatakse seotud registreeringute ja tulemuste arv. Kinnitamise järel eemaldatakse need, vabastatakse limiidikohad ning mõjutatud arvestused arvutatakse uuesti.

## 20. Eelregistreerimise teoreetilised vastuvõtutestid

1. Pealüliti suletud, ala lubatud ja tähtaeg tulevikus → esindaja näeb ala lugemisrežiimis, kuid lisada ei saa.
2. Pealüliti avatud, ala lubatud ja tähtaeg tulevikus → esindaja saab registreerida.
3. Ala registreerimine peatatud → ainult see ala muutub esindajale loetavaks.
4. Tähtaeg saabub avatud vormi ajal → salvestamata muudatus ei rakendu.
5. Algusaeg liigub hilisemaks → uus tähtaeg arvutatakse ja uuesti avamine vajab kinnitust.
6. Esindaja avab teise kõrgkooli registreeringu → juurdepääs keelatakse.
7. Esindaja proovib pärast tähtaega muuta → tegevus keelatakse.
8. Sisestaja lisab pärast tähtaega → registreering luuakse ja tulemusrida tekib.
9. Sisestaja proovib limiiti muuta → tegevus keelatakse.
10. Administraator vabastab luku → kuvatakse hoiatus ja toiming logitakse.
11. Tühi limiit → esindaja ei saa registreerida.
12. Limiit 3 ja registreeritud 2 → järgmine registreering on lubatud ning täitumus muutub 3/3.
13. Limiit 3 ja registreeritud 3 → esindaja uus registreering blokeeritakse.
14. Limiit tõstetakse 3-lt 4-le → esindaja saab kohe ühe registreeringu lisada.
15. Limiit vähendatakse 3-lt 2-le → kuvatakse 3/2 ning uusi registreeringuid lisada ei saa.
16. Sisestaja ületab limiiti → küsitakse kinnitus ja nõustumisel kuvatakse ületus punasena.
17. Võistkonnas on 1 liige → salvestamine blokeeritakse.
18. Liikmeid on üle maksimumi → salvestamine blokeeritakse.
19. M/N eraldi alal muutub koosseis segasooliseks → salvestamine blokeeritakse kõigil rollidel.
20. Segaarvestusega alal on segasooline koosseis → salvestamine lubatakse.
21. Võistkonnas on teise kooli liige → kuvatakse kollane hoiatus, kuid salvestamine õnnestub.
22. Sama võistkonnanimi erinevas tõstus → salvestamine blokeeritakse.
23. Esindaja lisab oma kooli individuaalosaleja → registreering õnnestub.
24. Esindaja lisab teise kooli individuaalosaleja → salvestamine blokeeritakse.
25. Sama inimene on samal alal kahes kirjes → registreerimine lubatakse kollase hoiatusega.
26. Duplikaat osaleb kahes kirjes → aktiivsusse läheb üks osalemiskord.
27. Registreering salvestatakse → tulemuste vaates tekib kohe „Tulemus puudub“ rida.
28. Esindaja proovib tulemusega registreeringut muuta → tegevus blokeeritakse.
29. Administraator kustutab tulemusega registreeringu → kinnitamise järel eemaldatakse registreering ja tulemus ning arvestused uuendatakse.
30. Administraator muudab osaleja ID-d → uus ID kajastub registreeringus ja tulemuses.
31. Soo muutmine tekitab M/N eraldi alal segakoosseisu → registreering märgitakse veaga ja lõplik kinnitamine blokeeritakse.
32. Teise kooli liige saab võistkonnaga koha → tulemuspunkt läheb esindatavale koolile, aktiivsuskord tegelikule koolile.
33. Üks kasutaja muudab võrkpalli → teine kasutaja ei saa võrkpalli muutmiseks avada.
34. Üks kasutaja muudab võrkpalli → teine kasutaja saab samal ajal muuta korvpalli.
35. Kasutaja vajutab „Salvesta ja sule“ → lukk vabaneb kohe.
36. Kasutaja ühendus katkeb → lukk vabaneb ligikaudu kahe minuti jooksul.

## 21. Praegu lahtised küsimused

Kõik seni eraldi lahtiste küsimustena loetletud funktsionaalsed otsused on lahendatud. Uute nõuete kirjeldamisel lisatakse siia ainult uued otsustamist vajavad küsimused.

## 22. Märkus näidispiltide kohta

Vestluses loodud mock-up-pildid kinnitasid peamised vaated ja töövood. Pildiloome käigus tekkinud juhuslikud arvulised või tekstilised moonutused ei ole nõuded. Käesolev kirjalik dokument on arvutusreeglite ja väljade osas ülimuslik.

Viimati kinnitatud suuremate koondvaadete mock-up'id:

- [Tulemusarvestus: 20 kõrgkooli ja 50 arvestuskategooriat](paremusarvestus-20-kooli-50-kategooriat-mockup-v2.png)
- [Individuaalne aktiivsusarvestus: kuni 2000 osalejat ja 50 arvestuskategooriat](aktiivsusarvestus-individuaalne-mockup.png)

Kõrgkooli esindaja ja eelregistreerimise kinnitatud mock-up'id:

- [Kõrgkooli esindaja avaleht](korgkooli-esindaja-avaleht-mockup.png)
- [Administraatori registreerimislimiitide vaade](registreerimislimiidid-admin-mockup.png)
- [Võistkonna registreerimine](korgkooli-esindaja-voistkonna-registreerimine-mockup.png)
- [Individuaalosalejate registreerimine](korgkooli-esindaja-individuaalosalejate-registreerimine-mockup.png)
- [Suletud registreerimine ja blokeeriv viga](registreerimine-suletud-ja-blokeeriv-viga-mockup.png)

## 23. Tööde nimekiri

### Tulemuste sisestamise ajafiltrite täpsustamine – teostatud

- Parandada filtrinuppude kuva nii, et lisaks kirjete arvule oleks alati näha filtri nimetus.
- Muuta ajapõhised filtrid üksteist välistavaks:
  - „Sisestamata“ – stardi- ega lõpuaega ei ole;
  - „Stardiaeg puudu“ – lõpuaeg on olemas, kuid stardiaeg puudub;
  - „Lõpuaeg puudu“ – stardiaeg on olemas, kuid lõpuaeg puudub;
  - „Valmis“ – mõlemad nõutud ajad on olemas.
- Eemaldada eraldi filter „Mõlemad ajad puudu“, sest see dubleerib filtrit „Sisestamata“.
- Muudatus on rakenduses teostatud.

## 24. Autasustamine

- Administraatori ja sisestaja menüüs on eraldi moodul „Autasustamine“.
- Vaates kuvatakse kõik spordialad seadistatud järjekorras.
- Kui ala tulemusi ei ole avaldatud, kuvatakse ala pealkiri ja „Tulemus puudub“.
- Avaldatud ala juures kuvatakse märge „Esialgsed tulemused“ või „Lõplikud tulemused“ ning esikolmik.
- Meeste ja naiste eraldi arvestusega alal kuvatakse mõlemad arvestused eraldi; segaarvestusega alal kuvatakse üks esikolmik.
- Võistkonna puhul kuvatakse kõik liikmed eraldi ridadel koos ID, nime, soo ja kõrgkooliga.
- Jagatud koha puhul kuvatakse kõik tulemused, mille jagatud kohavahemik algab 1.–3. kohal. Seega kuvatakse ka kõik 3.–4. koha jagajad.
- Kõige aktiivsemad mehed ja naised kuvatakse eraldi esikolmikutena pärast aktiivsusarvestuse avaldamist.
- Aktiivsusarvestuse jagatud kolmanda koha puhul kuvatakse kõik koha jagajad.
- Ülaosas kuvatakse avaldatud spordialade arv kõigist spordialadest.
- Vaadet saab filtreerida spordiala ja arvestuskategooria järgi.
- Autasustamise koondit saab eksportida PDF-i ja Excelisse.
- Funktsiooni „Auhind üle antud“ ei ole.

## 25. Tööde nimekiri

### Autasustamise avaldamisaja kuvamine ja järjestamine – teostatud

- Lisada autasustamise vaates iga avaldatud spordiala juurde tekst „Avaldatud –“ koos viimase avaldamise kuupäeva ja kellaajaga.
- Kui tulemused võetakse avalikust maha, neid muudetakse ja uuesti avaldatakse, peab kuvatav aeg muutuma viimase uuesti avaldamise hetkeks.
- Avaldamata spordiala juures kuvatakse „Avaldamata“ ilma avaldamisajata.
- Lisada järjestusvalik „Viimati muudetud“, mis järjestab spordialad viimase avaldamise aja järgi, kõige uuem esimesena.
- Vaikimisi säilib spordialade seadistatud järjekord.
- Muudatus on rakenduses teostatud.

### Võistkonna esikolmiku ühendatud lahtrid – teostatud

- Autasustamise veebivaates ühendada võistkonna koht vertikaalselt üle kõigi sama võistkonna liikmete ridade.
- Ühendatud kohalahter joondada vertikaalselt keskele, et oleks selge, et koht kuulub kogu võistkonnale.
- Kasutada veebivaates sama ühendamisloogikat ka võistkonna nime ja tulemuse lahtrites.
- PDF-is kasutada võimalusel sama visuaalset rühmitamist.
- Excelis mitte ühendada lahtreid: korrata kohta, võistkonna nime ja tulemust igal liikmereal, et säiliks filtreerimise ja sortimise võimalus.
- Muudatus on rakenduses teostatud.

## 26. Tööde nimekiri: Esindaja vaade ja väärtuslikem osaleja

2026-10-20 muudatus: allpool kirjeldatud administraatori ja sisestaja eraldi „Esindaja vaade“ moodul on eemaldatud. Esindaja enda sisselogitud vaade ja selle funktsioonid jäävad kehtima. Muudatus on kirjas `DECISIONS.md` failis.

### Administraatori ja sisestaja „Esindaja vaade“ – teostatud

- Lisada administraatori ja sisestaja menüüsse eraldi moodul „Esindaja vaade“.
- Vaade on ainult lugemiseks ning dubleerib kõrgkooli esindaja tegelikku töölauda ja tema sisestatud andmeid.
- Vaates ei saa administraator ega sisestaja registreeringuid ega väärtuslikema osaleja valikut muuta.
- Lisada kõrgkooli filter, mille kaudu saab vaadata iga kõrgkooli esindaja vaadet eraldi.
- Kuvada valitud kõrgkooli esindaja või esindajate nimed.
- Kuvada kõik esindajale registreerimiseks avatud spordialad ja nende limiitide täitumine, näiteks „Võrkpall 5/6“.
- M/N eraldi arvestusega alal kuvada meeste ja naiste limiidid eraldi.
- Kuvada sisestatud individuaalosalejad ning võistkonnad koos kõigi liikmete ID, nime, soo ja kõrgkooliga.
- Kuvada registreeringute hoiatused, sealhulgas teise kõrgkooli liige ja sama inimese korduv registreering.
- Esindaja senist registreerimise ja tulemuste sisestamise funktsionaalsust see vaade ei muuda.

### Väärtuslikema osaleja valimine – teostatud

- Lisada kõrgkooli esindaja vaatesse plokk „Väärtuslikema osaleja valimine“.
- Iga kõrgkool saab valida ühe väärtuslikema osaleja kogu ürituse kohta.
- Osaleja valitakse ID või nimeotsinguga samal põhimõttel nagu muudes osaleja valimise vaadetes.
- Valida saab ainult esindaja enda kõrgkooli osalejate nimekirjast.
- Valik kuulub kõrgkoolile, mitte esindaja kasutajakontole; mitu sama kooli esindajat näevad ja muudavad sama valikut.
- Esindaja saab valikut muuta kuni ürituse esmakordse lõpetamiseni.
- Ürituse esmakordsel lõpetamisel valik lukustub püsivalt.
- Lukustatud valikut ei saa muuta esindaja, sisestaja ega administraator.
- Valik jääb lukku ka siis, kui üritus hiljem tulemuste parandamiseks taasavatakse.
- Ürituse lõpetamisel kuvatakse hoiatus, kui mõni kõrgkool ei ole väärtuslikemat osalejat valinud, kuid see ei blokeeri lõpetamist.
- Sisemises „Esindaja vaates“ kuvatakse valimata koolile „Väärtuslikem osaleja valimata“.

### Avaldamine ja väljundid – teostatud

- Väärtuslikemaid osalejaid ei kuvata avalikult aktiivse ürituse ajal.
- Ürituse lõpetamisel avaldatakse valitud väärtuslikemad automaatselt; eraldi avaldamisnuppu ei lisata.
- Avalikus vaates kuvatakse ainult kõrgkoolid, kes on väärtuslikema osaleja valinud.
- Väärtuslikemad lisatakse Autasustamise vaatesse ning selle PDF- ja Exceli eksporti.
- Autasustamise vaates on väärtuslikemate plokk vaikimisi alati kõige lõpus.
- Ploki juures kuvatakse täituvus kujul „5/16 sisestatud“: lugeja on valiku teinud kõrgkoolide arv ja nimetaja osalejate alusnimekirjas esindatud erinevate kõrgkoolide arv.
- Täituvuse all kuvatakse „Puudu:“ ja tähestikulises järjekorras kõik alusnimekirjas esindatud kõrgkoolid, kes ei ole väärtuslikemat osalejat valinud; täieliku täituvuse korral kuvatakse „Puudu: ei ole“.
- Muudatused on rakenduses teostatud.

## 27. Tööde nimekiri: kõrgkooli osalejate eksport ja Majutus

### Kõrgkooli osalejate Exceli eksport – teostatud

- Lisada kõrgkooli esindaja vaatesse nupp „Ekspordi osalejad Excelisse“.
- Eksport sisaldab kõiki esindajale määratud kõrgkooli osalejaid ürituse osalejate alusnimekirjast, sõltumata sellest, kas nad on mõnele alale registreeritud.
- Esindaja saab eksportida ainult enda kõrgkooli osalejaid ega saa valida või eksportida teise kõrgkooli andmeid.
- Administraatori „Esindaja vaates“ saab valida kõrgkooli ning eksportida selle kõrgkooli kõik osalejad.
- Excel sisaldab vähemalt osaleja ID-d, nime, sugu, kõrgkooli ja lisakommentaari.
- Eksport ei muuda osalejate ega registreeringute andmeid.

### Majutus – teostatud

- Lisada ürituse menüüsse uus osa „Majutus“ menüü lõpuossa; administraatori vaates paikneb see eelviimasena enne „Auditilogi“.
- „Majutus“ on nähtav administraatorile, sisestajale ja kõrgkooli esindajale.
- Esialgu kuvatakse Majutuse lehel ainult teade „Loomisel“ ning majutuse sisestamise funktsionaalsust ei lisata.
- Tulevikus hakkavad kõrgkooli esindajad selles moodulis sisestama oma kõrgkooli majutujaid.
- Muudatused on rakenduses teostatud.
