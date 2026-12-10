import "server-only";
import { randomInt } from "node:crypto";
import { rpc } from "./core";
import { getResource, searchResources, type Card } from "./data";
import { creditsFor, rng, type Credit, type Kit, type KitComponent, type KitIcon, type LibraryInfo } from "./kit";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { siteUrl } from "@/lib/polar";

/*
 * The assistant's use of the library, for the studio pipeline and the connector:
 * 1. understand: find the UI parts the app needs from its plan (or a request), and which screens use each;
 * 2. search: the library's live HTML/CSS components for each part (MIT, no script, small enough for a phone screen);
 * 3. select: a seeded, rank-weighted pick that skips components this customer got recently, so apps don't repeat;
 * 4. fetch: the real code of each pick, plus one icon set for the whole app with the icons the screens need.
 * Adapting and combining is the designer's job (kit.ts holds the rules it follows); credits come back from the
 * comments the screens keep.
 */

export type PlanLike = {
  appName?: string; summary?: string; direction?: { name?: string; why?: string }; signature?: string; tabs?: string[];
  screens?: { id: string; title: string; purpose?: string; content?: string[]; actions?: string[] }[];
};

type NeedRule = { sub: string; need: string; re: RegExp; q?: string; always?: boolean };

// Order = priority when more parts match than the kit holds. Plans are written in the customer's language, so each
// part lists its words in English, French, Spanish, Portuguese, German and Italian (prefixes, matched at word start).
const W = (words: string) => new RegExp(`(?<!\\p{L})(${words})`, "iu");
const NEEDS: NeedRule[] = [
  { sub: "buttons", need: "Primary action button", always: true, re: W("button|cta|book|buy|pay|order|start|continue|get started|subscribe|checkout|confirm|join|reserve|add to|bouton|réserv|achet|pay|command|commenc|continu|valid|confirm|s'inscri|botón|boton|botão|comprar|pagar|reservar|empezar|kaufen|buchen|bestell|weiter|prenot|acquist") },
  { sub: "inputs", need: "Text field / search field", re: W("search|e-?mail|password|input|field|sign ?in|log ?in|sign ?up|address|phone|message|recherch|champ|mot de passe|adresse|téléphone|connexion|identifiant|buscar|búsqueda|correo|contraseña|campo|dirección|pesquis|senha|endereço|suche|passwort|feld|adresse|cerca|indirizzo") },
  { sub: "cards", need: "Content card", re: W("card|product|item|listing|recipe|course|event|offer|trip|class|workout|article|property|restaurant|dish|lesson|track|playlist|carte|fiche|produit|recette|cours|atelier|événement|offre|voyage|séance|plat|leçon|tarjeta|producto|receta|curso|evento|oferta|viaje|plato|cartão|produto|aula|viagem|karte|produkt|rezept|kurs|reise|scheda|prodotto|corso|viaggio") },
  { sub: "toggle-switches", need: "Toggle switch", re: W("toggle|switch|reminder|dark mode|preferences|settings|interrupteur|rappel|mode sombre|préférences|réglages|paramètres|interruptor|recordatorio|ajustes|lembrete|configuraç|schalter|erinnerung|einstellungen|promemoria|impostazioni") },
  { sub: "checkboxes", need: "Checkbox", re: W("checkbox|agree|terms|to-?do|task|checklist|habit|case à cocher|accepter|conditions|tâche|liste|casilla|acepto|términos|tarea|caixa|aceito|termos|tarefa|aufgabe|bedingungen|akzeptier|condizioni|attività") },
  { sub: "radio-buttons", need: "Option picker", re: W("option|choose|size|payment method|delivery|time slot|plan type|frequency|level|choix|choisir|taille|moyen de paiement|livraison|créneau|niveau|fréquence|elegir|tamaño|método de pago|entrega|horario|nivel|escolher|tamanho|entrega|horário|wählen|größe|zahlungsart|lieferung|stufe|scegli|taglia|consegna|livello") },
  { sub: "loaders", need: "Loading / progress indicator", re: W("loading|sync|upload|processing|progress|tracking|on the way|preparing|chargement|synchro|progression|suivi|en route|en préparation|cargando|progreso|seguimiento|carregando|progresso|acompanhamento|laden|fortschritt|caricamento|progresso") },
  { sub: "notifications", need: "Notification / status message", re: W("notification|alert|toast|confirmation|success|banner|status|bandeau|succès|statut|alerte|notificación|aviso|éxito|estado|notificaç|sucesso|benachrichtigung|bestätigung|erfolg|notifica|conferma|successo") },
  { sub: "tooltips", need: "Tip / hint bubble", re: W("tip|hint|onboarding|coach ?mark|tutorial|astuce|conseil|didacticiel|consejo|dica|tutorial|hinweis|tipp|suggeriment") },
  { sub: "forms", need: "Form layout", re: W("form|checkout|booking|registration|sign ?up|formulaire|inscription|réservation|paiement|formulario|registro|reserva|formulário|cadastro|formular|anmeldung|buchung|modulo|registrazione") },
];

const ICON_SETS = [
  { prefix: "lucide", name: "Lucide", license: "ISC", url: "https://lucide.dev" },
  { prefix: "tabler", name: "Tabler Icons", license: "MIT", url: "https://tabler.io/icons" },
  { prefix: "ph", name: "Phosphor", license: "MIT", url: "https://phosphoricons.com" },
] as const;

// concept: [words, lucide, tabler, phosphor]
const ICONS: [string, RegExp, string, string, string][] = [
  ["home", W("home|today|feed|dashboard|accueil|aujourd|découvr|inicio|hoy|início|hoje|start|heute|oggi"), "house", "home", "house"],
  ["search", W("search|find|discover|browse|recherch|trouver|explor|buscar|descubr|pesquis|suche|entdeck|cerca|scopr"), "search", "search", "magnifying-glass"],
  ["profile", W("profile|account|profil|compte|perfil|cuenta|conta|konto|profilo|account"), "user", "user", "user"],
  ["settings", W("settings|preferences|réglages|paramètres|préférences|ajustes|configuraç|einstellungen|impostazioni"), "settings", "settings", "gear"],
  ["cart", W("cart|basket|bag|shop|store|panier|boutique|carrito|tienda|carrinho|loja|warenkorb|einkauf|carrello|negozio"), "shopping-cart", "shopping-cart", "shopping-cart"],
  ["favorite", W("favou?rite|like|wishlist|saved|favori|j'aime|favorito|guardad|salvo|favorit|gemerkt|preferit"), "heart", "heart", "heart"],
  ["calendar", W("calendar|schedule|booking|appointment|dates?|calendrier|réservation|agenda|rendez-vous|créneau|calendario|reserva|cita|calendário|kalender|termin|buchung|prenotazion"), "calendar", "calendar", "calendar"],
  ["notifications", W("notification|alert|inbox|rappel|alerte|notificaç|aviso|benachrichtigung|notifica"), "bell", "bell", "bell"],
  ["location", W("map|location|address|nearby|places?|directions|carte du|adresse|quartier|à proximité|lieu|mapa|ubicación|dirección|cerca de|endereço|bairro|karte|standort|adresse|mappa|posizione|indirizzo"), "map-pin", "map-pin", "map-pin"],
  ["chat", W("chat|messages?|support|coach|messagerie|mensaje|mensagem|nachricht|messaggi"), "message-circle", "message-circle", "chat-circle"],
  ["add", W("add|new|create|ajout|nouveau|créer|añadir|nuevo|crear|adicionar|novo|criar|hinzufüg|neu|aggiung|nuovo"), "plus", "plus", "plus"],
  ["back", /./, "chevron-left", "chevron-left", "caret-left"],
  ["forward", /./, "chevron-right", "chevron-right", "caret-right"],
  ["rating", W("rating|review|stars?|note de|avis|étoile|valoración|reseña|estrella|avaliaç|estrela|bewertung|stern|recension|stell"), "star", "star", "star"],
  ["time", W("time|duration|minutes?|hours?|history|recent|durée|heure|historique|duración|hora|historial|duração|histórico|dauer|stunde|verlauf|durata|ora|cronologia"), "clock", "clock", "clock"],
  ["payment", W("pay|payment|credit card|debit card|checkout|billing|paiement|payer|carte bancaire|facturation|pago|pagar|tarjeta de crédito|pagamento|cartão de crédito|zahlung|bezahl|kreditkarte|pagament"), "credit-card", "credit-card", "credit-card"],
  ["wallet", W("wallet|balance|money|budget|spending|transfer|portefeuille|solde|argent|dépenses|virement|cartera|saldo|dinero|gastos|transferencia|carteira|dinheiro|transferência|geldbörse|guthaben|ausgaben|überweisung|portafoglio|bonifico"), "wallet", "wallet", "wallet"],
  ["filter", W("filter|sort|refine|filtr|trier|ordenar|sortier"), "sliders-horizontal", "adjustments-horizontal", "sliders-horizontal"],
  ["share", W("share|invite|partag|inviter|compartir|invitar|compartilhar|convidar|teilen|einladen|condivid|invita"), "share-2", "share", "share-network"],
  ["play", W("play|video|watch|listen|episode|écouter|lecture|vidéo|reproducir|escuchar|vídeo|ouvir|abspielen|hören|ascolta|riproduc"), "play", "player-play", "play"],
  ["fitness", W("workout|fitness|gym|training|exercise|run|steps|entraînement|séance|exercice|course à pied|entrenamiento|ejercicio|treino|exercício|training|übung|allenamento|esercizio"), "dumbbell", "barbell", "barbell"],
  ["food", W("food|meal|recipe|restaurant|menu|dish|eat|repas|recette|plat|cuisine|comida|receta|plato|refeição|receita|essen|rezept|gericht|cibo|ricetta|piatto"), "utensils", "tools-kitchen-2", "fork-knife"],
  ["travel", W("flight|travel|trip|plane|airport|vol|voyage|avion|aéroport|vuelo|viaje|avión|voo|viagem|flug|reise|volo|viaggio"), "plane", "plane", "airplane"],
  ["delivery", W("delivery|package|parcel|shipping|livraison|colis|envío|paquete|entrega|pacote|lieferung|paket|consegna|pacco"), "package", "package", "package"],
  ["learn", W("learn|course|lesson|book|read|study|apprendre|cours|leçon|livre|lire|aprender|curso|lección|libro|aula|livro|lernen|kurs|lektion|buch|impara|corso|lezione"), "book-open", "book", "book-open"],
  ["stats", W("stats|progress|analytics|insights|report|chart|statistiques|progrès|graphique|rapport|estadísticas|progreso|gráfico|informe|estatísticas|relatório|statistik|fortschritt|diagramm|statistiche|grafico"), "chart-column", "chart-bar", "chart-bar"],
  ["camera", W("photo|camera|scan|picture|appareil photo|cámara|foto|câmera|kamera|fotocamera"), "camera", "camera", "camera"],
];

const allText = (p: PlanLike) => [p.appName, p.summary, p.direction?.name, p.signature, ...(p.tabs ?? []), ...(p.screens ?? []).flatMap(screenText)].filter(Boolean).join(" \n");
const screenText = (s: NonNullable<PlanLike["screens"]>[number]) => [s.title, s.purpose, ...(s.content ?? []), ...(s.actions ?? [])].filter(Boolean).join(" ");

/** Step 1: the UI parts this plan (or request) needs, and which screens use each. */
export function needsOf(plan: PlanLike, extra = "", max = 6) {
  const text = allText(plan);
  const out: { rule: NeedRule; screens: string[]; hits: number }[] = [];
  for (const rule of NEEDS) {
    const screens = (plan.screens ?? []).filter((s) => rule.re.test(screenText(s))).map((s) => s.id);
    const count = (t: string) => (t.match(new RegExp(rule.re.source, "giu")) ?? []).length;
    // A change request drives the kit: parts it names come first, and nothing is forced in.
    const hits = extra ? count(extra) * 100 + count(text) : rule.always ? 99 : count(text);
    if (extra ? count(extra) > 0 : rule.always || hits > 0) out.push({ rule, screens: rule.always && !extra ? ["*"] : screens.length ? screens : ["*"], hits });
  }
  return out.sort((a, b) => b.hits - a.hits).slice(0, max);
}

/** Keeps components a phone screen can take as they are: static HTML + CSS, small, no external files. */
function fits(html: string, css: string) {
  const size = html.length + css.length;
  if (size < 250 || size > 7000) return false;
  if (/<script|on[a-z]+\s*=|<iframe|<img\s/i.test(html)) return false;
  if (/@import|url\(\s*['"]?https?:/i.test(css)) return false;
  if (/(^|[\s,}])(html|body|\*)\s*[,{]/.test(css)) return false; // global selectors would restyle the whole screen
  // Bare element selectors (button {, input:focus {, a, p…) would restyle every such element on the screen.
  if (/(^|})\s*(button|input|a|p|div|span|label|form|ul|li|h[1-6]|svg|select|textarea)([:\s,{>+~\[]|::)/m.test(css)) return false;
  if (/lorem ipsum/i.test(html)) return false;
  if (/width:\s*(4\d\d|[5-9]\d\d|\d{4,})px/.test(css)) return false; // wider than a phone
  return true;
}

/** Slugs this customer's recent apps already used, so the next app looks different. */
async function recentSlugs(userId: string | null): Promise<Set<string>> {
  if (!userId) return new Set();
  const db = supabaseAdmin();
  const { data: projects } = await db.from("studio_projects").select("id").eq("user_id", userId).order("updated_at", { ascending: false }).limit(8);
  if (!projects?.length) return new Set();
  const { data } = await db.from("studio_versions").select("doc").in("project_id", projects.map((p) => p.id)).order("n", { ascending: false }).limit(16);
  const slugs = (data ?? []).flatMap((v) => ((v.doc as { library?: LibraryInfo } | null)?.library?.credits ?? []).map((c) => c.slug));
  return new Set(slugs);
}

function toComponent(card: Card, need: string, sub: string, screens: string[], html: string, css: string, attribution: string | null): KitComponent {
  return {
    need, sub, slug: card.slug, title: card.title, author: card.author, license: card.license ?? "MIT",
    attribution: attribution ?? `${card.title}${card.author ? ` by ${card.author}` : ""}. ${card.license ?? "MIT"} License.`,
    url: `${siteUrl()}/library/r/${card.slug}`, html: html.trim(), css: css.trim(), screens,
  };
}

const PERMISSIVE = new Set(["MIT", "ISC", "Apache-2.0", "BSD-3-Clause", "BSD-2-Clause", "CC0-1.0", "Unlicense", "0BSD"]);

/**
 * Steps 2 to 4: search, select and fetch. `perNeed` > 1 also returns alternatives the designer can choose from.
 * The same seed gives the same kit (for tests and to reproduce a run); without one, every run is different.
 */
export async function buildKit(opts: { plan: PlanLike; extra?: string; userId?: string | null; seed?: number; perNeed?: number; maxNeeds?: number; exclude?: string[] }): Promise<Kit> {
  const seed = opts.seed ?? randomInt(1, 2 ** 31 - 1);
  const perNeed = Math.max(1, Math.min(4, opts.perNeed ?? 1));
  const avoid = new Set([...(await recentSlugs(opts.userId ?? null)), ...(opts.exclude ?? [])]);
  const needs = needsOf(opts.plan, opts.extra, opts.maxNeeds ?? 6);
  const taken = new Set<string>();

  // Each need gets its own generator, so parallel searches stay reproducible from the seed.
  const iconRand = rng(seed ^ 0x9e3779b9);
  const picked = await Promise.all(needs.map(async ({ rule, screens }, n) => {
    const rand = rng(seed + (n + 1) * 7919);
    // A random window over the whole subcategory (results are grouped by author, so the first page alone would always
    // give the same few authors), then at most one component per author.
    const head = await searchResources({ sub: rule.sub, framework: "html-css", limit: 1 });
    const offset = Math.floor(rand() * Math.max(0, Math.min(head.total, 2000) - 80));
    const res = await searchResources({ sub: rule.sub, framework: "html-css", limit: 80, offset });
    const authors = new Set<string>();
    const pool = res.items.filter((c) => {
      if (!c.renderable || !PERMISSIVE.has(c.license ?? "") || avoid.has(c.slug)) return false;
      const a = c.author ?? c.slug;
      if (authors.has(a)) return false;
      authors.add(a);
      return true;
    });
    const out: KitComponent[] = [];
    // Rank-weighted random order: good components come first more often, but the tail still gets a chance.
    const order = pool.map((c, i) => ({ c, k: rand() ** ((i + 4) / 4) })).sort((a, b) => b.k - a.k).map((x) => x.c);
    for (const card of order) {
      if (out.length >= perNeed) break;
      if (taken.has(card.slug)) continue;
      const html = card.preview?.html ?? "";
      const css = card.preview?.css ?? "";
      if (!fits(html, css)) continue;
      taken.add(card.slug);
      out.push(toComponent(card, rule.need, rule.sub, screens, html, css, null));
    }
    return out;
  }));

  // Real attribution lines from the resources themselves (the search card does not carry them).
  const flat = picked.flat();
  const details = await Promise.all(flat.map((c) => getResource(c.slug).catch(() => null)));
  flat.forEach((c, i) => {
    const d = details[i];
    if (!d) return;
    c.attribution = d.resource.attribution ?? d.source.attribution ?? c.attribution;
    const html = d.files.find((f) => f.kind === "html" && !/dark/i.test(f.path))?.content;
    const css = d.files.find((f) => f.kind === "css")?.content;
    if (html && css && fits(html, css)) { c.html = html.trim(); c.css = css.trim(); }
  });

  const components = picked.map((list) => list[0]).filter((c): c is KitComponent => Boolean(c));
  const alternatives = Object.fromEntries(picked.filter((l) => l.length > 1).map((l) => [l[0]!.need, l.slice(1)]));
  const { iconSet, icons } = await iconsFor(opts.plan, opts.extra ?? "", iconRand);
  return { seed, components, alternatives, iconSet, icons };
}

/** One icon set for the whole app (rotates between apps), with the icons its tabs and actions need. */
async function iconsFor(plan: PlanLike, extra: string, rand: () => number): Promise<{ iconSet: Kit["iconSet"]; icons: KitIcon[] }> {
  const setIndex = Math.floor(rand() * ICON_SETS.length);
  const set = ICON_SETS[setIndex]!;
  const text = `${allText(plan)}\n${extra}`;
  const tabs = (plan.tabs ?? []).join(" ");
  const wanted = ICONS.filter(([, re]) => re.test(text)).sort((a, b) => Number(b[1].test(tabs)) - Number(a[1].test(tabs))).slice(0, 16);
  const icons = (await Promise.all(wanted.map(async ([concept, , lucide, tabler, ph]) => {
    const name = set.prefix === "lucide" ? lucide : set.prefix === "tabler" ? tabler : ph;
    const r = await rpc<{ items: { name: string; body: string; width: number; height: number }[] }>("library_icons", { p: { q: name, prefix: set.prefix, limit: 5 } }).catch(() => ({ items: [] }));
    const hit = r.items.find((i) => i.name === name);
    if (!hit) return null;
    return { concept, name: `${set.prefix}:${name}`, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${hit.width} ${hit.height}" width="24" height="24" aria-hidden="true">${hit.body}</svg>` };
  }))).filter((i): i is KitIcon => Boolean(i));
  return { iconSet: icons.length ? { ...set } : null, icons };
}

/**
 * Credits for screens built outside the pipeline (the customer's own Claude through the connector): every credit
 * comment is checked against the library, so only real, permissively licensed components are credited.
 */
export async function creditsFromHtml(screensHtml: string[], seed = 0): Promise<LibraryInfo | null> {
  const slugs = [...new Set(screensHtml.flatMap((h) => [...h.matchAll(/<!--\s*uniDev library:\s*([a-z0-9-]+)\s*\|/g)].map((m) => m[1]!)))].slice(0, 30);
  const found = await Promise.all(slugs.map((s) => getResource(s).catch(() => null)));
  const credits: Credit[] = found.filter((d): d is NonNullable<typeof d> => Boolean(d)).map((d) => ({
    slug: d.resource.slug, title: d.resource.title, author: d.resource.author, license: d.resource.license ?? d.source.license ?? "MIT",
    attribution: d.resource.attribution ?? d.source.attribution ?? d.source.name, url: `${siteUrl()}/library/r/${d.resource.slug}`,
  }));
  const set = ICON_SETS.find((s) => screensHtml.some((h) => h.includes(`uniDev library icons: ${s.name}`)));
  if (!credits.length && !set) return null;
  return { seed, credits, icons: set ? { set: set.name, license: set.license, url: set.url } : null };
}

export { creditsFor };

/** The library hooks the studio pipeline uses: three candidates per need, one icon set, nothing repeated recently. */
export function libraryHooks(userId: string) {
  return {
    kit: (plan: PlanLike, request?: string) => buildKit({ plan, extra: request, userId, perNeed: 3, maxNeeds: request ? 3 : 6 }),
  };
}
