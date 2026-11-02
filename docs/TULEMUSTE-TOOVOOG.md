# Tulemuste sisestamise ja avaldamise töövoog

Seis: kohalik versioon 28.10.2026. Juhend ei kinnita sama versiooni olemasolu Railway keskkonnas.

## Sisestamine ja avaldamine

1. Ava spordiala tulemuste sisestamine. Muutmiseks peab kasutajal olema vastav õigus ning ala aktiivne muutmislukk.
2. Sisesta tulemused. Päises on „Sisestamiseks avatud“ ja eraldi avaldamise olek.
3. Lahku muudetud lahtrist Tab-klahviga või klõpsuga mujale. Rea andmed salvestuvad automaatselt. Taimerit ei ole; iga klahvivajutus ei salvesta.
4. Vea korral paranda sisend või kasuta „Proovi uuesti“. Eduka salvestamise teadet ei kuvata.
5. Vali „Peata sisestamine“. Päises on „Sisestamiseks suletud“ ning ilmub „Avalda esialgsed tulemused“.
6. Avalda esialgsed tulemused. Puuduvaid tulemusi võib olla; käsitsi kohtade jada peab vastama kontrollidele.
7. Parandamiseks kasuta „Võta avalikust maha ja muuda“. Ala ei ole muutmise ajal avalik. Peata sisestamine ja avalda pärast parandusi uuesti.
8. Lõplik kinnitamine kontrollib tulemuste täielikkust, registreeringuid ja vajadusel finaaliandmeid. Ürituse lõpetamisel kehtivad lisaks ürituse enda kontrollid.

Avaldamisnuppu avatud sisestamisel ei peideta ainult kasutajaliideses: server kontrollib samuti, et sisestamine oleks peatatud või ala juba lõplik.

### Avaliku vaate andmeallikas

Avalik spordiala leht kontrollib avaldamise olekut ja loeb seejärel jooksvaid tulemusekirjeid. See ei ole külmutatud avaliku tulemuseversiooni lugeja. Avaldamisel talletatav snapshot ei muuda seda lehte automaatselt snapshot-põhiseks.

Iga tulemusi muutev tee peab säilitama reegli: avaldatud tulemusi enne avalikust eemaldamist ei muudeta või neid mõjutav parandustoiming eemaldab avaliku oleku. Snapshot-välja olemasolu ei tõenda, et suvalised andmemuudatused ei jõua avalikku vaatesse.

## Automaatsalvestuse piirid

- Salvestatakse terve rea hetkeandmed lahtrist lahkumisel. Muutmata rida ei saadeta uuesti ainult fookuse liigutamise pärast.
- Sama rea päringud täidetakse järjest. Järgmine kasutab eelmise salvestuse kinnitatud versiooni. Teise akna vastuolu, aegunud lukk ja serveri vead ei tähenda edukat salvestust.
- Salvestusviga jätab väärtused vormi; „Proovi uuesti“ saadab vormi praeguse sisu.
- Täislehe sulgemise/uuendamise eel on salvestamata või poolelioleva päringu korral beforeunload-hoiatus. Kõigi rakendusesiseste navigeerimiste blokeerimist ei ole eraldi kinnitatud; kontrolli seda enne päriskasutust.
- Ajaosad on eraldi lahtrid. Ühe osa juurest lahkumine võib salvestada rea enne järgmise osa sisestamist. See ei ole kogu ajarühma ühine blur ega kirjutamispausi taimer.
- Aja parser käsitleb tühje ajaosi nullina, kui mõni osa on täidetud. Osaline minutite/sekundite sisestus võib seetõttu olla juba arvuliselt kehtiv. Avaliku töövoo kaitse on sisestamise ajal avalikust maas olemine; puuduvat osa ei saa alati kasutaja kavatsusena tuvastada.
- Finaali poolik tulemus võib salvestuda mustandina. See ei vii kategooriat finaalijärjestusse ning takistab lõplikku kinnitamist, kuni tulemus või mitteosalemine on lahendatud.

## Eelvoor ja finaal

Spordiala loomisel või veel muutmiseks lubatud põhiseadetes vali „Eelvoor ja finaal“. Olemasolevale lukustatud põhiseadetega alale ei lisata seda seadistust vaikimisi.

1. Täida eelvooru tulemused.
2. Ava „Finaali valik ja tulemused“, leia osaleja/tiim ja märgi „Finaali“. Märke salvestamiseks lahku märkeruudust. Finaali saab valida täieliku kehtiva eelvoorutulemusega osaluse.
3. Peata sisestamine ja avalda esialgsed tulemused, et osalejad näeksid nime kõrval „Finaali“ kutset.
4. Enne finaalitulemuste sisestamist võta ala avalikust maha ja ava muutmine. Kutse avalikus vaates ja peidetud muutmisetapp on eri etapid.
5. Sisesta finaalitulemus või vali „Ei osalenud finaalis“. Aja puhul sisestatakse finaali kestus; punktiala puhul punktid, kohaala puhul koht finaalis, kombineeritud alal mõlemad näitajad. Non-Stopi finaalis sisestatakse finaali punktisumma, mitte teine kolme alaosa kalkulaator.
6. Kui kõik sama kategooria finalistid on lahendatud, muutub selle kategooria paremusjärjestus. M ja N arvestatakse eraldi. Peata sisestamine ning avalda koondtulemus.

| Rühm                                   | Lõppjärjestus                                     |
| -------------------------------------- | ------------------------------------------------- |
| Täieliku finaalitulemusega osalejad    | Ees, finaalitulemuse järgi                        |
| Mittefinalistid ja finaali mittetulnud | Finalistide järel ühiselt eelvooru tulemuse järgi |
| Kõik finalistid pole veel lahendatud   | Säilib eelvooru järjestus                         |

Finaali ja eelvooru võrdsed arvväärtused ei tekita omavahelist viiki üle rühmade piiri. Võrdne finaalitulemus jagab finalistide kohti. Eelvoorutulemus säilib andmetes ja tabelis. Kohad ning kõrgkoolide tulemusarvestuse punktid arvutatakse kasutatavast järjestusest.

Finaalivormis on praegu „Ootab finaalitulemust“, „Finaalitulemus“ ja „Ei osalenud finaalis“. Eraldi finaali DSQ-poliitikat ei ole selles töövoorus kokku lepitud ega lisatud; eelvooru üldine DNS/DSQ loogika säilib. Exceli import ei ole eraldi finaaliimport: finaal sisestatakse käsitsi.

## Kustutamine

| Toiming                                   | Eemaldab                                                                        | Säilitab                                                       |
| ----------------------------------------- | ------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Kustuta ainult sisestatud tulemused       | Ala tulemuse väärtused, kohad, punktid, finaalimärked/-tulemused ja impordivead | Ala osalused, ID-seosed, võistkonnad ja liikmed                |
| Kustuta kõik sisestatud tulemused ja ID-d | Selle ala osalused, võistkonnad, liikmeseosed, tulemused ja impordivead         | Ürituse osalejate alusnimekiri ning teiste alade osalused      |
| Kustuta võistkond                         | Üks võistkonna osalus koos liikmeseoste ja tulemustega                          | Inimesed ürituse osalejate nimekirjas ja teiste alade osalused |

„Kustuta“ avab valikud kinnitavas dialoogis. „Kustuta võistkond“ küsib kinnitust ega vaja „Kustuta ka tulemus“ märkeruutu. Esindaja eelregistreerimise vaade kasutab sama osaluse kirjet; kustutatud võistkond kaob ka sealt. Ühe ala kõigi andmete tühjendamine nõuab avatud, avalikust maas ala ja aktiivset sisestuslukku.

## Koodi peamised vastutusalad

- Spordiala skeem ja validatsioon: `src/db/schema.ts`, `src/domain/sport.ts`.
- Järjestus ja punktid: `src/domain/results-ranking.ts`, `src/results/service.ts`, `src/domain/scoring.ts`.
- Serveritoimingud: `src/app/haldus/uritused/[eventId]/tulemused/actions.ts`.
- Blur-salvestus: `src/components/use-result-blur-save.ts`, `src/components/result-autosave-queue.ts`.
- Avalik tabel ja eksport: `src/components/public-result-table.tsx`, `src/exports/sport-export.ts`.
- Kustutamine: `entries → entry_members/results` kustuvad cascade-seoste kaudu; `participants` kirjeid selleks ei kustutata.

## Exceli impordi tühi olekulahter

Tühi või ainult tühikutega „Olek (tulemus/DSQ/DNS)” lahter tähendab vaikimisi „Tulemus”. Sama kehtib olekuveeru puudumisel. DSQ ja DNS määratakse failis eraldi.

Kui tulemusväärtus puudub, imporditakse osaleja või võistkonna rida siiski, kuid tulemus jääb olekusse „Sisestamata”. See ei tähenda rea vahelejätmist. Null punkti on sisestatud tulemus. Poolikud vahetulemused jäävad lõpetamata; tavapärane vigaste andmete kontroll säilib.

Kontrollitud impordi ja näidisfailide 17 testiga, sealhulgas individuaal- ja tiimiridade, tühikute, nullpunktide ning DSQ/DNS juhtumitega.
