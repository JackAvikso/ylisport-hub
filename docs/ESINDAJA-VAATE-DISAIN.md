# Esindaja vaate kinnitatud kujundus

See on sisselogitud kõrgkooli esindaja vaate kehtiv kujundusjuhis. See kehtib ürituse **Ülevaate**, **Võistkondade registreerimise** (sh spordiala alamlehed), **Väärtusliku osaleja**, **Majutuse** ja **Kõrgkooli tulemuste** sisuosale ning vasakust menüüst avatavale **Märkasid tulemustes viga?** aknale. Varasemad mock-up'id ja nõuete versioonid kirjeldavad oma aja funktsioone, kuid nende erinev visuaalne lahendus ei asenda seda juhist.

Administraatori kunagine eraldi „Esindaja vaade“ lugemismoodul on eemaldatud. See juhis käsitleb ainult esindaja enda sisselogitud töövaadet.

## Paigutus ja piirid

- Vasak haldusmenüü ja ürituse bänner jäävad ühisteks kogu esindaja vaates. Lehepõhine kujundus algab bänneri all olevast sisuosast.
- Sisu kasutab ühist `representative-portal-body` laiust: kuni **1180 px**, kitsal ekraanil mõlemal küljel **24 px** vaba ruumi. Ükski alamleht ei lisa oma 896 px piirangut.
- Lehe pealkirja all on õhuke eraldusjoon. Lehe sisu jaguneb valgeteks kaartideks ja selgeteks alamosadeks. Kaartidel, vormidel, tabelitel ja akordionidel on üldjuhul **1 px helehall raam** (`#dedede`), väike **3–5 px nurgaümardus** ning terav must vari puudub.
- Pesastatud sisu ei saa topeltraami: näiteks registreeringute kaart sisaldab võistkondade ridu, avatud rea liikmed on oma õhukese raamiga alamkastis.
- Kitsal ekraanil murduvad veerud ja tegevused sobivalt; laia tabeli korral kerib tabel oma raami sees horisontaalselt.

## Kiri, värvid ja olekud

- Suured lehepealkirjad kasutavad **Bebas Neue** kirja. Sisukiri, vormiväljad, tabelid ja nupud kasutavad **Archivo** kirja.
- Ürituse valitud teema (`#594388`, `#24C9C5` või `#29B473`) määrab peamised aktsendid ja tegevusnupud. CSS-is kasutatakse selleks olemasolevaid `--green`, `--green-soft` ja `--accent-foreground` muutujaid; olematut `--accent` muutujat ei kasutata.
- Olekul on alati ka tekst. Kollane märgib pooleliolevat täitmist või hoiatust, heleroheline täielikult täidetud tuba või valmis valikut, punane viga või puuduv oluline sisestus. Teemavärv ei asenda oleku tähendust.
- Ürituse bänneri all olev Ylisporti värviriba kasutab sinist `#2676BB`, roosat `#E81A8C`, kollast `#F5D21F`, rohelist `#29B473`, tsüaani `#24C9C5`, lillat `#594388` ja punast `#E32440`.

## Komponendid ja teekonnad

- **Ülevaade:** põhinäitajad on laial ekraanil ühes reas. Nende all on algavad ja lõppenud alad kahes veerus, järjestatuna ajakava algus- ja lõpuaegade järgi. Kummaski veerus mahub korraga näha kuni kaheksa ala, ülejäänuteni saab kerida. Statistika on ühtsetes õhukese raamiga kaartides; täitmata ja täidetud tegevustel on vastav olekuvärv. „Tähtajad“ on eraldusjoontega loend, mille täituvus on kirjas ka arvudena.
- **Registreerimine:** spordiala valik on lihtne vahekaardirida. Võistkonna lisamine ja registreeringud on akordionid; avatud võistkonna liikmed on eraldi alamkastis. Otsing, koosseisu muutmine, piirangud ja hoiatused säilitavad olemasoleva tööloogika.
- **Väärtuslik osaleja:** valik ja eemaldamine salvestuvad kohe. Valiku olek ning kinnitusteated kasutavad sama kaardi- ja värvikeelt; eraldi salvestusnuppu pole.
- **Majutus:** majutuskohtade vahekaardid näitavad ainult määratud kohti. Toad on eraldusjoontega akordionis. Avatud toa sisestusvorm on oma õhukese raamiga; täielikult nimedega täidetud tuba on heleroheline. Saabumine neljapäeval kuvatakse toa real, kui see on valitud.
- **Kõrgkooli tulemused:** tulemused on spordialade kaupa kaartides. Tabelitel on hele päiserida, õhukesed joondusjooned ja vajaduse korral sisemine horisontaalne kerimine.
- **Märkasid tulemustes viga?** Menüüst avatav dialoog kasutab sama kirja, õhukest raami, väikest ümardust, sisselogimisnupuga sama värvigradiendiga saatmisnuppu ja teemavaliku loendit. Dialoogi ülaservas on bännerialuse ribaga sama seitsmevärviline riba. Avalik ja esindaja vaade kasutavad sama dialoogikomponenti ja selle ühte CSS moodulit. Suletud või saadetud veateate vorm ei tekita lehelt lahkumisel salvestamata muudatuste hoiatust; päriselt pooleliolevad muud vormid säilitavad hoiatuse.

## Teostuse lähtekohad

- Ühine esindaja päis ja sisu laiuse alus on `src/app/haldus/uritused/[eventId]/layout.tsx` ja `src/app/globals.css` klassid `representative-portal-*`.
- Lehtede ühine kaardi-, tabeli-, nupu- ja vormistiil on `src/app/globals.css` plokis `representative-portal-body:not(:has(.representative-lodging-content))`; majutuse erijuhud on klassis `representative-lodging-content`.
- Veateate dialoog asub tehniliselt vasaku menüü sees; selle stiil peab olema piiratud selektoriga `.representative-sidebar .result-error-dialog`, et avaliku tulemuste lehe dialoog säiliks oma kujundusega.
- Uue esindaja lehe lisamisel kasuta neid olemasolevaid komponente ja muutujaid. Administraatori, tulemuste sisestaja ja avalike tulemuste vaated järgivad sama kaardi-, nupu- ja kirjakeelt failis [SISEVAATE-DISAIN.md](./SISEVAATE-DISAIN.md); avalikul vaatel säilib tume bänner ja värviriba.

Esindaja vaate põhinupu ääris kasutab sama aktsendivärvi kui taust; musta kontuuri ega lisavarju ei kuvata.

Esindaja oma kõrgkooli tulemused on spordialade kaupa avatavates akkordionides. Päises kuvatakse spordiala nimi ja tulemuste arv. Vaikimisi on ala suletud; avamine kuvab selle tulemuste tabeli.

Ööbijate vorm salvestab nimed ja lisainfo lahtrist lahkumisel ning neljapäeva valiku kohe muutmisel. Edukat salvestamist eraldi teatega ei näidata. Salvestusvea korral jäävad väärtused vormi ja kuvatakse uuesti proovimise nupp.

### Ööbija sünniaeg

Iga ööbija kohta sisestatakse nimi ja sünniaeg. Mõlemad väljad salvestuvad lahtrist lahkudes. Poolik kirje säilib, kuid täidetud koht ja roheline tuba nõuavad nime ning sünniaega kõigil kohtadel. Puuduv sünniaeg kuvatakse hoiatusena. Sünniaja kalender toetab kuupäeva valimist; tulevikukuupäev pole lubatud. Lisainfo on töölaual 50% laiune, mobiilis täislaiune. Hotellilingil ja Exceli majutusnimekirjas on sünniaeg eraldi veerus.

Kõrgkooli osalejate otsing näitab trükkimise ajal nime või ID vasteid. Tühjendusnupp taastab kogu nimekirja. Otsing ei tekita salvestamata muudatuste hoiatust.

Esindaja ühise päise paremas servas kuvatakse tema kõrgkooli alusnimekirja logo ilma taustaplaadita, kui logo on lisatud.
