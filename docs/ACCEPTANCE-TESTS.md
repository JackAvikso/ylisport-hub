# Vastuvõtutestide kontrollnimekiri

Enne pärisvõistlust tehakse anonüümse demo või kopeeritud testkeskkonnaga vähemalt järgmised rajad.

- Administraator loob ürituse, muudab avalikku aadressi, laadib logo ning kontrollib PNG/PDF QR-koodi.
- 2000 osaleja import lõpetab ka vigaste ridade korral; duplikaat-ID, puuduv kool ja vigane sugu on parandatavad osalejate lehel.
- Sisestaja loob kõik neli tulemusetüüpi, individuaal- ja võistkonnaala ning mõlemad sooarvestused.
- Esindaja limiitide 0/2, 2/2 ja 3/2 olekud, tähtaja saabumine, vale kooli individuaalosaleja, eri kooli tiim ning sama osaleja kordus läbivad kinnitatud loogika.
- Kaks kasutajat avavad eri alad; sama ala teine avamine blokeeritakse. Katkenud ühenduse lukk aegub umbes kahe minuti järel.
- Punkti-, aja-, koha- ja kombineeritud tulemused järjestuvad; viik, DSQ, DNS, puuduv start/lõpp ja poolik tiim kuvatakse õigesti.
- Paremuspunktid on 12/10/8/7/6/5/4/3/2/1; sama kool ei hoia kohti kinni ja eri koolide viik keskmistatakse.
- Aktiivsus loeb ühe inimese alal üks kord, DSQ loeb ja DNS ei loe; eri kooli tiimiliikme aktiivsus läheb tegelikule koolile.
- Esialgne avaldamine lubab puuduvaid tulemusi, lõplik kinnitamine mitte; käsitsi kohtade vigane jada blokeerib avaldamise.
- Avalik mobiilivaade, ID/nimeotsing, 50 kategooriaga koondid, 2000 osaleja lehitsemine ning Excel/PDF ekspordid kontrollitakse Chrome'is, Edge'is ja mobiilses Safaris/Chrome'is.
- Osaleja soo/kooli muutus ja kustutamine taasavavad mõjutatud lõpliku ala, eemaldavad avaliku versiooni ning arvutavad kohad ja koondid uuesti.
- Üritust ei saa lõpetada enne kõigi alade kinnitamist; lõpetamine lukustab muutmise ja lõplik PDF-pakett avaneb.
- Varukoopia taastatakse eraldi testandmebaasi ja selle avalik tulemus võrreldakse lähteandmetega.

Automaatne alus: `pnpm check`, `pnpm build`, `pnpm test:e2e`. Koormuse siht on vähemalt 1000 samaaegset avaliku vaate lugejat; see mõõdetakse tootmisega võrreldavas testkeskkonnas.
