# Spordiarvestus

Spordivõistluste osalejate, registreeringute, tulemuste, paremusarvestuse ja aktiivsusarvestuse keskne veebirakendus.

## Kohalik käivitus

Eeldused: Node.js 22 või uuem, pnpm ja PostgreSQL 17. Dockeriga saab andmebaasi käivitada käsuga:

```powershell
docker compose up -d database
```

Seejärel:

```powershell
Copy-Item .env.example .env.local
pnpm install
pnpm db:migrate
pnpm dev
```

Rakendus avaneb aadressil `http://localhost:3000`.

Esimese administraatori loomiseks määra vähemalt 12 märgi pikkune parool ja käivita:

```powershell
$env:ADMIN_PASSWORD = "turvaline-ajutine-parool"
pnpm db:seed-admin
```

Anonüümse näidisürituse, kolme rolli kasutajate ja avaldatud näidistulemuste loomiseks:

```powershell
$env:DEMO_PASSWORD = "turvaline-demo-parool"
pnpm db:seed-demo
```

Demo avalik aadress on `http://localhost:3000/v/demo-voistlus`; kasutajad on `demo-admin`, `demo-sisestaja` ja `demo-esindaja`.

## Kontrollid

```powershell
pnpm check
pnpm build
pnpm test:e2e
```

Funktsionaalsed nõuded on failis `outputs/nouete-vahekokkuvote-v0.2.md` ja tehniline lähteplaan failis `outputs/rakenduse-tehniline-ettevalmistus-v0.1.md`.

Käitus-, varundus- ja taastamisjuhend on failis `docs/OPERATIONS.md`; proovivõistluse kontrollnimekiri failis `docs/ACCEPTANCE-TESTS.md`. Kohaliku PostgreSQL-i puudumisel saab teha lintimise, tüübikontrolli, ühiktestid, tootmisbuildi ja andmebaasist sõltumatud brauseri suitsutestid, kuid migratsioonide ning sisselogitud tervikteekondade lõplik kontroll vajab PostgreSQL-i.

`.github/workflows/ci.yml` käivitab PostgreSQL 17-ga migratsioonid, demoandmete külvi ning administraatori, sisestaja ja kõrgkooli esindaja sisselogitud brauseritestid.
