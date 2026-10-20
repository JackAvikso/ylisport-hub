# Ylisport Hubi rakenduse tehniline ettevalmistus v0.1

Kuupäev: 21.09.2026  
Staatus: arenduseelne tehniline lähteplaan  
Funktsionaalsete nõuete alus: `nouete-vahekokkuvote-v0.2.md`

Esindaja vaate kehtiv kujundus ja selle CSS-i lähtekohad on failis [`docs/ESINDAJA-VAATE-DISAIN.md`](../docs/ESINDAJA-VAATE-DISAIN.md); see arenduseelne lähteplaan ei määra hilisemaid visuaalseid detaile.

## 1. Kinnitatud tehnilised lähtekohad

- Rakendus on esimeses versioonis internetiühendust nõudev veebirakendus.
- Administraatori, sisestaja ja kõrgkooli esindaja töövaated optimeeritakse eelkõige arvutile.
- Vaataja avalik tulemuste vaade optimeeritakse nii arvutile kui ka telefonile.
- Kõrgkooli esindaja telefonivaadet esimeses versioonis eraldi ei optimeerita.
- Arvestuslik samaaegsete sisselogitud töötegijate hulk on kuni 30.
- Osaleja faili ID kehtib ainult ühe ürituse piires ega ole isikukood ega üleürituseline isikutunnus.
- Kasutajakontod loob administraator. Kasutaja saab ajutise parooli muuta ja administraator saab parooli lähtestada. Automaatset e-posti saatmist esimeses versioonis ei ole.
- Rakendus on alati eesti keeles; mitmekeelsust esimeses versioonis ei kavandata.
- Kõigi kuupäevade ja kellaaegade ametlik ajavöönd on `Europe/Tallinn`.
- Domeen, server ja teenusepakkuja valitakse hiljem. Lahendus peab olema teisaldatav ega tohi sõltuda ühe teenusepakkuja erilahendusest.
- Ühe spordiala tulemuste sisestamist kaitseb lukustus. Ühenduse säilides uuendatakse lukku; ühenduse katkemisel vabaneb see ligikaudu kahe minuti pärast. Administraator saab luku jõuga vabastada.
- Avaliku tulemuste vaate esialgne koormuseesmärk on 1000 samaaegset vaatajat.
- Töövaadetes toetatakse Chrome'i ja Edge'i kahte viimast põhiversiooni; avalikus mobiilivaates toetatakse lisaks Safari ja Chrome'i mobiiliversioone.
- Lõpetatud üritusi säilitatakse tähtajatult, kuni administraator need teadlikult kustutab.

## 2. Soovitatav arhitektuur

Esimese versiooni jaoks on sobiv modulaarne monoliit: üks TypeScripti veebirakendus, üks PostgreSQL-i andmebaas ja eraldi failiruum logodele ning genereeritud ekspordifailidele.

### 2.1. Rakenduse osad

1. **Veebirakendus:** Next.js ja TypeScript.
   - Sama projekt teenindab töövaateid, avalikku tulemuste vaadet ja serveripoolset API-t.
   - Serveripoolne renderdus sobib avalike tulemuste kiireks kuvamiseks ja otsingumootoritele arusaadavate lehtede loomiseks.
   - Rakendus pakendatakse Dockerisse, et seda saaks hiljem paigaldada sobiva teenusepakkuja juurde.
2. **Andmebaas:** PostgreSQL.
   - Kõik üritused, osalejad, alad, registreeringud, tulemused, õigused, avaldamisolekud ja auditilogi on keskse andmebaasi andmed.
   - Andmebaas tagab transaktsioonid ja samaaegsete muudatuste kontrolli.
3. **Failiruum:** S3-ga ühilduv objektisalvestus.
   - Võistluse logod, genereeritud PDF-id ja Exceli failid.
   - Esialgu võib väikese kasutusmahu korral hoida loodud faile ka serveris, kuid objektisalvestuse liides tuleb arhitektuuris kohe eraldada.
4. **Pöördproksi ja HTTPS:** näiteks Caddy või Nginx.
   - HTTPS, päringute suuruse piirangud, turvapoliitikad ja staatiliste failide edastus.
5. **Taustatööd:** andmebaasipõhine tööjärjekord.
   - PDF-i ja Exceli loomine käib taustatööna, et suur eksport ei blokeeriks kasutajaliidest.
   - Esimeses versioonis ei ole Redis eraldi vajalik.

### 2.2. Miks üks rakendus, mitte mikroteenused

- Nõuete maht on suur, kuid kasutajate arv mõõdukas.
- Ühe rakenduse sees on lihtsam hoida tulemuse, tulemuspunktide, aktiivsuse ja avaldamise muudatused ühes transaktsioonis.
- Paigaldamine, varundamine ja veaotsing on lihtsamad.
- Kood jagatakse siiski mooduliteks, et mõne osa hilisem eraldamine oleks võimalik.

### 2.3. Keskkonnad

- **Arendus:** arendaja kohalik keskkond ja anonüümsed näidisandmed.
- **Test-/eelvaatekeskkond:** kasutaja vastuvõtutestid enne päris võistlust.
- **Tootmiskeskkond:** päris üritused ja avalikud tulemused.
- Test- ja tootmiskeskkond kasutavad eraldi andmebaase ning failiruume.

## 3. Peamised rakendusmoodulid

1. Autentimine, sessioonid ja rollipõhine ligipääs.
2. Üritused, logo, üldandmed, avalik aadress ja QR-kood.
3. Kasutajad ning üritusepõhised rollid.
4. Osalejate Exceli import, vigade aruanne ja osalejate haldus.
5. Spordialade seadistus, järjekord, algusaeg ja arvestusreeglid.
6. Kõrgkooli esindajate registreerimine ja koolipõhised limiidid.
7. Individuaal- ja võistkonnatulemuste sisestamine.
8. Kohtade, jagamiste, DSQ/DNS-i ja kombineeritud tulemuse arvutus.
9. Tulemus- ja aktiivsusarvestus.
10. Lukustamine, samaaegne töö ning muudatuste kooskõla.
11. Avaldamine, kinnitamine ja taasavamine.
12. Avalik tulemuste vaade ja isiklik otsing.
13. PDF-i ja Exceli eksport.
14. Auditilogi, veateated ja süsteemi haldus.

## 4. Andmemudeli tuum

Kõigil kirjetel on tehniline sisemine UUID. Kasutajale nähtav osaleja ID jääb eraldi väljaks ja on unikaalne ainult ühe ürituse sees.

### 4.1. Põhiüksused

- `event` – üritus, nimi, logo, kuupäevad, asukoht, olek ja registreerimise pealüliti.
- `institution` – ürituse kõrgkoolide lõplik loend, mis tekib osalejate impordist.
- `participant` – üritus, nähtav ID, nimi, sugu M/N, kõrgkool ja lisakommentaar.
- `user` – kasutajanimi, parooliräsi, konto olek ja parooli vahetamise nõue.
- `event_user_role` – kasutaja roll konkreetsel üritusel.
- `representative_assignment` – kõrgkooli esindaja seos ühe ürituse ja ühe kõrgkooliga.
- `sport` – spordiala nimi, järjekorranumber, algusaeg, vorm, sooarvestus, tulemuse tüüp, tulemusarvestuse lüliti, esindajale avamise lüliti ja olekud.
- `registration_limit` – kõrgkooli ja ala limiit; eraldi M/N limiidid ainult eraldi arvestuse korral.
- `entry` – individuaalne osalus või võistkond, võistkonna nimi, esindatav kõrgkool, kategooria ja olek.
- `entry_member` – võistkonna liikme seos osalejaga ning liikmete järjekord.
- `result` – sisestatud punktid, koht, stardi-/lõpuaeg, arvutatud aeg, DSQ/DNS või puuduv tulemus.
- `sport_lock` – aktiivne sisestuslukk, omanik, sessioon, südamelöögi aeg ja aegumine.
- `publication` – ala, tulemusarvestuse või aktiivsusarvestuse avaldamisolek, versioon ja avaldamise aeg.
- `audit_log` – kes, millal, mida ja millelt milleks muutis.
- `export_job` – ekspordi liik, hetkeseis, sisendversioon ja valmis faili asukoht.

### 4.2. Olulised eristused

- `participant.institution_id` on osaleja tegelik kõrgkool.
- Võistkonna `entry.represented_institution_id` on kõrgkool, kelle alla võistkond registreeriti.
- Võistkonna tulemuspunktid lähevad esindatavale kõrgkoolile.
- Iga liikme aktiivsus läheb tema tegelikule kõrgkoolile.
- Võistkonna liikmete sugu ja kõrgkool on alati osaleja alusandmetest; neid ei sisestata tulemuste või registreerimise vaates käsitsi.
- Sooarvestuse valik on ainult `Sega` või `Mehed ja naised eraldi`.
- Individuaalalal võistkonna suuruse välja kasutajaliideses ei näidata; andmemudelis on osaluse suurus alati üks.

### 4.3. Andmebaasi põhikitsendused

- osaleja nähtav ID: `UNIQUE(event_id, participant_external_id)`;
- võistkonna nimi: `UNIQUE(sport_id, normalized_team_name)`;
- ühe tulemuse seos ühe osalusega;
- esindaja kuulub ühel üritusel ainult ühele kõrgkoolile;
- M/N eraldi arvestuses ei saa salvestada segavõistkonda;
- võistkonna liikmeid peab olema vähemalt 2 ja mitte rohkem ala maksimumist;
- individuaalosalusel peab olema täpselt üks osaleja;
- lubatud sugu on ainult M või N;
- ebaloogilise käsitsi kohajärjestusega tulemusi ei saa avaldada.

Kasutajaliidese kontrollid parandavad kasutusmugavust, kuid kõik olulised reeglid kontrollitakse uuesti serveris ja võimalusel ka andmebaasi kitsendustega.

## 5. Tehingud ja arvutuste terviklikkus

Järgmised tegevused tehakse ühe andmebaasitransaktsioonina:

- registreeringu salvestamine, limiidi kontroll, tühja tulemuse loomine ja auditikirje;
- tulemuse muutmine, järjestuse ümberarvutus ja auditikirje;
- osaleja ID muutmine ning kõigi seoste säilitamine sisemise UUID abil;
- osaleja kustutamine koos seotud osaluste/tulemuste kustutamise, mõjutatud alade taasavamise ja auditiga;
- ala avaldamine või lõplik kinnitamine koos blokeerivate kontrollidega;
- võistkonna koosseisu muutmine ja sellest tulenevad hoiatused.

Arvutatud kohti, tulemus- ja aktiivsuspunkte ei käsitleta ainsa tõeallikana. Algandmed on tulemused ja reeglid; koondid arvutatakse neist uuesti. Kiiruse jaoks võib koondeid vahemällu või arvutustabelisse salvestada, kuid neid peab saama deterministlikult taastada.

## 6. Lukustamine ja reaalajas uuendused

### 6.1. Spordiala sisestuslukk

- Lukk on andmebaasis, mitte ühe veebiserveri mälus.
- Luku võtmine on atomaarne: korraga saab ala sisestusõiguse üks aktiivne sessioon.
- Omanik saadab umbes iga 20–30 sekundi järel südamelöögi.
- Lukk aegub ligikaudu 120 sekundit pärast viimast edukat südamelööki.
- Tavaline lehe sulgemine püüab luku kohe vabastada; aegumine on turvavõrk.
- Administraatori jõuga vabastamine lisatakse auditilogisse.
- Luku kaotanud brauser muutub kirjutuskaitstuks ega saa vananenud andmeid serverisse kirjutada.

### 6.2. Reaalajas tulemused

- Sisestusvaate parempoolne „Esialgsed tulemused“ uueneb pärast iga serveris kinnitatud muudatust.
- Sama ala vaatavad kirjutuskaitstud kasutajad saavad uuendused Server-Sent Events (SSE) kanali kaudu.
- Kui SSE katkeb, kasutatakse varuvariandina perioodilist värskendamist.
- Avalik tulemusteleht ei vaja iga vaataja jaoks püsivat ühendust; seda saab lühiajaliselt vahemällu salvestada ja avaldamisel kohe kehtetuks muuta.

## 7. Ühenduse katkemise käitumine

- Kasutajale kuvatakse alati selge võrguühenduse olek.
- Salvestatud olekuks loetakse ainult serverilt kinnituse saanud muudatus.
- Pooleli oleva vormi väljad säilitatakse võimaluse korral samas brauseris ajutise mustandina.
- Mustandit ei loeta tulemuseks ega registreeringuks enne edukat serveripoolset salvestamist.
- Ühenduse taastudes ei kirjutata serveris muutunud andmeid automaatselt üle. Kasutajale kuvatakse konflikt ning palutakse värske seis avada või oma sisend uuesti rakendada.
- Poolik mitmerealine muudatus ei rakendu.

## 8. Autentimine, õigused ja turve

- Paroolid salvestatakse Argon2id räsina, mitte pöörataval kujul.
- Sessioon on serveris hallatav ja brauseris kasutatakse `HttpOnly`, `Secure` ning sobiva `SameSite` seadistusega küpsist.
- Esmakordsel sisselogimisel nõutakse ajutise parooli muutmist.
- Sisselogimisel rakendatakse katsete kiiruse piiramist ja konto ajutist kaitset jõuründe vastu.
- Kõiki õigusi kontrollitakse serveris; peidetud nupp üksi ei ole turvameede.
- Kõik andmeühendused kasutavad HTTPS-i.
- Exceli ja pildifailide üleslaadimisel kontrollitakse failitüüpi, suurust ja sisu; failinime ei kasutata serveri teena.
- Auditilogi on tavakasutajale muutmatu. Parooliräsi, sessioonivõtmeid ega muid saladusi logisse ei kirjutata.
- Avalik API väljastab ainult tulemuste kuvamiseks vajaliku andmestiku.
- Andmebaasi ja failiruumi ligipääsuvõtmeid hoitakse keskkonnasaladustena, mitte lähtekoodis.

## 9. Eksport

### 9.1. Excel

- Exceli töövihik luuakse serveris samadest arvutatud andmetest, mida kasutajaliides kuvab.
- Suurte koondite puhul kasutatakse külmutatud päiseid, filtreid, mõistlikke veerulaiusi ja mitut töölehte.
- Aktiivsuse eksport võib sisaldada kuni 2000 osalejat ning umbes 50 ala/kategooria veerge.
- Tühjad punktid jäävad tühjaks, mitte nulliks.

### 9.2. PDF

- PDF luuakse eraldi printimiseks kujundatud HTML-vaatest Playwrighti/Chromiumi abil.
- Tulemuste PDF on A4 püst- või rõhtpaigutuses vastavalt veergude arvule.
- Väga lai tulemus- või aktiivsuskoond jagatakse loetavateks leheplokkideks, korrates igal lehel isikut/kooli tuvastavaid veerge ja päiseid.
- Eksport kasutab konkreetset andmeversiooni, et faili sisu ei muutuks genereerimise ajal.

## 10. Jõudlus ja mahud

Esimese versiooni sihtmahud:

- kuni 30 samaaegset sisselogitud töötegijat;
- vähemalt 2000 osalejat ühel üritusel;
- vähemalt 50 ala või eraldi arvestuskategooriat;
- vähemalt 20 kõrgkooli;
- suured koondtabelid sadade tuhandete lahtritega ekspordis;
- avalik vaade peab taluma oluliselt suuremat lugemiskoormust kui töövaade.

Tehnilised meetmed:

- andmebaasi indeksid ürituse, ala, osaleja nähtava ID, kõrgkooli, staatuse ja avaldamisoleku järgi;
- serveripoolne lehekülgede kaupa laadimine ning filtreerimine;
- pikkades töövaadetes ridade ja vajadusel veergude virtualiseerimine;
- avaldatud tulemuste vahemälu;
- raskete eksportide taustatöö;
- ühe päringu mahu piiramine ja aeglaste päringute jälgimine.

Avaliku vaate koormustest tehakse vähemalt 1000 samaaegse lugejaga. See ei tähenda 1000 andmeid muutvat kasutajat; avalikud päringud on vahemällu salvestatavad.

## 11. Kasutajaliidese tehnilised sihid

- Töövaadete põhisihiks on vähemalt 1366 × 768 ekraan.
- Avalik vaade peab olema kasutatav alates 360 piksli laiusest telefonist.
- Esindaja vaade töötab tehniliselt ka kitsamas brauseris, kuid esimeses versioonis ei lubata sellele eraldi mobiilioptimeerimise kvaliteeditaset.
- Toetatakse kahe viimase põhiversiooni Chrome'i ja Edge'i töövaateid ning avalikus vaates lisaks Safari ja Chrome'i mobiiliversioone.
- Klaviatuuriga sisestamisel järgitakse loogilist TAB-järjekorda.
- Värv ei ole ainus vea või oleku kandja; punase/kollase kõrval kuvatakse ikoon või tekst.

## 12. Varundamine ja taastamine

Kinnitatud lähtereegel:

- automaatne andmebaasivarukoopia vähemalt kord ööpäevas;
- võistluspäeval tihedam tehingulogi või punkttaaste võimalus;
- käsitsi taastamispunkt enne osalejate massimporti ja enne ürituse lõpetamist;
- vähemalt 30 päeva varukoopiate säilitamist;
- lõpetatud ürituse lõplik andme- ja ekspordiarhiiv;
- taastamist testitakse testkeskkonnas enne esimest päris üritust.

Varukoopia on kasulik ainult siis, kui taastamisprotseduur on päriselt läbi proovitud.

## 13. Testimisstrateegia

### 13.1. Automaatkontrollid

- **Ühiktestid:** järjestamine, jagatud kohad, punktiskaala 12/10/8/7/6/5/4/3/2/1, DSQ/DNS, aeg, punktid + aeg ja ümardamine.
- **Omaduspõhised testid:** järjestuse muutumatus sisendi järjekorra suhtes, punktide ühekordne andmine koolile ja jagamiste summa säilimine.
- **Andmebaasi integratsioonitestid:** unikaalsused, transaktsioonid, kustutamise mõju, limiidid ja õigused.
- **API õigustestid:** iga rolli lubatud ja keelatud toimingud.
- **Brauseri läbivtestid:** põhilised kasutajateekonnad Playwrightiga.
- **Eksporditestid:** Exceli väärtused ning PDF-i leheküljed, päised ja veerud.
- **Konkurentsitestid:** kaks kasutajat üritavad korraga sama ala lukustada või viimast limiidikohta kasutada.
- **Koormustestid:** sisestajate töö, avaliku vaate tipukoormus ja suur eksport.
- **Taastamistest:** varukoopiast töötava testkeskkonna taastamine.

### 13.2. Käsitsi vastuvõtutestid

- Funktsionaalsete nõuete näidete ja jaotise 20 testide läbimine.
- Testandmed peavad sisaldama vähemalt: jagatud kohti, sama kooli mitut kõrget kohta, erineva kooli võistkonnaliiget, DSQ-d, DNS-i, puuduvat aega, segavõistkonna viga, limiidi täitumist, tähtaja saabumist ja kasutaja ühenduse katkemist.
- Enne esimest päris üritust tehakse proovivõistlus võimalikult realistliku andmemahuga.

## 14. Arendusetapid ja kontrollväravad

### Etapp 0 – projekti alus

- lähtekoodi hoidla, kvaliteedikontrollid ja keskkonnad;
- Docker, andmebaasimigratsioonid, logimine ja veakäsitlus;
- disainisüsteemi põhikomponendid;
- anonüümsed näidisandmed.

**Valmis, kui:** rakendus paigaldub testkeskkonda ühe dokumenteeritud protsessiga.

### Etapp 1 – üritus, kontod ja õigused

- administraatori konto, sisselogimine, paroolivahetus ja lähtestamine;
- ürituse loomine, logo ja üldandmed;
- neli rolli ning serveripoolsed õiguskontrollid;
- auditilogi alus.

**Valmis, kui:** iga roll näeb ja saab teha ainult kinnitatud toiminguid.

### Etapp 2 – osalejad

- näidisfail, Exceli import ja vigade aruanne;
- osalejate leht, muutmine ja kinnitatud tulemustele mõju;
- kõrgkoolide lõpliku nimekirja moodustumine.

**Valmis, kui:** 2000 rea import, parandamine ja kordusimport läbivad testid andmekadudeta.

### Etapp 3 – spordialad ja ajakava

- alade loomine ning muutumatud põhiseaded pärast kasutuse algust;
- sooarvestus, võistlusvorm, tulemuseliigid, algusaeg ja järjekord;
- tulemusarvestuse ja esindajale avamise lülitid.

**Valmis, kui:** kõik kinnitatud alakonfiguratsioonid valideeritakse ja näidisfailid tekivad.

### Etapp 4 – eelregistreerimine

- esindaja määramine, pealüliti ja alapõhine peatamine;
- limiidid, tähtajad, individuaal- ja võistkonnaregistreerimine;
- esindaja kokkuvõte ning administraatori/sisestaja järelmuudatused.

**Valmis, kui:** kõik jaotise 20 eelregistreerimistestid läbivad.

### Etapp 5 – tulemuste sisestamine

- käsitsi sisestus, ID-de kleepimine ja Exceli import;
- kaheosaline vaade, filtrid, reaalajas eelvaade ja rea kustutamine;
- spordiala lukustus ja katkestusest taastumine;
- punkt, koht, aeg ning tulemus + aeg.

**Valmis, kui:** kaks kasutajat ei saa sama ala korraga muuta ja ükski osaliselt ebaõnnestunud salvestus ei jäta poolikut seisu.

### Etapp 6 – arvestused

- kohad, jagamised, DSQ/DNS ja puuduvad tulemused;
- tulemuspunktid ning koolide koond;
- individuaalne ja koolide aktiivsus;
- suured keritavad/virtualiseeritud koondtabelid.

**Valmis, kui:** reeglimootori automaattestid ning kinnitatud näidisjuhtumid annavad samad tulemused.

### Etapp 7 – avaldamine ja eksport

- esialgne avaldamine, mahavõtmine, kinnitamine ja taasavamine;
- avalik mobiilivaade, otsing ja QR-kood;
- Exceli ning PDF-i eksport;
- tulemus- ja aktiivsuskoondite eraldi avaldamine.

**Valmis, kui:** avalik vaade näitab ainult avaldatud versiooni ja ekspordid vastavad samale andmeseisule.

### Etapp 8 – tugevdamine ja kasutuselevõtt

- koormus-, turbe-, ligipääsetavus- ja taastamistestid;
- kasutaja vastuvõtutest, juhendid ja proovivõistlus;
- tootmiskeskkonna paigaldus, seire ja varundamine.

**Valmis, kui:** kriitilised vead on lahendatud, taastamine on proovitud ja kasutaja kinnitab proovivõistluse.

## 15. Esimene arendusjärjekord

Arenduse alustamiseks tuleks esimesena luua järgmised vertikaalsed tööpaketid:

1. Projektialus, Docker, PostgreSQL ja automaattestide raamistik.
2. Sisselogimine, kasutajakontod, rollid ja audit.
3. Ürituse loomine ja valimine.
4. Osalejate näidisfail, import, veaaruanne ja muutmisvaade.
5. Spordiala loomine ja valideerimine.
6. Üks täielik lihtne rada: individuaalne punktiala → tulemus → järjestus → avalik vaade → Excel/PDF.
7. Seejärel aja-, koha-, võistkonna- ja kombineeritud tulemuse rajad.
8. Eelregistreerimine, suured koondid ja kõik erijuhud.

Esimene täielik vertikaalne rada annab varakult kontrollitava töötava tulemuse ega lükka eksporti või avalikku vaadet projekti lõppu.

## 16. Peamised riskid ja maandamine

| Risk | Mõju | Maandamine |
|---|---|---|
| Arvestusreegli vale tõlgendus | Vale tulemusjärjestus | Reeglimootori sõltumatud automaattestid ja kinnitatud näidisandmestik |
| Samaaegsed muudatused | Andmete ülekirjutamine | DB-põhine lukk, versioonikontroll ja transaktsioonid |
| Osaleja alusandmete muutmise ahelmõju | Kinnitatud/avaldatud tulemused vananevad | Mõjutatud alade automaatne tuvastus, taasavamine ja audit |
| Väga lai koondtabel | Aeglane või loetamatu vaade/eksport | Virtualiseerimine, külmutatud veerud, osadeks jaotatud PDF |
| Võistluspäeva võrgu- või serveririke | Sisestamine peatub | Seire, proovikoormus, varukoopiad, taastamisjuhend ja serveri tervisekontroll |
| Ebatäpne õiguskontroll | Volitamata muudatus | Keskne serveripoolne RBAC ja iga rolli negatiivsed testid |
| PDF/Excel ei vasta ekraanile | Usalduskaotus | Ühine arvutuskiht ning ekspordi versioon/snapshot |
| Avaliku vaate tipukoormus | Tulemused ei avane | Vahemälu, staatiliselt teenindatav avaldatud snapshot ja koormustest |

## 17. Kinnitatud tehnilised käitusotsused

- Kõik kuupäevad ja kellaajad kasutavad ametlikku ajavööndit `Europe/Tallinn`.
- Avaliku tulemuste vaate koormuseesmärk on vähemalt 1000 samaaegset lugejat.
- Varundusreegel sisaldab ööpäevast varukoopiat, võistluspäeva punkttaastet, vähemalt 30 päeva säilitamist ja lõpetatud ürituse lõpparhiivi.
- Töövaadetes toetatakse Chrome'i ja Edge'i kahte viimast põhiversiooni; avalikus mobiilivaates lisaks Safarit ja Chrome'i.
- Lõpetatud üritused säilivad tähtajatult, kuni administraator need teadlikult kustutab.
- Teenusepakkuja, domeeni ja serveri hilisem valimine ei takista koodi alustamist, sest Dockeripõhine teisaldatavus ja välise PostgreSQL-i kasutamine on algusest peale nõuded.

Hetkel ei ole teada ühtegi lahendamata tehnilist otsust, mis takistaks rakenduse loomise alustamist.

## 18. Arendusvalmiduse kontrollnimekiri

Rakenduse loomisega võib alustada, kui:

- `nouete-vahekokkuvote-v0.2.md` on funktsionaalne lähteallikas;
- käesoleva dokumendi jaotise 17 tehnilised otsused on kinnitatud;
- valitud on lähtekoodi hoidla ning test- ja tootmiskeskkondade omanik;
- esimese etapi anonüümne testandmestik on loodud;
- üks isik on nimetatud arvestusreeglite lõplikuks sisuliseks kinnitajaks;
- esimese proovivõistluse kuupäev ja realistlik andmemaht on teada enne tootmisse paigaldamist.
