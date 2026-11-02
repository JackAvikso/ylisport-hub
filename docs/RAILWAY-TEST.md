# Railway jagatud testversioon

Railway projekt **Ylisport Hub test** (`4c0a5324-c2ab-401a-9755-d5350052a231`) on mõeldud mõnele katsetajale. Selle `test` keskkonnas on oma PostgreSQL teenus ja eraldi veebiteenus `ylisport-hub`. Kohalikku andmebaasi ega `.env.local` faili sinna üles ei laadita. Avalik testiaadress on **https://ylisport-hub-test.up.railway.app**.

Enne järgmist muudatust lepi kasutajaga eraldi kokku, kas töö jääb lokaalseks või avaldatakse Railway testkeskkonda. Töökorraldus on failis `docs/AVALDAMISE-TOOVOOG.md`.

## Käivitamise järjekord

1. Lähtekood on `ylisport-hub` teenusesse laaditud. Järgmiste muudatuste jaoks käivita sama Windowsi kasutaja alt `pwsh -File scripts/deploy-railway-test.ps1`. Skript kasutab ainult selle projekti `test` keskkonna võtit, mis on selle Windowsi kasutaja jaoks krüptituna failis `.cache/railway-token.dpapi`. Enne üleslaadimist kontrolli `.railwayignore` faili ja väldi kohalike varukoopiate ning keskkonnamuutujate lisamist.
2. Veebiteenuse `DATABASE_URL` viitab `${{Postgres.DATABASE_URL}}` väärtusele, mis kasutab Railway privaatvõrku. `DATABASE_POOL_MAX=5` piirab testserveri ühendusi.
3. Enne iga väljalaset käivitub `node scripts/migrate-runtime.mjs`. See rakendab `drizzle/` migratsioonid ja peatab vigase väljalaske enne uue rakenduse käivitumist.
4. Tervisekontroll on `/api/health`. Kontrolli pärast väljalaset, et vastus on HTTP 200 ja veebiteenus on Railway vaates `Online`.
5. Tühja andmebaasi näidiskasutajad ja proovivõistlus on loodud. Testparool on ainult selle arvuti eiratud failis `.cache/test-login.txt`; `DEMO_PASSWORD` keskkonnamuutuja eemaldati Railwayst pärast külvi. Ära käivita külvi uuesti ega määra `ALLOW_DEMO_RESET=yes`, sest see kustutaks senise demoürituse.
6. Railway teenuse avalik domeen suunab pordile **8080**, mille Railway määrab rakendusele `PORT` muutujaga. Kontrolli pärast iga väljalaset avalikku aadressi, `/api/health` vastust ja avalikke tulemusi. Testi sisselogimist ning kahe eri brauseri muudatuste jõudmist samasse andmebaasi enne katsetajate kutsumist.

Proovikasutajad on `demo-admin`, `demo-sisestaja` ja `demo-esindaja`; nende esmane parool on määratud `DEMO_PASSWORD` abil. Jaga parool katsetajatele turvalises kanalis ja vaheta see pärast testiperioodi. Enne pärisandmete kasutamist seadista regulaarne varundamine ja kontrolli taastamist.

Sisselogimisel lukustatakse kasutajanime ja IP kombinatsioon 15 minutiks pärast 10 ebaõnnestunud katset 15 minuti jooksul. Varasema 5 katse piiri tõttu salvestatud lukustus vabaneb pärast uue versiooni avaldamist.

Kohalik ja Railway andmebaas on eraldi. Samade nimedega kohalikud demokasutajad võivad kasutada teist parooli ning kohalikud lisakasutajad ei teki pilve automaatselt. Pilve testparool on ainult kohaliku arvuti failis `.cache/test-login.txt`. Pärast uut väljalaset värskenda enne sisselogimist juba avatud brauserilehte, sest eelmise väljalaske vorm võib osutada aegunud serveritoimingule.

Pilveversioonis loodud kasutaja jääb Railway andmebaasi. Loo konto süsteemi kasutajate lehel ajutise parooliga, seejärel määra talle ürituse kasutajate halduses roll (esindajale ka kõrgkool). Esimesel sisselogimisel suunatakse ta paroolivahetusse; alles pärast seda avaneb talle määratud üritus. 21.10.2026 kontrolliti testkeskkonnas konto loomist, sisestaja rolli määramist ja ajutise parooliga sisselogimist. Kontrolliks loodud `codex-test-20261021` konto blokeeriti pärast katset. Esmase paroolivahetuse lehele lisati väljalogimise nupp.

## Praegune olek

### 22.10.2026 Railway turvaintsidendi järel

Railway teatas võimalikust keskkonnamuutujate lekkest. Testprojekti PostgreSQLi parool uuendati Railway liideses 22.10.2026; kontrolliti, et PostgreSQLi ja veebiteenuse viitemuutujad osutavad uuele paroolile. Veebiteenuse käivitatud väljalase kasutab siiski vana keskkonnamuutujate hetkeseisu: `/login` vastab HTTP 200, kuid `/api/health` vastab HTTP 503. Rakenduse andmebaasi kasutavad toimingud ei ole praegu töökindlad. Railway ei lubanud teenust uuesti juurutada ega taaskäivitamine viga kõrvaldanud. Ära esita keskkonda toimivana enne uut juurutust ja HTTP 200 tervisekontrolli.

22.10.2026 logikontrollis ei ilmnenud 1000 hiljutise veebipäringu ega 69 PostgreSQLi logikirje hulgas ilmseid kuritarvitamise märke; see ei välista volitamata ligipääsu. Railway muutujates ei olnud eraldi rakenduse API-võtit ega välise registri tunnust. Uus ainult `test` keskkonna projektivõti loodi Railway konto liideses, salvestati selle Windowsi kasutaja DPAPI-ga krüptitud faili `.cache/railway-token.dpapi` ning kontrolliti CLI kaudu. Lõikelaud puhastati. **Kaks vana projektivõtit tuleb veel Railway liideses tühistada.** Ära salvesta ega logi võtme väärtust lähtekoodi või dokumentatsiooni. Railway intsident: https://status.railway.com/incident/QH8L8B3E.

Andmete ülekandega jätka alles siis, kui uus kood on edukalt juurutatud, tervisekontroll vastab HTTP 200 ning andmebaasiühendus on taastunud. Railway 22.10.2026 11:47 UTC olekuteate järgi ei olnud Free/Trial keskkonna ehitused veel lubatud. Uut väljalaset ei ole järjekorda lisatud.

### 21.10.2026 ürituseandmete asendamine on ootel

Kasutaja kinnitas, et olemasolev Railway `test` aadress jääb avalikuks sihtkohaks. Seal olnud kaks üritust („Ylisport Hubi demo” ja „Talimängud TEST 1”) tuleb asendada kohaliku „Talimängud” ürituse andmetega. Railway kasutajakontod säilivad. Kohaliku lähteandmestiku kontrollsumma on 1 üritus, 1002 osalejat ja 240 tulemust. Pilve senised andmed (2 üritust, 1708 osalejat ja 701 tulemust) varundati faili `backups/railway-test-before-replacement-2026-10-21.json`; kohalikud lähteandmed faili `backups/pre-railway-replacement-2026-10-21.json`. Need failid sisaldavad privaatseid andmeid, on Gitist ja Railway üleslaadimisest välja jäetud ning jäävad ainult sellesse tööruumi.

Andmete ülekande proovikäik õnnestus andmebaasitehingus ja pöörati tagasi. Proovikäigu kontrollsumma oli 1 üritus, 1002 osalejat, 240 tulemust ja 5 alles jäävat pilve kasutajakontot. Kaks kohalike kasutajate ürituserolli ning üks majutuse ja üks kõrgkooli esindaja seos jäid üle kandmata, sest vastavatel kasutajatel ei ole pilves kontot. Pilve senine `kelves` konto säilib, kuid selle kahe kustutatava ürituse õigused kaovad, nagu kasutajaga kokku lepiti.

Uue koodi üleslaadimine ebaõnnestus Railway vastusega „Deploys have been paused temporarily”. Railway 21.10.2026 teenusehäire ajal on ehitused ja juurutused pausil. Seetõttu **pilve üritusi ei kustutatud ega asendatud** ja senine rakendus töötab edasi. Ajutine PostgreSQLi avalik TCP puhverserver suleti pärast proovikäiku ning kinnitati, et avatud puhverservereid pole. Ajutine Railway konto SSH võti ja kohalik võtmefail eemaldati kasutaja kinnituse järel. Edasi tegutsemise järjekord: kinnita Railway juurutuste taastumine; avalda kohalik kood ja kontrolli `/api/health` ning migratsioone; ava ainult ülekandeks ajutine andmebaasiühendus; värskenda varukoopiad ja võrdle lähteandmeid; käivita proovikäik; asenda ürituseandmed ühes tehingus; kontrolli üritust, osalejate arvu, tulemusi ja sisselogimist; sulge ajutine ühendus. Kohalik ülekande abiskript on eiratud failis `.cache/replace-railway-events.cjs` ja nõuab uue ajutise puhverserveri hosti ning porti keskkonnamuutujates `RAILWAY_DB_PROXY_HOST` ja `RAILWAY_DB_PROXY_PORT`.

GitHubiga kinnitatud Railway proovikontol oli seadistamise ajal 30 päeva või 5 dollari ulatuses proovikrediiti; järelejäänud mahtu tuleb vaadata Railwayst. Projektipõhine võti võimaldab lähtekoodi üles laadida ilma laiema CLI OAuthi ligipääsuta. Väljalase `ce2b1e4d-a49f-4e5e-a4e4-a9a71367f1a1` jõudis 21.10.2026 Railway olekusse `Active`; `/api/health` kinnitas veebiteenuse ja andmebaasi toimimist. Avaliku juuraadressi vana vaheleht on eemaldatud: `/` suunab `/login` lehele. Demoürituse tulemused, sisselogimisleht ja `/api/health` on avatud; kolm demokasutajat said pilves sisse logida. Uue konto loomine, demoürituse sisestaja rolli määramine ja ajutise parooliga esimese sisselogimise leheni jõudmine on kontrollitud. Esmast paroolivahetust ja kahe eri brauseri vahelist muudatuste sünkroonsust ei ole veel lõpuni läbi proovitud. Ära kasuta selles testkeskkonnas päris osalejate isikuandmeid enne regulaarsete varukoopiate ja taastamise kontrollimist.

## Hilisem kohalik arendus

28.10.2026 kohaliku tööpuu täiendused on [eraldi koondis](MUUDATUSED-2026-10-28.md). Neid ei ole selle dokumenteerimise käigus Railwayga võrreldud ega sinna juurutatud. Ülal olevad väljalaske tunnused ja kontrollid kirjeldavad oma töövooru, mitte praeguse kohaliku koodi automaatset avaldamist.
