/**
 * LOOP engine, knowledge. What LOOP knows about well-known apps and kinds of apps, given to the planning model as
 * hints so it follows what the customer asked for ("like Deliveroo", "a wallet like Revolut"). Hints only: the model
 * writes the screens, these notes say what such apps usually show and how they feel.
 */

export type Recipe = { name: string; match: RegExp; kind: string; archetype: string; screens: string; traits: string };

/** Apps customers name as references. Keep each note short and factual about common, public UI patterns. */
export const RECIPES: Recipe[] = [
  { name: "Deliveroo", match: /deliveroo/i, kind: "food delivery", archetype: "card-stack", screens: "home with address bar and category rail, restaurant list, restaurant menu, dish detail, basket and checkout, live order tracking", traits: "big food photos on every restaurant card, delivery time and fee chips, a teal accent, a sticky basket button with the total" },
  { name: "Uber Eats", match: /uber ?eats/i, kind: "food delivery", archetype: "card-stack", screens: "home with deals carousel and cuisines, search, store page, item with options, cart, order tracking on a map", traits: "black and white with green accents, large photo carousels, delivery time under each store, a map with a courier card" },
  { name: "Glovo", match: /glovo/i, kind: "on-demand delivery", archetype: "playful", screens: "home with category bubbles (food, groceries, pharmacy), store list, store page, cart, tracking", traits: "yellow and green, round category icons, friendly playful labels" },
  { name: "DoorDash", match: /door ?dash/i, kind: "food delivery", archetype: "card-stack", screens: "home with offers, restaurant list, menu, cart, checkout, tracking", traits: "red accent, dense restaurant cards with time and fee, filter chips" },
  { name: "Revolut", match: /revolut/i, kind: "banking", archetype: "dashboard", screens: "home with balance and quick actions, transactions, cards, analytics, transfer, profile", traits: "dark or bright gradient balance card, round action buttons (add money, exchange, send), spending chart by category" },
  { name: "Monzo", match: /monzo/i, kind: "banking", archetype: "utility", screens: "home with balance and pots, transaction feed, card controls, spending summary, payments, profile", traits: "coral hot card colour, grouped feed by day, friendly copy" },
  { name: "N26", match: /\bn26\b/i, kind: "banking", archetype: "utility", screens: "balance, transactions, spaces (savings), card, transfer, settings", traits: "minimal teal and white, clean lists, spaces as tiles" },
  { name: "Wise", match: /\bwise\b|transferwise/i, kind: "money transfer", archetype: "utility", screens: "home with balances by currency, send money with amount and fee, recipients, transfer tracker, card, account", traits: "bright green, clear amount fields, fee breakdown and arrival time" },
  { name: "PayPal", match: /paypal/i, kind: "payments", archetype: "utility", screens: "home with balance, send and request, activity, wallet, profile, payment confirmation", traits: "blue, big send and request buttons, contact list" },
  { name: "Airbnb", match: /airbnb/i, kind: "stays booking", archetype: "immersive", screens: "explore with category icons and big listing photos, search with dates and guests, listing detail, booking summary, trips, profile", traits: "large rounded photos, heart to save, price per night, category icon rail at the top, coral accent" },
  { name: "Booking.com", match: /booking\.com|\bbooking app\b/i, kind: "hotel booking", archetype: "utility", screens: "search with destination and dates, results list, hotel detail, room choice, booking form, trips", traits: "deep blue header, dense result cards with price and distance, deals badges" },
  { name: "Skyscanner", match: /skyscanner|kayak|google flights/i, kind: "flight search", archetype: "utility", screens: "search with from, to and dates, results, flight detail, price alerts, trips, profile", traits: "route field pair with swap button, cheapest and fastest tabs, price calendar" },
  { name: "Uber", match: /\buber\b(?! ?eats)|careem|bolt app|lyft|indrive|heetch/i, kind: "ride hailing", archetype: "sheet", screens: "map with where-to sheet, choose ride type with prices, driver on the way, trip in progress, receipt, account", traits: "full-screen map, bottom sheet, black and white, ride options with time and price" },
  { name: "Spotify", match: /spotify|deezer|anghami|apple music/i, kind: "music streaming", archetype: "immersive", screens: "home with mixes, search by genre tiles, playlist, now playing, library, profile", traits: "dark background, square cover art, green accent, mini player above the tab bar" },
  { name: "Netflix", match: /netflix|disney\+|shahid|prime video/i, kind: "video streaming", archetype: "immersive", screens: "home with hero title and rows of posters, search, title detail, downloads, profiles, player", traits: "black background, red accent, poster rows, big hero with play button" },
  { name: "Instagram", match: /instagram/i, kind: "social photos", archetype: "conversational", screens: "feed with stories row, explore grid, post detail, create, notifications, profile grid", traits: "stories circles, square photos, like and comment row, profile with stats and grid" },
  { name: "TikTok", match: /tik ?tok|reels/i, kind: "short video", archetype: "immersive", screens: "full-screen video feed, discover, comments sheet, create, inbox, profile", traits: "video full screen with actions on the right, dark, bold captions" },
  { name: "WhatsApp", match: /whats ?app|telegram|messenger/i, kind: "messaging", archetype: "conversational", screens: "chat list, chat, calls, status, contact info, settings", traits: "green accent, bubbles left and right, unread counters, composer with mic" },
  { name: "Duolingo", match: /duolingo/i, kind: "language learning", archetype: "playful", screens: "learning path, lesson question, lesson result, leaderboard, shop, profile", traits: "bright green, chunky 3D buttons, streak and XP counters, friendly mascot tone" },
  { name: "Strava", match: /strava/i, kind: "running and cycling", archetype: "dashboard", screens: "feed of activities with maps, record with live stats, activity detail with map and splits, challenges, progress, profile", traits: "orange accent, route maps, distance pace time stats" },
  { name: "Nike Training", match: /nike (run|training)|\bnike\b app/i, kind: "fitness", archetype: "immersive", screens: "workouts with big photos, workout detail, in-workout timer, progress, plans, profile", traits: "black and white, bold condensed type, full-bleed athlete photos" },
  { name: "Headspace", match: /headspace|calm app|\bcalm\b/i, kind: "meditation", archetype: "playful", screens: "today with a daily session, explore categories, session player, sleep, progress, profile", traits: "soft rounded shapes, warm pastel colours, gentle copy, big play button" },
  { name: "Zara", match: /\bzara\b|h&m|mango|uniqlo|shein|asos/i, kind: "fashion shop", archetype: "editorial", screens: "home with campaign image, category list, product grid, product detail with sizes, bag, account", traits: "big fashion photos, minimal black text, lots of white space, size selector" },
  { name: "Amazon", match: /amazon|jumia|noon|aliexpress|temu/i, kind: "marketplace", archetype: "utility", screens: "home with search and deals, results, product detail, cart, orders tracking, account", traits: "search bar always on top, price and delivery date on every product, deal badges" },
  { name: "ChatGPT", match: /chat ?gpt|claude|gemini|copilot|perplexity/i, kind: "AI assistant", archetype: "conversational", screens: "new chat with suggestions, chat, history, voice mode, settings, upgrade", traits: "clean chat bubbles, suggestion chips, composer with attach and mic, minimal chrome" },
  { name: "Notion", match: /notion|todoist|trello|asana|things app/i, kind: "productivity", archetype: "utility", screens: "home with recent pages, task list, page or task detail, calendar, search, settings", traits: "neutral greys, checklists, small icons next to titles, dense lists" },
  { name: "Tinder", match: /tinder|bumble|hinge/i, kind: "dating", archetype: "immersive", screens: "card stack of profiles, profile detail, matches, chat list, chat, settings", traits: "full photo cards, big round like and pass buttons, gradient accent" },
  { name: "Doctolib", match: /doctolib|zocdoc|practo/i, kind: "doctor booking", archetype: "utility", screens: "search specialty and city, doctor list, doctor profile, pick a slot, confirm booking, my appointments", traits: "trustworthy blue, availability slots by day, clear addresses" },
  { name: "Fresha", match: /fresha|booksy|treatwell|planity/i, kind: "beauty booking", archetype: "card-stack", screens: "explore salons, salon page with services, pick a service, pick a time slot, confirm, my bookings", traits: "salon photos, service prices and durations, day and time picker" },
  { name: "Fennec", match: /fennec/i, kind: "banking", archetype: "dashboard", screens: "balance home, transactions, cards, transfer, savings, profile", traits: "uniDev's banking design: bold balance card, quick actions, clean lists" },
  { name: "M Snack", match: /m ?snack/i, kind: "food delivery", archetype: "card-stack", screens: "menu home, categories, item detail, cart, checkout with location, order status", traits: "uniDev's food design: warm colours, big food cards, simple checkout" },
  { name: "Wayfare", match: /wayfare/i, kind: "flight booking", archetype: "utility", screens: "search, results, flight detail, seats, payment, boarding pass", traits: "uniDev's flight design: route cards, boarding pass" },
  { name: "Kora", match: /\bkora\b/i, kind: "AI assistant", archetype: "conversational", screens: "home with suggestions, chat, history, voice, library, settings", traits: "uniDev's AI design: calm chat, suggestion chips" },
  { name: "Stride", match: /\bstride\b/i, kind: "fitness", archetype: "dashboard", screens: "today stats, workouts, workout detail, live session, progress, profile", traits: "uniDev's fitness design: rings and stats, bold numbers" },
  { name: "Vela", match: /\bvela\b/i, kind: "fashion shop", archetype: "editorial", screens: "campaign home, categories, product grid, product detail, bag, account", traits: "uniDev's fashion design: editorial photos, minimal type" },
];

/** What kinds of apps usually contain, when no reference is named. */
export const KINDS: [RegExp, string][] = [
  [/food|restaurant|delivery|burger|pizza|sushi|tacos?|snack|meal|recipe|café|coffee|bakery|grocer|livraison|comida|makla|ma9la/i, "Food: browsing with photos, categories, a dish or product detail with options, a basket with totals, checkout with address and payment, order tracking."],
  [/bank|wallet|budget|money|payment|invest|crypto|finance|expense|savings|banque|dinero|flous/i, "Money: a balance card with quick actions, transactions grouped by day, a spending chart, cards, a transfer form with amount and fee, a confirmation."],
  [/fitness|workout|gym|running|run|yoga|training|coach|sport|steps|pilates/i, "Fitness: today's stats and a progress ring, a workout list with durations, a workout detail, a live session with timer, progress charts, a profile with streaks."],
  [/travel|flight|hotel|trip|booking|stay|vacation|voyage|viaje|tour/i, "Travel: a search with places and dates, results with prices, a detail with photos and facts, a booking summary, trips, a ticket or confirmation."],
  [/shop|store|fashion|clothes|jackets?|coats?|shoes|sell|boutique|tienda|e-?commerce|marketplace/i, "Shop: a campaign or deals home, categories, a product grid, a product detail with sizes or variants, a bag with totals, checkout or orders."],
  [/barber|salon|beauty|spa|clinic|doctor|dentist|appointment|booking|réserv|reserv|cita|rendez/i, "Appointments: services with prices and durations, a provider or place page, a day and time slot picker, a confirmation, my bookings."],
  [/\bai\b|assistant|chatbot|gpt|tutor|study|copilot/i, "AI assistant: a start screen with suggestion chips, a chat with bubbles and a composer, history, a result or document view, settings."],
  [/social|community|friends|dating|feed|posts?|followers/i, "Social: a feed with posts and photos, stories or highlights, a profile with stats, messages, notifications, create a post."],
  [/learn|course|lesson|school|language|quiz|education|class/i, "Learning: a path or course list, a lesson screen, a quiz question, progress with streaks, a leaderboard or achievements, a profile."],
  [/music|podcast|playlist|radio|audio/i, "Audio: home with covers, search by genre tiles, a playlist or show page, a now-playing player, the library, a profile."],
  [/health|medic|pharma|sleep|mental|meditat|therapy|diet|nutrition/i, "Health: today's summary, a tracker with chart, a session or plan detail, reminders, appointments or history, a profile."],
  [/car|taxi|ride|driver|rental|location|parking|scooter|tomobil|tonobil/i, "Mobility: a map with a bottom sheet, vehicle or ride choices with prices, a booking or trip detail, a live status, history and receipts, an account."],
  [/real estate|apartment|house|rent|property|immo|piso|dar\b/i, "Property: listings with big photos and prices, filters, a listing detail with facts and map, a visit booking, saved homes, a profile."],
  [/task|todo|note|project|team|crm|calendar|planner|productiv/i, "Productivity: today's tasks, lists or boards, a task detail, a calendar, search, settings."],
];

/** The recipes and kind notes that fit this idea (named references first). */
export function hintsFor(idea: string, refName?: string | null) {
  const text = `${idea} ${refName ?? ""}`;
  const recipes = RECIPES.filter((r) => r.match.test(text)).slice(0, 3);
  const kinds = KINDS.filter(([re]) => re.test(idea)).map(([, note]) => note).slice(0, 2);
  return { recipes, kinds };
}

export function hintsPrompt(h: ReturnType<typeof hintsFor>) {
  const out: string[] = [];
  for (const r of h.recipes) out.push(`- The customer named ${r.name} (${r.kind}). Such apps usually have: ${r.screens}. Look and feel: ${r.traits}. Follow these patterns with original names and content (never copy its name, logo or brand colours exactly).`);
  for (const k of h.kinds) out.push(`- ${k}`);
  return out.length ? `What LOOP knows about this kind of app:\n${out.join("\n")}` : "";
}
