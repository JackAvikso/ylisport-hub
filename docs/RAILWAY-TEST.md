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

GitHubiga kinnitatud Railway proovikontol oli seadistamise ajal 30 päeva või 5 dollari ulatuses proovikrediiti; järelejäänud mahtu tuleb vaadata Railwayst. Projektipõhine võti võimaldab lähtekoodi üles laadida ilma laiema CLI OAuthi ligipääsuta. Väljalase `ce2b1e4d-a49f-4e5e-a4e4-a9a71367f1a1` jõudis 21.10.2026 Railway olekusse `Active`; `/api/health` kinnitas veebiteenuse ja andmebaasi toimimist. Avaliku juuraadressi vana vaheleht on eemaldatud: `/` suunab `/login` lehele. Demoürituse tulemused, sisselogimisleht ja `/api/health` on avatud; kolm demokasutajat said pilves sisse logida. Uue konto loomine, demoürituse sisestaja rolli määramine ja ajutise parooliga esimese sisselogimise leheni jõudmine on kontrollitud. Esmast paroolivahetust ja kahe eri brauseri vahelist muudatuste sünkroonsust ei ole veel lõpuni läbi proovitud. Ära kasuta selles testkeskkonnas päris osalejate isikuandmeid enne regulaarsete varukoopiate ja taastamise kontrollimist.
