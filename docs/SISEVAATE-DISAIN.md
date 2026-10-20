# Sisselogitud töövaadete kujundus

Administraatori, tulemuste sisestaja ja kõrgkooli esindaja töövaated kasutavad ühist kujunduskeelt. Esindaja töövoogude täpsem kirjeldus on failis [ESINDAJA-VAATE-DISAIN.md](./ESINDAJA-VAATE-DISAIN.md).

- Vasak menüü on tume, Ylisporti värviribaga. Sisu jääb menüüst eraldi ja kasutab heledat tausta.
- Suur lehepealkiri on Bebas Neue kirjas. Sisutekst, tabelid, vormid ja nupud on Archivo kirjas. Pealkirja all on õhuke eraldusjoon.
- Kaartidel ja tööpaneelidel on valge taust, 1 px helehall raam (`#dedede`), 3–5 px ümardus ja puudub hajutatud vari. Pesastatud osad on eraldatud õhukese joone või alamkastiga.
- Peamised toimingud järgivad ürituse valitud värvi CSS muutujate `--green`, `--green-soft` ja `--accent-foreground` kaudu. Hoiatuse, vea ja valmisoleku värvid säilitavad oma tähenduse koos tekstiga.
- Tavaline sisu on kuni 1180 px lai. Tihedad tulemuste sisestamise ja majutuse töövaated võivad olla laiemad. Kitsal ekraanil murduvad kaardid ja vormid ühte veergu; laiad tabelid kerivad oma raami sees horisontaalselt.
- Ürituse ülevaate päises kuvatakse ürituse logo, kui see on üldandmetes määratud.
- Ürituse ülevaade näitab osalejate ja osaluste arvu ning kahte edenemisriba: avaldatud esialgsed tulemused ja kinnitatud lõplikud tulemused kõigist lisatud spordialadest. Lõplikuks kinnitatud ala arvestatakse ka esialgse avaldamise ribal.
- Üldine halduse kujundus on piiratud `src/app/globals.css` selektoriga `.management-content:not(:has(.representative-portal, .management-public-results))`. Esindaja kujundus on oma `representative-portal-*` plokkides. Lingiga avatavad registreeringute ja majutuse lugemisvaated kasutavad sama kaardi- ja tabelikeelt.
- Spordialade lisamise ja seadistamise ning tulemuste haldamise lehed kasutavad lisaks `src/app/haldus/staff-workflows.css` piiritletud stiile: valikuväljad, sisestusribad, impordiplokid ja tulemuste read järgivad sama kaardi- ja aktsendivärvi loogikat.
- Eelregistreerimise haldaja vaade, registreerimislimiidid ja korraldaja lingid kasutavad sama faili piiritletud stiile. Ülevaatetabel, kõrgkoolide üksikasjad ja vormid säilitavad kitsal ekraanil oma raami sees kerimise. Esindaja vaate eraldi kujundus jääb kehtima.
- Tulemuste kasutajale nähtavad olekud on „Tulemusi pole“, „Sisestamine pooleli“, „Esialgsed avaldatud“ ja „Lõplik“. Andmebaasi `locked` on sisemine peatatud sisestamise etapp; avaldatud esialgseid tulemusi tähistab avaldamise olek. Samaaegse muutmise lukk on sellest eraldi ning seda näidatakse vajaduse korral kasutaja nimega.

Avalikud tulemused kasutavad sama kirja, kuni 1180 px sisulaiust, õhukesi heledaid raame, väikest nurgaümardust ja ürituse valitud teemavärvi tegevusnuppudel. Avaliku vaate tume bänner ja Ylisporti värviriba säilitavad oma eraldi rolli. Sisselogimise leht on eraldi kujundusega.
