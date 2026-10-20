# Kohaliku arenduse ja avaldamise kokkulepe

Kasutaja kokkulepe 21.10.2026: enne iga uut arendusülesannet küsitakse eraldi, kas muudatus tehakse ainult lokaalselt või avaldatakse pärast kontrolli pilve. Varasem avaldamisluba ei laiene automaatselt järgmistele muudatustele.

## Valikud enne töö alustamist

- **Ainult lokaalselt:** kood, vajalikud migratsioonid ja kontrollid tehakse kohalikus töökataloogis. Railway teenust ega selle andmebaasi ei muudeta.
- **Avalda Railway testkeskkonda:** muudatus tehakse ja kontrollitakse kohalikult, seejärel juurutatakse projektis **Ylisport Hub test** keskkonda `test`. Pärast juurutamist kontrollitakse Railway juurutuse olekut, `/api/health` vastust ning muudetud kasutajavoogu avalikul aadressil.
- **Tootmiskeskkond:** eraldi tootmiskeskkonda ei ole veel dokumenteeritud. Sõna „live“ korral tuleb sihtkeskkond enne avaldamist üheselt kokku leppida. Railway praegune aadress on avalik **testkeskkond**, mitte eraldi tootmiskeskkond.

Dokumentatsiooni korrastamine ja read-only kontrollid ei ole avaldamine. Muudatusi ei saadeta pilve vaikimisi ka siis, kui kohalik kontroll õnnestub.

## Enne testkeskkonda avaldamist

1. Kontrolli, millised failid juurutusse lähevad ja kas andmebaasimigratsioon on vajalik. Kohalikke `.env.local`, varukoopiaid ega testparooli ei laadita üles.
2. Käivita asjakohased kontrollid, vähemalt tüübikontroll ja tootmisbuild; vajadusel testid.
3. Säilita olemasolevad pilveandmed. Demo külvi ei tohi uuesti käivitada ilma andmete teadliku lähtestamise kokkuleppeta.
4. Pärast üleslaadimist oota Railway olekuni `Active`. Ainult `railway up` õnnestumine ei tõenda käivitumist.
5. Kontrolli avalikku aadressi, andmebaasi tervisekontrolli ja muutunud töövoogu. Juba avatud brauserileht tuleb pärast väljalaset värskendada, et selle serveritoimingud vastaksid uuele versioonile.

## Praegused piirangud ja soovitused

- Kohalik ja Railway PostgreSQL on eraldi. Pilves loodud kasutaja salvestatakse pilve ning kohalik kasutaja ei ilmu sinna iseenesest.
- Testkeskkonna proovikrediit on piiratud; jälgi Railway kasutust. Enne päris osalejate andmete sisestamist seadista automaatne varundamine ja tee taastamise proov.
- Testkeskkonnal tasub hoida ainult katseandmeid ning jagada ajutisi paroole eraldi turvalises kanalis. Pärast prooviperioodi lähtesta või blokeeri katsekontod.
- Kui süsteem muutub pärisürituse töövahendiks, loo eraldi tootmiskeskkond ja avalda sinna ainult selgelt kokku lepitud väljalaskega.
