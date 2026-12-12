# Ylisport Hubi töö jätkamine

## 12.12.2026 kohalik kontrollpunkt

Jätkatava haru, muudatuste ja kontrollide ülevaade on [12.12.2026 tööjuhises](ULEANDMINE-2026-12-12.md). Pakett liideti PR #23 kaudu GitHubi `main`-i commit'ina `10a9dbb3698dae3f79865d82066ff7879b61ee95` ning avaldati Railway productionisse juurutusega `c2916f98-5d9e-4a15-8261-e09cbc618b5b`. CI läbis; juurutus on aktiivne, migratsioonid rakendati ja tootmise tervisekontroll kinnitas rakenduse ning andmebaasi olekuks `ok`.

## Kohaliku versiooni käivitamine Windowsis

1. Kontrolli etteantud töökataloogis `git status --short --branch` ja `git branch --show-current`. Enne uut arendust käivita `git fetch origin main` ja kontrolli tulemust käsuga `git log -1 --oneline origin/main`. Kui fetch ebaõnnestub, võib olemasolevat kohalikku versiooni käivitada, kuid uue arendusharu loomine ootab edukat fetch'i.
2. Ava Docker Desktopis **Containers → ylisport-local**. Laienda rühm ja veendu, et `database-1` (PostgreSQL 17) töötab pordil `5432`. Kui olemasolev andmebaasikonteiner on peatatud, käivita see samast vaates. Kui `docker` pole PATH-is, on selle arvuti CLI asukoht `%LOCALAPPDATA%\Programs\DockerDesktop\resources\bin\docker.exe`. Kui käsukeskkonnal puudub sinna ligipääs, kasuta Docker Desktopi vaadet.
3. Proovi esmalt `http://127.0.0.1:3000/api/health`. Kui sama töökataloogi arendusserver juba töötab ja vastus on HTTP 200 koos väljadega `status: ok` ja `database: ok`, ava `http://127.0.0.1:3000`. Kui serverit pole, käivita projekti juurkataloogis `pnpm dev` ning kontrolli sama terviseaadressi. Next.js loeb käivitamisel `.env.local`-i.
4. Compose käitab andmebaasi. Next.js töötab selles kohalikus seadistuses Windowsis käsuga `pnpm dev`. Kui pnpm annab `AppData` juures vea `EPERM`, käivita käsk tavalisest kohalikust PowerShellist või kasuta käsukeskkonnas selleks ette nähtud laiendatud õigusi.

11.12.2026 kinnitas kohalik tervisekontroll HTTP 200 ning rakenduse ja andmebaasi oleku `ok`.

## Esindaja majutusvorm 11.12.2026

- Esindaja majutusvorm salvestab muudatused ainult nupu „Salvesta“ vajutamisel. Roheline õnnestumisteade on kompaktne ega suurenda vormikaarti; lisainfo ja ööbijate väljade vahe on vähendatud ning salvestusnupul puudub tume ääris.
- Osaliselt täidetud toa juures kuvatakse „Ööbijad lisamata“ ka siis, kui vähemalt ühe ööbija nimi on juba sisestatud. Täielikult nime ja sünniajaga täidetud tubade loendur jääb muutmata.
- Andmebaasimigratsiooni pole vaja. Lokaalne tüübikontroll, 225 testi ja tootmisbuild läbisid. Muudatus on harus `release/2026-12-11-representative-lodging`, mis põhineb `origin/main` commit'il `9018817808042c05683f18a5b9e9362ec4aa7929`.
- PR #20 liideti GitHubi `main`-harusse squash commit'iga `a1b6e7ed3d0b544553ebb1fb0fd4d2c91e78a9f7`. Railway productioni juurutus `e906db5a-419a-47d3-8a88-95eaf1bc44b4` on aktiivne; `/api/health` vastas `status: ok`, `database: ok`.

## Dashboardi vaated 11.12.2026

- Esindaja majutusvaates ei kuvata majutuse alusnimekirja nime ega juhendteksti. Täitmata kohtade arv asub päises enne sisestamise olekut.
- Dashboardi ajakava pealkirjad on „Järgmisena algamas“ ja „Viimati avaldatud“. Populaarsemate alade loendis kuvatakse TOP 3. Kui tulemusi pole veel avaldatud, kasutab järgmisena algavate alade loend kogu olemasolevat kaardiruumi.
- Tühjade medalitabelite teade on „Avaldatud tulemusi veel ei ole.“ Aktiivsus- ja tulemusarvestuse tühja vaate teade on „Tulemusi veel ei ole.“ Tulemusarvestuse nullsummasid ei kuvata, kui ühtegi tulemust pole.
- PR #19 liideti GitHubi `main`-harusse commit'iga `9018817808042c05683f18a5b9e9362ec4aa7929`. Muudatused sisalduvad PR #20 järgses productioni versioonis; juurutuse ja tervisekontrolli andmed on [avaldamise töövoos](AVALDAMISE-TOOVOOG.md#11122026-dashboardi-vaadete-parandused).

## Kohalik turvauuendus 11.12.2026

- Haru `security/2026-12-11-next-zod` põhineb GitHubi main-haru commit'il `a5abe67880ba03f1ef0320136fa26602c3bbc7a4`. Uuendus on kohalik, avaldamine käib kasutaja korraldusel.
- Next.js ja eslint-config-next on versioonil 16.5.1 ning Zod versioonil 4.6.7. Kohalik lint, tüübikontroll, 225 testi, tootmisbuild ja tervisekontroll läbisid. Sõltuvusauditis jäi kaks kõrget ja üks keskmine hoiatus teiste kaudsete sõltuvuste kohta.
- Registreerimisnimekirjade sisselogimiseta jagamislingid on teadlikult avalikud. Railway productioni viimane rakenduse commit on `369a27dc085283857ced8f0aaf150c72734b1261` ja juurutus `b4df5645-23fe-4f2d-8f66-82d29bdc65b8`.

## Väljalase 11.12.2026

- **Esindaja ülevaade.** Saabuvate ja möödunud tähtaegade loendid hõlmavad registreerimist, majutust ning väärtusliku osaleja valimist. Täidetud loendur on roheline ja täitmata kollane. Osaluste kaardil kuvatakse keskmine kõigi kooli osalejate kohta.
- **Majutus ja ürituse seaded.** Majutuse tähtaega saab muuta eraldi vormis ning väärtusliku osaleja tähtaega ürituse üldandmetes. Need tähtajad on meeldetuletused. Majutuse sisestust juhib avamisnupp ja väärtusliku osaleja valimist senised ürituse lukustamise reeglid. Kuupäeva- ja kellaajaväljad kasutavad ühiseid komponente.
- **Arveldamine.** Administraator näeb kõrgkoolide hetkeseisu ja laekumise vahet. Kooli nime alt avanevad majutus, individuaalosalused ja võistkonnad. Ühise hinna või alahindade valik on individuaal- ja võistkonnaaladel eraldi. Majutus kasutab majutusvaate lõpphindu. Laekunud summa sisestatakse käsitsi. Kui registreeritud ala hind on määramata, jääb kooli lõplik vahe hinna seadmiseni kuvamata.
- **Üldtulemused.** Üldaktiivsuse punktid saab välja lülitada. Aktiivsusarvestuse tabel ja menüü jäävad alles, punktiveerg peidetakse ka ekspordis. Avalikes individuaalse aktiivsuse ja poodiumite TOP-ides kuvatakse kooli logo või logo puudumisel täisnimi.
- **Andmebaas.** Migratsioonid 0048–0051 lisavad majutuse kuupäeva ja kellaaja, väärtusliku osaleja valimise tähtaja ning arvelduse hinnad ja laekumised. Vaata [avaldamise töövoogu](AVALDAMISE-TOOVOOG.md).

[PR #17](https://github.com/JackAvikso/ylisport-hub/pull/17) liideti GitHubi main-harusse. Avaldatud commit on `369a27dc085283857ced8f0aaf150c72734b1261`. Railway productioni juurutus `b4df5645-23fe-4f2d-8f66-82d29bdc65b8` lõppes edukalt. Üksikasjad on [avaldamise töövoos](AVALDAMISE-TOOVOOG.md#11122026-tähtajad-arveldamine-ja-tulemuste-vaated).

## Hetkeseis 09.12.2026

- Aktiivne lähtekoht on GitHubi `main`. Rakenduse aktiivsuslogode taastamine liideti `main`-i commit'iga `887fbc246707e0d845791472b491180d44661465`; see oli dokumentatsiooni üleandmise alustamise hetkel uusim rakenduse commit.
- Railway **Ylisport Hub Live / production / ylisport-hub** kasutab edukat juurutust `44be1ff2-5f65-4acc-be39-fa706d1c642c`. `/api/health` vastas `status: ok`, `database: ok`; `/v/ylipall/aktiivsus` vastas HTTP 200.
- Avaliku aktiivsusvaate HTML-is kontrolliti 12 logo-only elementi ja 0 koolinime kõrvalteksti. See vastab kohalikule vaatele: logo kuvatakse ilma nime kõrvaltekstita; logo puudumisel kasutatakse nime.
- Põhjus oli PR #12 muudatus, mis eemaldas aktiivsustabelist logod ja näitas koolinimesid. PR #14 taastas logovaate; CI käivitused `48168274840` ja `48168232751` läbisid. Dokumentatsiooni PR #15 liideti commit'iga `c8ed11fa5c2616485eb4cb96c42ed6620e96967d`; CI käivitused `48171007032` ja `48170966895` läbisid.
- Rakenduse muudatus on lõpetatud ja Railway juurutus pole pooleli. Käesolev dokumentatsiooni üleandmiskanne on eraldi dokumentatsiooni PR-is. Järgmise arenduse lähtepunkt on värske `main`; Railway avalda alles kasutaja korraldusel vastavalt [avaldamise töövoole](AVALDAMISE-TOOVOOG.md).

## Ajalooline checkpoint 08.12.2026

Järgmine kirjeldus dokumenteerib algse kohaliku checkpoint'i. See pole enam avaldamata pakett: dashboardi, tulemuste ja aktiivsusarvestuse töö ning hilisemad parandused on avaldatud ja loetletud allpool. Töökataloog oli `C:/Users/Martin/Documents/Codex/2026-12-07/t/work/ylisport-release-2026-12-07`, algne haru `checkpoint/2026-12-08-dashboard` ja lähtecommit `ef11d4c`.

## Algse checkpointi muudatuste kirjeldus (ajalooline)

- **Ühine dashboard.** Haldusülevaade ja jagatud link renderdavad sama `SharedEventOverview` komponenti. Ülal on neli mõõdikut, keskel aktiivsus- ja tulemusarvestus ning paremal kuni viis järgmisena algavat ala, kolm viimati avaldatud ala ja viis populaarseimat ala. Individuaalsed TOP 3 kaardid on all. Parem veerg joondub ülemise ja alumise kaardiga. Ainult avalik link mahutab vaate 16:9 teleekraani raami, haldusvaade kasvab sisu järgi ja administraator saab teadaannet muuta.
- **Avaldamise edenemine.** „Avaldatud tulemusi“ loeb esialgse või lõpliku avaldamisega ala ühe korra. Kõigi alade avaldamisel on edenemine 100%. Riba on avaldatud aladel roheline, sisestamisel kollane ja muudel avaldamata aladel punane. „Puudu“ on teiste loendurite kõrval.
- **Avalikud arvestustabelid ja link.** Tulemus- ja aktiivsusarvestus kuvavad kooli logo või logo puudumisel lühendit. Ürituse seadete kopeeritav tulemuste link on üritusepõhine, näiteks `/v/ylipall`.
- **Majutus.** „Korras“ lahter on kogu kooli ridade ulatuses ühendatud ja keskele joondatud. „Määramata“ rühmal on samuti märkeruut ning kontrollimata ridade filter arvestab seda. Hiirega peale liikudes tõstetakse kogu rühm esile. „Ava sisestamine“ ja „Muuda ürituse kõrgkoole“ on sama stiiliga. Kuva ja Exceli nimed on „Maja 1 (Sportland)“ ning „Maja 2 (Tartu Ülikool)“.

Kohalik pakett ei sisalda uut andmebaasimigratsiooni. Avaliku vaate kohalik aadress on `http://127.0.0.1:3002/dashboard/ylipall`. Ylipalli 16:9 mõõte ja kolme hiljutise avaldamise mahtumist kontrolliti Chromiumis 720p, 1080p ja 4K suuruses. Kontrollitud andmetes polnud algavaid alasid. Sisselogitud haldusülevaadet samas brauserikontrollis eraldi läbi ei käidud.

Kohalik lint, 225 testi ning tootmisbuild koos tüübikontrolliga läbisid. Testikomplektis jäeti 35 testi vahele.

## GitHub ja Railway production (ajalooline snapshot 08.12.2026)

- GitHubi repositoorium on `JackAvikso/ylisport-hub`. Viimane kontrollitud `main` on `a8592485334ed75dc4ce4d6261f02ae7ee8d275a`.
- Railway project on **Ylisport Hub Live**, keskkond **production**, teenus **ylisport-hub**. Viimane aktiivne juurutus `67b8ce06-a090-495e-bf54-81d65f3522ac` kasutab rakenduse commit'i `7365ab4`. See sisaldab rektori topeltpunkte, migratsiooni 0047 ja teadaannete eelmist kujundusuuendust. Tervisekontroll kinnitas teenuse ja andmebaasi olekuks `ok`.
- Ülal kirjeldatud kohalik pakett on ootel nii GitHubis kui Railwayl. Jätka kohalikul harul. Kui kasutaja palub avaldada, järgi [avaldamise töövoogu](AVALDAMISE-TOOVOOG.md) ja kontrolli enne sihtkeskkonda ning GitHubi automaatkontrolle.

## 08.12.2026 avaldamine

- PR #9 liideti GitHubi `main`-i squash merge'iga. Avaldatud `main` commit: `b490ffb14e7d8422d4b253327399b3970537fed4` (sisaldab muudatuste commit'i `ef11d4c3db6d721a43aadaa3b181271fc33706ed`).
- PR-i ja push'i GitHub Actions CI käivitused `48154205996` ja `48154113352` lõppesid mõlemad edukalt.
- Railway **Ylisport Hub Live / production / ylisport-hub** juurutus `55084aa6-da6c-4c31-9b84-d385c943bffb` jõudis olekusse `SUCCESS`.
- `https://ylisport-hub-production.up.railway.app/api/health` vastas `status: ok`, `database: ok`. Avalik `/dashboard/ylipall` vastas HTTP 200.

## 08.12.2026 spordialade tulemuste logovaade

- Individuaalsete ja võistkondlike spordialatulemuste tabelites kuvatakse olemasoleva kõrgkooli logo korral ainult logo. Logo puudumisel kuvatakse kõrgkooli täisnimi.
- Muudatus ei vaja andmebaasimigratsiooni.
- PR #10 liideti `main`-i squash merge'iga. Avaldatud `main` commit: `b5a8a9410e468f2af36cd558e4e03cc1996a3f2d` (muudatuste commit `e7a97c9f7ddb09075ed75606333e8cb08f54bdc7`). PR-i ja push'i CI käivitused `48159595469` ja `48159546802` läbisid.
- Railway **Ylisport Hub Live / production / ylisport-hub** juurutus `bd7ffbdd-7adc-4de1-9b89-371e8ac32844` jõudis olekusse `SUCCESS`. `/api/health` vastas `status: ok`, `database: ok`; `/v/ylipall` vastas HTTP 200.

## 08.12.2026 aktiivsusarvestuse nimekuva

- Avalikus kõrgkoolide aktiivsusarvestuses kuvatakse kõrgkooli täisnimi ilma logota, vastavalt kohaliku vaate soovitud kujule.
- Andmebaasimigratsiooni pole vaja.
- PR #12 liideti `main`-i squash merge'iga: `f59832949dfde8647cfd1944eff371be4b9dbf57` (muudatuste commit `4de7da3186929132a511c085265278af3b0e6e64`). CI käivitused `48164820309` ja `48164772326` läbisid.
- Railway juurutus `9fd5827b-2e20-4fcf-b93d-36e0c594320d` jõudis olekusse `SUCCESS`. `/api/health` vastas `status: ok`, `database: ok`. `/v/ylipall/aktiivsus` vastas HTTP 200 ning selle tabelis oli 12 koolinime ja 0 logopilti.

## 08.12.2026 taastatud aktiivsusarvestuse logovaade

- Avalikus aktiivsusarvestuses kuvatakse kõrgkooli logo ilma nime kõrvaltekstita, vastavalt kohalikus vaates kasutatud kujule. Logo puudumisel kasutatakse kõrgkooli lühinime või täisnime.
- Andmebaasimigratsiooni pole vaja.
- PR #14 liideti main-i squash merge'iga: 887fbc246707e0d845791472b491180d44661465 (muudatuste commit c8833a2910d7171788445bc9e81cde4fa6000352). PR-i ja push'i CI käivitused 48168274840 ja 48168232751 läbisid.
- Railway **Ylisport Hub Live / production / ylisport-hub** juurutus 44be1ff2-5f65-4acc-be39-fa706d1c642c jõudis olekusse SUCCESS. /api/health vastas status: ok, database: ok; /v/ylipall/aktiivsus vastas HTTP 200 ning selle HTML-is oli 12 logo-only elementi ja 0 koolinime kõrvalteksti.

## 12.12.2026 dashboardi avaldamise animatsioon

Dashboardi kliendikontekst vabastab muutused järjekorras: Viimati avaldatud, tulemusarvestus, aktiivsusarvestus, individuaalsed TOP 3 tabelid ja KPI-riba. Etapp ootab oma animatsioonide lõppu kuni 10 sekundit. Etappide vahel on 250 ms paus. Muutusteta etapid jäetakse vahele ning ootel värskendustest säilib uusim. Esmalaadimisel ja vähendatud liikumise korral kuvatakse lõppseis kohe.

Arendusvaates /dashboard/ylipall?proov=1 käivitab üks nupp kogu jada näidisandmetega. Mõlemas koolitabelis muudab proov kuni kaheksa kooli järjestust. TOP 3 kohanool paikneb kohamärgi järel ja nimi lüheneb vajadusel ellipsiga. Aktiivsusarvestuse kerimisriba on peidetud ning populaarseimate alade nimed on heledad.

Väljalase sisaldab kohaliku kontrollpunkti migratsiooni 0052. See lisab vaikimisi väljas oleva esindaja arveldusvaate lüliti.

PR #23 liideti `main`-i squash merge'iga: `10a9dbb3698dae3f79865d82066ff7879b61ee95`. GitHub Actions PR-i ja push'i kontrollid läbisid; ühikutestides läbis 225 testi ja 35 jäeti vahele. Railway **Ylisport Hub Live / production / ylisport-hub** juurutus `c2916f98-5d9e-4a15-8261-e09cbc618b5b` jõudis olekusse `Active`. Juurutuse käivituskäsk rakendas migratsioonid `node scripts/migrate-runtime.mjs` kaudu, sh väljalaskes oleva migratsiooni `0052_representative_billing_visibility.sql`.

Pärast juurutust vastas [`/api/health`](https://ylisport-hub-production.up.railway.app/api/health) `status: ok` ja `database: ok`. Avalik [dashboard](https://ylisport-hub-production.up.railway.app/dashboard/ylipall) ning [tulemuste vaade](https://ylisport-hub-production.up.railway.app/v/ylipall) laadisid. Railway automaatjuurutus jäi väljalülitatuks.
