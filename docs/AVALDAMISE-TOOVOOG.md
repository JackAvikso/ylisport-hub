# Kohaliku arenduse ja avaldamise kokkulepe

## 12.12.2026 kohalik pakett ja Railway seis

Kasutaja andis 12.12.2026 korralduse avaldada kohaliku paketi muudatused GitHubi ja Railway productionisse. Värskeim alus on `origin/main` commit `66d00f5699f9c840706c78f1de65b81ea268670a` (PR #22); avaldamise tulemus, PR/CI ning juurutuse tunnused lisatakse [üleandmisjuhisesse](ULEANDMINE-2026-12-12.md). Pakett sisaldab migratsiooni 0052, mis lisab esindaja arveldusvaate lüliti (vaikimisi väljas).

Viimati teadaolev aktiivne juurutus on `ce8102af-ca7c-49e7-beb9-a31130c10434` projektis **Ylisport Hub Live / production / ylisport-hub**. See läks üles pärast GitHubi PR #21 liitmist (`5a53faa11bc00af557a5129c5eae208fd95ba2cb`). Tookord olid `/api/health` olekud `status: ok` ja `database: ok`. Kasutaja lülitas seejärel GitHubi automaatjuurutuse välja. Enne iga PR-i liitmist kontrolli CI-d ning Railway teenuse **Settings → Source** vaates teadet „Auto deploy is disabled“. Hoia see väljas. Productioni avaldamine eeldab eraldi selget korraldust.

## 11.12.2026 esindaja majutusvormi parandus

- Esindaja majutusvormi salvestus käivitub ainult nupu „Salvesta“ vajutamisel. Kompaktne õnnestumisteade ei kasvata vormikaarti; vähendati väljade vahesid ja eemaldati salvestusnupu tume ääris.
- Osaliselt täidetud tubades kuvatakse „Ööbijad lisamata“ ka siis, kui vähemalt üks nimi on olemas. Andmebaasimigratsiooni pole vaja.
- Kohalikud kontrollid: `pnpm typecheck`, `pnpm test` (225 testi läbis, 35 vahele jäetud) ja `pnpm build` läbisid. PR #20 liideti GitHubi `main`-harusse squash commit'iga `a1b6e7ed3d0b544553ebb1fb0fd4d2c91e78a9f7`; PR-i kontrollid läbisid.
- Railway **Ylisport Hub Live / production / ylisport-hub** juurutus `e906db5a-419a-47d3-8a88-95eaf1bc44b4` jõudis olekusse `Active` ning kasutab commit'i `a1b6e7ed3d0b544553ebb1fb0fd4d2c91e78a9f7`.
- `/api/health` vastas `status: ok`, `database: ok`. Productioni juurutus ja tervisekontroll kinnitati 11.12.2026.

## Kehtiv töövoog

1. **Alusta GitHubi `main`-harust.** Too privaatsest repositooriumist `JackAvikso/ylisport-hub` värske `main` ja alusta muudatust selle seisu pealt. Säilita olemasolevad kohalikud muudatused ja seaded.
2. **Tee ja testi muudatused lokaalselt.** Kasuta kohalikku andmebaasi ning kontrolli muudetud töövoogu. Enne avaldamist vaata üle ka tüübikontroll ja tootmisbuild. GitHubi pull request’i `main`-harusse liitmisel kontrolli, et selle automaatsed kontrollid oleksid läbinud.
3. **Avalda live’i alles kasutaja selge kinnituse järel.** Juuruta kontrollitud versioon Railway projekti **Ylisport Hub Live** keskkonda `production`. Kontrolli pärast juurutamist teenuse olekut ja muudetud töövoogu ning märgi dokumentatsiooni GitHubi commit ja Railway juurutus.

29.10.2026 andis kasutaja korralduse luua uus tühi Railway live-keskkond ilma kohalike ürituste ja osalejate andmeid üle kandmata.

## Ajalooline ooteloleku märge 26.11.2026

Allpool loetletud tööde seis oli selline 26.11.2026. Hilisemad avaldamised ja 09.12.2026 seis on kirjas selle faili lõpu kuupäevastatud kannetes.

26.11.2026 seisuga olid järgmised muudatused töökopias ja ootasid kasutaja kinnitust. See on ajalooline seis, mitte praeguse avaldamisoleku kirjeldus.

- Avalik dashboard värskendab andmeid iga 10 sekundi järel. Kohalikus demorakenduses kontrolliti andmete uuenemist ilma käsitsi värskendamata.
- Avalik tulemusarvestus kuvab „Lõplikud tulemused”, kui kõigi alade tulemused on lõplikuna avaldatud. Kohalikult kontrolliti tulemus- ja aktiivsusarvestuse lõplikku ning esialgset olekut.
- Tulemuste loendi tumedas vaates on reanumbrid, avaldamisolek ja alade kirjeldused heledamad. Värvikontrast kontrolliti arvutusega.
- Kohaliku arenduse ja avaldamise töövoog on kirjas siin juhendis ning failis `AGENTS.md`.

## Sihtkeskkonnad

- **Ainult lokaalselt (arendusmuudatuste vaikevalik):** kood, vajalikud migratsioonid ja kontrollid tehakse kohalikus töökataloogis. Railway teenust ega selle andmebaasi ei muudeta ilma eraldi avaldamiskorralduseta.
- **Avalda Railway live-keskkonda:** eraldi kasutajakorralduse järel juuruta projekti **Ylisport Hub Live** (`0db1d725-979f-4385-a23a-12ecb3ec96a0`) keskkonda `production`. Veebiteenus on `ylisport-hub`, andmebaas on uus PostgreSQL ja aadress on `https://ylisport-hub-production.up.railway.app/`. Kohalikud üritused ja osalejad jäid kohalikku andmebaasi.

29.10.2026: live-rakendus juurutati ning uus tühi andmebaas migreeriti. `/api/health` vastas HTTP 200 ja näitas `database: ok`. Esimene süsteemiadministraator `admin` loodi ühekordse käsuga; esimesel sisselogimisel nõutakse parooli vahetamist. Ajutine algparool asub ainult kohalikus failis `tmp/live-admin-initial.txt`, mis on Gitist ja juurutusest välistatud. Pärast parooli vahetamist tuleb see fail kustutada. Kolm ajutist Railway projektivõtit ja ajutine SSH võti eemaldati kontolt. Vana projekt **Ylisport Hub test** saadeti kustutamisele; Railway hoiab seda veel 48 tundi taastatavana.

29.10.2026 hiljem: avaldati konto loomise muudatus (juurutus `ec2a1fc4-fa8e-4f38-913e-fbc710f245a4`). Uut kasutajat saab luua ilma e-kirja saatmiseta: administraatorile kuvatakse ühekordne algparool ja esimesel sisselogimisel nõutakse selle vahetamist. Railway näitas juurutuse olekuks `Active`; live `/api/health` vastas `status: ok, database: ok`. Konto loomise vormi ei proovitud live'is, sest administraatori parooliga sisselogimist ei tehtud. Selle juurutuse ajutine projektivõti eemaldati pärast kontrolli.

29.10.2026 täpsustus: juurutus `e061eb9a-4c1f-4c7e-a33c-acf8306571e6` eemaldas uue konto vormist e-posti täielikult. Konto luuakse kasutajanime ja nimega; ühekordne algparool antakse administraatorile. Sisselogimine toetab kasutajanime ning olemasolevatel kontodel ka e-posti. Railway olek `Active`, live `/login` näitas teksti „Kasutajanimi või e-post” ja `/api/health` vastas `database: ok`. Ajutine projektivõti eemaldati. Konto loomise vormi live'is ilma administraatori sisselogimiseta eraldi ei proovitud.

Parooli taastamiseks ja kutseteks tuleb seadistada SMTP. Railway proovikrediiti oli juurutamise ajal umbes 22 päeva või 4,41 dollarit; teenuse jätkumine vajab konto arveldusseadistust. Enne pärisürituse andmete sisestamist tuleb seadistada andmebaasi varundus ja teha taastamise proov.

Dokumentatsiooni korrastamine ja read-only kontrollid ei ole avaldamine. Muudatusi ei saadeta pilve vaikimisi ka siis, kui kohalik kontroll õnnestub.

## Enne live-keskkonda avaldamist

1. Kontrolli, millised failid juurutusse lähevad ja kas andmebaasimigratsioon on vajalik. Kohalikke `.env.local`, varukoopiaid ega testparooli ei laadita üles.
2. Käivita asjakohased kontrollid, vähemalt tüübikontroll ja tootmisbuild; vajadusel testid.
3. Säilita olemasolevad pilveandmed. Demo külvi ei tohi uuesti käivitada ilma andmete teadliku lähtestamise kokkuleppeta.
4. Pärast üleslaadimist oota Railway olekuni `Active`. Ainult `railway up` õnnestumine ei tõenda käivitumist.
5. Kontrolli avalikku aadressi, andmebaasi tervisekontrolli ja muutunud töövoogu. Juba avatud brauserileht tuleb pärast väljalaset värskendada, et selle serveritoimingud vastaksid uuele versioonile.

## Praegused piirangud ja soovitused

- Kohalik ja Railway PostgreSQL on eraldi. Pilves loodud kasutaja salvestatakse pilve ning kohalik kasutaja ei ilmu sinna iseenesest.
- Railway proovikrediit on piiratud; jälgi kasutust ja seadista arveldus enne krediidi lõppu. Enne päris osalejate andmete sisestamist seadista automaatne varundamine ja tee taastamise proov.
- Ära hoia live-keskkonnas ajutisi juurutusvõtmeid ega algparooli keskkonnamuutujana. `admin` algparool tuleb esimesel sisselogimisel vahetada.

## 07.12.2026 väljalase

Vt [muudatuste ja migratsioonide kirjeldust](MUUDATUSED-2026-12-07.md). Railway migratsioonikäsk ja tervisekontroll on kirjeldatud repositooriumi failis railway.toml.

## 09.12.2026 aktiivsusarvestuse Railway ja kohaliku vaate kooskõla

Kasutaja juhtis tähelepanu, et kohalikus aktiivsusarvestuses olid koolilogod, kuid Railway vaates olid logod kadunud. Põhjuseks oli 08.12 PR #12, mis muutis avaliku aktiivsusarvestuse nimepõhiseks. PR #14 taastas logoga kuvamise (`logoOnly`): logo korral logo ilma nime kõrvaltekstita, logo puudumisel kooli nimi. Muudatus ei vajanud migratsiooni.

- Parandus liideti `main`-i squash merge'iga: PR #14, commit `887fbc246707e0d845791472b491180d44661465`; rakenduse muudatuste commit `c8833a2910d7171788445bc9e81cde4fa6000352`.
- PR-i ja push'i GitHub Actions käivitused `48168274840` ja `48168232751` läbisid.
- Railway production juurutus `44be1ff2-5f65-4acc-be39-fa706d1c642c` jõudis olekusse `SUCCESS`.
- `/api/health`: `status: ok`, `database: ok`. `/v/ylipall/aktiivsus`: HTTP 200; serveri HTML-is 12 logo-only elementi ja 0 koolinime kõrvalteksti.
- Avaldamise dokumentatsiooni täiendav PR #15 läbis CI (käivitused `48171007032`, `48170966895`) ja liideti `main`-i commit'iga `c8ed11fa5c2616485eb4cb96c42ed6620e96967d`.

Praegune kood ja live-vaade on kooskõlas. Järgmise töö alustamisel kasuta värsket `main`-i ning tee muudatused esmalt kohalikult. Live'i avaldamiseks järgi kasutaja eraldi korraldust.

## 11.12.2026 tähtajad, arveldamine ja tulemuste vaated

Rakenduse muudatuste ülevaade on [jätkamisjuhendis](TOO-JATKAMINE.md). Väljalaske migratsioonid 0048–0051 käivitab Railway enne teenuse uue versiooni avamist käsuga `node scripts/migrate-runtime.mjs`. Uued seadistusväljad on valikulised ja laekumiste tabel alustab tühjana. Pärast juurutust kontrolli tervisekontrolli, avalikke tulemusi ning arvelduse ja tähtaegade kohalikult läbi proovitud töövooge.

- GitHubi [PR #17](https://github.com/JackAvikso/ylisport-hub/pull/17) liideti squash merge'iga. Avaldatud commit on `369a27dc085283857ced8f0aaf150c72734b1261`. PR-i CI `48808623320` ja väljalaskeharu push'i CI `48808614996` läbisid.
- Railway **Ylisport Hub Live / production / ylisport-hub** juurutus `b4df5645-23fe-4f2d-8f66-82d29bdc65b8` jõudis olekusse `SUCCESS`. Lähtekood pakiti kontrollitud GitHubi commit'ist.
- `/api/health` vastas `status: ok` ja `database: ok`. Sisselogimine, avalikud Ylipalli tulemused, aktiivsusarvestus ja dashboard vastasid HTTP 200.
- Individuaalse aktiivsuse TOP-is kontrolliti 38 logo ja individuaalsete poodiumite TOP-is 46 logo. Mõlemas tabelis oli logode kõrval 0 nimeteksti. Productioni andmebaasis kinnitati kuue uue veeru ja laekumiste tabeli olemasolu.

## 11.12.2026 dashboardi vaadete parandused

PR #19 liideti GitHubi `main`-harusse commit'iga `9018817808042c05683f18a5b9e9362ec4aa7929`. Sellega avaldatud muudatused sisalduvad PR #20 järgses productioni versioonis. Andmebaasimigratsiooni pole vaja.

- Majutusvaates peidetakse esindajalt alusnimekirja nimi ja juhendtekst; täitmata kohtade arv on sisestamise oleku kõrval.
- Dashboardi ajakava pealkirjad on „Järgmisena algamas“ ja „Viimati avaldatud“. Populaarseimate alade loend kuvab TOP 3. Kui avaldatud tulemusi pole, täidab järgmiste alade loend olemasoleva ruumi.
- Tühjade medaliteate tekst on „Avaldatud tulemusi veel ei ole.“ Aktiivsus- ja tulemusarvestuse tühiteade on „Tulemusi veel ei ole.“ Tulemusarvestuses ei kuvata nullsummasid enne tulemuste tekkimist.
- PR #19 CI läbis ning selle muudatused avaldati productionis koos PR #20-ga. PR #20 commit ja Railway juurutuse tunnused on toodud ülal.

## 12.12.2026 dashboardi ja ürituse töövoo väljalase

PR #23 liideti `main`-i squash merge'iga commit'ina `10a9dbb3698dae3f79865d82066ff7879b61ee95`. PR-i ja push'i GitHub Actions kontrollid läbisid; testikäivituses läbis 225 testi ja 35 jäeti vahele. Railway automaatjuurutus oli väljas ning väljalase käivitati käsitsi.

- Railway **Ylisport Hub Live / production / ylisport-hub** juurutus `c2916f98-5d9e-4a15-8261-e09cbc618b5b` jõudis olekusse `Active`; allikaks oli GitHubi `main`.
- Käivituskäsk `node scripts/migrate-runtime.mjs` lõpetas migratsioonid enne rakenduse käivitamist. Väljalase sisaldas migratsiooni `0052_representative_billing_visibility.sql`.
- [`/api/health`](https://ylisport-hub-production.up.railway.app/api/health) tagastas `status: ok`, `database: ok`. Avalik [dashboard](https://ylisport-hub-production.up.railway.app/dashboard/ylipall) ja [tulemuste vaade](https://ylisport-hub-production.up.railway.app/v/ylipall) laadisid.
