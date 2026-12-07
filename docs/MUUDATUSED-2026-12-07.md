# Hubi väljalase 07.12.2026

## Kasutajale nähtavad muudatused

- Spordiala toimumisajal on algus ja lõpp. Uue ala lõpu kuupäev järgib vaikimisi alguse kuupäeva. Lõpp peab jääma alguse ja ürituse lõpu vahele. Varasematel aladel võib lõppaeg puududa.
- Alad nummerdatakse igal üritusel alguskuupäeva ja kellaaja järgi. Samal ajal algavad alad säilitavad omavahelise järjekorra.
- Ürituse loomise kalender algab esmaspäevast ja kuvab kuupäeva kujul pp.kk.aaaa.
- Eelregistreerimise arvuväljadelt eemaldati muutmisnooled ja limiitide tabeli read joondati.
- Majutuse kokkuvõtte, toanumbrite, hindade ja toatüüpide kontrasti parandati tumedas vaates.
- Ala tulemuste juures lubab „Kuva esialgsed tulemused” salvestatud tulemusi avalikul lehel kuvada ka sisestamise ajal. Avalik vaade värskendab andmeid iga 10 sekundi järel ning eristab olekuid „Sisestamisel”, „Esialgsed tulemused” ja „Lõplikud tulemused”. Lõplikuks avaldamiseks tuleb sisestamine peatada ja tulemused kinnitada. Otsevaate linnuke ei lisa ala koondarvestusse.
- Ürituse halduse avalehel ja jagataval dashboard’il kuvatakse paremal kuni kaheksa järgmisena algavat ja kaheksa viimati lõppenud ala. Loendis on kellaaeg ja ala nimi. Lõppenute loend kasutab määratud lõpuaega, mitte tulemuste olekut. Puuduva lõpuajaga ala lõppenute loendis ei kuvata.

## Juurutamine

Railway käivitab enne uue rakenduse avaldamist käsu `node scripts/migrate-runtime.mjs` ning kontrollib teed `/api/health`. Migratsioonid 0039–0041 lisavad spordiala lõpuaja, otsevaate seadistuse ja arvutavad olemasolevate alade järjekorranumbrid ümber. Demoandmete külvamist väljalase ei sisalda.

Väljalaske alus on GitHubi `main` seis `46c937a`. Kohalikus Dockeris prooviti rakenduse ehitust, vahepealseid migratsioone ning rakenduse ja andmebaasi tervisekontrolli.

## Ürituse avalehe paigutuse parandus

Ürituse halduse avalehel on töölaual kuni 1480 px laiune paigutus. Ajakavaveerg algab statistikakaartidega samalt joonelt ja kellaajaveerg on mõlemas loendis sama lai.
