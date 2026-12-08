# Ylisport Hub

Varasemad tehnilised PostgreSQL-i andmebaasi- ja kasutajatunnused ning Dockeri andmemahu nimi jäävad taastatud andmete ühildumiseks alles. Rakenduse kuvatav nimi on Ylisport Hub.

Spordivõistluste osalejate, registreeringute, tulemuste, tulemusarvestuse ja aktiivsusarvestuse keskne veebirakendus.

Sisselogitud kõrgkooli esindaja lehtede kinnitatud paigutus, komponendid, värvid ja olekud on kirjeldatud failis [Esindaja vaate kujundus](docs/ESINDAJA-VAATE-DISAIN.md). See juhis kehtib kõigi esindaja sisulehtede ning „Märkasid tulemustes viga?“ akna kohta.

Esindaja töötab oma sisselogitud vaates. Varasem administraatori menüü eraldi „Esindaja vaade“ lugemismoodul on eemaldatud; see ei mõjuta esindaja enda lehti ega õigusi.

## Hiljutised täiendused

Praeguse kohaliku versiooni koond ja varasemad dokumenteerimata täiendused: [Muudatused 28.10.2026](docs/MUUDATUSED-2026-10-28.md). Sisestamise, automaatsalvestuse, finaali, avaldamise ja kustutamise juhend: [Tulemuste töövoog](docs/TULEMUSTE-TOOVOOG.md).

21.10.2026 töövooru üritusehalduse, osalejate, majutuse, aruannete ja avalike tulemuste koond on dokumendis [Muudatused 21.10.2026](docs/MUUDATUSED-2026-10-21.md). Avaliku tulemusarvestuse **Poodiumite TOP** näitab meeste ja naiste 1.–3. kohtade arvestust punktidega 3/2/1; see on informatiivne ning selle alusel eraldi ei autasustata.

- Ürituse loomisel saab logo juures valida teema värvi `#594388`, `#24C9C5` või `#29B473`. Üldandmeid, logo ja teemat saab muuta ürituse ülevaate lehe lõpus enne lõpetamise plokki; värv rakendub sama ürituse haldusele, avalikele tulemustele ning jagamisvaadetele.

- Halduses koondab „Lahenduse ootel“ kasutajate veateated ja süsteemi hoiatused eraldi vaadetesse. Süsteemi veateate saab avada seotud kirje juures ja arhiivida; algne hoiatus jääb nähtavaks. Sama osaleja kaks registreeringut ühel alal kuvatakse tulemuste sisestamisel „Topeltosalus“ märgiga ning mõlema tulemuse sisestamine on lubatud.

- Punktiala saab seadistada lõppskoori või 2–30 vahetulemuse summana. Vahetulemused on sisestusvaates, avalikus tabelis ja Exceli ekspordis.
- Võistkonna miinimum ja maksimum määratakse spordiala seadetes; maksimum on 50. Registreeringu salvestamine ning liikme kustutamine järgivad neid piire.
- Kõrgkoolide lühinimi kuvatakse ürituse halduses, osalejate ja registreeringute valikutes, tulemuste sisestamisel ning majutuse ja esindajate määramisel. Tulemuste tabelites, avalikes vaadetes ja eksportides kasutatakse täisnime. Ürituse ülevaate poodiumiplokis on nime järel kooli lühend. Üritust luues valitakse osalevad koolid; valikut saab hiljem ürituse seadetes muuta. Koolivalikus kuvatakse lühinimed; osalejate import, esindaja määramine ja majutuse haldus toimuvad vastavates eraldi moodulites.
- Osalejate Exceli import tehakse valitud kõrgkooli jaoks. Näidisfailis on veerud `ID`, `Ees ja perenimi`, `Sugu` ja `Lisakommentaar`; kooli veergu ei ole. Import korrastab tühikud ja nimede algustähed ning annab enne salvestamist teada korduvatest ID-dest.
- Eelregistreerimine näitab kõrgkoolide täidetud kohtade arvu. Nupp „Ava eelregistreerimine“ lubab esindajatel registreerida ka siis, kui üritus on alles ettevalmistamisel. Üritus avatakse avalike tulemuste jaoks eraldi nupuga „Ava üritus“ ürituse seadetes. Esindajal on oma avaldatud tulemuste vaade ning Exceli eksport.
- Non-Stopi individuaalalal arvutatakse jooksu, kuulitõuke ja kaugushüppe punktid eraldi ning liidetakse koguskooriks. Võrdse koguskooriga osalejad jagavad kohta.

Tulemuste sisestamiseks ava **Tulemused → spordiala → Laadi näidisfail**. Fail sisaldab juba registreeritud osalejate või võistkondade ridu. Täida tulemuse veerud, salvesta `.xlsx` ning vali samal lehel **Impordi Excel**. Import uuendab olemasolevaid tulemusi ID või võistkonna nime järgi; uusi ridu saab lisada sama malli lõppu. Vahetulemustega alal täida veerud `Vahetulemus 1` kuni seadistatud vahetulemuste arvuni. Lõppskoor arvutatakse nende summana.

### Non-Stopi tulemused

Spordiala loomisel vali tulemuse tüübiks **Non-Stop** ja võistlusvormiks **Individuaal**. Registreeri osalejad ning ava tulemuste sisestamine. Iga osaleja jooksu stardi- ja lõpuaega ning kuulitõuke ja kaugushüppe ühte tulemust saab sisestada käsitsi. Stardil ja finišil kasutatakse sama päeva kellaaega sajandiksekundi täpsusega; kaugused sisestatakse meetrites kuni kahe komakohaga.

Exceli importimiseks laadi tulemuste lehelt **kolm eraldi näidisfaili**: jooks, kuulitõuge ja kaugushüpe. Lisa faili selle ürituse osalejate nimekirjas olevad ID-d; Non-Stopi alale neid enne registreerima ei pea. Esimene import loob alale osaleja kirje ja järgmised impordid täiendavad seda. Tundmatu või vigase ID rida jääb importimata ja ilmub vigade loendisse; teised read imporditakse. Jooksufailis on stardi-, lõpu- ja netoaja veerud (igaühel tund, minut, sekund ja sajandik). Kui stardi- ja lõpuaeg on täidetud, arvutab rakendus netoaja nende vahena; kui täidetud on ainult netoaeg, kasutab rakendus seda. Lõpuaeg peab olema stardiajast hilisem samal päeval. Impordi iga fail oma alaosa vormist. Uuesti importimine asendab ainult failis olevate ID-de vastava alaosa tulemuse; teiste osalejate ja alaosade tulemused jäävad alles. Kui kõik jooksu ajaveerud on tühjad, eemaldatakse jooksutulemus; tühi kauguse lahter eemaldab vastava kaugustulemuse. Pärast importi saab kõiki tulemusi jätkuvalt käsitsi muuta.

Punkte arvutatakse valemitega `floor(1.53775 × (102 − jooksuaeg sekundites)^1.81)`, `floor(51.39 × (kuulitõuge meetrites − 1.5)^1.05)` ja `floor(0.14354 × (kaugushüpe meetrites × 100 − 220)^1.4)`. Iga alaosa punktid teisendatakse täisarvuks enne liitmist. Puuduv alaosa, vähemalt 102-sekundiline jooks, kuni 1,5 m kuulitõuge või kuni 2,2 m kaugushüpe annab selle alaosa eest null punkti. Kui osalejal pole ühtki alaosa tulemust, jääb tema tulemus puudu; puudumine tuleb lõplikuks kinnitamiseks märkida DNS-iks või DSQ-ks. Sisestusvaate tulemuste eelvaade ja avalik tabel näitavad jooksuaega, mõlemat kaugust, iga alaosa punkte ja kogupunkte. Ühine **Ekspordi Excel** fail sisaldab aegu, kaugusi, alaosade punkte, kogupunkte ja kohti.

## Kohalik käivitus

Eelregistreerimise halduse nupu **Lingid ala korraldajale** alt leiab iga eelregistreerimiseks määratud ala avaliku nimepõhise lingi, näiteks `/registreeringud/võrkpall`. Kui sama nimega ala on mitmel üritusel, sisaldab aadress ka ürituse nimeosa. Link avaneb ilma sisselogimiseta ja näitab ajakohaseid registreeringuid. Võistkonnaala tabel sisaldab samu osalejaveerge kui selle ala võistkondade Exceli eksport. Teise arvutisse jagamiseks peab rakendus olema kättesaadav avaliku serveriaadressi kaudu; `localhost` töötab ainult selles arvutis.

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

Taastatud andmebaasi korral ära käivita näidisandmete külvi ega andmebaasi lähtestamist. Enne uute migratsioonide rakendamist tee andmetest varukoopia.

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

Avalike tulemuste lühiaadress on `http://localhost:3000/tulemused` (aktiivne üritus, selle puudumisel viimati alanud avatud või lõpetatud üritus). Igal üritusel on ka püsiv aadress `/v/<ürituse-aadress>`; see hakkab tulemusi näitama pärast ürituse avamist. Mõlemad lingid on kopeeritavad ürituse avaliku aadressi seadete lehel. Demo püsiv avalik aadress on `http://localhost:3000/v/demo-voistlus`; kasutajad on `demo-admin`, `demo-sisestaja` ja `demo-esindaja`.

## Kontrollid

```powershell
pnpm check
pnpm build
pnpm test:e2e
```

Funktsionaalsed nõuded on failis `outputs/nouete-vahekokkuvote-v0.2.md` ja tehniline lähteplaan failis `outputs/rakenduse-tehniline-ettevalmistus-v0.1.md`.

Käitus-, varundus- ja taastamisjuhend on failis `docs/OPERATIONS.md`; proovivõistluse kontrollnimekiri failis `docs/ACCEPTANCE-TESTS.md`. Kohaliku PostgreSQL-i puudumisel saab teha lintimise, tüübikontrolli, ühiktestid, tootmisbuildi ja andmebaasist sõltumatud brauseri suitsutestid, kuid migratsioonide ning sisselogitud tervikteekondade lõplik kontroll vajab PostgreSQL-i.

Jagatud Railway testkeskkonna käitus ja hetkeseis on failis `docs/RAILWAY-TEST.md`. Kehtiva kasutajakorralduse järgi tehakse muudatused ainult lokaalselt ja sihtkeskkonda ei küsita iga ülesande eel uuesti. Avaldamine vajab uut selget korraldust; vaata `docs/AVALDAMISE-TOOVOOG.md`.

`.github/workflows/ci.yml` käivitab PostgreSQL 17-ga migratsioonid, demoandmete külvi ning administraatori, sisestaja ja kõrgkooli esindaja sisselogitud brauseritestid.

E-postiga kontode, kutsete ja parooli taastamise juhend: [KASUTAJAD-JA-PAROOLID.md](docs/KASUTAJAD-JA-PAROOLID.md).

## Viimane väljalase

[25.11.2026 muudatused ja kontrollid](docs/MUUDATUSED-2026-11-25.md).
