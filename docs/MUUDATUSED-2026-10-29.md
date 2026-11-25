## Esindaja põhinuppude ääris

Esindaja vaate põhinuppude must ääris asendatud nupu aktsendivärviga. See ühtlustab ka oma kõrgkooli tulemuste allalaadimise nupu ülejäänud kujundusega. Brauseris kontrollitud, et äärise ja tausta värv kattuvad ning puudub lisavari. Ainult lokaalselt.

## Väärtusliku osaleja tähtajarida

Esindaja tähtajaloendi Väärtuslik osaleja real eemaldatud eraldi kollane taust nii heledas kui tumedas vaates. Rida kasutab ülejäänud loendiga sama tausta; Valimata märge ja link säilivad.

## Esindaja registreeringute hoiatused

Registreeringu detailide alumised hoiatused kasutavad nüüd tulemuste haldusega sama row-warning kujundust. Kaldkirjas kitsas kollane riba asendatud tavakirja, sisevahede ja ümardatud nurkadega teatega; tumedas vaates hele kollane tekst tumedal taustal koos äärisega. Rakendatud mõlemas registreeringu hoiatusloendis. Brauseris kontrollitud tumeda teema värvireegleid esindaja konteineris. Ainult lokaalselt.

## Esindaja tulemuste spordialade akkordionid

Esindaja oma kõrgkooli tulemuste lehel on iga spordiala eraldi vaikimisi suletud details/summary akkordionis. Päis kuvab „Spordiala: nimi” ja tulemuste arvu; avamisel kuvatakse sama ala tabel. Natiivne element toetab klaviatuuri ning avamisindikaator ja fookuseraam on nähtavad. Tulemuste sisu, õigused ja Exceli allalaadimine säilivad. TypeScript ja sihitud ESLint läbitud. Ainult lokaalselt.

## Ööbijate lisainfo välja suurus

Ööbijate lisamise avatud toavormis on Lisainfo vaikimisi üherealine, minimaalse kõrgusega 42px senise 84px asemel. Mitmerealine sisu ja välja vertikaalne suurendamine säilivad. Ainult lokaalselt.

Esindaja tulemuste akkordioni pealkirjas kuvatakse ainult ala nimi, ilma eesliiteta „Spordiala:”. Tulemuste arv säilib. See täpsustab eespool kirjeldatud päise sõnastust. Ainult lokaalselt.

## Veateate saatmise dialoogi tume teema

Avaliku/esindaja tulemuste veateate dialoog kasutab tumedas haldusvaates tumedat pinda, heledat teksti ja ühtseid ääriseid. Teemamuutujad katavad pealkirja, sulgemisnupu, väljade sildid, abiteksti, teemavaliku menüü ja eduteate akna. Avaliku heleda vaate värvid jäävad vaikimisi samaks; saatmisnupu värviriba säilib. CSS vormindatud ja komponendi ESLint läbitud. Ainult lokaalselt.

## Esindaja tulemuste Exceli eksport

Failinimi on kõrgkooli täisnimi koos sõnaga tulemused (.xlsx), UTF-8 päisega. Iga spordiala eksporditakse eraldi lehele; Exceli jaoks lubamatud nimemärgid eemaldatakse ja korduvad lehenimed eristatakse. Koht on esimene veerg, individuaalaladel Võistkond veerg puudub. Ala vorm tuuakse andmetest, mitte võistkonnanime olemasolust. Säilivad vahetulemused, avaldamise olek, filtrid ja külmutatud päis. TypeScript ning genereeritud faili taasavamise test läbitud. Ainult lokaalselt.

## Kõrgkooli majutuse kogusumma

Esindaja majutusvaates kuvatakse majutuskohtade valikuriba paremal Majutus kokku. Summa hõlmab kõiki esindaja kõrgkoolile määratud majutusüksusi, mitte üksnes valitud hoonet. Kasutatakse sama bookingTotal hinnaloogikat nagu tubadel (sh hinnamuudatused, neljapäev ja lisavoodid). Ainult lokaalselt.

## Ööbijate vormi automaatsalvestus

Ööbija nimi ja lisainfo salvestuvad väljalt lahkumisel; neljapäeva märkeruut salvestub kohe muutmisel. Salvesta tuba nupp eemaldatud, edukuse teadet ei kuvata. Vea korral säilivad sisestatud väärtused, kuvatakse veateade ja Proovi uuesti. Muutumatut vormi ei salvestata uuesti ning järjestikused päringud töödeldakse järjekorras. Brauseri sulgemisel hoiatatakse salvestamata või poolelioleva muudatuse eest. Kasutatakse olemasolevat serveritoimingut ja selle õiguste kontrolle ning majutuse vaate taasvärskendust. TypeScript ja sihitud ESLint läbitud. Ainult lokaalselt.

## Ööbijate sünniajad ja kompaktsem lisainfo

- Iga ööbija nime kõrval on sünniaja väli kalendrivalikuga. Sama vorm kehtib esindaja ning administraatori majutusvaadetes, sealhulgas sponsorite ja korraldajate majutus.
- Nimi ja sünniaeg salvestuvad lahtrist lahkudes. Poolik kirje säilib, kuid täidetuks loetakse koht alles nime ja sünniaja olemasolul. Varasemad nimed säilivad; puuduv sünniaeg tuleb täiendada.
- Kuupäeva tegelikku kehtivust ja tulevikukuupäeva kontrollitakse serveris; vigane sünniaeg ei kirjuta salvestatud andmeid üle.
- Täituvuse loendurid, rohelised toad ja esindaja tähtaja täitmine arvestavad mõlemat välja.
- Hotelli jagatud nimekirjas ja majutuse Excelis lisandus eraldi sünniaja veerg (pp.kk.aaaa). Excelis on sünniaeg iga ööbija oma real.
- Lisainfo välja laius on töölaual 50%, kitsal mobiilivaates 100%.
- Migratsioon `0033_worthless_stellaris.sql` lisab nullable kuupäevaveeru olemasolevaid nimesid muutmata. Rakendatud ainult lokaalselt, pärast kohalikku andmebaasivarundust.
- Kontroll: kuupäeva/täituvuse ja Exceli testid; brauseris nime ning sünniaja automaatsalvestus, tulevikukuupäeva tõrjumine, lehe uuendamise järel säilimine, hotellilingi kuupäev ja lisainfo 50% laius.

### Majutuse poolikud ööbijakirjed

- Ainult nime või ainult sünniajaga kirje on lubatud ja salvestub lahtrist lahkudes. Teiste kohtade tühjaks jätmine ei takista salvestamist.
- Iga pooliku ööbija väljade all on kollane hoiatus puuduva nime või sünniaja kohta; hoiatus kaob kohe mõlema välja täitmisel. Täiesti tühja koha juures hoiatust pole.
- Brauseris kontrollitud mõlemat sisestamisjärjekorda, pooliku kirje säilimist pärast lehe uuendamist ning hoiatuse ilmumist ja kadumist.

### Parooli taastamise nupu kujundus

- Sisselogimise ja paroolivaadete kõrvaltegevuste nupud kasutavad keskele joondatud rasvast teksti ilma lingi allajoonimiseta ning ühtset tumedat tausta ja hover/fookuse olekut.
- Brauseris kontrollitud kujundus ja „Unustasid parooli?” lingi navigeerimine taastamislehele. Ainult lokaalne muudatus.

### Esindaja kõrgkooli osalejad

- Esindaja menüüs on üldvaate järel esimene valik „Kõrgkooli osalejad”.
- Leht näitab ainult sellele kasutajale sellel üritusel määratud kõrgkooli osalejaid koos ID, nime, soo ja kommentaariga. Lehel pole muutmisnuppe.
- Exceli allalaadimine kasutab sama kõrgkooli määrangut; ligipääsu kontrollitakse serveris uuesti. Faili nimi sisaldab kõrgkooli nime.
- Kontrollitud TypeScripti tüübikontrolli ja ESLintiga. Muudatus on lokaalne.
