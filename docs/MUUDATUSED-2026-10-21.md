# Töövooru muudatused – 21.10.2026

> Ajalooline töövooru kirjeldus. Hilisemad muudatused ja praegu kehtiv töövoog on [28.10.2026 koondis](MUUDATUSED-2026-10-28.md).

See leht koondab käesolevas töövoorus valminud funktsioonid ja kujundusmuudatused. Andmebaasimigratsioonide olemasolu koodis ei tähenda, et need oleks igas keskkonnas juba rakendatud.

## Üritus ja haldus

- Tulemuste sisestamise kaks kõrvuti paneeli algavad samalt kõrguselt; üldine paneelide ülamarginaal ei nihuta eelvaadet allapoole.
- Tulemuste aja- ja muudes arvuväljades ei saa enam sisestada teadusliku kirjaviisi `e`-tähte; numbriväljade senised vahemikud jäävad kehtima.
- Esilehe sisselogimisnupu tekst on „Asju ajama“.
- Auhinnasaajate „Ülevaade“ avab ühtse tabeli kõigi spordialade, aktiivsuse ja väärtuslikemate osalejate tulemuse oleku ning „Valmis“ märke kohta.
- Auhinnasaajate lehel saab sama andmestiku laadida alla Wordi `.docx` failina; Exceli, PDF-i ja Wordi nupud kasutavad ühtset kujundust.
- Ürituse loomise vormi välispiir ei muutu värvivaliku fokuseerimisel ürituse värvi. Loomise nupp kasutab sisselogimisnupu värviüleminekut ja teksti „Asju ajama“; tühistamise tekst on „Paneme cancelisse“.
- Ürituse ülevaade näitab taas põhinäitajate kaarte, logo, spordialade statistikat ning kahte ürituse värviga edenemisriba: esialgsed tulemused avaldatud ja lõplikud tulemused kinnitatud. Statistikas saab filtreerida tulemuse oleku järgi ja järjestada alasid osalejate arvu järgi.
- Ürituse nime valimine külgmenüüs avab ülevaate; eraldi „Ülevaade“ menüürida eemaldati. Ürituste loendis on üritused „Üritused“ kirje all taandega. Külgmenüü tekst, kirjete järjekord ja töölaudade kujundus ühtlustati.
- „Ava üritus“ ja „Lõpeta üritus“ asuvad ürituse seadete samas olekukastis ning on administraatori õigusega. „Ava eelregistreerimine“ lubab esindajatel registreerida, kuid jätab ürituse ettevalmistamise olekusse; avalikud tulemuste lehed ja ekspordid avanevad alles ürituse avamisel. Ürituse kustutamine nõuab rakendusesisest kinnitust ning eemaldab tehingus ürituse ja seotud andmed; enne ürituse kustutamist eemaldatakse seosed, mis takistaksid kõrgkoolide kustutamist.
- Süsteemi kasutajate lehel on rollide õiguste võrdlustabel. Auditilogi näitab 50 kirjet korraga, võimaldab lehtede vahel liikuda ja kuvab tegevused eesti keeles.
- „Lahenduse ootel“ süsteemiteadete kaardid on madalamad ning iga teate juures on selgelt märgitud, kas nimi tähistab võistkonda, osalejat, registreeringut või impordirida. Sama märgistus töötab ka arhiivi teadetel.
- „Teavitatud vead“ kaardid kasutavad süsteemiteadetega sarnast kompaktset paigutust. Veakirjelduse ja lisainfo heledad taustad eemaldati; lisainfo saab jätkuvalt avada, täiendada ja salvestada.
- Salvestatud „Lisainfo endale“ tekst on veateate kaardil kohe nähtav; muutmisvorm avaneb eraldi.

## Spordialad, osalejad ja sisestamine

- Autasustamise märgitud kaardid liiguvad „Valmis“ jaotisse ning linnukese eemaldamisel tagasi põhinimekirja. Avatud kaart ja tulemuste tabel kasutavad tumedas vaates tumedaid pindu ning loetavat teksti.
- Tulemuste sisestamise ülemine tegevusriba, impordipaneel ja filtrinupud kasutavad tumedas vaates ühtseid tumedaid taustu.
- Salvestamata muudatustega lahkumise dialoog kasutab tumedas vaates tumedat tausta ning selgemat hoiatust muudatuste kaotsimineku kohta.
- Osalejate aktiivsuse aruande päises püsivad alla kerides nähtaval ka ID, nimi, sugu, kõrgkool ja kogusumma. Eraldi „Eelmised“ ja „Järgmised“ nupud eemaldati; tabelis liigutakse all ja küljel olevate kerimisribadega.
- Spordiala segasoolise arvestuse nimetus on „Segaarvestus“. Spordialade lisamise, tulemuste sisestamise ja eelregistreerimise vormid järgivad ühist kujundust. Menüüs kasutatakse nimetust „Tulemuste sisestamine“.
- Osaleja saab käsitsi lisada ainult vabale ID-le. Osalejate nimekirja saab vaadata 50 kaupa või nupuga „Kuva kõik“ tervikuna; koguvaade on mõeldud ka kuni 2000 osalejaga ürituse jaoks. „Kustuta“ ja „Muuda“ on kõrvuti, muutmine paremal. Osalejate haldus avaneb kohe nimekirjaga; lisamis- ja impordivorm avanevad eraldi ülemistest nuppudest.
- Osaleja kustutamine avab samas aknas kinnituse, kus on näha mõjutatud registreeringud ja tulemused. Nime saab otsida paindlikult vähemalt kahe tähega. Ühe numbri sisestus vastab ainult täpsele ID-le (nt `6` ei näita `66` ega `5688`); pikem numbrijada leiab ID alguse järgi. Nime järgi pakutakse valikuid, numbri järgi mitte.
- Tulemuse elutsükli olek ja avaldamise olek on eraldi. Autasustamise vaates saab iga ala ning aktiivsete ja väärtuslike osalejate ploki linnukesega ülevaadatuks märkida; märgitud kaart on roheline. Kaartide pealkirjades on ainult vajalik nimi ja avaldamisteave.
- Tulemuste ja aruannete tabelite spordiala päistes on ala number, horisontaalne nimi ning all M, N või Segaarvestus. Ühesuguseid nuppe, olekumärke ja tabeleid on kujunduslikult ühtlustatud.

## Üldtulemused ja avalikud tulemused

- Kõrgkoolide tulemusarvestus ja kõrgkoolide aktiivsusarvestus avaldatakse eraldi. Aruannete vaated ning avalikud tulemused arvestavad vastava avaldamise olekuga; sisestajal puudub nende kahe koondaruande avaldamise õigus.
- Ürituse üldandmetes saab määrata aktiivsusarvestuse osalejate alampiiri. Aktiivsus on osaluskordade ja osalejate arvu suhe. Alampiirist allapoole jäävad kõrgkoolid kuvatakse eraldi tabelis. Arvestusse jõudnud koolide kohapunktid on 1.–10. kohale 24/20/16/14/12/10/8/6/4/2; väljapoole arvestust jääv kool saab 2 punkti.
- Avaliku aktiivsusarvestuse vaated on „Kõrgkoolide aktiivsusarvestus“, „Kõrgkoolide kaupa“ ja „Aktiivsemad osalejad“ selles järjestuses. Peamise tulemuste navigeerimise nimi on „Aktiivsusarvestus“.
- Avaliku tulemusarvestuse nupp „Poodiumite TOP“ avab vaate pealkirjaga „Enim medaleid võitnud“. Meeste ja naiste TOP 10 näitab iga osaleja esimest, teist ja kolmandat kohta eraldi ning punkte 3/2/1. Arvesse lähevad avaldatud spordialad; võrdse punktisummaga osalejad jagavad kohta, ka kümnenda koha viigi puhul. Vaade on informatiivne ja selle alusel eraldi ei autasustata.
- Avalikus otsingus pakutakse nime kirjutades osalejaid; valitud osaleja tulemused saab ette tuua eraldi vaatena. Avalikud spordialad, koondaruanded, nupud ja tabelid kasutavad ühtset kujundust. Avalikust vaatest maha võetud aruanne ei ilmu avalikus navigeerimises.
- „Märkasid tulemustes viga?“ kasutab ühist rakendusesisest dialoogi ning teema valikus on „Üldine“ enne spordialasid. Failivaliku nupud ja tühja faili teade on eestikeelsed ning vormikujundusega kooskõlas.

## Majutus

- Majutuse „Kokkuvõte“ koondab kõrgkoolid, reservis toad ning viimasena korraldajatele määratud toad. Sponsorite majutusele on eraldi vaade ja määramisel valik „Sponsor“.
- Korraldajatele määratud majutuse tasu on 0 €. Suurema toa tähis kuvatakse toa nimes kujul „Tuba 31 L“. Tubade loendis näidatakse lühidalt kohtade arvu.
- Majutuskohtade alusnimekirjal on „Salvesta kõik muudatused“; salvestamata muudatustega lahkumise kinnitus on rakenduse dialoog. Majutuse lehele tulles on toa akordionid alguses suletud.

## Õigused ja kasutajaliides

- Rollide õiguste tabeli tegevuste nimetused on tumedas vaates loetava heleda tekstiga.
- Ürituse ülevaate edenemisribad kasutavad nii heledas kui ka tumedas vaates ürituse valitud värvi.
- Ürituse ülevaate spordialade loendis on osalejate arv ja „osalejat“ tumedas vaates valged ning oma veerus keskele joondatud.
- Ürituste valiku tegevusnupp „Hakkame asju ajama“ kasutab nii heledas kui ka tumedas vaates sisselogimisnupu värviüleminekut.
- Ürituste valiku pealkirja kohalt eemaldati ülearune „TÖÖLAUD“ silt.
- Kõrgkoolide aktiivsusarvestuse „Koht“ veeru taust ja kohanumbrid järgivad tumedas vaates ülejäänud tabeli kujundust.
- Sisestaja saab auditilogi vaadata ning spordialade tulemusi sisestada, kuid ei näe majutuse haldust ega saa avaldada kõrgkoolide tulemus- ja aktiivsuskoondit. Üldandmete muutmise ja ürituse lõpetamise õigus jääb administraatorile.
- Rakenduse enda kinnituste ja veateadete kujundus, rippmenüüd, faili valik, sisselogimisnupu värviga kooskõlas tegevusnupud ning osaleja kustutamise dialoog on ühtlustatud. Ürituse valiku töölaua taust ja külgmenüü järgivad esilehe visuaalset keelt.
- Ürituste valikus kuvatakse toimumiskoha asemel ürituse kuupäeva; sissejuhatav tekst on tumedal taustal valge. Sisselogimise ja sama fotot kasutavate vaadete pilt vahetati kasutaja saadetud „Avalehe pilt.jpg“ vastu. „Lahenduse ootel“ vaade järgib ühist kujundust.

## Tehniline jälg

- Selle töövooru andmemudeli muudatused on migratsioonides `0018`–`0022`: kustutamise seosed ja üldised veateated, üldaruannete avaldamine, aktiivsusarvestuse alampiir, sponsorite majutus ning autasustamise ülevaatusmärgid.
- Poodiumite TOP-i punktiarvutuse kaks ühiktesti läbivad. Selle vaate viimase muudatuse järel läbisid ka TypeScripti tüübikontroll ja sihitud ESLint. Kogu rakenduse brauseri- ja andmebaasipõhist kontrolli selles dokumenteerimistöös uuesti ei tehtud.

## Avalik testversioon ja töövooru lõpetamine

- Railway projekti **Ylisport Hub test** `test` keskkonnas on eraldi PostgreSQL ja avalik veebiteenus. Kohaliku andmebaasi kasutajad, paroolid ning andmed ei kandu sinna automaatselt. Keskkonna seadistus, migratsioonid, demoandmed ja juurutamise kontrollid on kirjeldatud failis `docs/RAILWAY-TEST.md`.
- Avaliku juuraadressi vana tulemuste vaheleht eemaldati; `/` avab nüüd sisselogimise. Avalike tulemuste otselingid jäävad kasutatavaks.
- Pilves kontrolliti kolme demokasutaja sisselogimist. Seejärel loodi ajutine proovikonto, määrati talle demoürituse sisestaja roll, logiti ajutise parooliga sisse ning kontrolliti esmase paroolivahetuse vaadet. Konto blokeeriti pärast katset. Paroolivahetuse vaatesse lisati „Logi välja“. Parooli tegelikku vahetamist ja kahe eri brauseri sünkroonset töövoogu selle katsega ei kontrollitud.
- Viimane avaldatud Railway testversioon on `6e3fb17a-c4d8-4684-b2d9-8a510a2a6ee0`. Enne järgmist arendust küsitakse kasutajalt alati eraldi, kas muudatus jääb lokaalseks või avaldatakse. Vaikimisi juurutust ei tehta; vaata `docs/AVALDAMISE-TOOVOOG.md`.
