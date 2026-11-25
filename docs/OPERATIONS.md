# Käitus-, varundus- ja taastamisjuhend

## Esmane käivitus

1. Paigalda Node.js 22+, pnpm, PostgreSQL 17 või Docker Desktop.
2. Kopeeri `.env.example` failiks `.env.local` ja loo vähemalt 32 märgi pikkune `SESSION_SECRET`.
3. Käivita `docker compose up -d database`, `pnpm install` ja `pnpm db:migrate`.
4. Loo esimene administraator: määra `ADMIN_PASSWORD` ning käivita `pnpm db:seed-admin`.
5. Käivita `pnpm dev`; tootmises kasuta `pnpm build` ja `pnpm start` või projekti `Dockerfile`-i.

Anonüümse demo loomiseks määra vähemalt 12 märgi pikkune `DEMO_PASSWORD` ja käivita `pnpm db:seed-demo`. Olemasoleva demo teadlikuks taasloomiseks määra lisaks `ALLOW_DEMO_RESET=yes`.

`DATABASE_POOL_MAX` määrab ühe rakenduseksemplari PostgreSQL-i ühenduste ülempiiri (vaikimisi 20, lubatud 1–50). Mitme rakenduseksemplari korral jäta nende ühenduste summa koos haldusvaruga alla PostgreSQL-i `max_connections` väärtuse.

21.10.2026 töövooru uuenduse korral tee olemasolevast andmebaasist varukoopia ja käivita enne rakenduse uut versiooni `pnpm db:migrate`. Migratsioonid `0018`–`0022` lisavad ürituse kustutamise seoste parandused, üldised veateated, aktiivsusarvestuse osalejate alampiiri, sponsorite majutuse ja autasustamise ülevaatusmärgid. Kontrolli pärast migratsiooni olemasolevate ürituste ja osalejate arvu ning ava vähemalt üks majutuse ja avalike tulemuste vaade. Migratsioonide failide olemasolu hoidlas ei tõenda, et need oleks sihtandmebaasis juba rakendatud.

22.10.2026 lisatud migratsioon `0024` salvestab eraldi autasustamise lõpetamise aja. Olemasolevad autasustamise ülevaatusmärked jäävad olekusse „Valmis autasustamiseks”. Enne migratsiooni tee andmebaasist varukoopia; kohalik kontrollkoopia on `backups/local-before-award-status-2026-10-22.dump`.

## Varundamine

- Tee vähemalt üks PostgreSQL-i custom-formaadis varukoopia ööpäevas.
- Võistluspäeval kasuta teenusepakkuja punkttaastet (PITR) või piisavalt sagedast WAL-arhiveerimist.
- Säilita päevakoopiaid vähemalt 30 päeva ning tee lõpetatud üritusest eraldi lõpparhiiv.
- Näide: `powershell -File scripts/backup.ps1 -OutputFile backups/ylisport-hub-2026-10-10.dump`.

## Taastamine

Taasta esmalt eraldi tühja testandmebaasi. Kontrolli migratsioonitabelit, kasutajate sisselogimist, ürituste arvu, avalikke tulemusi ja juhuslikult valitud Exceli/PDF-i eksporti. Alles seejärel tee vajaduse korral tootmistaaste.

Näide: `powershell -File scripts/restore.ps1 -InputFile backups/ylisport-hub-2026-10-10.dump -ConfirmRestore`.

## Tervisekontroll ja seire

- Rakenduse kontrollpunkt on `/api/health`; see teeb päringu PostgreSQL-i ning vastab andmebaasi tõrke korral HTTP 503-ga.
- Jälgi HTTP 5xx vastuseid, andmebaasi ühendusi, kettaruumi, varukoopia vanust ja vastuseaegu.
- Häirepiirid: tervisekontroll ebaõnnestub kaks korda järjest, varukoopia on üle 26 tunni vana või avaliku lehe p95 vastus ületab 2 sekundit.
- Pärast taastamist või väljalaset käivita `pnpm check`, `pnpm build` ja PostgreSQL-i olemasolul `pnpm test:e2e`.
- Avaliku vaate koormusprooviks määra `LOAD_URL`, vajadusel `LOAD_REQUESTS` ja `LOAD_CONCURRENCY`, seejärel käivita `pnpm test:load`. Ära suuna koormustesti kolmanda osapoole ega tootmisteenusele ilma selle omaniku loata.
- Suure individuaalse aktiivsuse ekspordi kontrolliks käivita `pnpm test:report-load`. 2000 osaleja ja 50 kategooria sünteetiline proov kasutab PDF-i loomisel märkimisväärselt mälu; tootmisrakendusele eralda vähemalt 1 GB, soovitatavalt 2 GB muutmälu ning genereeri lõpp-pakett väljaspool avaliku vaate tipukoormust.

## Kohaliku versiooni täiendused 28.10.2026

Kohaliku tööpuu migratsioonid ulatuvad failini `0030_graceful_spirit.sql`. Migratsioonid 0025–0030 käsitlevad kõrgkoolide alusnimekirja, logosid, võistkonnapiiranguid ja finaali. Täpne loend: [muudatuste koond](MUUDATUSED-2026-10-28.md). Faili olemasolu ei kinnita selle rakendamist mõnes teises andmebaasis.

- Praegu arendatakse ainult lokaalselt. Railway olekut ei tohi tuletada kohalikust lähtekoodist ega tervisekontrollist.
- Enne migratsiooni kontrolli andmebaasi sihtaadressi ja tee varukoopia. Ära väljasta ühenduse saladusi logidesse ega dokumentatsiooni.
- Avaldamise eel kontrolli sihtkeskkonna rakendatud migratsioone, tootmisbuildi, skeemi ühilduvust ning [vastuvõturadu](ACCEPTANCE-TESTS.md). Demoandmete külv pole migratsiooni osa.
- Tulemuste automaatsalvestuse jaoks säilivad muutmislukud ja optimistlik versioonikontroll. Serveri salvestusviga ei tohi kasutajaliideses muutuda edukaks teateks.
- Avaliku tulemuse leht loeb avaldamise kontrolli järel jooksvaid kirjeid. Snapshot-välja olemasolu ei tähenda eraldi avaliku versiooni lugemist; muutev töövoog peab enne tulemuse muutmist avaliku oleku eemaldama.
- Finaaliandmete varundus hõlmab `sports.has_final_round`, `results.final_qualified` ja `results.final_result` veerge koos tavapäraste eelvoorutulemuste ja osalustega.

## E-post ja parooli taastamine (28.10.2026)

Migratsioon 0031 lisab e-postiga kontod ja ühekordsed paroolilingid. Kohalik MAIL_MODE=local ei saada päris kirju. SMTP, vanade kontode ülemineku ja testpostkasti juhend: [KASUTAJAD-JA-PAROOLID.md](KASUTAJAD-JA-PAROOLID.md).

### Ürituse lugemis- ja autasustamisrollid

Migratsioon `0032_open_shotgun.sql` lisab PostgreSQL `event_role` enumisse `awarder` ja `director`. Rakenda enne neid rolle kasutava versiooni käivitamist. Olemasolevaid rolliseoseid ei muudeta. 28.10.2026 rakendatud ainult lokaalselt; Railway migratsioon ja juurutus on tegemata. Rollide kasutusjuhis: `docs/KASUTAJAD-JA-PAROOLID.md`.
