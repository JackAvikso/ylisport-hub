# Tehnilised otsused

## Kinnitatud

- Rakendus on modulaarne TypeScripti monoliit Next.js raamistikul.
- Keskne andmebaas on PostgreSQL.
- Andmebaasile ligipääsuks kasutatakse Drizzle ORM-i ja versioonitud SQL-migratsioone.
- Sisemised võtmed on UUID-d; osaleja nähtav ID on unikaalne ühe ürituse piires.
- Ajad salvestatakse UTC-na ja kuvatakse ametlikus `Europe/Tallinn` ajavööndis.
- Domeeniloogika hoitakse kasutajaliidesest ja andmebaasist eraldi ning kaetakse üksustestidega.
- Lokaalne vastuvõtukeskkond käivitub Docker Compose'iga; veebirakendust saab arenduseks käivitada ka eraldi.
- Töövaadete põhikeel on alati eesti keel.
- Ligipääsetavuse tõttu ei edastata olekut ainult värviga.

## Teadlikult edasi lükatud

- Konkreetne tootmiskeskkonna teenusepakkuja ja domeen.
- Objektisalvestuse teenusepakkuja.
- E-posti saatmine ja paroolitaaste e-posti kaudu.
- Kõrgkooli esindaja eraldi telefonioptimeerimine.

