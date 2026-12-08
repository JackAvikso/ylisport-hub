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
