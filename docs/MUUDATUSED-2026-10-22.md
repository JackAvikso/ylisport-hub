# Kohalikud muudatused 22.10.2026

> Ajalooline töövooru kirjeldus. Hilisemad muudatused ja praegu kehtiv töövoog on [28.10.2026 koondis](MUUDATUSED-2026-10-28.md).

## Autasustamise olekud

- Autasustamise kaardil on keskel kolm üksteist välistavat olekunuppu: „Töös”, „Valmis” ja „Autasustatud”. Oleku vahetamiseks valitakse vastav nupp.
- Kaardid on samanimelistes kolmes akordionis. Senised „Valmis” märked säilivad valmisolekuna.
- „Ülevaade” tabel näitab kõiki kolme olekut. „Prindi” aknas saab alad ja arvestused sama oleku järgi filtreerida; eksporditakse ainult nähtavad valitud read.
- Autasustamise vahelehtede nupud kasutavad heledas vaates sama mõõtu kui muud tegevusnupud; aktiivne nupp järgib ürituse värvi.
- Autasustamise järjekorras on spordialad ees, seejärel aktiivseimad ja väärtuslikumad osalejad ning lõpus „Tulemusarvestus” ja „Aktiivsusarvestus”. Koondarvestused kasutavad „Üldtulemused” andmeid; tulemusarvestuse kaart näitab ainult kohta, kõrgkooli ja kogusummat. Mõlemat koondarvestust saab märkida olekuga, näha ülevaates ning valida PDF-, Exceli- või Wordi väljundisse.
- Kohalik PostgreSQL varundati enne migratsiooni `0024` ning migratsioon rakendati ainult kohalikus andmebaasis. Railway testkeskkonda ei muudetud.
