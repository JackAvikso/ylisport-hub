# Sisselogitud töövaadete kujundus

Administraatori, tulemuste sisestaja ja kõrgkooli esindaja töövaated kasutavad ühist kujunduskeelt. Esindaja töövoogude täpsem kirjeldus on failis [ESINDAJA-VAATE-DISAIN.md](./ESINDAJA-VAATE-DISAIN.md).

- Vasak menüü on tume, Ylisporti värviribaga. Sisu jääb menüüst eraldi; hele ja tume välimus kasutavad sama paigutust ning teemakohaseid taustu ja tekstivärve.
- Suur lehepealkiri on Bebas Neue kirjas. Sisutekst, tabelid, vormid ja nupud on Archivo kirjas. Pealkirja all on õhuke eraldusjoon.
- Kaartidel ja tööpaneelidel on valge taust, 1 px helehall raam (`#dedede`), 3–5 px ümardus ja puudub hajutatud vari. Pesastatud osad on eraldatud õhukese joone või alamkastiga.
- Peamised toimingud järgivad ürituse valitud värvi CSS muutujate `--green`, `--green-soft` ja `--accent-foreground` kaudu. Hoiatuse, vea ja valmisoleku värvid säilitavad oma tähenduse koos tekstiga.
- Tavaline sisu on kuni 1180 px lai. Tihedad tulemuste sisestamise ja majutuse töövaated võivad olla laiemad. Kitsal ekraanil murduvad kaardid ja vormid ühte veergu; laiad tabelid kerivad oma raami sees horisontaalselt.
- Ürituse ülevaate päises kuvatakse ürituse logo, kui see on üldandmetes määratud.
- Ürituse ülevaade näitab osalejate ja osaluste arvu ning kahte edenemisriba: avaldatud esialgsed tulemused ja kinnitatud lõplikud tulemused kõigist lisatud spordialadest. Lõplikuks kinnitatud ala arvestatakse ka esialgse avaldamise ribal.
- Üldine halduse kujundus on piiratud `src/app/globals.css` selektoriga `.management-content:not(:has(.representative-portal, .management-public-results))`. Esindaja kujundus on oma `representative-portal-*` plokkides. Lingiga avatavad registreeringute ja majutuse lugemisvaated kasutavad sama kaardi- ja tabelikeelt.
- Spordialade lisamise ja seadistamise ning tulemuste haldamise lehed kasutavad lisaks `src/app/haldus/staff-workflows.css` piiritletud stiile: valikuväljad, sisestusribad, impordiplokid ja tulemuste read järgivad sama kaardi- ja aktsendivärvi loogikat.
- Eelregistreerimise haldaja vaade, registreerimislimiidid ja korraldaja lingid kasutavad sama faili piiritletud stiile. Ülevaatetabel, kõrgkoolide üksikasjad ja vormid säilitavad kitsal ekraanil oma raami sees kerimise. Esindaja vaate eraldi kujundus jääb kehtima.
- Tulemuste kasutajale nähtavad olekud on „Tulemused puuduvad“, „Sisestamine pooleli“, „Esialgsed avaldatud“ ja „Lõplik“. Andmebaasi `locked` on sisemine peatatud sisestamise etapp; avaldatud esialgseid tulemusi tähistab avaldamise olek. Samaaegse muutmise lukk on sellest eraldi ning seda näidatakse vajaduse korral kasutaja nimega.

Avalikud tulemused kasutavad sama kirja, kuni 1180 px sisulaiust, õhukesi heledaid raame, väikest nurgaümardust ja ürituse valitud teemavärvi tegevusnuppudel. Avaliku vaate tume bänner ja Ylisporti värviriba säilitavad oma eraldi rolli. Sisselogimise leht on eraldi kujundusega.

## Täpsustused 28.10.2026

- Tulemuste kaartidel on üks väline raam. Nimi, hoiatused, väljad, liikmete muutmine ja kustutamine kuuluvad sama kaardi sisse. Väldi üldiste vormistiilidega sisemise raami taastamist.
- Võistkonna nime ees on „Võistkonna nimi:“. Pikk eelvaatenimi kasutab kuni kaht rida ja kärpimist; täisnimi säilib title-vihjena.
- Tulemusridade muutmise ja kustutamise avamisnupud on neutraalsed ning sama kõrguse ja kirjaga; kinnitavas kustutusdialoogis säilib ohtliku toimingu tähistus.
- Ajaosade grupid ei tekita lisaraame. Punkti-, koha-, aja-, kombineeritud, Non-Stopi ja finaalivormid kasutavad kompaktseid välju. Kitsas kaardis väljad murduvad; paigutus sõltub kaardi, mitte ainult akna laiusest.
- Sisestuslehe olekurida näitab eraldi „Sisestamiseks avatud/suletud“ ja avaldamist. Rea automaatsalvestuse edukust hüpikute ega eduteadetega ei näidata; vead jäävad rea sisse.
- Aruannete koolinimed võivad murduda, kuid virtualiseeritud osalejate detailtabel säilitab fikseeritud reakõrguse ja ühe rea teksti. Detailtabeli ülemine ja alumine kerimisriba on sünkroonis.
- Avalike ja halduse üldaruannete tabelitel on ühine joondusloogika; halduse avaldamistoimingud jäävad päisesse.
- Esmase paroolivahetuse vaade kasutab sama AuthShell-komponenti kui sisselogimine.

Funktsionaalsed üksikasjad: [28.10 koond](MUUDATUSED-2026-10-28.md) ja [tulemuste töövoog](TULEMUSTE-TOOVOOG.md).

## Tubade jaotamine ja õiguste märgised

- Tubade jaotamise saaja valik (kõrgkool, korraldaja, sponsor või Määramata) salvestub rippmenüüst lahkumisel. Määramata toad on majutuse kokkuvõttes eraldi real. Menüü sees liikumine ei käivita salvestamist; muutmata väärtusi ei salvestata uuesti. See puudutab jaotamise vormi, mitte ööbijate nimede vormi.
- Jaotamise tavaline Salvesta nupp on eemaldatud. Salvestamise ajal kuvatakse „Salvestan…”, vea korral säilivad valikud ja ilmub „Proovi uuesti”. Järjestikused salvestused täidetakse järjekorras. Brauserist lahkumisel hoiatatakse poolelioleva või salvestamata muudatuse eest.
- „Majutuse kõrgkoolid” kastis on pealkiri ja administraatori nupp „Muuda ürituse kõrgkoole”; kõrgkoolide nimede loendit seal ei kuvata.
- Kasutajate õiguste tabeli kõik rolliveerud kasutavad ühist PermissionStatus-märgist. Esindaja on viimane veerg ning Autasustamise olekud on eraldi õigusterida.

Need muudatused on ainult lokaalsed; Railway keskkonda pole neid avaldatud. Täpsem kontrollide ajalugu on päevakohases muudatuste koondis.

Avalike tulemuste kõrgkoolilogod joondatakse läbivalt vasakule: logo konteineri vasakserv algab lahtri sisu vasakservast ning pilt kasutab object-position: left center. Kehtib avaliku ürituse kõigis alamvaadetes, sh otsing ja arvestused. Logo suuruse piirangud ning logota kooli lühendi kuvamine säilivad.

Tumedas haldusvaates on kõrgkoolide logodel ühtlane murdvalge (#fafaf8) alus, 3px/6px sisevahe ja 3px nurgaümardus. Logo jääb vasakule joondatuks ning olemasolev piiratud kõrgus ja laius säilivad. Logofaile ega värve ei muudeta. Logota kõrgkooli lühend ja hele vaade ei saa lisatausta.

Üldarvestuste erand: aktiivsus- ja tulemusarvestuse tabelites on kõrgkoolilogod keskel, nii avalikes kui halduse üldtulemustes. Üksiku spordiala avalike tulemuste logod jäävad vasakule.

Üldarvestuste tabelites on ka logota kõrgkooli lühend keskel ja paksus kirjas (700).

## Kõrgkoolilogode ja teadete lõplik paigutus (28.10.2026)

- Avalike tulemuste ja halduse üldtulemuste aktiivsus- ning tulemusarvestuse tabelites on kõrgkoolilogod keskel. See hõlmab ka aktiivsusarvestuse tabelit „Väljaspool arvestust”. Logota kooli lühend kuvatakse keskel ja paksus kirjas (700).
- Üksiku spordiala tulemuste tabelis on logod vasakul. Eraldi `sport-results-table` klass hoiab selle reegli lahus aktiivsusarvestuse tabelist, mis kasutab samuti `public-results-table` põhiklassi.
- Üldarvestuste logo konteiner kasutab `display: flex` ja automaatseid külgservi. Nii on konteiner tegelikult keskel ka halduse heledas vaates, sõltumata lahtri teksti joondusest.
- Tumedas haldusvaates on logo taga ühtlane hele alus. Logo originaalfail ja värvid säilivad; joondus sõltub tabeli tüübist eespool kirjeldatud viisil.
- Tumedas vaates on tulemuste ja osalejate lisamise vormide hoiatusribal tume merevaigutooni taust, hele kollane tekst ja nähtav ääris. Üldine paneeli tekstivärv ei tohi hoiatuse värvi üle kirjutada.
- Valitud osalejate kaardid kasutavad tumedat tausta ja heledat teksti; Eemalda nupul on tumedale vaatele sobiv kontrast.

Kontrollitud brauseris arvutatud stiile, üldaruande logokonteineri keskpunkti, koolilühendi joondust ja kirjapaksust ning spordialatabeli eraldi vasakjoondust. Muudatused on ainult lokaalsed. See kokkuvõte täpsustab eespool kirjeldatud üldist logode vasakjoondust.

### Majutuse ööbijate andmed

Administraatori, sponsorite ja korraldajate majutuse vorm kasutab sama nime ja sünniaja sisestust kui esindaja. Täituvusarvestus nõuab mõlemat väärtust. Andmed salvestuvad lahtrist lahkudes; sünniaja kehtivust kontrollib ka server. Kuupäev on nähtav hotellilingil ja Exceli ekspordis. Lisainfo välja töölaualaius on 50%.
