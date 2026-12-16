/**
 * LOOP engine, content. What each of the six screens says, as plain data. A small open model can fill it from the
 * customer's idea (text.ts); when it can't (no key, slow, bad answer), LOOP uses the sample content below for the
 * kind of app, so a generation never fails because of the text step.
 */

export type Kind = "food" | "fitness" | "shop" | "bank" | "travel" | "booking" | "ai" | "general";

export type Item = { title: string; subtitle: string; meta: string; tag: string };

export type Content = {
  appName: string;
  tagline: string;
  tabs: [string, string, string, string];
  screens: [string, string, string, string, string, string];
  welcome: { title: string; body: string; cta: string; secondary: string };
  home: { greeting: string; title: string; highlight: { label: string; value: string; note: string }; chips: string[]; section: string };
  items: Item[];
  list: { title: string; search: string; filters: string[] };
  detail: { description: string; facts: [string, string][]; cta: string };
  form: { title: string; fields: [string, string][]; lines: [string, string][]; total: [string, string]; cta: string };
  profile: { name: string; handle: string; stats: [string, string][]; rows: string[] };
};

const WORDS: [Kind, RegExp][] = [
  ["food", /\b(food|restaurant|snack|pizza|burger|caf[eé]|coffee|menu|delivery|bakery|sushi|livraison|resto|recipes?|meals?)\b/i],
  ["fitness", /\b(fitness|gym|workouts?|running|runners?|sport|yoga|training|coach|steps|health)\b/i],
  ["bank", /\b(bank|banking|wallet|finances?|money|budget(?:ing|s)?|payments?|invest(?:ing|ments?)?|crypto|banque|expenses?|savings?)\b/i],
  ["travel", /\b(travel|flights?|hotels?|trips?|airline|voyage|vacation|holiday)\b/i],
  ["booking", /\b(salon|barber|clinic|appointments?|bookings?|doctor|spa|dentist|rendez-vous|reservations?)\b/i],
  ["ai", /\b(ai|assistant|chat ?bot|chat|gpt)\b/i],
  ["shop", /\b(shop|store|fashion|clothes|clothing|coats?|jackets?|shoes|sell|boutique|e-?commerce|v[eê]tements?)\b/i],
];

const BY_REF: Record<string, Kind> = { food: "food", stride: "fitness", vela: "shop", bank: "bank", flight: "travel", kora: "ai" };

export function kindOf(idea: string, refId?: string | null): Kind {
  return WORDS.find(([, re]) => re.test(idea))?.[0] ?? (refId ? BY_REF[refId] : undefined) ?? "general";
}

/** A short brand name from the idea: a quoted or capitalised name if there is one, otherwise null. */
export function nameFrom(idea: string): string | null {
  const quoted = idea.match(/["“«']([^"”»']{2,24})["”»']/);
  if (quoted) return quoted[1]!.trim();
  const called = idea.match(/\b(?:called|named|appel[ée]e?|nomm[ée]e?|llamad[ao])\s+([A-Z][\w-]{1,20}(?:\s[A-Z][\w-]{1,20})?)/);
  return called ? called[1]! : null;
}

export const SAMPLES: Record<Kind, Content> = {
  food: {
    appName: "Ember", tagline: "Hot food from the kitchens near you",
    tabs: ["Home", "Search", "Orders", "Profile"],
    screens: ["Welcome", "Menu", "Search", "Item", "Basket & checkout", "Profile"],
    welcome: { title: "Dinner, without the wait", body: "Order from the kitchens on your street and follow your rider to the door.", cta: "Get started", secondary: "I already have an account" },
    home: { greeting: "Good evening", title: "What are you craving?", highlight: { label: "Delivery to", value: "12 Rue Oberkampf", note: "25–35 min" }, chips: ["Burgers", "Pizza", "Sushi", "Vegan", "Desserts"], section: "Popular tonight" },
    items: [
      { title: "Smash double", subtitle: "Two patties, cheddar, pickles", meta: "€11.50", tag: "Best seller" },
      { title: "Margherita al forno", subtitle: "San Marzano, fior di latte", meta: "€10.00", tag: "Wood-fired" },
      { title: "Salmon poke", subtitle: "Rice, avocado, sesame", meta: "€13.20", tag: "Fresh" },
      { title: "Crispy tenders", subtitle: "Six pieces, honey mustard", meta: "€8.90", tag: "New" },
      { title: "Pistachio tiramisu", subtitle: "Made this morning", meta: "€6.40", tag: "Dessert" },
    ],
    list: { title: "Search", search: "Dishes, kitchens, cuisines", filters: ["Under 30 min", "Free delivery", "Rating 4.5+", "Offers"] },
    detail: { description: "Two smashed beef patties with aged cheddar, house pickles and our toasted brioche bun. Served with a side of fries.", facts: [["Prep", "12 min"], ["Calories", "860"], ["Spice", "Mild"]], cta: "Add to basket" },
    form: { title: "Checkout", fields: [["Deliver to", "12 Rue Oberkampf, Paris"], ["When", "As soon as possible"], ["Payment", "Visa •••• 4021"], ["Note for the rider", "Second floor, door code 4B"]], lines: [["Smash double × 1", "€11.50"], ["Salmon poke × 1", "€13.20"], ["Delivery", "€1.99"]], total: ["Total", "€26.69"], cta: "Place order" },
    profile: { name: "Inès Moreau", handle: "inès@mail.com", stats: [["Orders", "24"], ["Saved", "9"], ["Points", "320"]], rows: ["Addresses", "Payment methods", "Notifications", "Help", "Sign out"] },
  },
  fitness: {
    appName: "Pulse", tagline: "Training that fits your week",
    tabs: ["Today", "Workouts", "Progress", "Profile"],
    screens: ["Welcome", "Today", "Workouts", "Workout", "Log activity", "Profile"],
    welcome: { title: "Move a little, every day", body: "Short guided workouts and a plan that adapts to how you feel.", cta: "Build my plan", secondary: "Sign in" },
    home: { greeting: "Morning, Sam", title: "Today's plan", highlight: { label: "Weekly goal", value: "3 of 4", note: "workouts done" }, chips: ["Strength", "Run", "Mobility", "HIIT", "Yoga"], section: "Recommended for you" },
    items: [
      { title: "Full-body strength", subtitle: "Dumbbells, 8 moves", meta: "32 min", tag: "Intermediate" },
      { title: "Easy 5K run", subtitle: "Zone 2, steady pace", meta: "30 min", tag: "Cardio" },
      { title: "Hip mobility flow", subtitle: "No equipment", meta: "15 min", tag: "Recovery" },
      { title: "Core finisher", subtitle: "Planks and holds", meta: "10 min", tag: "Quick" },
      { title: "Tempo intervals", subtitle: "6 × 3 min", meta: "40 min", tag: "Hard" },
    ],
    list: { title: "Workouts", search: "Find a workout", filters: ["Under 20 min", "No equipment", "Beginner", "Strength"] },
    detail: { description: "Eight compound moves for legs, back, chest and shoulders. Three rounds with 45 seconds of rest between sets.", facts: [["Time", "32 min"], ["Level", "Medium"], ["Burn", "≈ 280 kcal"]], cta: "Start workout" },
    form: { title: "Log activity", fields: [["Activity", "Outdoor run"], ["Duration", "34 min"], ["Distance", "5.2 km"], ["How did it feel?", "Strong"]], lines: [["Average pace", "6:32 /km"], ["Heart rate", "148 bpm"], ["Elevation", "+42 m"]], total: ["Streak", "6 days"], cta: "Save activity" },
    profile: { name: "Sam Okafor", handle: "@samtrains", stats: [["Workouts", "86"], ["Streak", "6 d"], ["Hours", "41"]], rows: ["Goals", "Connected devices", "Units", "Reminders", "Sign out"] },
  },
  shop: {
    appName: "Northwind", tagline: "Outerwear made to last",
    tabs: ["Shop", "Search", "Bag", "Account"],
    screens: ["Welcome", "Shop", "Category", "Product", "Bag & checkout", "Account"],
    welcome: { title: "Built for real weather", body: "Coats and jackets in natural fabrics, with free repairs for life.", cta: "Start shopping", secondary: "Sign in" },
    home: { greeting: "New season", title: "Autumn edit", highlight: { label: "Free delivery", value: "Over €80", note: "Returns in 30 days" }, chips: ["Coats", "Jackets", "Knitwear", "Rain", "Accessories"], section: "New arrivals" },
    items: [
      { title: "Harbour wool coat", subtitle: "Camel, recycled wool", meta: "€249", tag: "New" },
      { title: "Field jacket", subtitle: "Olive waxed cotton", meta: "€189", tag: "Bestseller" },
      { title: "Storm parka", subtitle: "Navy, fully taped", meta: "€229", tag: "Waterproof" },
      { title: "Quilted liner", subtitle: "Black, packable", meta: "€99", tag: "Light" },
      { title: "Merino beanie", subtitle: "Oat, ribbed knit", meta: "€35", tag: "Gift" },
    ],
    list: { title: "Coats", search: "Search coats and jackets", filters: ["Size M", "Wool", "Under €200", "Waterproof"] },
    detail: { description: "A mid-length coat in recycled Italian wool with a soft cupro lining, horn buttons and deep welt pockets.", facts: [["Fabric", "80% wool"], ["Fit", "Regular"], ["Care", "Dry clean"]], cta: "Add to bag" },
    form: { title: "Checkout", fields: [["Ship to", "Lena Fischer, Berlin 10115"], ["Delivery", "Standard, 2–3 days"], ["Payment", "Apple Pay"], ["Gift note", "Happy birthday!"]], lines: [["Harbour wool coat · M", "€249"], ["Merino beanie", "€35"], ["Delivery", "Free"]], total: ["Total", "€284"], cta: "Pay now" },
    profile: { name: "Lena Fischer", handle: "lena.f@mail.com", stats: [["Orders", "7"], ["Wishlist", "12"], ["Repairs", "1"]], rows: ["Orders and returns", "Addresses", "Sizes", "Notifications", "Sign out"] },
  },
  bank: {
    appName: "Ledgerly", tagline: "Your money, clearly",
    tabs: ["Home", "Activity", "Cards", "Profile"],
    screens: ["Welcome", "Accounts", "Activity", "Transaction", "Send money", "Settings"],
    welcome: { title: "See every dollar, at a glance", body: "Accounts, cards and savings goals in one calm place.", cta: "Open an account", secondary: "Log in" },
    home: { greeting: "Hi, Maya", title: "Total balance", highlight: { label: "Checking", value: "$4,218.40", note: "+ $320 this week" }, chips: ["Send", "Request", "Top up", "Split", "Pay bills"], section: "Recent activity" },
    items: [
      { title: "Whole Foods", subtitle: "Groceries · Today", meta: "−$64.12", tag: "Card" },
      { title: "Salary · Northbeam", subtitle: "Income · Mon", meta: "+$2,950.00", tag: "Transfer" },
      { title: "Spotify", subtitle: "Subscription · Sun", meta: "−$11.99", tag: "Monthly" },
      { title: "Jonah Lee", subtitle: "Dinner split · Sat", meta: "+$28.50", tag: "Request" },
      { title: "Metro card", subtitle: "Transport · Fri", meta: "−$33.00", tag: "Card" },
    ],
    list: { title: "Activity", search: "Search transactions", filters: ["This month", "Card", "Income", "Over $50"] },
    detail: { description: "Paid by debit card ending 8812 at Whole Foods Market, 4th Street. Added to your Groceries budget.", facts: [["Date", "Dec 16, 6:42 pm"], ["Category", "Groceries"], ["Status", "Completed"]], cta: "Split this payment" },
    form: { title: "Send money", fields: [["To", "Jonah Lee"], ["From", "Checking •••• 2201"], ["Amount", "$45.00"], ["Note", "Concert tickets"]], lines: [["Arrives", "Instantly"], ["Fee", "$0.00"], ["Balance after", "$4,173.40"]], total: ["You send", "$45.00"], cta: "Send $45.00" },
    profile: { name: "Maya Thompson", handle: "maya.t@mail.com", stats: [["Accounts", "3"], ["Cards", "2"], ["Goals", "4"]], rows: ["Security and Face ID", "Statements", "Linked banks", "Notifications", "Sign out"] },
  },
  travel: {
    appName: "Wayline", tagline: "Trips planned in minutes",
    tabs: ["Explore", "Trips", "Saved", "Profile"],
    screens: ["Welcome", "Search trips", "Results", "Trip details", "Booking", "My trips"],
    welcome: { title: "Go further, plan less", body: "Flights and stays compared in one search, with prices that stay put.", cta: "Plan a trip", secondary: "Sign in" },
    home: { greeting: "Where next?", title: "Find your trip", highlight: { label: "Lisbon → Tokyo", value: "Mar 12 – 26", note: "2 travellers" }, chips: ["Beaches", "Cities", "Mountains", "Weekend", "Long haul"], section: "Deals from Lisbon" },
    items: [
      { title: "Lisbon → Tokyo", subtitle: "1 stop · 17 h 40", meta: "€742", tag: "Cheapest" },
      { title: "Lisbon → Marrakech", subtitle: "Direct · 1 h 50", meta: "€96", tag: "Weekend" },
      { title: "Lisbon → New York", subtitle: "Direct · 8 h 10", meta: "€418", tag: "Popular" },
      { title: "Lisbon → Reykjavík", subtitle: "Direct · 3 h 55", meta: "€205", tag: "Northern lights" },
      { title: "Lisbon → Cape Town", subtitle: "1 stop · 14 h 20", meta: "€689", tag: "Summer" },
    ],
    list: { title: "Results", search: "Lisbon → Tokyo · Mar 12", filters: ["Direct", "Under €800", "Morning", "Carry-on"] },
    detail: { description: "Lisbon 09:40 → Istanbul 15:25, then Istanbul 17:10 → Tokyo Haneda 09:20 the next day. One checked bag included.", facts: [["Duration", "17 h 40"], ["Stops", "1"], ["Bags", "1 × 23 kg"]], cta: "Choose this flight" },
    form: { title: "Booking", fields: [["Traveller 1", "Ana Duarte"], ["Traveller 2", "Rui Duarte"], ["Seats", "24A, 24B"], ["Payment", "Mastercard •••• 7310"]], lines: [["2 × adult fare", "€1,484"], ["Seats", "€36"], ["Taxes", "Included"]], total: ["Total", "€1,520"], cta: "Book and pay" },
    profile: { name: "Ana Duarte", handle: "ana.duarte@mail.com", stats: [["Trips", "11"], ["Countries", "8"], ["Saved", "5"]], rows: ["Passports", "Travellers", "Price alerts", "Currency", "Sign out"] },
  },
  booking: {
    appName: "Slot", tagline: "Book your next appointment",
    tabs: ["Home", "Search", "Bookings", "Profile"],
    screens: ["Welcome", "Services", "Browse", "Service details", "Book a time", "My bookings"],
    welcome: { title: "Your time, booked in seconds", body: "Pick a service, see real free times and get a reminder the day before.", cta: "Find a time", secondary: "Sign in" },
    home: { greeting: "Hello, Priya", title: "What do you need?", highlight: { label: "Next visit", value: "Thu, 10:30", note: "Haircut with Leo" }, chips: ["Haircut", "Colour", "Beard", "Nails", "Massage"], section: "Near you" },
    items: [
      { title: "Cut and finish", subtitle: "Leo · Studio Nine", meta: "45 min · £38", tag: "Popular" },
      { title: "Full colour", subtitle: "Amaya · Studio Nine", meta: "2 h · £95", tag: "Senior" },
      { title: "Beard trim", subtitle: "Marco · Northside", meta: "20 min · £15", tag: "Quick" },
      { title: "Gel manicure", subtitle: "Iris · Polish Bar", meta: "50 min · £32", tag: "New" },
      { title: "Deep tissue", subtitle: "Noah · Calm Rooms", meta: "60 min · £65", tag: "Relax" },
    ],
    list: { title: "Browse", search: "Services or places", filters: ["Today", "Under £40", "Top rated", "Open late"] },
    detail: { description: "A consultation, wash, precision cut and blow-dry finish. Leo has 9 years of experience with curly and textured hair.", facts: [["Length", "45 min"], ["Price", "£38"], ["Cancel", "Free until 24 h"]], cta: "Book this" },
    form: { title: "Book a time", fields: [["Service", "Cut and finish"], ["With", "Leo"], ["Day", "Thursday 19 Dec"], ["Time", "10:30"]], lines: [["Service", "£38.00"], ["Booking fee", "£0.00"], ["Pay at the salon", "Yes"]], total: ["Total", "£38.00"], cta: "Confirm booking" },
    profile: { name: "Priya Shah", handle: "priya.s@mail.com", stats: [["Visits", "14"], ["Favourites", "3"], ["Reviews", "6"]], rows: ["Upcoming", "Past bookings", "Payment", "Reminders", "Sign out"] },
  },
  ai: {
    appName: "Muse", tagline: "Your thinking partner",
    tabs: ["Chat", "History", "Voice", "Settings"],
    screens: ["Welcome", "Chat", "Conversations", "Answer", "Voice mode", "Settings"],
    welcome: { title: "Ask anything, get clear answers", body: "Plan, write and learn with an assistant that keeps your context.", cta: "Start a chat", secondary: "Sign in" },
    home: { greeting: "Hi, Leo", title: "How can I help today?", highlight: { label: "Continue", value: "Trip plan for Kyoto", note: "Edited 2 h ago" }, chips: ["Summarise", "Plan", "Write", "Explain", "Translate"], section: "Recent chats" },
    items: [
      { title: "Trip plan for Kyoto", subtitle: "5 days, temples and food", meta: "2 h ago", tag: "Travel" },
      { title: "Cover letter draft", subtitle: "Product designer role", meta: "Yesterday", tag: "Writing" },
      { title: "Explain compound interest", subtitle: "With a simple example", meta: "Mon", tag: "Learn" },
      { title: "Weekly meal plan", subtitle: "Vegetarian, 2 people", meta: "Sun", tag: "Food" },
      { title: "Meeting notes summary", subtitle: "Q1 roadmap sync", meta: "Fri", tag: "Work" },
    ],
    list: { title: "Conversations", search: "Search your chats", filters: ["Pinned", "This week", "Writing", "Travel"] },
    detail: { description: "Day 1: Fushimi Inari at sunrise, then Nishiki Market for lunch. Day 2: Arashiyama bamboo grove and a riverside walk. Day 3: Gion in the evening.", facts: [["Days", "5"], ["Budget", "Mid-range"], ["Sources", "4"]], cta: "Ask a follow-up" },
    form: { title: "Voice mode", fields: [["Voice", "Sol · warm"], ["Language", "English"], ["Speed", "Normal"], ["Listening", "Hold to talk"]], lines: [["Last reply", "0:42"], ["Captions", "On"], ["Saved to chat", "Yes"]], total: ["Session", "4 min"], cta: "Start talking" },
    profile: { name: "Leo Brandt", handle: "leo.b@mail.com", stats: [["Chats", "132"], ["Pinned", "6"], ["Days", "48"]], rows: ["Memory", "Data and privacy", "Voice", "Appearance", "Sign out"] },
  },
  general: {
    appName: "Orbit", tagline: "Everything you need, in one place",
    tabs: ["Home", "Browse", "Saved", "Profile"],
    screens: ["Welcome", "Home", "Browse", "Detail", "Main form", "Profile"],
    welcome: { title: "A simpler way to get it done", body: "Find what you need, save it for later and pick up where you left off.", cta: "Get started", secondary: "Sign in" },
    home: { greeting: "Welcome back", title: "Your day", highlight: { label: "Up next", value: "Team check-in", note: "Today, 3:00 pm" }, chips: ["All", "New", "Popular", "Saved", "Nearby"], section: "Picked for you" },
    items: [
      { title: "Getting started guide", subtitle: "5 steps, 10 minutes", meta: "Guide", tag: "New" },
      { title: "Weekly planner", subtitle: "Plan the week ahead", meta: "Template", tag: "Popular" },
      { title: "Community meetup", subtitle: "Thursday, 7 pm", meta: "Event", tag: "Nearby" },
      { title: "Monthly review", subtitle: "What went well", meta: "Checklist", tag: "Saved" },
      { title: "Ideas board", subtitle: "Collect and sort ideas", meta: "Board", tag: "Team" },
    ],
    list: { title: "Browse", search: "Search", filters: ["Newest", "Popular", "Free", "Saved"] },
    detail: { description: "A short guide that walks you through setting up your space, inviting people and creating your first project.", facts: [["Time", "10 min"], ["Steps", "5"], ["Level", "Easy"]], cta: "Open" },
    form: { title: "New entry", fields: [["Title", "Monthly review"], ["Date", "Friday 20 Dec"], ["Category", "Personal"], ["Reminder", "1 day before"]], lines: [["Shared with", "Only me"], ["Repeats", "Monthly"], ["Attachments", "None"]], total: ["Ready", "Yes"], cta: "Save" },
    profile: { name: "Alex Rivera", handle: "alex.r@mail.com", stats: [["Saved", "18"], ["Projects", "4"], ["Days", "62"]], rows: ["Account", "Notifications", "Privacy", "Help", "Sign out"] },
  },
};

/**
 * Keeps a text-step answer if it has the right shape (every string present, enough items); otherwise the sample is
 * used. Strings that run long are shortened to fit the screens rather than throwing the whole answer away.
 */
export function validContent(x: unknown, fallback: Content, onFail?: (parts: string[]) => void): Content {
  if (!x || typeof x !== "object") {
    onFail?.(["not an object"]);
    return fallback;
  }
  const c = x as Partial<Content>;
  const str = (v: unknown) => typeof v === "string" && v.trim().length > 0 && v.length <= 600;
  const strs = (v: unknown, n: number) => Array.isArray(v) && v.length >= n && v.every(str);
  const pairs = (v: unknown, n: number) => Array.isArray(v) && v.length >= n && v.every((p) => Array.isArray(p) && p.length === 2 && str(p[0]) && str(p[1]));
  const checks: [string, boolean][] = [
    ["names", str(c.appName) && str(c.tagline) && strs(c.tabs, 4) && strs(c.screens, 6)],
    ["welcome", !!c.welcome && str(c.welcome.title) && str(c.welcome.body) && str(c.welcome.cta) && str(c.welcome.secondary)],
    ["home", !!c.home && str(c.home.greeting) && str(c.home.title) && !!c.home.highlight && str(c.home.highlight.label) && str(c.home.highlight.value) && str(c.home.highlight.note) && strs(c.home.chips, 3) && str(c.home.section)],
    ["items", Array.isArray(c.items) && c.items.length >= 4 && c.items.every((i) => i && str(i.title) && str(i.subtitle) && str(i.meta) && str(i.tag))],
    ["list", !!c.list && str(c.list.title) && str(c.list.search) && strs(c.list.filters, 2)],
    ["detail", !!c.detail && str(c.detail.description) && pairs(c.detail.facts, 2) && str(c.detail.cta)],
    ["form", !!c.form && str(c.form.title) && pairs(c.form.fields, 3) && pairs(c.form.lines, 1) && pairs([c.form.total], 1) && str(c.form.cta)],
    ["profile", !!c.profile && str(c.profile.name) && str(c.profile.handle) && pairs(c.profile.stats, 3) && strs(c.profile.rows, 3)],
  ];
  const failed = checks.filter(([, pass]) => !pass).map(([name]) => name);
  if (onFail && failed.length) onFail(failed);
  // Up to two broken parts are taken from the sample (a small mix beats losing every word the model wrote).
  if (failed.length > 2) return fallback;
  const take = <K extends keyof Content>(part: string, keys: K[]) => {
    if (failed.includes(part)) for (const k of keys) (c as Record<string, unknown>)[k] = structuredClone(fallback[k]);
  };
  take("names", ["appName", "tagline", "tabs", "screens"]);
  take("welcome", ["welcome"]);
  take("home", ["home"]);
  take("items", ["items"]);
  take("list", ["list"]);
  take("detail", ["detail"]);
  take("form", ["form"]);
  take("profile", ["profile"]);
  const f = c as Content;
  const cut = (v: string, max: number) => {
    const t = v.trim().replace(/\s+/g, " ");
    return t.length <= max ? t : `${t.slice(0, max - 1).replace(/[\s,.;:-]+\S*$/, "") || t.slice(0, max - 1)}…`;
  };
  const pair = (p: [string, string], a: number, b: number): [string, string] => [cut(p[0], a), cut(p[1], b)];
  return {
    appName: cut(f.appName, 24), tagline: cut(f.tagline, 80),
    tabs: f.tabs.slice(0, 4).map((t) => cut(t, 12)) as Content["tabs"],
    screens: f.screens.slice(0, 6).map((t) => cut(t, 24)) as Content["screens"],
    welcome: { title: cut(f.welcome.title, 56), body: cut(f.welcome.body, 150), cta: cut(f.welcome.cta, 22), secondary: cut(f.welcome.secondary, 30) },
    home: { greeting: cut(f.home.greeting, 30), title: cut(f.home.title, 34), highlight: { label: cut(f.home.highlight.label, 26), value: cut(f.home.highlight.value, 22), note: cut(f.home.highlight.note, 28) }, chips: f.home.chips.slice(0, 5).map((t) => cut(t, 16)), section: cut(f.home.section, 28) },
    items: f.items.slice(0, 5).map((i) => ({ title: cut(i.title, 30), subtitle: cut(i.subtitle, 40), meta: cut(i.meta, 16), tag: cut(i.tag, 16) })),
    list: { title: cut(f.list.title, 24), search: cut(f.list.search, 34), filters: f.list.filters.slice(0, 4).map((t) => cut(t, 18)) },
    detail: { description: cut(f.detail.description, 220), facts: f.detail.facts.slice(0, 3).map((p) => pair(p, 14, 16)), cta: cut(f.detail.cta, 24) },
    form: { title: cut(f.form.title, 24), fields: f.form.fields.slice(0, 4).map((p) => pair(p, 28, 40)), lines: f.form.lines.slice(0, 3).map((p) => pair(p, 30, 16)), total: pair(f.form.total, 20, 16), cta: cut(f.form.cta, 24) },
    profile: { name: cut(f.profile.name, 28), handle: cut(f.profile.handle, 32), stats: f.profile.stats.slice(0, 3).map((p) => pair(p, 12, 8)), rows: f.profile.rows.slice(0, 5).map((t) => cut(t, 28)) },
  };
}
