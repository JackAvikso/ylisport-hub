# Edenemislogi

## Hetkeseis

- Aktiivne kontrollpunkt: 1 – üritused, kontod, sessioonid, rollid ja audit.
- Funktsionaalsed ja tehnilised nõuded on kinnitatud.
- Püsiv arenduseesmärk ja tunnine jätkamiskontroll on aktiivsed.
- Keskkonnas on Node.js 24 ja Codexi komplekti kuuluv pnpm.
- Docker ei ole hetkel süsteemi käsureal leitav; Docker Compose'i fail on loodud ning rakenduse puhas domeeniloogika ja kasutajaliides on testitavad enne Dockeri paigaldamist.

## Järgmised sammud

1. Lisada paroolide räsimine, sessioonid ja serveripoolne rollikontroll.
2. Lisada ürituse loomise ning valimise töövoog.
3. Lisada auditikirjete teenus ja esimene administraatori töövaade.
4. Katsetada esimene autentimise ja ürituse halduse läbiv rada.

## Kontrollitud tulemused

- Dokumentide olemasolu ja pealkirjad kontrollitud 21.09.2026.
- Next.js 16 / React 19 / TypeScript 6 projektialus paigaldatud.
- PostgreSQL-i 16 tabeliga algskeem ja migratsioon `drizzle/0000_steady_robin_chapel.sql` genereeritud.
- Paremuspunktide skaala, jagatud kohtade, käsitsi kohtade ja koolide punktide 17 automaattesti läbivad.
- ESLint ja TypeScripti kontroll läbivad vigadeta.
- Next.js tootmisbuild kompileerub ja genereerib avalehe ning tervisekontrolli API.
- Docker Compose'i PostgreSQL 17 teenus ja rakenduse mitmeetapiline Dockerfile loodud; käivitust ei saanud selles arvutis veel kontrollida, sest Docker pole paigaldatud.
