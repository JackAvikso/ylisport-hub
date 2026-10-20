# Tehnilised otsused

## Kinnitatud

- Rakendus on modulaarne TypeScripti monoliit Next.js raamistikul.
- Keskne andmebaas on PostgreSQL.
- Andmebaasile ligipääsuks kasutatakse Drizzle ORM-i ja versioonitud SQL-migratsioone.
- Sisemised võtmed on UUID-d; osaleja nähtav ID on unikaalne ühe ürituse piires.
- Ajad salvestatakse UTC-na ja kuvatakse ametlikus `Europe/Tallinn` ajavööndis.
- Domeeniloogika hoitakse kasutajaliidesest ja andmebaasist eraldi ning kaetakse üksustestidega.
- Lokaalne vastuvõtukeskkond käivitub Docker Compose'iga; veebirakendust saab arenduseks käivitada ka eraldi.
- Töövaadete põhikeel on alati eesti keel.
- Ligipääsetavuse tõttu ei edastata olekut ainult värviga.
- Võistkonna spordiala miinimum on kohustuslik ja vähemalt 2; maksimum on kuni 50 ning miinimum ei tohi maksimumi ületada. Olemasoleva võistkonna koosseisu ei muudeta piiride muutmisel automaatselt.
- Punktiala vahetulemuste summa määrab lõppskoori ja olemasolev suurema/väiksema tulemuse paremusreegel rakendub summale. Lõplikku tulemust ei kinnitata enne kõigi vahetulemuste sisestamist.
- Kõrgkooli esindaja näeb ainult oma kõrgkooli liikmetega seotud avaldatud esialgseid ja lõplikke tulemusi; sama tulemus võib olla mitme kõrgkooli esindaja vaates.
- Non-Stop on individuaalala kolme alaosaga ja ühe katsega alaosa kohta. Jooksu kestus on sama päeva finiši- ja stardiaja vahe sajandiksekundites; kaugused salvestatakse täissentimeetrites. Iga alaosa punktid arvutatakse kinnitatud valemiga ja ümardatakse allapoole enne kogusumma leidmist.
- Puuduv või piirväärtusest nõrgem alaosa annab null punkti: jooks vähemalt 102 sekundit, kuulitõuge kuni 1,5 m ning kaugushüpe kuni 2,2 m. Osaleja, kellel pole ühtegi alaosa tulemust, jääb puuduvaks kuni tulemuse või DNS/DSQ oleku sisestamiseni.
- Non-Stopi järjestus põhineb kahaneval kogupunktide summal; võrdne summa jagab kohta. Kolme alaosa Exceli import toimub eraldi failidest ja asendab ainult imporditud ID-de vastava alaosa. Koondeksport on üks Exceli fail toortulemuste, alaosade punktide, summa ja kohaga.
- Non-Stopi jooksufailis ja käsitsi vormis saab sisestada stardi- ja lõpuaega või ainult netoaega. Kui mõlemad kellaajad on olemas, arvutatakse netoaeg nende vahena ja sisestatud netoaeg ei muuda arvutust. Ainult netoaja korral kasutatakse seda otse. Exceli import ei lukusta käsitsi muutmist.
- Non-Stopi Exceli import loob puuduva spordialakirje olemasoleva ürituse osaleja ID järgi; spordialale eelregistreerimine pole nõutud. Osaleja, kelle ID puudub ürituse osalejate nimekirjast või kelle alusandmed on vigased, jäetakse importimata ning rida lisatakse vigade loendisse. Korrektsed read imporditakse samast failist siiski ära.

## 2026-10-19: süsteemi veateadete käsitlemine

- „Lahenduse ootel“ sisaldab eraldi kasutajate esitatud teadete ja süsteemi hoiatuste vaadet. Süsteemi vaade näitab kõigi töötajale ligipääsetavate ürituste probleeme koos ürituse nime ja seotud koha lingiga.
- Süsteemi hoiatuse arhiivimine talletatakse eraldi võtmega; see ei paranda ega peida algse andmekirje hoiatust. Sama muutumatu probleemi arhiivikanne jääb kehtima. Muutunud osalejate koosseisu või impordivea korral tekib vajaduse korral uus võti.
- Topeltosalus tähendab osaleja kuulumist sama spordiala vähemalt kahte eri registreeringusse nii võistkonna- kui ka individuaalalal. See on hoiatus, mitte tulemuste sisestamise keeld.

## 2026-10-19: ürituse kujundusteema

- Ürituse teemavärv on üks kolmest lubatud väärtusest ja salvestatakse ürituse reale. Olemasolevatele üritustele määratakse vaikimisi `#29B473`.
- Värv mõjutab ürituse veebivaadete aktsente; staatusevärvid, näiteks vead ja edukalt lõpetatud toimingud, säilitavad oma tähenduse. Üldandmete muutmise vorm on ka ürituse ülevaates enne lõpetamise toimingut.

## 2026-10-20: esindaja vaate ühine kujundus

- Kinnitatud kujundus hõlmab esindaja ülevaadet, registreerimist, väärtuslikku osalejat, majutust, kõrgkooli tulemusi ja „Teavita veast“ akent. Päis ja vasak menüü on ühised; lehtede sisu kasutab kuni 1180 px laiust.
- Sisu kaartidel, vormidel, tabelitel ja akordionidel on õhuke helehall raam, väike ümardus ja puudub terav must vari. Pealkiri on Bebas Neue, sisu Archivo. Aktsent tuleb ürituse teemast; hoiatused ja valmidus säilitavad oma olekuvärvid ning tekstilised märgid.
- Veateate dialoog kasutab sama kujundust ja bännerialust seitsmevärvilist riba. Selle sulgemine ei tohi põhjustada salvestamata muudatuste hoiatust. Täpne komponentide ja teekondade juhis on [docs/ESINDAJA-VAATE-DISAIN.md](docs/ESINDAJA-VAATE-DISAIN.md).

## 2026-10-20: administraatori paralleelse esindajavaate eemaldamine

- Administraatori ja sisestaja menüüst ning rakenduse marsruutidest eemaldatakse eraldi „Esindaja vaade“ lugemismoodul koos üksnes sellele kuulunud koondpäringu, stiilide ja vahemälu värskendustega.
- Sisseloginud kõrgkooli esindaja isiklik vaade, registreerimine, majutus, väärtusliku osaleja valik, tulemused ja oma osalejate Exceli eksport säilivad. Ekspordi asukoht `/api/events/[eventId]/participants/institution.xlsx` lubab selle toimingu ainult esindajale ja määrab kõrgkooli tema kasutajaseosest; administraatori kooliparameetri kaudu eksport eemaldatakse.

## 2026-10-21: avalikud koondarvestused ja õigused

- Kõrgkoolide tulemusarvestust ja kõrgkoolide aktiivsusarvestust avaldatakse eraldi. Sisestaja võib avaldada spordialade tulemusi, kuid koondaruannete avaldamine ja avalikust vaatest eemaldamine on administraatori õigus.
- Kõrgkoolide aktiivsusarvestuse osalejate alampiir määratakse ürituse üldandmetes. Alampiirist väiksema osalejate arvuga kool on eraldi tabelis ja saab 2 punkti. Arvestusse kuuluvate koolide kohapunktid on esikümnes 24/20/16/14/12/10/8/6/4/2.
- Avaliku tulemusarvestuse „Poodiumite TOP“ on informatiivne, seda eraldi ei autasustata. Arvesse lähevad avaldatud alade kehtivate tulemuste 1.–3. kohad. Võistkonna iga liige saab koha arvesse; mees ja naine liiguvad oma tabelisse. Esikoht annab 3, teine koht 2 ja kolmas koht 1 punkti. Võrdse punktisummaga inimesed jagavad kohta, sealhulgas esikümne piiril.
- Sisestaja näeb auditilogi, kuid majutuse haldust ei näe. Ürituse üldandmete muutmine, lõpetamine ja kustutamine on administraatori toimingud.

## Teadlikult edasi lükatud

- Konkreetne tootmiskeskkonna teenusepakkuja ja domeen.
- Objektisalvestuse teenusepakkuja.
- E-posti saatmine ja paroolitaaste e-posti kaudu.
- Kõrgkooli esindaja eraldi telefonioptimeerimine.
- Ala korraldaja jagamislink on avalik, spordialapõhine ja sisselogimiseta loetav. Aadress põhineb ala nimel ning säilitab eesti tähed; sama nimega alade korral lisatakse ürituse aadressiosa ja vajadusel ala ID algus. Link kehtib ainult seni, kuni ala on eelregistreerimiseks määratud ja vähemalt üks positiivne limiit on olemas. Jagatud tabel loeb andmeid igal avamisel uuesti, võistkonnaala väljad kattuvad võistkondade Exceli ekspordiga. Varasemad juhusliku võtmega aadressid jäävad toimima.
