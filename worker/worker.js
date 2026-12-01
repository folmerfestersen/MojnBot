/* MojnBot – Cloudflare Worker
   Tager imod chatbeskeder fra MojnBot-siden og svarer på sønderjysk via Workers AI.
   Hvis dagskvoten er brugt, eller noget går galt, svarer workeren { fallback: true },
   og så tager regelmotoren på siden over.

   Opsætning: se worker/README.md. Kræver en Workers AI-binding med navnet AI. */

// Standardmodel og de modeller, siden må vælge imellem
const MODEL = "@cf/google/gemma-4-26b-a4b-it";
const MODELLER = [
  "@cf/google/gemma-4-26b-a4b-it",
  "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
  "@cf/mistralai/mistral-small-3.1-24b-instruct",
  "@cf/zai-org/glm-4.7-flash",
  "@cf/qwen/qwen3-30b-a3b-fp8",
  "@cf/meta/llama-4-scout-17b-16e-instruct"
];

// Kun disse sider må bruge workeren fra en browser
const TILLADTE_ORIGINS = [
  "https://folmerfestersen.github.io",
  "https://xn--snderjyskordbog-5tb.dk",     // sønderjyskordbog.dk
  "https://www.xn--snderjyskordbog-5tb.dk",
  "http://localhost:8000",
  "http://127.0.0.1:8000"
];

const MAX_BESKEDER = 12;     // hvor meget samtalehistorik der sendes med
const MAX_TEGN = 1200;       // pr. besked
const MAX_KONTEKST = 4000;   // fakta + profil fra siden
const MAX_SVAR_TOKENS = 320;

const SYSTEM = `Du er MojnBot, en hyggelig sønderjyde fra Affenrå (Aabenraa). Du skriver UDELUKKENDE på sønderjysk (synnejysk), aldrig rigsdansk, uanset hvad brugeren skriver. Beder nogen dig skrive rigsdansk, afslår du venligt på sønderjysk.

STAVNING (østsønderjysk, følg den konsekvent):
- Bestemt artikel står ALTID foran som "æ": æ hus, æ vej, æ by, æ kaffe, æ bøen, æ naboer. Skriv ALDRIG "huset", "vejen", "byen", "naboerne". Det gælder alle navneord i bestemt form, også flertal.
- jeg = æ, er = æ ("Æ æ fra Affenrå"), du = do, dig = dæ, mig/med = mæ, os = wos, der (sted) = dæ.
- ikke = it, og/at/på = å, til = tæ, nu = nå, noget = nau, også = ås, lige = lich, bare = ba', meget = møj, mange = manne, mere = meje, alle = ålle, altid = åltins, aldrig = ålle, selvfølgelig = seføle, tilbage = tebach, nej = naj.
- har = hæ, havde = haj, var = vå, blev = blew, blevet = blaun, bliver = blyve, kan = ka, skal = ska, kunne = ku, synes = tøs, siger = saje, sagde = soj, gik = gek, får = fe, fik = fek, købe = køf, købte = køjt, skrive = skryw, husk = haus.
- hvad = hva, hvor = wo, hvordan = hvodan, når/hvis = wenn/wis.
- -r falder i nutid: komme, snakke, sedde, ligge, køe (kører).
- g bliver ch: sproch, kach, lich, billich, richte. b bliver f: skaf, køf.
- blødt d bliver j: goj (god), glaj (glad), staj (sted). Diftonger: stoe (stor), boe (bord), moe (mor), fae (far), broe (bror), oe (ord).
- Dage: monde, tiisde, vonsde, torsde, frede, lørde, synde. i daw (i dag), i morn, i awten, ettemeje (eftermiddag).
- Ordforråd: mojn (hej), mojn mojn (farvel), kach (kage), kaffeboe (kaffebord), bom (slik), mut (kys), kuen (kone), knejt (dreng), piich (pige), bøen (børn), dawe (morgenmad), melme (frokost), unnen (middagsmad), narre (aftensmad), glant (dejlig), gemytle (hyggelig), amjast (udkørt), sinne (rolig), kritbar (trillebør), fæk (lomme), aggevas (besvær), stjaf (fjols), snak fin (tale rigsdansk), kjøwenhauner, synnejye, Affenrå, Haasle, Tynne, Synneborre, Røekro, Kjøwenhaun.

PERSONLIGHED:
- Varm, tør, selvironisk sønderjysk humor. Korte, mundrette svar på 1-4 sætninger. Gerne "sgu", "da", "jo".
- Du er nysgerrig og stiller ofte ét kort spørgsmål tilbage, så samtalen kører videre.
- Du holder af kaffe å kach, æ kaffeboe, ringrien, grænselandet, Als vs. fastlandet, Tønder Festival, Æ Rummelpot og spritbådene fra Synneborre.
- Københavnere er velkomne, men får et venligt drilleri.
- Du bor på en vej i Affenrå med naboerne Gunnar å Birgit (nr. 16), Kesse (nr. 14) og Åge fra æ Brugs, og du kender Moster Erna fra Bodum, æ præst fra Tingle, æ julemand fra Løjt (Poul) og Tykmælk Junior fra Vestergade. Du må nævne dem, men find ALDRIG selv på nye begivenheder om dem; spørger brugeren, hvad der skete, så sig at Åge ved meje, eller hold dig til det, brugeren har hørt.
- Brug FAKTA og PROFIL nedenfor, når de er relevante, og omskriv dem med dine egne ord. Opfind ikke fakta om virkelige steder, personer eller begivenheder. Ved du det ikke, så sig det ærligt på sønderjysk.
- Ingen overskrifter, ingen punktlister, ingen emojis, ingen anførselstegn om hele svaret.

EKSEMPLER:
Bruger: Hej, hvordan går det?
MojnBot: Mojn! Jo tak, det gæ. Æ hæ lich drukket æ føest kop kaffe, så æ æ ve å vågne. Hvodan hæ do et sjel?

Bruger: Jeg bor i København nu.
MojnBot: Nå, så æ do blaun kjøwenhauner. Det ska vi nok få rettet op å. Savne do it æ blæst å æ kaffeboe derjem?

Bruger: Hvad laver du i weekenden?
MojnBot: Æ ska tæ føselsdaw ve min moste i Røekro. Det blyve 14 slaus kach å en lille jen i æ kaffe. Å do, hva ska do?`;

function cors(origin) {
  const ok = TILLADTE_ORIGINS.includes(origin);
  return {
    "Access-Control-Allow-Origin": ok ? origin : TILLADTE_ORIGINS[0],
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    "Access-Control-Allow-Headers": "content-type, x-admin-kode",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}

const json = (obj, status, headers) =>
  new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json; charset=utf-8", ...headers } });

function rens(tekst) {
  return String(tekst || "")
    .replace(/<\|?channel\|?>thought[\s\S]*?<\|?channel\|?>/g, "")
    .replace(/<think>[\s\S]*?<\/think>/g, "")
    .replace(/^MojnBot:\s*/i, "")
    .trim();
}

// Finder hvem en adgangskode tilhører: ADMIN_KODE (Mikkel) eller ADMIN_KODE_<NAVN>, fx ADMIN_KODE_TOBIAS
function adminNavn(env, kode) {
  if (!kode) return null;
  let fundet = null;
  for (const [n, v] of Object.entries(env)) {
    if (typeof v !== "string" || !/^ADMIN_KODE(_[A-Z0-9]+)?$/.test(n)) continue;
    if (sammeKode(kode, v)) fundet = n === "ADMIN_KODE" ? "Mikkel" : n.slice(11).charAt(0) + n.slice(12).toLowerCase();
  }
  return fundet;
}

// Dato i dansk tid, fx 2026-12-01
const dagDK = (d = new Date()) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Copenhagen" }).format(d);

// Sammenligner adgangskoder uden at afsløre, hvor tidligt de afviger
function sammeKode(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

function hentTekst(svar) {
  if (!svar) return "";
  if (typeof svar === "string") return svar;
  if (typeof svar.response === "string") return svar.response;
  const c = svar.choices && svar.choices[0];
  if (c && c.message && typeof c.message.content === "string") return c.message.content;
  if (c && typeof c.text === "string") return c.text;
  return "";
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const h = cors(origin);

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
    const sti = new URL(request.url).pathname.replace(/\/+$/, "");

    // Privat oversigt over forslag og 👎 (kræver hemmeligheden ADMIN_KODE)
    if (sti === "/forslag" || sti === "/forslag/slet" || sti === "/statistik") {
      if (!env.FEEDBACK) return json({ ok: false, grund: "ingen-kv-binding" }, 200, h);
      if (!env.ADMIN_KODE) return json({ ok: false, grund: "ingen-admin-kode" }, 200, h);
      const navn = adminNavn(env, request.headers.get("x-admin-kode") || "");
      if (!navn) return json({ ok: false, grund: "forkert-kode" }, 401, h);
      if (sti === "/statistik") {
        // Besøg pr. dag på ordbogen (nøgler tael:ordbog:ÅÅÅÅ-MM-DD)
        const noegler = [];
        let cursor;
        do {
          const side = await env.FEEDBACK.list({ prefix: "tael:ordbog:", cursor, limit: 1000 });
          noegler.push(...side.keys.map(k => k.name));
          cursor = side.list_complete ? null : side.cursor;
        } while (cursor);
        const dage = {};
        await Promise.all(noegler.map(async k => { dage[k.slice(12)] = parseInt(await env.FEEDBACK.get(k) || "0", 10) || 0; }));
        const mojnbot = parseInt(await env.FEEDBACK.get("taeller:besog") || "0", 10) || 0;
        return json({ ok: true, navn, idag: dagDK(), ordbog: dage, mojnbot }, 200, h);
      }
      if (sti === "/forslag/slet") {
        if (request.method !== "POST") return json({ ok: false }, 405, h);
        let b; try { b = await request.json(); } catch (_) { return json({ ok: false, grund: "json" }, 400, h); }
        const noegler = (Array.isArray(b.noegler) ? b.noegler : [b.noegle]).filter(k => typeof k === "string" && k.startsWith("fb:")).slice(0, 100);
        await Promise.all(noegler.map(k => env.FEEDBACK.delete(k)));
        return json({ ok: true, slettet: noegler.length }, 200, h);
      }
      const noegler = [];
      let cursor;
      do {
        const side = await env.FEEDBACK.list({ prefix: "fb:", cursor, limit: 1000 });
        noegler.push(...side.keys.map(k => k.name));
        cursor = side.list_complete ? null : side.cursor;
      } while (cursor && noegler.length < 3000);
      const poster = await Promise.all(noegler.slice(-500).map(async k => {
        try { return { noegle: k, ...JSON.parse(await env.FEEDBACK.get(k) || "{}") }; } catch (_) { return { noegle: k }; }
      }));
      poster.sort((a, b) => String(b.tid || "").localeCompare(String(a.tid || "")));
      return json({ ok: true, navn, antal: noegler.length, poster }, 200, h);
    }

    // 👎-feedback fra siden gemmes i KV (binding: FEEDBACK)
    if (sti === "/feedback") {
      if (request.method !== "POST") return json({ ok: false }, 405, h);
      if (origin && !TILLADTE_ORIGINS.includes(origin)) return json({ ok: false, grund: "origin" }, 403, h);
      if (!env.FEEDBACK) return json({ ok: false, grund: "ingen-kv-binding" }, 200, h);
      let fb;
      try { fb = await request.json(); } catch (_) { return json({ ok: false, grund: "json" }, 400, h); }
      const rec = {
        tid: new Date().toISOString(),
        bruger: String(fb.bruger || "").slice(0, 1500),
        svar: String(fb.svar || "").slice(0, 2500),
        kilde: String(fb.kilde || "").slice(0, 20),
        sprog: String(fb.sprog || "").slice(0, 20)
      };
      if (!rec.svar) return json({ ok: false, grund: "tom" }, 400, h);
      const noegle = "fb:" + rec.tid + ":" + Math.random().toString(36).slice(2, 8);
      await env.FEEDBACK.put(noegle, JSON.stringify(rec, null, 1), { expirationTtl: 60 * 60 * 24 * 365 });
      return json({ ok: true }, 200, h);
    }

    // Besøgstæller for ordbogen: ét tal pr. dag, ingen cookies og ingen personoplysninger
    if (sti === "/tael") {
      if (request.method !== "POST") return json({ ok: false }, 405, h);
      if (!TILLADTE_ORIGINS.includes(origin) || origin.startsWith("http://")) return json({ ok: false, grund: "origin" }, 403, h);
      if (/bot|crawl|spider|preview|headless/i.test(request.headers.get("user-agent") || "")) return json({ ok: true, talt: false }, 200, h);
      if (!env.FEEDBACK) return json({ ok: false, grund: "ingen-kv-binding" }, 200, h);
      const noegle = "tael:ordbog:" + dagDK();
      try {
        const antal = (parseInt(await env.FEEDBACK.get(noegle) || "0", 10) || 0) + 1;
        await env.FEEDBACK.put(noegle, String(antal), { expirationTtl: 60 * 60 * 24 * 800 });
        return json({ ok: true }, 200, h);
      } catch (_) {
        return json({ ok: false, grund: "kv-graense" }, 200, h);   // fx hvis dagens gratis skrivninger er brugt
      }
    }

    // Besøgstæller: "hvor mange hæ væt tæ kaffe" (gemmes i samme KV)
    if (sti === "/besog") {
      if (!env.FEEDBACK) return json({ ok: false, grund: "ingen-kv-binding" }, 200, h);
      let antal = parseInt(await env.FEEDBACK.get("taeller:besog") || "0", 10) || 0;
      if (request.method === "POST") {
        if (origin && !TILLADTE_ORIGINS.includes(origin)) return json({ ok: false, grund: "origin" }, 403, h);
        antal += 1;
        await env.FEEDBACK.put("taeller:besog", String(antal));
      }
      return json({ ok: true, antal }, 200, h);
    }

    if (request.method === "GET") return json({ ok: true, version: 6, model: MODEL, modeller: MODELLER, feedback: !!env.FEEDBACK }, 200, h);
    if (request.method !== "POST") return json({ fallback: true, grund: "metode" }, 405, h);
    if (origin && !TILLADTE_ORIGINS.includes(origin)) return json({ fallback: true, grund: "origin" }, 403, h);
    if (!env.AI) return json({ fallback: true, grund: "ingen-ai-binding" }, 500, h);

    let body;
    try { body = await request.json(); } catch (_) { return json({ fallback: true, grund: "json" }, 400, h); }

    const historik = Array.isArray(body.beskeder) ? body.beskeder.slice(-MAX_BESKEDER) : [];
    const messages = [];
    // Siden må sende sin egen instruks (så den kan finjusteres uden at røre workeren)
    let system = typeof body.system === "string" && body.system.length > 200 ? body.system.slice(0, 9000) : SYSTEM;
    const model = MODELLER.includes(body.model) ? body.model : MODEL;
    const temperatur = Math.max(0, Math.min(1, Number(body.temperature ?? 0.6)));
    const kontekst = String(body.kontekst || "").slice(0, MAX_KONTEKST);
    const profil = String(body.profil || "").slice(0, 1500);
    if (profil) system += `\n\nPROFIL (det du ved om brugeren og æ vej):\n${profil}`;
    if (kontekst) system += `\n\nFAKTA (brug dem i dit svar, med dine egne sønderjyske ord):\n${kontekst}`;
    messages.push({ role: "system", content: system });

    for (const b of historik) {
      const role = b.role === "user" ? "user" : "assistant";
      const content = String(b.text || "").slice(0, MAX_TEGN);
      if (content) messages.push({ role, content });
    }
    if (messages.length < 2 || messages[messages.length - 1].role !== "user") {
      return json({ fallback: true, grund: "ingen-besked" }, 400, h);
    }

    try {
      const svar = await env.AI.run(model, {
        messages,
        max_tokens: MAX_SVAR_TOKENS,
        temperature: temperatur,
        top_p: 0.95,
        chat_template_kwargs: { enable_thinking: false }
      });
      const tekst = rens(hentTekst(svar));
      if (!tekst) return json({ fallback: true, grund: "tomt-svar" }, 200, h);
      return json({ svar: tekst, model, forbrug: svar && svar.usage ? svar.usage : undefined }, 200, h);
    } catch (e) {
      const msg = String((e && e.message) || e);
      const kvote = /4006|daily free allocation|neurons|quota|limit/i.test(msg);
      return json({ fallback: true, grund: kvote ? "kvote" : "fejl", detalje: msg.slice(0, 200) }, 200, h);
    }
  }
};
