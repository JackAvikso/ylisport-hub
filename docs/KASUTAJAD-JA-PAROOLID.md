# E-postiga kontod ja parooli taastamine

Rakendatud lokaalselt 28.10.2026. Railway keskkonda pole avaldatud.

## Kasutamine

- Süsteemi administraator loob konto kasutajanime ja nimega; e-post ei ole konto loomiseks vajalik. Loomisel kuvatakse üks kord juhuslik algparool, mille administraator annab kasutajale turvaliselt üle. E-kirja konto loomiseks ei saadeta. Esimesel sisselogimisel peab kasutaja parooli vahetama.
- Ürituse rollid ja kõrgkooliseosed määratakse endiselt eraldi. Konto loomine ei anna automaatselt ligipääsu ühelegi üritusele.
- Sisselogimisel saab kasutada kasutajanime või olemasolu korral e-posti. Suur- ja väiketähti ei eristata.
- „Unustasid parooli?” saadab taastamislingi aktiivse konto e-postile, kui see on hiljem lisatud ja SMTP seadistatud. E-postita konto parooli ei saa selle voo kaudu taastada. Vastus ei avalda, kas konto eksisteerib.
- Kasutajate haldusest saab muuta nime/e-posti ja saata taastamislingi, kui SMTP on seadistatud. Blokeeritud kontole linki ei saadeta.

## Olemasolevad kontod

Migratsioon ei mõtle olemasolevatele kontodele e-posti aadresse välja. Kuni e-post puudub, töötab vana kasutajanimega sisselogimine. Administraator lisab kasutajate halduses õige e-posti; pärast seda kasutatakse sisselogimisel e-posti. Parool ja ürituse õigused säilivad.

E-posti muutmine lõpetab selle konto kõik seansid ja tühistab vanad taastamislingid. See kehtib ka administraatori enda konto kohta. Vajadusel saadab administraator seejärel uue lingi.

## Linkide käitumine

Link kehtib 30 minutit ja töötab ühe korra. Uue lingi väljastamine tühistab eelmise; lingi avamine ise seda ei kuluta. Parooli edukas määramine lõpetab kõik varasemad seansid. Parool on 12–256 märki pikk. Andmebaasis on lingi SHA-256 räsi, mitte link ise. E-posti muutmine ja blokeerimine tühistavad väljastatud lingid.

Taastamispäringud on piiratud e-posti kaupa (5 / 15 minutit) ja IP kaupa (20 / 15 minutit). Administraatori kordussaatmine on piiratud kasutaja kaupa (5 / 15 minutit). Üheaegsed sama lingi kasutamised ei saa mõlemad õnnestuda.

## Kohalik testpostkast

Arenduses on vaikimisi `MAIL_MODE=local`. Kirjad salvestatakse gitist välistatud `.local-mail/` kausta; neid saab vaadata süsteemi administraatorina lehel `/haldus/kasutajad/testpostkast`. Päris e-kirju ei saadeta. Postkast sisaldab ligipääsulinke: ära jaga selle faile ega lisa neid versioonihaldusse. Tootmisrežiimis kohalik postkast ei tööta.

## SMTP seadistamine hiljem

Päris saatmiseks seadista `MAIL_MODE=smtp`, `APP_URL`, `SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM` ning vajadusel `SMTP_USER` ja `SMTP_PASSWORD`. Port 587 kasutab nõutud STARTTLS-i; pordi 465 puhul määra `SMTP_SECURE=true`. Avalik `APP_URL` peab kasutama HTTPS-i. HTTP on lubatud ainult localhost-aadressidele. Link koostatakse seadistatud APP_URL-ist, mitte päringu Host-päisest.

SMTP saatmine ja kirja kohalejõudmine vajavad enne avaldamist eraldi kontrolli. Kohalik testpostkast ei tõenda SMTP toimimist. Kirja saatmise ebaõnnestumisel konto säilib, kuid vastav token tühistatakse; administraator saab kutse uuesti saata.

## Andmebaas ja kontrollid

Migratsioon `0031_amused_gambit.sql` lisab kasutaja e-posti, kuvatava nime, kinnitamise aja ning paroolilinkide tabeli. Enne migratsiooni varunda andmebaas. Kohalikus keskkonnas rakendati migratsioon pärast kasutajate ja seansside varundamist; viis olemasolevat kontot säilisid.

Automaattestid failis `src/auth/password-recovery.test.ts` kontrollivad ühekordset kasutamist, aegumist, uue lingi mõju, blokeeritud kontot, e-posti muutmist, seansside lõpetamist ja paralleelset päringupiirangut. Andmebaasitestid vajavad eraldi kohalikku testandmebaasi või teadlikku `RUN_LOCAL_AUTH_TESTS=1` käivitust; testkasutajad eemaldatakse pärast testi.

## Ürituse autasustaja ja direktor

Ürituse „Kasutajad ja rollid” vaates saab administraator määrata rolli „Autasustaja” või „Direktor (ainult vaatamine)”. Ühel kasutajal on üritusel üks roll; uue rolli määramine asendab senise. Ürituse roll ei anna ligipääsu teistele üritustele ega üldistele alusnimekirjadele või süsteemi kasutajate haldusele. Süsteemi administraatori üldõigus jääb kehtima.

- Autasustaja näeb ürituse üldvaadet, avalikke tulemusi ja autasustamist. Saab muuta olekuid Töös / Valmis / Autasustatud ning filtreerida ja eksportida autasustamise nimekirju. Tulemusi, osalejaid ja seadeid muuta ei saa.
- Autasustamise olekuid muudavad ainult administraator ja autasustaja. Sisestaja saab autasustamist vaadata ning eksportida. Auditis säilivad muutja, aeg ning eelmine ja uus olek.
- Direktor näeb ürituse haldusandmeid, detaile, aruandeid, registreeringuid, majutust, auditit ja ürituse kasutajate loendit. Otsing, filtrid ja eksport on lubatud. Muutmisvormid ja -nupud on peidetud; serveri kirjutamistoimingud keelatud. Direktor ei saa avaldada, kustutada, lisada ega muutmist avada.

Andmebaas vajab migratsiooni `0032_open_shotgun.sql`, mis lisab rollid `awarder` ja `director`. Rakendatud ainult kohalikus andmebaasis.

## Konto kustutamine

Süsteemi administraator saab kontode lehel valida „Kustuta konto”. Kinnitus näitab kasutaja nime ja e-posti; kustutamiseks tuleb märkida kinnitus ja vajutada „Kustuta konto lõplikult”. „Loobu” ei muuda andmeid. Enda kontot ega viimast aktiivset süsteemi administraatorit kustutada ei saa. Kui nimi või e-post on pärast vormi avamist muutunud, tuleb lehte värskendada ja uuesti kinnitada.

Konto, ürituste rollid ja esindajaseosed, seansid, paroolilingid ning kasutaja sisestuslukud eemaldatakse. Registreeringud, liikmed, tulemused, avaldamised ja muud ürituse andmed säilivad. Auditikirjetesse säilitatakse enne konto eemaldamist `metadata.deletedActor` (ID, nimi ja e-post); auditivaates kuvatakse kustutatud kasutaja nimi ja ID. Senist auditi sisu ei kustutata. Konto kustutamine ise auditeeritakse süsteemis ja kasutaja üritustel.

Ürituse administraator saab endiselt ainult oma ürituse ligipääsu eemaldada. Blokeerimine jääb ajutiseks võimaluseks alles. Konto kustutamine ja blokeerimine kasutavad ühist tehingulukku; paralleelsed administraatorite kustutamised ei saa jätta süsteemi aktiivse administraatorita.

## Veateadete õigused

„Lahenduse ootel” (kasutaja teated ja süsteemi veateated): süsteemi-/ürituse administraator saab muuta lisainfot, märkida lahendatuks ning arhiveerida. Sisestaja ja direktor saavad ainult vaadata, otsida, filtreerida ja sortida. Autasustajale ja kõrgkooli esindajale see haldusvaade ei avane. Õiguste tabelis on eraldi rida „Veateated (Lahenduse ootel)”. Kirjutamispiirang kehtib ka otsepäringutele.

## Õiguste tabeli esitus

Kasutajate lehe rolliveergude järjekord on Admin, Sisestaja, Autasustaja, Direktor, Esindaja. Kõik rollid kasutavad sama tähendusega õiguste puhul sama olekumärgise kujundust.

Eraldi real „Autasustamise olekud” on administraatoril ja autasustajal „Lubatud”; sisestajal, direktoril ja esindajal „Puudub”. See kirjeldab olekute Töös / Valmis / Autasustatud muutmist, mitte autasustamise vaatamise õigust.
