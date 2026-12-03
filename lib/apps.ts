// The mobile app designs shown as live demos (public/apps/<id>).
// Sold through checkout as code ZIPs; prices and offers live in appProducts and appOffers (lib/catalog.ts).

export type AppId = "bank" | "food" | "flight" | "kora" | "stride" | "vela";

export type AppDesign = {
  id: AppId;
  name: string;
  kind: string;
  summary: string;
  flows: string[];
  screens: string;
};

export const appDesigns: AppDesign[] = [
  {
    id: "bank",
    name: "Fennec",
    kind: "Banking app",
    summary: "A calm money app with cards you can flip, freeze and set limits on.",
    flows: ["Send money with a slide to confirm", "Flip a card for its details, or freeze it", "Hold to reveal the PIN", "Spending by week and by category"],
    screens: "7 screens and 9 sheets",
  },
  {
    id: "food",
    name: "M Snack",
    kind: "Food delivery app",
    summary: "Order from a real snack menu: tacos, pizzas, burgers, priced in dirhams.",
    flows: ["Sign in with a phone number and a code", "Menu with sizes, quantities and search", "Cart, checkout and payment sheet", "Rider tracked live on the map"],
    screens: "9 screens and 4 sheets",
  },
  {
    id: "flight",
    name: "Wayfare",
    kind: "Flight booking app",
    summary: "Search, compare and book a flight, then keep the boarding pass.",
    flows: ["Airport search and a date range calendar", "Results you can sort and filter", "Seat map with extra legroom rows", "Boarding pass that prints in"],
    screens: "8 screens and 4 sheets",
  },
  {
    id: "kora",
    name: "Kora",
    kind: "AI assistant app",
    summary: "A chat assistant with streaming answers, a voice mode and an image studio.",
    flows: ["Answers that stream in word by word", "Voice mode that listens, thinks and speaks", "Image studio with styles and ratios", "Prompt library and searchable history"],
    screens: "7 screens and 6 sheets",
  },
  {
    id: "stride",
    name: "Stride",
    kind: "Fitness app",
    summary: "Daily activity rings, training plans and a guided workout player.",
    flows: ["Move, train and step rings that fill in", "Plans you can filter by goal and level", "Workout player with timer, reps and rest", "Weekly progress and a weight chart"],
    screens: "7 screens and 3 sheets",
  },
  {
    id: "vela",
    name: "Vela",
    kind: "Fashion shop app",
    summary: "A clothing store with colour swatches, a bag and live order tracking.",
    flows: ["Swatches that recolour the product", "Size picker, saved items and filters", "Bag with promo code and free delivery", "Checkout and order tracking"],
    screens: "7 screens and 3 sheets",
  },
];
