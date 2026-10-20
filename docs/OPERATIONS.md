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
