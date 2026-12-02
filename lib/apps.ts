// The three mobile app designs shown as live demos (public/apps/<id>).
// Sold through checkout as code ZIPs; prices and offers live in appProducts and appOffers (lib/catalog.ts).

export type AppDesign = {
  id: "bank" | "food" | "flight";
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
];
