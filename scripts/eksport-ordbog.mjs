// Henter ordbogen fra Supabase og skriver data/ordbog.json i det format, MojnBot og ordbogen bruger.
// Køres af GitHub Action (.github/workflows/ordbog-eksport.yml). Kræver SUPABASE_URL og SUPABASE_KEY.
// Ordbogen er offentlig, så den offentlige nøgle (publishable eller anon) er nok til at læse den.
import fs from "node:fs";

const URL_ = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const KEY = process.env.SUPABASE_KEY || "";
const FIL = process.env.ORDBOG_FIL || "data/ordbog.json";
if (!URL_ || !KEY) { console.error("Mangler SUPABASE_URL eller SUPABASE_KEY"); process.exit(1); }

async function hentAlle(tabel, felter, orden) {
  const ud = [];
  for (let fra = 0; ; fra += 1000) {
    const r = await fetch(`${URL_}/rest/v1/${tabel}?select=${felter}&order=${orden}`, {
      headers: { apikey: KEY, Range: `${fra}-${fra + 999}`, "Range-Unit": "items" }
    });
    if (!r.ok) throw new Error(`${tabel}: HTTP ${r.status} ${await r.text()}`);
    const side = await r.json();
    ud.push(...side);
    if (side.length < 1000) return ud;
  }
}

const [kilder, ord, oversaet] = await Promise.all([
  hentAlle("kilder", "noegle,titel,url", "nr.asc,noegle.asc"),
  hentAlle("ord", "ord,betydning,klasse,eksempel,eksempel_da,varianter,egn,kilde,nr_g,nr_d", "id.asc"),
  hentAlle("oversaet", "da,sj", "nr.asc,da.asc")
]);

// Før den første import i dashboardet er databasen tom: så gør vi ingenting
if (ord.length === 0) { console.log("Databasen er tom endnu (ordbogen er ikke importeret). Springer over."); process.exit(0); }
// Sikkerhedsnet: en halv database må aldrig overskrive ordbogen
if (ord.length < 500 || oversaet.length < 500) {
  console.error(`Stopper: databasen ser tom ud (${ord.length} ord, ${oversaet.length} oversættelser).`);
  process.exit(1);
}

let gammel = {};
try { gammel = JSON.parse(fs.readFileSync(FIL, "utf8")); } catch (_) {}

const efterNr = felt => (a, b) => (a[felt] ?? 0) - (b[felt] ?? 0) || a.ord.localeCompare(b.ord);
const ny = { _om: gammel._om || "Sønderjysk Ordbog / MojnBot. Eksporteret fra databasen bag sønderjyskordbog.dk.", oversaet: {}, gloser: {}, detaljer: {}, kilder: {} };

for (const r of oversaet) ny.oversaet[r.da] = r.sj;
for (const r of ord.filter(r => r.betydning != null).sort(efterNr("nr_g"))) ny.gloser[r.ord] = r.betydning;
for (const r of ord.slice().sort(efterNr("nr_d"))) {
  const d = {};
  if (r.klasse) d.k = r.klasse;
  if (r.eksempel) d.e = r.eksempel;
  if (r.eksempel_da) d.d = r.eksempel_da;
  if (r.varianter && r.varianter.length) d.v = r.varianter;
  if (r.kilde) d.s = r.kilde;
  if (r.egn) d.eg = r.egn;
  if (Object.keys(d).length) ny.detaljer[r.ord] = d;
}
for (const k of kilder) ny.kilder[k.noegle] = { t: k.titel, u: k.url || "" };

const tekst = JSON.stringify(ny, null, 1);
if (fs.existsSync(FIL) && fs.readFileSync(FIL, "utf8") === tekst) { console.log("Ingen ændringer."); process.exit(0); }
fs.writeFileSync(FIL, tekst);
console.log(`Skrev ${FIL}: ${Object.keys(ny.gloser).length} gloser, ${Object.keys(ny.detaljer).length} detaljer, ${oversaet.length} oversættelser, ${kilder.length} kilder.`);
