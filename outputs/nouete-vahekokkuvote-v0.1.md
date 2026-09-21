# Spordiarvestuse tarkvara nõuete vahekokkuvõte v0.1

Kuupäev: 20.09.2026  
Staatus: tööversioon, kinnitatud senise vestluse põhjal

## 1. Eesmärk

Tarkvara koondab spordivõistluste tulemused ühte kesksesse süsteemi. Algandmed võivad tulla paberilt, Excelist või käsitsi sisestamisest. Tarkvara peab:

- võimaldama osalejate ja tulemuste importi ning käsitsi sisestamist;
- arvutama individuaalsed ja võistkondlikud paremusjärjestused;
- arvutama kõrgkoolide paremus- ja aktiivsusarvestuse;
- näitama sisestamise ajal reaalajas esialgseid tulemusi;
- võimaldama tulemuste avaldamist vaatajatele;
- eksportima tulemusi Excelisse ja PDF-i ning võimaldama lõplike tulemuste printimist.

## 2. Üritus ja eelseadistus

Üritus on süsteemi põhiüksus. Eraldi „võistluse“ vahetaset ei ole. Hierarhia on:

```text
Üritus
├── Osalejad
├── Spordialad
│   └── Tulemused
├── Paremusarvestus
└── Aktiivsusarvestus
```

Ürituse üldandmed on vähemalt:

- nimi;
- logo;
- kuupäev või kuupäevavahemik;
- toimumiskoht;
- valikuline kirjeldus.

Administraator loob esmalt ürituse ja sisestab selle nime, logo ning muud üldandmed. Alles seejärel saab ürituse alla luua spordialasid.

Enne ürituse algust saab:

- importida osalejate nimekirja;
- luua kõik spordialad ja nende seadistused;
- laadida iga spordiala jaoks alla süsteemi loodud Exceli näidisfaili;
- laadida kõigi alade näidisfailid korraga alla ühe ZIP-failina.

Ürituse kopeerimise funktsiooni ei ole vaja.

Spordialade nimekirjas kuvatakse ala olek, näiteks „Tulemusi pole“, „Sisestamisel“, „Avaldatud“ või „Lõplik“.

Kui spordialale on tulemusi juba sisestatud, ei saa selle põhiseadistusi muuta. Muutmiseks tuleb vana spordiala põhi kustutada ja uus luua.

Ürituse või spordiala kustutamine on administraatori õigus ja pärast kinnitamist lõplik. Enne kustutamist:

- kuvatakse kustutatava objekti nimi ning seotud andmete arv, näiteks osalejate, tulemuste ja spordialade hulk;
- hoiatatakse selgelt, millised seotud andmed koos sellega kustuvad;
- peab administraator toimingu kinnitamiseks sisestama täpselt kustutatava ürituse või spordiala nime.

## 3. Kasutajad, samaaegne töö ja lukustamine

- Tarkvara kasutab korraga mitu kasutajat.
- Ühte spordiala saab samal ajal muuta ainult üks kasutaja.
- Teised kasutajad saavad samal ajal tulemusi vaadata.
- Vaates kuvatakse, kes ala parajasti sisestab.
- Nupp „Lõpeta sisestamine“ salvestab muudatused, vabastab muutmisluku ja viib kasutaja spordialade nimekirja.
- Pärast luku vabastamist saab sama või teine kasutaja jätkata teises arvutis samast kohast.
- Kui brauser või arvuti ootamatult sulgub, vabastatakse lukk automaatselt ligikaudu kahe minuti jooksul pärast ühenduse kadumist.
- Ainult administraator saab teise kasutaja aktiivse sisestamisluku sunniviisiliselt vabastada.
- Administraator ja sisestaja saavad lõplikult kinnitatud ala uuesti muutmiseks avada.

### 3.1. Kasutajarollid ja õigused

Süsteemis on kolm rolli:

- administraator;
- sisestaja;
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
- vabastada teise kasutaja sisestamislukk sunniviisiliselt;
- vaadata auditilogi;
- eksportida Excelit ning lõplikke PDF-e.

Sisestaja õigused:

- näha kõiki ürituse spordialasid ilma eraldi aladele määramiseta;
- luua uusi spordialasid ja määrata nende põhiseadistused;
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
- vabastada teise kasutaja lukku sunniviisiliselt;
- vaadata auditilogi.

Kui sisestaja proovib osaleja keskseid andmeid muuta, kuvatakse teade „Osaleja andmeid saab muuta ainult administraator“.

Kriitilised tegevused salvestatakse auditilogisse vähemalt kasutaja, aja ja tegevusega. Lõplike tulemuste taasavamise põhjuse sisestamine ei ole kohustuslik.

### 3.2. Kontod ja sisselogimine

- Administraator loob administraatori ja sisestaja kontod.
- Sisselogimine toimub kasutajanime ja parooliga.
- Uus kasutaja saab ajutise parooli ning peab selle esimesel sisselogimisel muutma.
- Administraator saab parooli lähtestada ja konto blokeerida.
- Vaataja ei vaja kontot ega sisselogimist.

## 4. Osalejad

### 4.1. Exceli import

Osalejate Exceli failis on veerud selles järjekorras:

1. ID – ühe ürituse piires unikaalne osaleja ID ja tulemuste sidumise alus;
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

Enne kustutamist kuvatakse kõik mõjutatud spordialad ja küsitakse selge kinnitusega, kas administraator soovib osaleja ning kõik tema tulemused kustutada.

Kustutamisel:

- eemaldatakse kõik osaleja individuaalsed tulemused;
- eemaldatakse osaleja kõigist võistkondadest;
- vähemalt kahe liikmega võistkond jääb alles;
- ühe liikmeni vähenenud võistkond muutub pooleliolevaks ja eemaldatakse arvestustest;
- esimese liikme kustutamisel saab järgmisest liikmest esimene ning vajaduse korral muutub paremuspunktide kõrgkool;
- mõjutatud lõplikud alad muutuvad automaatselt esialgseks ja võetakse avalikust maha;
- mõjutatud PDF-id muutuvad kehtetuks;
- tulemused, paremusarvestus ja aktiivsusarvestus arvutatakse uuesti.

Soo või kõrgkooli muutmisel rakendatakse sama lõplike alade taasavamise, avalikust mahavõtmise ja ümberarvutamise loogikat. Nime, ID või kommentaari parandamine ei muuda järjestust ega ava lõplikku ala; avalikud vaated uuenevad ja PDF genereeritakse uuesti.

## 5. Spordiala seadistamine

Spordiala loomisel määratakse:

- spordiala nimi;
- sooline arvestus: „Ühisarvestus – M ja N koos“ või „Mehed ja naised eraldi“;
- kas tegemist on individuaal- või võistkonnaalaga;
- võistkonnaala puhul maksimaalne liikmete arv vahemikus 2–10;
- tulemuse ja paremusjärjestuse määramise viis.
- kas ala arvestatakse kõrgkoolide paremusarvestuses: „Jah“ või „Ei“.

Võistkonna minimaalne suurus on alati 2. Seadistuses valitud liikmete arv on maksimum, mitte kohustuslik täpne suurus.

Individuaalala valimisel ei kuvata välja „Võistkonna liikmete maksimum“. Süsteem kasutab individuaalala puhul sisemiselt alati osalejate arvu 1 ning kasutaja ei saa seda väärtust muuta. Väli ilmub alles siis, kui võistlusvormiks valitakse „Võistkond“.

Valikuid „Ainult mehed“ ja „Ainult naised“ ei ole. Kui valitud on „Mehed ja naised eraldi“, moodustab süsteem kategooriad automaatselt tegelikult sisestatud osalejate põhjal:

- kui tulemusi on ainult meestel, kuvatakse ainult meeste arvestus;
- kui tulemusi on ainult naistel, kuvatakse ainult naiste arvestus;
- kui tulemusi on mõlemal, kuvatakse meeste ja naiste arvestus eraldi;
- tühja kategooriat ei kuvata sisestuse eelvaates, avalikus vaates, Excelis ega PDF-is;
- kui hiljem lisatakse teisest soost osaleja, ilmub vastav kategooria automaatselt.

Süsteem ei kasuta soolise arvestuse seadistust osalemisõiguse kontrollimiseks. Osaleja sugu määrab automaatselt selle, millisesse olemasolevasse kategooriasse tulemus paigutatakse.

Paremusjärjestuse määramise viisid:

1. punktiarvestus;
2. kohtade käsitsi määramine;
3. ajaline arvestus;
4. tulemus + aeg.

Kui „Kas arvestada paremusarvestuses?“ väärtus on „Ei“:

- ala tulemused ja kohad arvutatakse tavaliselt;
- kõrgkoolide paremuspunktide veergu ei kuvata;
- ala ei lisata paremusarvestuse koondtabelisse;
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

Tulemusetüüp „Tulemus + aeg“ kasutab paremusjärjestuse määramisel kahte parameetrit: numbrilisi punkte ja aega. Seda saab kasutada nii individuaal- kui võistkonnaalal.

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

Osaleja või võistkond peab paremusjärjestusse pääsemiseks omama mõlemat nõutud näitajat. Kui punktid või aeg puudub, märgitakse tulemus pooleliolevaks ja paigutatakse järjestatud tulemuste järele puuduvate tulemuste rühma.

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

Parempoolne järjestus uueneb iga muudatuse järel automaatselt. Kui arvestus on sooliselt eraldi, kuvatakse meeste ja naiste tulemused eraldi jaotistes ning tühje jaotisi ei näidata. Ühisarvestuses kuvatakse kõik ühes tabelis ning lisatakse veerg „Sugu“.

## 10. Võistkonnad

- Võistkonnal on sama spordiala piires unikaalne nimi.
- Võistkonnal eraldi ID-d ei ole.
- Liikmed seotakse nende unikaalsete osaleja ID-dega.
- Võistkonnas võib olla 2 kuni seadistatud maksimumarv liikmeid.
- Ühe liikmega võistkonda võib ajutiselt poolelioleva reana hoida, kuid see märgitakse punaselt ja jäetakse tulemustest, paremus- ning aktiivsusarvestusest välja.
- Maksimaalset liikmete arvu ei saa ületada.
- Võistkonna esimene liige on esimesele liikmekohale sisestatud isik.
- Eraldi liikmete järjestamise funktsiooni ei ole vaja; järjekorda muudetakse liikme eemaldamise ja asendamisega.

### 10.1. Eri kõrgkoolide liikmed

- Ühes võistkonnas tohivad tavaliselt olla ühe kõrgkooli tudengid.
- Eri kõrgkoolide liikmetega võistkond lubatakse, kuid märgitakse sisestusvaates punaseks.
- Paremuspunktid lähevad esimese liikme kõrgkoolile.
- Aktiivsus läheb iga liikme tegelikule kõrgkoolile.
- Punast hoiatust ei kuvata ametlikus Excelis ega PDF-is.

### 10.2. Sooline koosseis

Ühisarvestusega alal lähevad kõik individuaalosalejad ja võistkonnad ühte paremusjärjestusse. Võistkonnas võivad olla ainult mehed, ainult naised või mõlema soo esindajad ning soo tõttu hoiatust ei kuvata.

Eraldi meeste ja naiste arvestusega individuaalalal:

- M-sooga osaleja läheb automaatselt meeste arvestusse;
- N-sooga osaleja läheb automaatselt naiste arvestusse;
- kuvatakse ainult need arvestused, milles on vähemalt üks sisestatud tulemus.

Eraldi meeste ja naiste arvestusega võistkonnaalal:

- ainult meestest võistkond läheb meeste arvestusse;
- ainult naistest võistkond läheb naiste arvestusse;
- nii meestest kui naistest koosnev võistkond läheb kolmandasse „Segavõistkonnad“ arvestusse;
- segakoosseis märgitakse sisestusvaates punaselt, kuid seda ei jäeta arvestustest välja;
- segavõistkondade arvestus saab eraldi täieliku kõrgkoolide punktijaotuse.

Meeste, naiste ja segavõistkondade jaotistest kuvatakse ainult need, milles on vähemalt üks sisestatud tulemus. Kui vastava kategooria esimene tulemus lisatakse hiljem, ilmub kategooria automaatselt.

### 10.3. Sama osaleja mitmes võistkonnas

- Sama osaleja sattumine ühe spordiala mitmesse võistkonda ei ole soovitud, kuid süsteem ei eemalda tulemusi automaatselt.
- Kõik seotud võistkonnad märgitakse sisestusvaates punase hoiatusega.
- Hoiatus ei blokeeri avaldamist ega lõplikku kinnitamist.
- Avalikus vaates hoiatust ei kuvata ja mõlema võistkonna tulemus avaldatakse.
- Aktiivsusarvestuses saab osaleja selle ala eest ainult ühe osalemiskorra.
- Kõrgkool saab paremuspunktid endiselt ainult oma parima koha eest.

## 11. Kohtade jagamine

Võrdse tulemuse korral jagatakse kohad. Näiteks kahe parima viigi puhul kuvatakse mõlemale „1.–2.“ ning järgmine tulemus saab kolmanda koha.

Sama põhimõtet kasutatakse:

- individuaal- ja võistkondlikes tulemustes;
- kõrgkoolide paremusarvestuse kogusummas;
- kõrgkoolide aktiivsusarvestuse kogusummas.

## 12. Tulemuste tabel ja eksport

Tulemuste tabel on parempoolse eelvaate ning Exceli/PDF-i ekspordi alus.

Veerud on tingimuslikult:

1. Koht;
2. ID;
3. Nimi;
4. Sugu – ainult ühisarvestuses;
5. Kõrgkool;
6. Võistkonna nimi – ainult võistkonnaalal;
7. Tulemus – puudub käsitsi määratud kohtade puhul;
8. Punktid ja Aeg – tulemusetüübi „Tulemus + aeg“ puhul kuvatakse ühe tulemuseveeru asemel kaks eraldi veergu;
9. Paremusarvestus – kuvatakse ainult siis, kui ala seadistus „Kas arvestada paremusarvestuses?“ on „Jah“.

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
- DSQ ei saa kohta ega kõrgkoolide paremuspunkti.
- DSQ annab aktiivsuses ühe osalemiskorra.
- DNS ei saa kohta, paremuspunkti ega aktiivsuse osalemiskorda.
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

## 14. Kõrgkoolide paremusarvestus

Paremusarvestus toimub kõrgkoolide vahel. Iga ala ja arvestuskategooria eest saab kõrgkool punkte.

Arvestusse lähevad ainult spordialad, mille seadistus „Kas arvestada paremusarvestuses?“ on „Jah“.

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
- meeste, naiste ja segavõistkondade kategooriad annavad kõrgkoolipunkte eraldi.

Näide: kahe kõrgkooli jagatud 1.–2. koht annab mõlemale `(12 + 10) / 2 = 11` punkti.

### 14.1. Paremusarvestuse koondtabel

- Kõrgkoolid on ridadel.
- Spordialad ja arvestuskategooriad on veergudes.
- Iga lahter sisaldab vastava ala paremuspunkti.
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
- Aktiivsuse järgi osalejatele paremuskohti ei anta.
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

Paremus- ja aktiivsusarvestuse süsteemisiseses koguvaates võib olla ligikaudu 50 spordiala/arvestuskategooriat, aktiivsusarvestuses kuni 2000 osalejat ning kõrgkoolide tabelites ligikaudu 20 kõrgkooli.

- Tabelit saab kerida vertikaalselt ja horisontaalselt.
- Tabeli päis ning vasakpoolsed põhiandmete veerud jäävad kerimisel nähtavale.
- Paremusarvestuses on vasakul külmutatud veerud Koht, Kõrgkool ja Kokku.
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

- korduv või tundmatu ID;
- alla kahe liikmega võistkond;
- sisestamata tulemus või puuduolev nõutud tulemuse komponent ilma DSQ/DNS olekuta;
- puuduv nõutud stardi- või lõpuaeg;
- muu arvestamist takistav viga.

Eri kõrgkoolide või segasoolise koosseisuga võistkond annab hoiatuse, kuid ei blokeeri kinnitamist, sest nende arvestusreeglid on määratud.

Lõplike tulemuste taasavamisel:

- muutub ala olek „Lõplikud tulemused“ tagasi olekuks „Esialgsed tulemused“;
- tulemused võetakse automaatselt avalikust maha;
- sisestaja või administraator saab tulemusi muuta;
- PDF-i allalaadimise ja printimise võimalus kaob, kuni tulemused uuesti kinnitatakse;
- parandatud tulemused tuleb uuesti eraldi avaldada.

### 17.4. Paremus- ja aktiivsusarvestuse avaldamine

- Paremusarvestusel ja aktiivsusarvestusel on kummalgi eraldi nupp „Avalda tulemused“.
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

### 18.1. Avalik mobiilivaade

Avalik tulemuste vaade on mobiilisõbralik ja ei nõua vaatajalt sisselogimist.

Avalehel kuvatakse:

- ürituse nimi, kuupäev ja toimumiskoht;
- kohe nähtav isiklik otsing;
- kõik eelloodud spordialad kompaktses nimekirjas;
- iga spordiala avaldamise olek.

Avalikus vaates on kolm põhiosa:

- „Spordialad“;
- „Paremusarvestus“;
- „Aktiivsus“.

Paremus- ja aktiivsusarvestuse koondtabelid on mobiilis kompaktsed ning kõrgkooli nime järgi otsitavad. Aktiivsusvaates saab lisaks otsida osaleja ID või nime järgi.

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
- paremusarvestuse punkt, kui see konkreetne rida tõi kõrgkoolile punkte.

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
- kasutajakonto ja rolli muutmine.

Iga kirje sisaldab kasutajat, aega, tegevust ning võimaluse korral vana ja uut väärtust. Auditilogi näeb ainult administraator.

## 19. Praegu lahtised küsimused

Kõik seni eraldi lahtiste küsimustena loetletud funktsionaalsed otsused on lahendatud. Uute nõuete kirjeldamisel lisatakse siia ainult uued otsustamist vajavad küsimused.

## 20. Märkus näidispiltide kohta

Vestluses loodud mock-up-pildid kinnitasid peamised vaated ja töövood. Pildiloome käigus tekkinud juhuslikud arvulised või tekstilised moonutused ei ole nõuded. Käesolev kirjalik dokument on arvutusreeglite ja väljade osas ülimuslik.

Viimati kinnitatud suuremate koondvaadete mock-up'id:

- [Paremusarvestus: 20 kõrgkooli ja 50 arvestuskategooriat](paremusarvestus-20-kooli-50-kategooriat-mockup-v2.png)
- [Individuaalne aktiivsusarvestus: kuni 2000 osalejat ja 50 arvestuskategooriat](aktiivsusarvestus-individuaalne-mockup.png)
