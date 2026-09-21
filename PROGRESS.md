# Edenemislogi

## Hetkeseis

- Aktiivne kontrollpunkt: 2 – osalejate Exceli import, vigade aruanne ja haldus. Kontrollpunkti 1 kood on valmis, kuid päris PostgreSQL-i läbivtest ootab selles arvutis Dockeri/PostgreSQL-i olemasolu.
- Funktsionaalsed ja tehnilised nõuded on kinnitatud.
- Püsiv arenduseesmärk ja tunnine jätkamiskontroll on aktiivsed.
- Keskkonnas on Node.js 24 ja Codexi komplekti kuuluv pnpm.
- Docker ei ole hetkel süsteemi käsureal leitav; Docker Compose'i fail on loodud ning rakenduse puhas domeeniloogika ja kasutajaliides on testitavad enne Dockeri paigaldamist.

## Järgmised sammud

1. Lisada osaleja kustutamise mõju individuaal- ja võistkonnaosalustele ning selge kinnituse töövoog.
2. Lisada aktiivse spordiala luku ning avaldatud/lõplike tulemuste mõju kontroll osaleja muutmisel.
3. Lisada suure impordi ja duplikaatide teenusetaseme integratsioonitestid.
4. Jätkata spordialade seadistamise kontrollpunktiga.

## Kontrollitud tulemused

- Dokumentide olemasolu ja pealkirjad kontrollitud 21.09.2026.
- Next.js 16 / React 19 / TypeScript 6 projektialus paigaldatud.
- PostgreSQL-i 16 tabeliga algskeem ja migratsioon `drizzle/0000_steady_robin_chapel.sql` genereeritud.
- Paremuspunktide skaala, jagatud kohtade, käsitsi kohtade ja koolide punktide 17 automaattesti läbivad.
- ESLint ja TypeScripti kontroll läbivad vigadeta.
- Next.js tootmisbuild kompileerub ja genereerib avalehe ning tervisekontrolli API.
- Docker Compose'i PostgreSQL 17 teenus ja rakenduse mitmeetapiline Dockerfile loodud; käivitust ei saanud selles arvutis veel kontrollida, sest Docker pole paigaldatud.
- Argon2id parooliräsimine, 12-tunnised serverisessioonid, turvaline sessiooniküpsis ja kohustuslik esmase parooli vahetus lisatud.
- Rollide õiguste maatriks ning üritusepõhine ligipääsu kontroll lisatud.
- Süsteemiadministraatori kasutajakontode loomisvaade ja ajutise parooli töövoog lisatud.
- Ürituse loomine, ürituste nimekiri ja ürituse töölaud lisatud; loomine salvestab auditikirje.
- Kontrollpunkti 1 vaheversioon: 29 testi, lint ja tüübikontroll läbivad ning 9 Next.js marsruudi tootmisbuild valmib.
- Kasutaja blokeerimine, sessioonide lõpetamine, ajutise parooli lähtestamine ja kontotoimingute audit lisatud.
- Üritusepõhiste administraatori, sisestaja ja ühe kõrgkooliga seotud esindaja rollide määramine lisatud.
- Ürituse auditivaade ning kasutajanime ja võrguaadressi põhine 5 katse / 15 minuti sisselogimispiirang lisatud.
- Osalejate vormindatud Exceli näidisfail ning päiste, M/N soo, kohustuslike väljade ja duplikaatide kontroll lisatud.
- Import säilitab vigased ja korduva ID-ga read; osalejaandmete skeem lubab neid enne parandamist talletada.
- Osalejate leht toetab otsingut, veafiltrit, 50-realisi lehti ja administraatori parandamist; sisestaja näeb andmeid kirjutuskaitstult.
- Hetkeseis: 36 testi, lint ja tüübikontroll läbivad ning 13 Next.js marsruudi tootmisbuild valmib.
