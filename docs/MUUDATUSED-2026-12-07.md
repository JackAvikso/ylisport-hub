# Hubi väljalase 07.12.2026

## Kasutajale nähtavad muudatused

- Spordiala toimumisajal on algus ja lõpp. Uue ala lõpu kuupäev järgib vaikimisi alguse kuupäeva. Lõpp peab jääma alguse ja ürituse lõpu vahele. Varasematel aladel võib lõppaeg puududa.
- Alad nummerdatakse igal üritusel alguskuupäeva ja kellaaja järgi. Samal ajal algavad alad säilitavad omavahelise järjekorra.
- Ürituse loomise kalender algab esmaspäevast ja kuvab kuupäeva kujul pp.kk.aaaa.
- Eelregistreerimise arvuväljadelt eemaldati muutmisnooled ja limiitide tabeli read joondati.
- Majutuse kokkuvõtte, toanumbrite, hindade ja toatüüpide kontrasti parandati tumedas vaates.
- Ala tulemuste juures lubab „Näita esialgseid tulemusi veebis” salvestatud tulemusi avalikul lehel kuvada ka sisestamise ajal. Avalik vaade värskendab andmeid iga 10 sekundi järel ning eristab olekuid „Sisestamisel”, „Esialgsed tulemused” ja „Lõplikud tulemused”. Lõplikuks avaldamiseks tuleb sisestamine peatada ja tulemused kinnitada. Sisestamise ajal näitab lüliti ainult ala jooksvaid tulemusi. Kui sisestamine peatatakse sisselülitatud lülitiga, lähevad esialgsed tulemused ka avalikku koondarvestusse.
- Ürituse halduse avalehel ja jagataval dashboard’il kuvatakse paremal kuni kaheksa järgmisena algavat ja kaheksa viimati lõppenud ala. Loendis on kellaaeg ja ala nimi. Lõppenute loend kasutab määratud lõpuaega, mitte tulemuste olekut. Puuduva lõpuajaga ala lõppenute loendis ei kuvata.

## Juurutamine

Railway käivitab enne uue rakenduse avaldamist käsu `node scripts/migrate-runtime.mjs` ning kontrollib teed `/api/health`. Migratsioonid 0039–0041 lisavad spordiala lõpuaja, otsevaate seadistuse ja arvutavad olemasolevate alade järjekorranumbrid ümber. Demoandmete külvamist väljalase ei sisalda.

Väljalaske alus on GitHubi `main` seis `46c937a`. Kohalikus Dockeris prooviti rakenduse ehitust, vahepealseid migratsioone ning rakenduse ja andmebaasi tervisekontrolli.

## Ürituse avalehe paigutuse parandus

Ürituse halduse avalehel on töölaual kuni 1480 px laiune paigutus. Ajakavaveerg algab statistikakaartidega samalt joonelt ja kellaajaveerg on mõlemas loendis sama lai.

## 08.12.2026 väljalase

- Ürituse haldus ja avalik dashboard kasutavad ühist ülevaadet. Lisandusid korraldaja teadaanded, tulemuste olekuring, viimati avaldatud tulemused ning meeste ja naiste medali- ja aktiivsusarvestuse TOP 3.
- Esialgseid tulemusi saab avaldada ka sisestamise ajal. Sisselülitatud veebikuvamisega sisestamise peatamisel lisandub ala avalikku koondarvestusse. Lõplikud tulemused on sama ala esialgsete ees ülimuslikud.
- Spordialadel saab määrata aja ja kauguse paremusjärjestuse suuna. „Kombineeri“ toetab nimega vahetulemusi ning kohapunktide liitmist. Kauguse ühik on cm või m.
- Majutuse tubade jaotus kuvab hotelli ja hosteli korruseid eraldi. Kokkuvõttes saab filtreerida kinnitamata kõrgkoole ning näha määramata kohtade koguarvu. Haldusvaade järgib teiste halduslehtede laiust.
- Kõrgkooli esindaja ülevaates on ajakava ning osalejate otsing filtreerib trükkimise ajal. Ürituse rolli määramisel kasutatakse majutuses sama kõrgkooli.
- Railway rakendab migratsioonid 0043–0046 automaatselt. Need lisavad korraldaja teadaande, aja järjestuse suuna, kombineeritud tulemuste väljad ja kauguse ühiku.

Juurutatud rakenduse lähtekood on GitHubi commit `a763feb40b7fa98f03efd7d064a7164479cf7de2`. Railway productioni juurutuse ID on `67e660fa-a445-4770-ad96-a07b8a6f1dba`.

### Majutuse ja dashboardi järelparandused

- Tubade jaotuses on hinna jaoks ühise laiusega veerg, nii et kõrgkooli valikud on korruse kaupa ühel joonel.
- Majutuse kokkuvõttes ulatub kõrgkooli nime ja kohtade koguarvu lahter üle kõigi selle kooli majutustüüpide ridade.
- Ühisel dashboardil kuvatakse aktiivsusarvestuses ainult tingimustele vastavad kõrgkoolid. Tühjas „Populaarseimad alad“ kaardis kuvatakse „Spordialade tulemusi veel ei ole“.

Järelparanduste rakenduse commit: bcc5d0a9235dd0680283bee4adaceafa39126cad. Railway productioni juurutuse ID: 9c92ff64-83a0-468a-9e9e-cb0bfe0a8e09.

### Rektori topeltpunktid ja teadaanded

- „Kombineeri“ on individuaalne tulemusetüüp. Ala seadetes saab lubada rektori topeltpunktid ja määrata tulemuste sisestamisel rektori märke osalejapõhiselt. Näiteks kuvatakse 10 punkti asemel „20 p · Rektor“. Muutub ainult kõrgkoolide tulemusarvestuse punktisumma.
- Korraldaja teadaannete pealkiri on väiksem ja ürituse aktsentvärvis. Sõnum on suurem, hele ja rasvases kirjas.
- Migratsioon 0047 lisab ala seadistuse ja osaleja märke. Mõlemad on olemasolevatel kirjetel vaikimisi väljas.

Rakenduse commit: 7365ab4ec2582b33fceea12b5f7edf776b068b8b. Railway productioni juurutuse ID: 67b8ce06-a090-495e-bf54-81d65f3522ac.

## Kohalik avaldamata pakett

[Ülevaade ja jätkamisjuhis](TOO-JATKAMINE.md).

### Avalikud tulemused ja majutuse kokkuvõte

- Avalikes kõrgkoolide arvestustabelites kuvatakse logo või logo puudumisel lühend. Ürituse seadetes kopeeritakse selle ürituse tulemuste aadress.
- Majutuse kokkuvõttes on igal rühmal üks ridade keskele joondatud „Korras“ märkeruut. Filtriga kuvatakse ka märkimata „Määramata“ rühm.
- Majade kuvamisel kasutatakse nimesid „Maja 1 (Sportland)“ ja „Maja 2 (Tartu Ülikool)“.
- Ülevaate tulemuste staatuse nimetused täpsustavad, kas tulemused on avaldatud või sisestamisel.
