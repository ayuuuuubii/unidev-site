import "server-only";
import { randomInt } from "node:crypto";
import { rpc } from "./core";
import { getResource } from "./data";
import { creditsFor, rng, type Credit, type Kit, type KitComponent, type KitFont, type KitIcon, type KitReference, type LibraryInfo } from "./kit";
import { ARCHETYPES, designSystem, direction, industryOf, MOODS, rank, words, type Candidate, type DesignSystem, type Direction, type Font, type Recent, type Tokens } from "./ai/design";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { siteUrl } from "@/lib/polar";

/*
 * The assistant's use of the library, for the studio pipeline and the connector:
 * 1. understand: find the UI parts the app needs from its plan (or a request), and which screens use each;
 * 2. design: a seeded direction before the plan, then the project's design system from the plan (./ai/design.ts);
 * 3. search: prepared, quality-scored components for each part (uiverse CSS, HyperUI and Flowbite Tailwind converted
 *    to scoped CSS; permissive licences, no script), plus React/Vue/section references to rebuild in HTML/CSS;
 * 4. select: ranked against intent, industry, the design system, quality and the parts already picked, with seeded
 *    variety, skipping what this customer got recently; plus one icon set and the fonts' licences.
 * Adapting and combining is the designer's job (kit.ts holds the rules it follows); credits come back from the
 * comments the screens keep.
 */

export type PlanLike = {
  appName?: string; summary?: string; direction?: { name?: string; why?: string }; signature?: string; tabs?: string[];
  screens?: { id: string; title: string; purpose?: string; content?: string[]; actions?: string[] }[];
  tokens?: Tokens;
};

// `subs`: the library subcategories that hold this part across sources (uiverse, HyperUI, Flowbite name them differently).
type NeedRule = { subs: string[]; need: string; re: RegExp; always?: boolean };

// Order = priority when more parts match than the kit holds. Plans are written in the customer's language, so each
// part lists its words in English, French, Spanish, Portuguese, German and Italian (prefixes, matched at word start).
const W = (words: string) => new RegExp(`(?<!\\p{L})(${words})`, "iu");
const NEEDS: NeedRule[] = [
  { subs: ["buttons"], need: "Primary action button", always: true, re: W("button|cta|book|buy|pay|order|start|continue|get started|subscribe|checkout|confirm|join|reserve|add to|bouton|réserv|achet|pay|command|commenc|continu|valid|confirm|s'inscri|botón|boton|botão|comprar|pagar|reservar|empezar|kaufen|buchen|bestell|weiter|prenot|acquist") },
  { subs: ["inputs"], need: "Text field / search field", re: W("search|e-?mail|password|input|field|sign ?in|log ?in|sign ?up|address|phone|message|recherch|champ|mot de passe|adresse|téléphone|connexion|identifiant|buscar|búsqueda|correo|contraseña|campo|dirección|pesquis|senha|endereço|suche|passwort|feld|adresse|cerca|indirizzo") },
  { subs: ["cards"], need: "Content card", re: W("card|product|item|listing|recipe|course|event|offer|trip|class|workout|article|property|restaurant|dish|lesson|track|playlist|carte|fiche|produit|recette|cours|atelier|événement|offre|voyage|séance|plat|leçon|tarjeta|producto|receta|curso|evento|oferta|viaje|plato|cartão|produto|aula|viagem|karte|produkt|rezept|kurs|reise|scheda|prodotto|corso|viaggio") },
  { subs: ["toggle-switches", "toggles"], need: "Toggle switch", re: W("toggle|switch|reminder|dark mode|preferences|settings|interrupteur|rappel|mode sombre|préférences|réglages|paramètres|interruptor|recordatorio|ajustes|lembrete|configuraç|schalter|erinnerung|einstellungen|promemoria|impostazioni") },
  { subs: ["checkboxes"], need: "Checkbox", re: W("checkbox|agree|terms|to-?do|task|checklist|habit|case à cocher|accepter|conditions|tâche|liste|casilla|acepto|términos|tarea|caixa|aceito|termos|tarefa|aufgabe|bedingungen|akzeptier|condizioni|attività") },
  { subs: ["radio-buttons", "radio"], need: "Option picker", re: W("option|choose|size|payment method|delivery|time slot|plan type|frequency|level|choix|choisir|taille|moyen de paiement|livraison|créneau|niveau|fréquence|elegir|tamaño|método de pago|entrega|horario|nivel|escolher|tamanho|entrega|horário|wählen|größe|zahlungsart|lieferung|stufe|scegli|taglia|consegna|livello") },
  { subs: ["loaders"], need: "Loading / progress indicator", re: W("loading|sync|upload|processing|progress|tracking|on the way|preparing|chargement|synchro|progression|suivi|en route|en préparation|cargando|progreso|seguimiento|carregando|progresso|acompanhamento|laden|fortschritt|caricamento|progresso") },
  { subs: ["notifications"], need: "Notification / status message", re: W("notification|alert|toast|confirmation|success|banner|status|bandeau|succès|statut|alerte|notificación|aviso|éxito|estado|notificaç|sucesso|benachrichtigung|bestätigung|erfolg|notifica|conferma|successo") },
  { subs: ["tooltips"], need: "Tip / hint bubble", re: W("tip|hint|onboarding|coach ?mark|tutorial|astuce|conseil|didacticiel|consejo|dica|tutorial|hinweis|tipp|suggeriment") },
  { subs: ["tabs"], need: "Tabs / segmented control", re: W("tabs?\\b|segment|filter by|categories|onglet|catégorie|pestaña|categoría|aba|categoria|reiter|kategorie|schede") },
  { subs: ["accordion"], need: "Accordion / FAQ", re: W("faq|questions|accordion|details|ingredients|itinerary|questions fréquentes|détails|preguntas|detalles|perguntas|detalhes|fragen|domande|dettagli") },
  { subs: ["pricing-cards"], need: "Plan / pricing card", re: W("pricing|plans?\\b|subscription|premium|membership|tarif|abonnement|adhésion|precio|suscripción|membresía|preço|assinatura|preis|abo|mitgliedschaft|prezz|abbonamento") },
  { subs: ["modals"], need: "Bottom sheet / dialog", re: W("sheet|dialog|modal|popup|confirm|bottom sheet|fenêtre|boîte de dialogue|diálogo|ventana|janela|dialog|finestra") },
  { subs: ["e-commerce"], need: "Product / cart block", re: W("cart|basket|product|shop|price|panier|produit|boutique|prix|carrito|producto|tienda|precio|carrinho|produto|loja|preço|warenkorb|produkt|preis|carrello|prodotto|prezzo") },
  { subs: ["dropdowns"], need: "Select / dropdown", re: W("select|dropdown|picker|sort by|menu déroulant|sélection|trier|desplegable|seleccionar|ordenar|suspenso|auswahl|sortieren|tendina|ordina") },
  { subs: ["forms", "authentication-forms"], need: "Form layout", re: W("form|checkout|booking|registration|sign ?up|formulaire|inscription|réservation|paiement|formulario|registro|reserva|formulário|cadastro|formular|anmeldung|buchung|modulo|registrazione") },
];

const ICON_SETS = [
  { prefix: "lucide", name: "Lucide", license: "ISC", url: "https://lucide.dev" },
  { prefix: "tabler", name: "Tabler Icons", license: "MIT", url: "https://tabler.io/icons" },
  { prefix: "ph", name: "Phosphor", license: "MIT", url: "https://phosphoricons.com" },
  { prefix: "heroicons", name: "Heroicons", license: "MIT", url: "https://heroicons.com" },
  { prefix: "bi", name: "Bootstrap Icons", license: "MIT", url: "https://icons.getbootstrap.com" },
] as const;

// concept: [words, lucide, tabler, phosphor]
const ICONS: [string, RegExp, string, string, string, string, string][] = [
  ["home", W("home|today|feed|dashboard|accueil|aujourd|découvr|inicio|hoy|início|hoje|start|heute|oggi"), "house", "home", "house", "home", "house"],
  ["search", W("search|find|discover|browse|recherch|trouver|explor|buscar|descubr|pesquis|suche|entdeck|cerca|scopr"), "search", "search", "magnifying-glass", "magnifying-glass", "search"],
  ["profile", W("profile|account|profil|compte|perfil|cuenta|conta|konto|profilo|account"), "user", "user", "user", "user", "person"],
  ["settings", W("settings|preferences|réglages|paramètres|préférences|ajustes|configuraç|einstellungen|impostazioni"), "settings", "settings", "gear", "cog-6-tooth", "gear"],
  ["cart", W("cart|basket|bag|shop|store|panier|boutique|carrito|tienda|carrinho|loja|warenkorb|einkauf|carrello|negozio"), "shopping-cart", "shopping-cart", "shopping-cart", "shopping-cart", "cart"],
  ["favorite", W("favou?rite|like|wishlist|saved|favori|j'aime|favorito|guardad|salvo|favorit|gemerkt|preferit"), "heart", "heart", "heart", "heart", "heart"],
  ["calendar", W("calendar|schedule|booking|appointment|dates?|calendrier|réservation|agenda|rendez-vous|créneau|calendario|reserva|cita|calendário|kalender|termin|buchung|prenotazion"), "calendar", "calendar", "calendar", "calendar", "calendar"],
  ["notifications", W("notification|alert|inbox|rappel|alerte|notificaç|aviso|benachrichtigung|notifica"), "bell", "bell", "bell", "bell", "bell"],
  ["location", W("map|location|address|nearby|places?|directions|carte du|adresse|quartier|à proximité|lieu|mapa|ubicación|dirección|cerca de|endereço|bairro|karte|standort|adresse|mappa|posizione|indirizzo"), "map-pin", "map-pin", "map-pin", "map-pin", "geo-alt"],
  ["chat", W("chat|messages?|support|coach|messagerie|mensaje|mensagem|nachricht|messaggi"), "message-circle", "message-circle", "chat-circle", "chat-bubble-left", "chat"],
  ["add", W("add|new|create|ajout|nouveau|créer|añadir|nuevo|crear|adicionar|novo|criar|hinzufüg|neu|aggiung|nuovo"), "plus", "plus", "plus", "plus", "plus"],
  ["back", /./, "chevron-left", "chevron-left", "caret-left", "chevron-left", "chevron-left"],
  ["forward", /./, "chevron-right", "chevron-right", "caret-right", "chevron-right", "chevron-right"],
  ["rating", W("rating|review|stars?|note de|avis|étoile|valoración|reseña|estrella|avaliaç|estrela|bewertung|stern|recension|stell"), "star", "star", "star", "star", "star"],
  ["time", W("time|duration|minutes?|hours?|history|recent|durée|heure|historique|duración|hora|historial|duração|histórico|dauer|stunde|verlauf|durata|ora|cronologia"), "clock", "clock", "clock", "clock", "clock"],
  ["payment", W("pay|payment|credit card|debit card|checkout|billing|paiement|payer|carte bancaire|facturation|pago|pagar|tarjeta de crédito|pagamento|cartão de crédito|zahlung|bezahl|kreditkarte|pagament"), "credit-card", "credit-card", "credit-card", "credit-card", "credit-card"],
  ["wallet", W("wallet|balance|money|budget|spending|transfer|portefeuille|solde|argent|dépenses|virement|cartera|saldo|dinero|gastos|transferencia|carteira|dinheiro|transferência|geldbörse|guthaben|ausgaben|überweisung|portafoglio|bonifico"), "wallet", "wallet", "wallet", "wallet", "wallet"],
  ["filter", W("filter|sort|refine|filtr|trier|ordenar|sortier"), "sliders-horizontal", "adjustments-horizontal", "sliders-horizontal", "adjustments-horizontal", "sliders"],
  ["share", W("share|invite|partag|inviter|compartir|invitar|compartilhar|convidar|teilen|einladen|condivid|invita"), "share-2", "share", "share-network", "share", "share"],
  ["play", W("play|video|watch|listen|episode|écouter|lecture|vidéo|reproducir|escuchar|vídeo|ouvir|abspielen|hören|ascolta|riproduc"), "play", "player-play", "play", "play", "play"],
  ["fitness", W("workout|fitness|gym|training|exercise|run|steps|entraînement|séance|exercice|course à pied|entrenamiento|ejercicio|treino|exercício|training|übung|allenamento|esercizio"), "dumbbell", "barbell", "barbell", "fire", "activity"],
  ["food", W("food|meal|recipe|restaurant|menu|dish|eat|repas|recette|plat|cuisine|comida|receta|plato|refeição|receita|essen|rezept|gericht|cibo|ricetta|piatto"), "utensils", "tools-kitchen-2", "fork-knife", "cake", "egg-fried"],
  ["travel", W("flight|travel|trip|plane|airport|vol|voyage|avion|aéroport|vuelo|viaje|avión|voo|viagem|flug|reise|volo|viaggio"), "plane", "plane", "airplane", "globe-alt", "airplane"],
  ["delivery", W("delivery|package|parcel|shipping|livraison|colis|envío|paquete|entrega|pacote|lieferung|paket|consegna|pacco"), "package", "package", "package", "truck", "box-seam"],
  ["learn", W("learn|course|lesson|book|read|study|apprendre|cours|leçon|livre|lire|aprender|curso|lección|libro|aula|livro|lernen|kurs|lektion|buch|impara|corso|lezione"), "book-open", "book", "book-open", "book-open", "book"],
  ["stats", W("stats|progress|analytics|insights|report|chart|statistiques|progrès|graphique|rapport|estadísticas|progreso|gráfico|informe|estatísticas|relatório|statistik|fortschritt|diagramm|statistiche|grafico"), "chart-column", "chart-bar", "chart-bar", "chart-bar", "bar-chart"],
  ["camera", W("photo|camera|scan|picture|appareil photo|cámara|foto|câmera|kamera|fotocamera"), "camera", "camera", "camera", "camera", "camera"],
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

/** Screen-ready size: prepared code (native or converted Tailwind) small enough to sit in one phone screen prompt. */
function fits(c: Candidate) {
  const h = c.html ?? "", k = c.css ?? "";
  return h.length >= 120 && h.length <= 7000 && h.length + k.length <= 11000 && !/<script|\son[a-z]+\s*=|<iframe/i.test(h);
}

const PERMISSIVE = new Set(["MIT", "ISC", "Apache-2.0", "BSD-3-Clause", "BSD-2-Clause", "CC0-1.0", "Unlicense", "0BSD"]);
const CODE_SOURCES = ["uiverse", "hyperui", "flowbite"];

/** What this customer's recent apps already used: components, and the look (archetype, fonts, palette mood). */
async function recentOf(userId: string | null): Promise<{ slugs: Set<string>; recent: Recent }> {
  const empty = { slugs: new Set<string>(), recent: { archetypes: [], fonts: [], moods: [] } };
  if (!userId) return empty;
  const db = supabaseAdmin();
  const { data: projects } = await db.from("studio_projects").select("id").eq("user_id", userId).order("updated_at", { ascending: false }).limit(8);
  if (!projects?.length) return empty;
  const { data } = await db.from("studio_versions").select("doc").in("project_id", projects.map((p) => p.id)).order("n", { ascending: false }).limit(16);
  type D = { library?: LibraryInfo; plan?: { tokens?: { displayFont?: string; textFont?: string } } } | null;
  const docs = (data ?? []).map((v) => v.doc as D).filter(Boolean) as NonNullable<D>[];
  const slugs = new Set(docs.flatMap((d) => (d.library?.credits ?? []).map((c) => c.slug)));
  const recent: Recent = {
    archetypes: docs.map((d) => ARCHETYPES.find((a) => a.name === d.library?.design?.archetype)?.id).filter((x): x is string => Boolean(x)).slice(0, 4),
    fonts: docs.flatMap((d) => [d.plan?.tokens?.displayFont, d.plan?.tokens?.textFont]).filter((x): x is string => Boolean(x)).slice(0, 8),
    moods: docs.map((d) => d.library?.design?.mood).filter((x): x is string => Boolean(x)).slice(0, 4),
  };
  return { slugs, recent };
}

/** Library fonts for the direction: product-ready Google families (OFL), sampled with the seed. */
async function fontCandidates(seed: number) {
  const get = (category: string) => rpc<Font[]>("library_fonts_pick", { p: { category, salt: String(seed), limit: 8 } }).catch(() => [] as Font[]);
  const [display, serif, sans] = await Promise.all([get("display"), get("serif"), get("sans-serif")]);
  return { display, serif, sans };
}

/**
 * Before the plan: the seeded design direction for a new app (archetype, fonts, shape, elevation, density, motion,
 * palette mood), steered away from what this customer's recent apps used.
 */
export async function planDirection(opts: { idea: string; userId?: string | null; seed?: number }): Promise<Direction> {
  const seed = opts.seed ?? randomInt(1, 2 ** 31 - 1);
  const [{ recent }, fonts] = await Promise.all([recentOf(opts.userId ?? null), fontCandidates(seed)]);
  return direction({ seed, text: opts.idea, rand: rng(seed ^ 0x5bd1e995), fonts, recent });
}

/** The direction of an existing app, rebuilt from what its document saved (edits keep the same system). */
function directionFromDoc(seed: number, plan: PlanLike, saved?: LibraryInfo["design"]): Direction {
  const rand = rng(seed ^ 0x5bd1e995);
  const fonts = { display: [{ family: plan.tokens?.displayFont ?? "Inter", category: "display" }], serif: [], sans: [{ family: plan.tokens?.textFont ?? "Inter", category: "sans-serif" }] };
  const d = direction({ seed, text: allText(plan), rand, fonts });
  if (!saved) return d;
  return {
    ...d,
    archetype: ARCHETYPES.find((a) => a.name === saved.archetype) ?? d.archetype,
    mood: MOODS.includes(saved.mood) ? saved.mood : saved.mood || d.mood,
    shape: (saved.shape as Direction["shape"]) || d.shape,
    elevation: (saved.elevation as Direction["elevation"]) || d.elevation,
    density: (saved.density as Direction["density"]) || d.density,
    motion: (saved.motion as Direction["motion"]) || d.motion,
  };
}

function toComponent(c: Candidate, need: string, sub: string, screens: string[]): KitComponent {
  const license = c.license ?? "MIT";
  return {
    need, sub, slug: c.slug, title: c.title, author: c.author, license,
    attribution: c.attribution ?? `${c.title}${c.author ? ` by ${c.author}` : ""}. ${license} License.`,
    url: `${siteUrl()}/library/r/${c.slug}`, html: (c.html ?? "").trim(), css: (c.css ?? "").trim(), screens,
  };
}

// Reference groups: patterns to rebuild (sections, dashboards, charts, mobile patterns) and effects for the signature.
const PATTERN_SUBS = ["mobile-components", "dashboards", "charts", "website-sections", "pricing-cards", "e-commerce", "calendars", "authentication-forms", "tables", "accordion", "tabs", "cards", "navigation-bars"];
const EFFECT_SUBS = ["text-effects", "backgrounds", "interactive-components", "patterns"];

async function referencesFor(plan: PlanLike, extra: string, ds: DesignSystem | null, seed: number, avoid: Set<string>): Promise<KitReference[]> {
  const intent = words(`${allText(plan)}\n${extra}`);
  const signature = words(`${plan.signature ?? ""} ${plan.direction?.name ?? ""} ${extra}`);
  const pick = async (subs: string[], purpose: string, focus: Set<string>, n: number, salt: number) => {
    const pool = await rpc<Candidate[]>("library_ai_pool", { p: { usable: "reference", subs, min: 60, limit: 160, salt: String(seed + salt), jitter: 30, exclude: [...avoid].slice(0, 300) } }).catch(() => [] as Candidate[]);
    const ranked = rank(pool.filter((c) => PERMISSIVE.has(c.license ?? "") && c.code), { ds, intent: focus, industry: ds?.industry ?? industryOf(allText(plan)), picked: [], rand: rng(seed + salt) }, n);
    return ranked.map(({ c }): KitReference => ({
      purpose, slug: c.slug, title: c.title, author: c.author, license: c.license ?? "MIT",
      attribution: c.attribution ?? `${c.title}${c.author ? ` by ${c.author}` : ""}. ${c.license ?? "MIT"} License.`,
      url: `${siteUrl()}/library/r/${c.slug}`, source: c.source_id, framework: c.framework ?? "react",
      excerpt: (c.code ?? "").slice(0, 1800),
    }));
  };
  const [patterns, effects] = await Promise.all([
    pick(PATTERN_SUBS, "Layout pattern", intent, 2, 101),
    signature.size ? pick(EFFECT_SUBS, "Signature effect", signature, 1, 202) : Promise.resolve([]),
  ]);
  return [...patterns, ...effects];
}

/** Licences of the plan's fonts, from the library (Google Fonts families are OFL or Apache). */
export async function fontsOf(tokens?: Tokens): Promise<KitFont[]> {
  if (!tokens) return [];
  const fams = [...new Set([tokens.displayFont, tokens.textFont].filter(Boolean))];
  const found = await Promise.all(fams.map(async (family) => {
    const r = await rpc<{ items: { family: string; license: string | null }[] }>("library_fonts", { p: { q: family, limit: 5 } }).catch(() => ({ items: [] }));
    const hit = r.items.find((f) => f.family.toLowerCase() === family.toLowerCase());
    return hit ? { family: hit.family, license: hit.license ?? "OFL-1.1", url: `https://fonts.google.com/specimen/${hit.family.replace(/ /g, "+")}` } : null;
  }));
  return found.filter((f): f is KitFont => Boolean(f));
}

async function colorNames(tokens?: Tokens) {
  if (!tokens) return {};
  const hex = [tokens.bg, tokens.surface, tokens.ink, tokens.muted, tokens.primary, tokens.onPrimary, tokens.accent, tokens.line];
  return rpc<Record<string, string>>("library_color_names", { p: { hex } }).catch(() => ({}));
}

/**
 * Steps 2 to 4: design system, search, rank and fetch. `perNeed` > 1 also returns alternatives to choose from.
 * Parts are picked one after another so each pick also matches the ones before it (one family of components).
 * The same seed gives the same kit (for tests and to reproduce a run); without one, every run is different.
 */
export async function buildKit(opts: { plan: PlanLike; extra?: string; userId?: string | null; seed?: number; perNeed?: number; maxNeeds?: number; exclude?: string[]; direction?: Direction | null; saved?: LibraryInfo["design"] }): Promise<Kit> {
  const seed = opts.direction?.seed ?? opts.seed ?? randomInt(1, 2 ** 31 - 1);
  const perNeed = Math.max(1, Math.min(4, opts.perNeed ?? 1));
  const { slugs, recent } = await recentOf(opts.userId ?? null);
  const avoid = new Set([...slugs, ...(opts.exclude ?? [])]);
  const needs = needsOf(opts.plan, opts.extra, opts.maxNeeds ?? 6);
  const dir = opts.direction ?? (opts.plan.tokens ? directionFromDoc(seed, opts.plan, opts.saved) : direction({ seed, text: allText(opts.plan), rand: rng(seed ^ 0x5bd1e995), fonts: await fontCandidates(seed), recent }));
  const [names, fonts] = await Promise.all([colorNames(opts.plan.tokens), fontsOf(opts.plan.tokens)]);
  const ds = opts.plan.tokens ? designSystem(opts.plan.tokens, dir, names) : null;
  const intent = words(`${allText(opts.plan)}\n${opts.extra ?? ""}`);

  // Candidate pools in parallel (each need has its own salt), ranking one after another (greedy consistency).
  const pools = await Promise.all(needs.map(({ rule }, n) => rpc<Candidate[]>("library_ai_pool", {
    p: { usable: "code", subs: rule.subs, sources: CODE_SOURCES, min: 55, limit: 150, salt: String(seed + (n + 1) * 7919), jitter: 25, exclude: [...avoid].slice(0, 300) },
  }).catch(() => [] as Candidate[])));
  const taken = new Set<string>();
  const chosen: Candidate[] = [];
  const picked: KitComponent[][] = needs.map(({ rule, screens }, n) => {
    const pool = pools[n]!.filter((c) => PERMISSIVE.has(c.license ?? "") && !taken.has(c.slug) && fits(c));
    const ranked = rank(pool, { ds, intent, industry: dir.industry, picked: chosen, rand: rng(seed + (n + 1) * 7919) }, perNeed);
    ranked.forEach(({ c }) => taken.add(c.slug));
    if (ranked[0]) chosen.push(ranked[0].c);
    return ranked.map(({ c }) => toComponent(c, rule.need, rule.subs[0]!, screens));
  });

  const components = picked.map((list) => list[0]).filter((c): c is KitComponent => Boolean(c));
  const alternatives = Object.fromEntries(picked.filter((l) => l.length > 1).map((l) => [l[0]!.need, l.slice(1)]));
  const [{ iconSet, icons }, references] = await Promise.all([
    iconsFor(opts.plan, opts.extra ?? "", rng(seed ^ 0x9e3779b9)),
    referencesFor(opts.plan, opts.extra ?? "", ds, seed, avoid),
  ]);
  return { seed, components, alternatives, iconSet, icons, design: ds ?? undefined, references, fonts };
}

/** One icon set for the whole app (rotates between apps), with the icons its tabs and actions need. */
async function iconsFor(plan: PlanLike, extra: string, rand: () => number): Promise<{ iconSet: Kit["iconSet"]; icons: KitIcon[] }> {
  const setIndex = Math.floor(rand() * ICON_SETS.length);
  const set = ICON_SETS[setIndex]!;
  const text = `${allText(plan)}\n${extra}`;
  const tabs = (plan.tabs ?? []).join(" ");
  const wanted = ICONS.filter(([, re]) => re.test(text)).sort((a, b) => Number(b[1].test(tabs)) - Number(a[1].test(tabs))).slice(0, 16);
  const icons = (await Promise.all(wanted.map(async ([concept, , lucide, tabler, ph, hero, bi]) => {
    const name = ({ lucide, tabler, ph, heroicons: hero, bi } as Record<string, string>)[set.prefix]!;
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
export async function creditsFromHtml(screensHtml: string[], seed = 0, tokens?: Tokens): Promise<LibraryInfo | null> {
  // The kit's seed, kept by the customer's assistant as a comment (so a connector app records its real seed).
  const kept = screensHtml.map((h) => h.match(/<!--\s*uniDev kit:\s*seed\s+(\d{1,10})\s*-->/)?.[1]).find(Boolean);
  if (!seed && kept) seed = Number(kept);
  const slugs = [...new Set(screensHtml.flatMap((h) => [...h.matchAll(/<!--\s*uniDev library:\s*([a-z0-9-]+)\s*\|/g)].map((m) => m[1]!)))].slice(0, 30);
  const found = await Promise.all(slugs.map((s) => getResource(s).catch(() => null)));
  const credits: Credit[] = found.filter((d): d is NonNullable<typeof d> => Boolean(d)).map((d) => ({
    slug: d.resource.slug, title: d.resource.title, author: d.resource.author, license: d.resource.license ?? d.source.license ?? "MIT",
    attribution: d.resource.attribution ?? d.source.attribution ?? d.source.name, url: `${siteUrl()}/library/r/${d.resource.slug}`,
  }));
  const set = ICON_SETS.find((s) => screensHtml.some((h) => h.includes(`uniDev library icons: ${s.name}`)));
  const fonts = (await fontsOf(tokens)).filter((f) => screensHtml.some((h) => h.includes(f.family) || h.includes(f.family.replace(/ /g, "+"))));
  if (!credits.length && !set && !fonts.length && !seed) return null;
  return { seed, credits, icons: set ? { set: set.name, license: set.license, url: set.url } : null, fonts };
}

export { creditsFor };

/** The library hooks the studio pipeline uses: three candidates per need, one icon set, nothing repeated recently. */
export function libraryHooks(userId: string) {
  return {
    direction: (idea: string) => planDirection({ idea, userId }),
    kit: (plan: PlanLike, request?: string, dir?: Direction | null, saved?: { seed?: number; design?: LibraryInfo["design"] }) =>
      buildKit({ plan, extra: request, userId, perNeed: 3, maxNeeds: request ? 3 : 6, direction: dir, seed: saved?.seed || undefined, saved: saved?.design }),
  };
}
