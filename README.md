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

## Kontrollid

```powershell
pnpm check
pnpm build
```

Funktsionaalsed nõuded on failis `outputs/nouete-vahekokkuvote-v0.2.md` ja tehniline lähteplaan failis `outputs/rakenduse-tehniline-ettevalmistus-v0.1.md`.

