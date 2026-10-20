# Kõrgkooli esindaja ja eelregistreerimise moodul – kavand v0.1

**Staatus:** eraldiseisev kavand, põhinõuetega veel ühendamata  
**Eesmärk:** kirjeldada kõrgkooli esindajate kaudu võistkondade ja individuaalosalejate eelregistreerimist, õigusi, tähtaegu, limiite ning ühendust tulemuste sisestamisega.

## 1. Funktsiooni eesmärk

Pärast ürituse osalejate faili ja spordialade loomist saavad kõrgkoolide määratud esindajad registreerida oma kõrgkooli võistkondi ning individuaalosalejaid administraatori lubatud aladele.

Registreeringud moodustavad tulemuste sisestamise eeltäidetud põhja. Registreeritud võistkond või individuaalosaleja ilmub automaatselt vastava spordiala tulemuste sisestamise vaatesse olekuga „Tulemus puudub“. Tulemuse lisab hiljem administraator või sisestaja.

Registreeringud ei ole avalikus vaates nähtavad.

## 2. Uus kasutajaroll

Uue rolli nimi on **Kõrgkooli esindaja**.

- Esindajakonto on üritusepõhine.
- Konto loob administraator.
- Administraator seob konto ühe kõrgkooliga.
- Üks esindaja saab ühe ürituse piires esindada ainult ühte kõrgkooli.
- Ühele kõrgkoolile võib määrata mitu esindajat.
- Sama kõrgkooli esindajad näevad sama jagatud registreeringute nimekirja.
- Esindaja ei näe teiste kõrgkoolide registreeringuid.
- Kõrgkoolide valik pärineb ainult ürituse osalejate failist.

## 3. Õiguste maatriks

| Tegevus | Administraator | Sisestaja | Kõrgkooli esindaja | Vaataja |
|---|---:|---:|---:|---:|
| Esindajakonto loomine ja kooliga sidumine | Jah | Ei | Ei | Ei |
| Ürituse registreerimise pealüliti | Jah | Ei | Ei | Ei |
| Registreerimislimiitide määramine | Jah | Ei | Ei | Ei |
| Ala loomisel esindajatele avamise määramine | Jah | Jah | Ei | Ei |
| Ala registreerimise ajutine peatamine | Jah | Ei | Ei | Ei |
| Kõigi koolide registreeringute vaatamine | Jah | Jah | Ei | Ei |
| Oma kooli registreeringute vaatamine | Jah | Jah | Jah | Ei |
| Registreeringu lisamine enne tähtaega | Jah | Jah | Oma koolile | Ei |
| Registreeringu muutmine ja kustutamine enne tähtaega | Jah | Jah | Oma koolile | Ei |
| Registreeringu lisamine, muutmine ja kustutamine pärast tähtaega | Jah | Jah | Ei | Ei |
| Limiidi ületamine teadliku kinnitusega | Jah | Jah | Ei | Ei |
| Tulemuse sisestamine | Jah | Jah | Ei | Ei |
| Registreeringute vaatamine avaliku kasutajana | Ei | Ei | Ei | Ei |

## 4. Spordiala uued andmed

Igal spordialal on:

- alguskuupäev;
- alguskellaaeg;
- valik „Ava esindajale registreerimiseks“;
- operatiivne olek „Registreerimine aktiivne“ või „Registreerimine peatatud“;
- automaatselt arvutatud registreerimistähtaeg: 15 minutit enne ala algusaega.

Alguskuupäev ja -kellaaeg peavad olema määratud enne, kui ala saab esindajatele avada. Ühel spordialal on üks algusaeg sõltumata sellest, kas tulemused arvestatakse ühiselt või meeste ja naiste arvestuses eraldi.

Valiku „Ava esindajale registreerimiseks“ saavad ala loomisel määrata administraator ja sisestaja. Pärast esimese registreeringu tekkimist seda põhiseadistust enam ei muudeta. Administraator saab ala registreerimise vajadusel ajutiselt peatada.

Algusaja muutmisel arvutab süsteem tähtaja automaatselt ümber ja näitab uut tähtaega enne muudatuse kinnitamist. Kui ajamuudatus avaks juba suletud registreerimise uuesti, peab kasutaja seda eraldi kinnitama.

## 5. Registreerimise avanemise tingimused

Kõrgkooli esindaja saab registreeringuid lisada või muuta ainult siis, kui korraga on täidetud kõik tingimused:

1. administraator on avanud ürituse registreerimise pealüliti;
2. spordialal on „Ava esindajale registreerimiseks“ sisse lülitatud;
3. ala registreerimine ei ole administraatori poolt ajutiselt peatatud;
4. registreerimistähtaeg ei ole möödunud;
5. ala ei ole teise kasutaja poolt muutmiseks lukustatud.

Pealüliti või alapõhise registreerimise sulgemine ei kustuta olemasolevaid registreeringuid. Esindaja näeb neid ainult lugemisrežiimis. Administraator ja sisestaja saavad registreeringuid hallata sõltumata tähtajast ja pealüliti olekust.

## 6. Registreerimislimiidid

Administraator määrab menüüs **Registreerimislimiidid** igale kõrgkoolile ja avatud spordialale maksimaalse registreeringute arvu.

- Limiidid sisestatakse ühe spordiala kaupa ja iga kõrgkooli jaoks eraldi.
- Kuvatakse ainult alad, millel on „Ava esindajale registreerimiseks“ sisse lülitatud.
- Tühi limiidiväli tähendab 0.
- Võistkonnaalal tähendab limiit võistkondade arvu.
- Individuaalalal tähendab limiit individuaalosalejate arvu.
- Segaarvestusega alal on üks ühine limiit.
- Meeste ja naiste eraldi arvestusega alal on eraldi meeste ja naiste limiit.
- Individuaalosaleja või võistkonna kategooria määratakse osalejate soo põhjal automaatselt.

Administraatori tehtud limiidimuudatus rakendub kohe. Limiidi suurendamisel saab esindaja kohe uusi registreeringuid lisada.

Kui limiit vähendatakse alla olemasoleva registreeringute arvu:

- olemasolevaid registreeringuid automaatselt ei kustutata;
- täitumus kuvatakse punasena, näiteks `3/2`;
- esindaja ei saa uusi registreeringuid lisada;
- administraator või sisestaja otsustab, milline registreering eemaldada.

Administraator ja sisestaja võivad limiiti teadliku kinnitusega ületada. Ületatud limiit kuvatakse punasena, kuid see ei blokeeri tulemuste sisestamist ega kinnitamist.

## 7. Esindaja avaleht

Esindaja näeb ainult neid spordialasid, mis on esindajatele registreerimiseks lubatud. Iga ala juures kuvatakse:

- spordiala nimi;
- alguskuupäev ja -kellaaeg;
- registreerimise tähtaeg;
- registreerimise olek;
- registreeritud arv ja limiit;
- vabade kohtade arv;
- kollaste hoiatuste arv;
- nupp „Vaata ja muuda“ või suletud olekus „Vaata“.

Näited:

- segaarvestus: `Võrkpall 5/6`;
- eraldi arvestus: `Mehed 2/3 · Naised 3/3`.

Võimalikud olekud:

- „Registreerimine pole veel avatud“;
- „Registreerimine avatud“;
- „Registreerimine peatatud“;
- „Registreerimine suletud“;
- „Tähtaeg möödunud“;
- „Limiit täis“.

Viimase 30 minuti jooksul kuvatakse tähtaeg kollasena koos järelejäänud ajaga. Tähtaja saabumisel muutub vaade automaatselt ainult loetavaks. Poolik ja salvestamata muudatus ei rakendu.

Esindajale ei ole registreeringute Exceli ega PDF-i eksporti ette nähtud.

## 8. Võistkonna registreerimine

Esindaja valib spordiala, lisab võistkonna nime ning otsib ja lisab liikmed nime või ID järgi.

- Otsinguvastus kuvatakse kujul `Mari Maasik, 1042, Tartu Ülikool`.
- Nimi, ID, sugu ja tegelik kõrgkool tulevad osalejate põhinimekirjast ning neid ei saa registreerimisvaates muuta.
- Võistkonnas peab olema vähemalt 2 liiget.
- Liikmete arv ei tohi ületada spordiala seadistuses määratud maksimumi 2–10.
- Seadistatud liikmete arv on maksimum, mitte kohustuslik täpne suurus.
- Sama võistkonna juba lisatud inimesi otsingutulemustes uuesti ei näidata.
- Võistkonna nimi peab olema sama spordiala piires unikaalne, suur- ja väiketähti eirates.
- Võistkond ja selle tulemuspunktid kuuluvad registreeringu loonud ehk esindatavale kõrgkoolile.
- Liikme aktiivsuskord kuulub liikme tegelikule kõrgkoolile.

Teise kõrgkooli liige on võistkonnas lubatud. Sellisel juhul kuvatakse kollane hoiatus, kuid salvestamist ei blokeerita. Võistkonna tasemel kuvatakse esindatav kõrgkool ja liikmete juures nende tegelikud kõrgkoolid.

### 8.1. Sooline kontroll

- Segaarvestusega alal võivad võistkonnas olla M-, N- või segakoosseis.
- Meeste ja naiste eraldi arvestusega alal peab võistkond koosnema ainult meestest või ainult naistest.
- M/N eraldi alale ei saa segasoolist võistkonda registreerida administraator, sisestaja ega kõrgkooli esindaja.
- Kategooriat ei saa käsitsi valida; see tuletatakse liikmete soo põhjal.

See otsus asendab varasema kavatsuse luua M/N eraldi arvestusega alal segasoolisele võistkonnale kolmas „Segavõistkonnad“ kategooria.

## 9. Individuaalosaleja registreerimine

- Esindaja otsib osalejat nime või ID järgi.
- Esindaja saab individuaalalale registreerida ainult oma kõrgkooli osalejaid.
- Teise kõrgkooli individuaalosaleja valimine on blokeeritud.
- Meeste ja naiste eraldi arvestuses kasutatakse automaatselt osaleja soole vastavat limiiti.
- Segaarvestuses kasutatakse ühist limiiti.
- Individuaalregistreeringul ei ole võistkonna nime ega liikmete arvu välja.

## 10. Duplikaadid

Sama inimene võib olla samal spordialal registreeritud rohkem kui üks kord, kuid süsteem kuvab kollase hoiatuse kõigi seotud kirjete juures.

Hoiatus kuvatakse, kui inimene on samal alal:

- kahes või enamas võistkonnas;
- individuaalselt mitu korda;
- korraga individuaalselt ja võistkonnas.

Duplikaadihoiatus ei blokeeri registreerimist ega tulemuste sisestamist. Aktiivsusarvestuses saab inimene ühe spordiala eest endiselt ainult ühe osalemiskorra.

## 11. Salvestamine, lukustamine ja samaaegne töö

- Ühte spordiala saab korraga muuta ainult üks kasutaja sõltumata rollist.
- Teisi spordialasid saavad teised kasutajad samal ajal muuta.
- Kasutaja saab korraga aktiivselt muuta ainult ühte spordiala.
- Nupp „Salvesta ja sule“ salvestab muudatused ning vabastab ala teistele kasutajatele.
- Lukk vabastatakse ka tegevusetuse järel automaatselt.
- Administraator saab lukustuse jõuga vabastada, saades hoiatuse võimalike salvestamata muudatuste kohta.
- Tähtaja saabumisel poolikut muudatust ei salvestata.

## 12. Ühendus tulemuste sisestamisega

- Iga salvestatud registreering ilmub kohe vastava ala tulemuste sisestamise vaatesse.
- Uue rea olek on „Tulemus puudub“.
- Tulemuse sisestab administraator või sisestaja.
- Administraator ja sisestaja saavad ka pärast tähtaega kasutada sama registreeringu lisamise funktsiooni.
- Pärast tähtaega lisatud registreering ilmub samuti kohe puuduva tulemusega reale.
- Tulemusega registreeringut ei saa kõrgkooli esindaja muuta ega kustutada.
- Tulemusega registreeringut saavad muuta või kustutada administraator ja sisestaja.

Tulemusega registreeringu kustutamisel kuvatakse kinnitus, et kustutatakse ka tulemus ning tulemus- ja aktiivsusarvestus arvutatakse uuesti.

## 13. Esindatav ja tegelik kõrgkool

Võistkonnal on kaks erinevat tähendust kandvat kõrgkooliandmestikku:

- **Esindatav kõrgkool** – kõrgkool, mille nimel registreering loodi; selle limiiti registreering kasutab ja sellele lähevad võistkonna tulemuspunktid.
- **Liikme tegelik kõrgkool** – osalejate failis olev kõrgkool; sellele läheb liikme aktiivsuskord.

Kui väärtused erinevad, kuvatakse kollane hoiatus. Tulemuste vaates kuvatakse võistkonna tasemel esindatav kõrgkool ja liikmete juures tegelikud kõrgkoolid. Exceli ja täieliku PDF-i väljundid sisaldavad vajaduse korral mõlemat välja.

See otsus asendab varasema reegli, mille järgi eri kõrgkoolide liikmetega võistkonna tulemuspunktid läksid esimese sisestatud liikme kõrgkoolile.

## 14. Osalejate põhiandmete muutmise mõju

- Osaleja nime või ID muutus kandub automaatselt registreeringutesse ja tulemustesse.
- Kui sugu ei muutu, jääb registreering kehtima.
- Segaarvestusega alal ei tekita soo muutmine soolist kategooriaviga.
- M/N eraldi arvestusega alal kontrollitakse registreering ja limiit pärast soo muutmist uuesti.
- Kui soo muutus teeb võistkonna segasooliseks või tekitab muu kategooriakonflikti, märgitakse registreering punase veaga.
- Veaga ala lõplikke tulemusi ei saa enne parandamist kinnitada.
- Osaleja kustutamisel näitab süsteem seotud registreeringute ja tulemuste arvu ning küsib kinnitust.
- Kustutamise järel eemaldatakse osaleja registreeringud ja tulemused, vabastatakse limiidikohad ning kõik mõjutatud arvestused arvutatakse uuesti.

## 15. Kontrollide liigitus

### 15.1. Salvestamist blokeerivad vead

- tundmatu või puuduv ID;
- individuaalalal teise kõrgkooli osaleja;
- võistkonnas alla 2 liikme;
- võistkonnas rohkem liikmeid kui ala maksimum;
- M/N eraldi arvestusega alal segasooline võistkond;
- sama ala piires juba kasutusel olev võistkonna nimi;
- esindaja limiit on täis;
- esindaja tähtaeg on möödunud;
- ürituse pealüliti on suletud;
- ala registreerimine on peatatud;
- ala on teise kasutaja lukus;
- tulemusega registreeringu muutmise katse esindaja poolt;
- soo muutmisest tekkinud lahendamata kategooriaviga lõplike tulemuste kinnitamisel.

### 15.2. Hoiatused, mis ei blokeeri salvestamist

- võistkonnas on teise kõrgkooli liige;
- inimene on samal spordialal juba mujal registreeritud;
- administraator või sisestaja ületab limiiti;
- limiit on vähendatud alla olemasolevate registreeringute arvu.

Kollane tähistab mitteblokeerivat hoiatust. Punane tähistab viga või ületatud limiiti.

## 16. Auditilogi

Auditilogisse salvestatakse vähemalt:

- esindajakonto loomine, muutmine ja keelamine;
- ürituse pealüliti avamine ja sulgemine;
- ala registreerimise avamine ja peatamine;
- limiidi loomine ja muutmine;
- registreeringu loomine ja kustutamine;
- võistkonna nime muutmine;
- liikme lisamine, eemaldamine ja asendamine;
- individuaalosaleja lisamine ja eemaldamine;
- algusaja ning sellest tuleneva tähtaja muutmine;
- lukustuse administraatoripoolne vabastamine;
- tulemusega registreeringu muutmine või kustutamine.

Iga kirje sisaldab kasutajat, aega, tegevust ning võimaluse korral vana ja uut väärtust.

## 17. Teoreetilised testjuhtumid

### 17.1. Avamine ja tähtajad

1. Pealüliti suletud, ala lubatud ja tähtaeg tulevikus → esindaja näeb ala lugemisrežiimis, kuid lisada ei saa.
2. Pealüliti avatud, ala lubatud ja tähtaeg tulevikus → esindaja saab registreerida.
3. Ala registreerimine peatatud → ainult see ala muutub esindajale loetavaks.
4. Tähtaja saabumine avatud vormi ajal → salvestamata muudatus ei rakendu ja vaade muutub loetavaks.
5. Algusaja nihutamine hilisemaks → süsteem arvutab uue tähtaja ja küsib uuesti avamise kinnitust.

### 17.2. Õigused

6. Esindaja avab teise kõrgkooli registreeringu → juurdepääs keelatakse.
7. Esindaja proovib pärast tähtaega muuta → tegevus keelatakse.
8. Sisestaja lisab pärast tähtaega → registreering luuakse ja tulemusrida tekib.
9. Sisestaja proovib muuta limiiti → tegevus keelatakse.
10. Administraator vabastab teise kasutaja luku → kuvatakse hoiatus ja tegevus logitakse.

### 17.3. Limiidid

11. Tühi limiit → esindaja ei saa kedagi registreerida.
12. Limiit 3 ja registreeritud 2 → järgmine registreering on lubatud ning täitumus muutub 3/3.
13. Limiit 3 ja registreeritud 3 → esindaja uus registreering blokeeritakse.
14. Administraator tõstab limiidi 3-lt 4-le → esindaja saab kohe ühe registreeringu lisada.
15. Administraator vähendab limiidi 3-lt 2-le → olemasolevad jäävad alles, kuvatakse 3/2 ja uued on blokeeritud.
16. Sisestaja lisab limiiti ületava registreeringu → küsitakse kinnitus ja pärast nõustumist kuvatakse ületus punasena.

### 17.4. Võistkonnad

17. Võistkonnas on 1 liige → salvestamine blokeeritakse.
18. Liikmeid on rohkem kui maksimum → salvestamine blokeeritakse.
19. M/N eraldi alal muutub koosseis segasooliseks → salvestamine blokeeritakse kõigil rollidel.
20. Segaarvestusega alal on segasooline koosseis → salvestamine on lubatud.
21. Võistkonnas on teise kooli liige → kuvatakse kollane hoiatus, kuid salvestamine õnnestub.
22. Sama võistkonnanimi erinevas tõstus → nimi loetakse duplikaadiks ja salvestamine blokeeritakse.

### 17.5. Individuaalosalejad ja duplikaadid

23. Esindaja lisab oma kooli individuaalosaleja → registreering õnnestub.
24. Esindaja lisab teise kooli individuaalosaleja → salvestamine blokeeritakse.
25. Sama inimene on samal alal kahes võistkonnas → registreerimine on lubatud kollase hoiatusega.
26. Duplikaat osaleb kahes kirjes → aktiivsusse läheb ainult üks osalemiskord.

### 17.6. Tulemused ja alusandmed

27. Registreering salvestatakse → tulemuste vaates tekib kohe rida „Tulemus puudub“.
28. Esindaja proovib tulemusega registreeringut muuta → tegevus blokeeritakse.
29. Administraator kustutab tulemusega registreeringu ja kinnitab hoiatuse → registreering, tulemus ja sellest sõltuvad arvestused uuendatakse.
30. Administraator muudab osaleja ID-d → uus ID kajastub registreeringus ja tulemuses.
31. Soo muutmine tekitab M/N eraldi alal segakoosseisu → registreering märgitakse veaga ja lõplike tulemuste kinnitamine blokeeritakse.
32. Teise kooli liige saab võistkonnaga koha → tulemuspunkt läheb esindatavale koolile, aktiivsuskord liikme tegelikule koolile.

### 17.7. Samaaegne töö

33. Esindaja muudab võrkpalli → teine kasutaja ei saa võrkpalli muutmiseks avada.
34. Esindaja muudab võrkpalli → teine kasutaja saab samal ajal muuta korvpalli.
35. Kasutaja vajutab „Salvesta ja sule“ → lukk vabaneb kohe.
36. Kasutaja jääb tegevusetuks → lukk vabaneb pärast seadistatud ooteaega.

## 18. Mõju olemasolevale süsteemile

Mooduli ühendamisel tuleb muuta või täiendada:

- kasutajarolle ja õiguste kontrolli;
- ürituse andmeid registreerimise pealülitiga;
- spordiala andmeid alguskuupäeva, -kellaaja, esindajatele avamise ja peatamise olekuga;
- kõrgkooli ja ürituse esindajakontode seoseid;
- registreerimislimiitide andmemudelit;
- võistkonna andmeid esindatava kõrgkooliga;
- tulemuste sisestamise eeltäitmist registreeringutest;
- tulemusarvestust, et võistkonna punkt läheks esindatavale kõrgkoolile;
- aktiivsusarvestust, et liikme osaluskord jääks tema tegelikule kõrgkoolile;
- osalejate muutmise ja kustutamise mõjuahelat;
- spordiala taseme lukustamist;
- auditilogi;
- Exceli ja PDF-i välju eri kõrgkoolidega võistkondade puhul.

Avalik vaade registreeringuid ei kuva. Registreeritud osaleja või võistkond jõuab avalikku vaatesse alles siis, kui spordiala tulemused avaldatakse.

## 19. Ohutu ühendamine põhinõuetega

Moodul tuleb põhinõuetega ühendada alles pärast selle kavandi kinnitamist. Ühendamisel tuleb teadlikult asendada kaks varasemat reeglit:

1. M/N eraldi arvestuses ei teki enam segasoolistele võistkondadele kolmandat arvestuskategooriat; segasooline koosseis on blokeeritud kõigile rollidele.
2. Eri kõrgkoolide liikmetega võistkonna tulemuspunkt ei lähe enam esimese liikme koolile, vaid registreeringu esindatavale kõrgkoolile.

### 19.1. Põhitööfaili vastuolude ja täienduste kontrollnimekiri

Ühendamisel tuleb põhitööfailis teha järgmised teadlikud muudatused:

- muuta kasutajarollide arv kolmelt neljale ning lisada „Kõrgkooli esindaja“ õigused;
- täiendada kontode peatükki üritusepõhise esindajakonto ja ühe kõrgkooliga sidumisega;
- lisada üritusele registreerimise pealüliti;
- lisada spordialale alguskuupäev, alguskellaaeg, esindajatele avamise valik ja registreerimise ajutise peatamise olek;
- täiendada senist sooreeglit: M/N eraldi võistkonnaalal kasutatakse sugu ka osalemisõiguse kontrollimiseks ning segasooline võistkond blokeeritakse;
- eemaldada kolmanda „Segavõistkonnad“ arvestuse loomise reegel M/N eraldi alalt;
- muuta eri kõrgkoolide liikmetega võistkonna hoiatus punasest blokeeriva vea värvist kollaseks mitteblokeerivaks hoiatuseks;
- asendada esimese liikme kõrgkooli põhine tulemuspunkt registreeringu esindatava kõrgkooliga;
- eemaldada osaleja kustutamise mõjuahelast eeldus, et esimese liikme kustutamine muudab automaatselt tulemuspunktide kõrgkooli;
- lisada osaleja kustutamise kinnitusse seotud registreeringud ja limiidikohtade vabastamine;
- lisada tulemuste tabelisse ja täielikku eksporti vajaduse korral eraldi „Esindatav kõrgkool“ ning liikmete tegelikud kõrgkoolid;
- täiendada tulemuste sisestamist registreeringutest automaatselt tekkivate „Tulemus puudub“ ridadega;
- säilitada olemasolev ühe aktiivse kasutaja lukk spordiala kohta ning laiendada see registreerimisvaadetele;
- ühtlustada registreerimisvaate nupu „Salvesta ja sule“ ning tulemuste vaate nupu „Lõpeta sisestamine“ lukuvabastusloogika;
- laiendada auditilogi esindajakontode, registreeringute, limiitide, pealüliti, peatamise ja tähtaja muudatustega;
- lisada avaliku vaate reeglitesse, et eelregistreeringuid ei avaldata ja need muutuvad nähtavaks alles avaldatud tulemuste kaudu;
- täiendada lõplike tulemuste kontrolli registreeringu soomuutusest või alusandmete muudatusest tekkinud blokeerivate vigadega.

Olemasolevate ürituste turvalised vaikeväärtused:

- registreerimise pealüliti: suletud;
- „Ava esindajale registreerimiseks“: ei;
- limiit: 0;
- esindajakontosid automaatselt ei looda;
- olemasolevaid tulemusi registreeringuteks automaatselt tagasi ei teisendata.

## 20. Kinnitatud mock-up'id

See fail on varasem nõuete ja mock-up'ide hetkeseis. Esindaja vaate kehtiv visuaalne lahendus on kirjeldatud failis [`docs/ESINDAJA-VAATE-DISAIN.md`](../docs/ESINDAJA-VAATE-DISAIN.md); vastuolu korral lähtub uus kujundustöö sellest juhisest.

Mock-up'id kinnitavad peamised kasutajateekonnad ja olekud. Pildiloome käigus tekkida võivad juhuslikud teksti- või arvumoonutused ei asenda käesoleva dokumendi kirjalikke reegleid.

- [Kõrgkooli esindaja avaleht](korgkooli-esindaja-avaleht-mockup.png)
- [Administraatori registreerimislimiitide vaade](registreerimislimiidid-admin-mockup.png)
- [Võistkonna registreerimine](korgkooli-esindaja-voistkonna-registreerimine-mockup.png)
- [Individuaalosalejate registreerimine](korgkooli-esindaja-individuaalosalejate-registreerimine-mockup.png)
- [Suletud registreerimine ja blokeeriv viga](registreerimine-suletud-ja-blokeeriv-viga-mockup.png)

## 21. Tehnilise lahenduse käigus otsustatavad detailid

Järgmised küsimused ei muuda funktsionaalset loogikat ja võib otsustada tehnilise kavandamise ajal:

- tegevusetuse järel luku automaatse vabastamise täpne aeg;
- esindajakonto esialgse parooli või sisselogimislingi tehniline lahendus;
- loendurite ja olekumärkide täpne visuaalne kujundus;
- kas tähtaja lähenemise kohta lisatakse hiljem e-posti teavitus.
