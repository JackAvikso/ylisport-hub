# Kohaliku arenduse ja avaldamise kokkulepe

Kehtiv arenduskokkulepe (dokumenteeritud 28.10.2026): arendusmuudatusi tehakse vaikimisi ainult lokaalselt. Kasutaja annab eraldi korralduse, kui soovib avaldamist. 29.10.2026 andis kasutaja korralduse luua uus tühi Railway live-keskkond ilma kohalike ürituste ja osalejate andmeid üle kandmata.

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
