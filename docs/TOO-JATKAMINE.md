# Ylisport Hubi töö jätkamine

Seis fikseeritud 08.12.2026. Töökataloog on `C:/Users/Martin/Documents/Codex/2026-12-07/t/work/ylisport-release-2026-12-07`. Kohalik haru on `checkpoint/2026-12-08-dashboard`. See haru sisaldab avaldamata töö tervikpaketti ja algab GitHubi `main` seisust `a859248` (PR #8).

## Avaldamata kohalik pakett

- **Ühine dashboard.** Haldusülevaade ja jagatud link renderdavad sama `SharedEventOverview` komponenti. Ülal on neli mõõdikut, keskel aktiivsus- ja tulemusarvestus ning paremal kuni viis järgmisena algavat ala, kolm viimati avaldatud ala ja viis populaarseimat ala. Individuaalsed TOP 3 kaardid on all. Parem veerg joondub ülemise ja alumise kaardiga. Ainult avalik link mahutab vaate 16:9 teleekraani raami, haldusvaade kasvab sisu järgi ja administraator saab teadaannet muuta.
- **Avaldamise edenemine.** „Avaldatud tulemusi“ loeb esialgse või lõpliku avaldamisega ala ühe korra. Kõigi alade avaldamisel on edenemine 100%. Riba on avaldatud aladel roheline, sisestamisel kollane ja muudel avaldamata aladel punane. „Puudu“ on teiste loendurite kõrval.
- **Avalikud arvestustabelid ja link.** Tulemus- ja aktiivsusarvestus kuvavad kooli logo või logo puudumisel lühendit. Ürituse seadete kopeeritav tulemuste link on üritusepõhine, näiteks `/v/ylipall`.
- **Majutus.** „Korras“ lahter on kogu kooli ridade ulatuses ühendatud ja keskele joondatud. „Määramata“ rühmal on samuti märkeruut ning kontrollimata ridade filter arvestab seda. Hiirega peale liikudes tõstetakse kogu rühm esile. „Ava sisestamine“ ja „Muuda ürituse kõrgkoole“ on sama stiiliga. Kuva ja Exceli nimed on „Maja 1 (Sportland)“ ning „Maja 2 (Tartu Ülikool)“.

Kohalik pakett ei sisalda uut andmebaasimigratsiooni. Avaliku vaate kohalik aadress on `http://127.0.0.1:3002/dashboard/ylipall`. Ylipalli 16:9 mõõte ja kolme hiljutise avaldamise mahtumist kontrolliti Chromiumis 720p, 1080p ja 4K suuruses. Kontrollitud andmetes polnud algavaid alasid. Sisselogitud haldusülevaadet samas brauserikontrollis eraldi läbi ei käidud.

Kohalik lint, 225 testi ning tootmisbuild koos tüübikontrolliga läbisid. Testikomplektis jäeti 35 testi vahele.

## GitHub ja Railway production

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
