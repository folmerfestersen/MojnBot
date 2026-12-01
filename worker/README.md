# MojnBot-worker (Cloudflare Workers AI)

Workeren giver MojnBot en rigtig sprogmodel (Gemma 4 26B) uden API-nøgle i browseren.
Den kører gratis på Cloudflares Workers Free-plan med 10.000 "neurons" om dagen
(ca. nogle hundrede svar). Når kvoten er brugt, eller workeren fejler, tager
regelmotoren på siden over automatisk, og den prøver først AI'en igen næste døgn
(nulstilles kl. 01:00 dansk vintertid / 00:00 UTC). På Free-planen kan der ikke
komme en regning: kald ud over kvoten fejler bare.

## Opsætning i browseren (ca. 10 minutter)

1. Opret en gratis konto på https://dash.cloudflare.com (intet betalingskort nødvendigt).
2. Gå til **Workers & Pages** → **Create** → vælg *Hello World*-workeren.
   Navngiv den `mojnbot` og tryk **Deploy**.
3. Tryk **Edit code**, slet alt i editoren, og indsæt hele indholdet af `worker.js`.
   Tryk **Deploy**.
4. Gå til workerens **Settings** → **Bindings** → **Add** → **Workers AI**.
   Variabelnavnet skal være `AI`. Gem (deploy igen, hvis den beder om det).
5. Kopiér workerens adresse, fx `https://mojnbot.dit-navn.workers.dev`.
   Åbner du den i browseren, skal der stå `{"ok":true,...}`.
6. Sæt adressen ind i `js/config.js` som `workerUrl`, og push.

## Fra terminalen (alternativ)

```bash
cd worker
npx wrangler login
npx wrangler deploy
```

## Hvordan det hænger sammen

```
Bruger skriver
  └─ js/mojnbot.js: analyser()
       ├─ fast svar (oversæt, gloser, sladderkapitler, klokken, navn/by) → vises direkte
       └─ fri snak / steder / emner
            ├─ workerUrl sat og kvote ikke brugt → worker → Gemma (med FAKTA fra
            │    data/viden.js + PROFIL om brugeren) → Oversaetter.efterbehandl()
            └─ ellers / ved fejl → regelmotorens svar (fallback)
```

Workeren accepterer kun kald fra folmerfestersen.github.io, sønderjyskordbog.dk og localhost
(`TILLADTE_ORIGINS` øverst i `worker.js`). Model, svarlængde og stavereglerne
til modellen kan også rettes øverst i filen.

## 👎-feedback (valgfrit)

Når nogen trykker 👎 under et svar, sender siden spørgsmål og svar til `/feedback` på workeren. Sådan gemmes det:

1. Cloudflare-dashboardet → **Storage & Databases → KV** → **Create** → kald den `mojnbot-feedback`.
2. Gå til din worker → **Settings → Bindings → Add → KV namespace**. Variabelnavn: `FEEDBACK`, vælg `mojnbot-feedback`. Gem.
3. Indsæt den nye `worker.js` i editoren og tryk **Deploy**.
4. Tjek at `https://mojnbot.folmerfestersen.workers.dev` viser `"version":3` og `"feedback":true`.

Feedbacken ligger under KV → `mojnbot-feedback`, én post pr. 👎 (nøgle `fb:<tidspunkt>`), og slettes automatisk efter et år. Uden binding virker alt andet som før, og siden gemmer bare de seneste 50 i browserens localStorage (`mojnbot.feedback`).

## Privat oversigt over forslag (forslag.html)

Forslag fra ordbogen ("Foreslå et oe" og "Ret elle foreslå") og 👎 fra MojnBot kan ses samlet på
`https://folmerfestersen.github.io/MojnBot/forslag.html`. Siden kræver en adgangskode:

1. Indsæt den nye `worker.js` i Cloudflare-editoren og tryk **Deploy**
   (`https://mojnbot.folmerfestersen.workers.dev` skal nu vise `"version":5`).
2. Gå til workerens **Settings → Variables and Secrets → Add**.
   Vælg typen **Secret**, kald den `ADMIN_KODE`, og skriv en lang adgangskode, som kun du kender. Gem og deploy.
3. Åbn `forslag.html`, og skriv adgangskoden. Den huskes, indtil fanen lukkes.

På siden kan du filtrere mellem nye ord, rettelser og 👎, kopiere dem (fx til Claude) og slette dem, du er færdig med.
Adgangskoden ligger kun hos Cloudflare og aldrig i koden på GitHub.


## Flere admin-logins

Ud over `ADMIN_KODE` (Mikkel) kan workeren have flere koder. Opret en hemmelighed (Secret) med navnet `ADMIN_KODE_<NAVN>`, fx `ADMIN_KODE_TOBIAS`. Navnet vises som "logget ind som Tobias" i admin-siden.

## Besøgstal (version 6)

Ordbogen sender `POST /tael` én gang pr. sidevisning. Workeren lægger 1 til nøglen `tael:ordbog:ÅÅÅÅ-MM-DD` i KV. Der bruges ingen cookies, og der gemmes intet om den besøgende. Fanen 📊 Besøg i forslag.html henter tallene via `GET /statistik`.

Bemærk: Cloudflares gratis KV tillader ca. 1.000 skrivninger om dagen i alt. Bliver det for lidt, tæller workeren bare ikke resten af dagen (siden virker stadig).
