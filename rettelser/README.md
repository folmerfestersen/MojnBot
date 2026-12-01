# Rettelser til ordbogen

Læg en `.sql`-fil i denne mappe og push den. Workflowen *Læg rettelser ind i ordbogen* kører den mod databasen
(i én transaktion: fejler noget, bliver intet ændret), flytter filen til `udfoert/` og opdaterer `data/ordbog.json`.

- Ændringerne står som "Claude" i dashboardets log.
- Skriv rettelserne, så de kan køres to gange uden skade (fx `on conflict do nothing`, og tilføj kun stavemåder, der mangler).
- Ret aldrig i `data/ordbog.json` direkte: den bliver overskrevet fra databasen.
