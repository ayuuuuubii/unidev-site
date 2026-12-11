/** Our six app designs: shown in the home gallery and on /designs, and usable as the AI's reference (id = REF_APPS id). */
export const DESIGNS = [
  { slug: "fennec-banking-app", app: "bank", tab: "Banking", name: "Fennec", kind: "Banking app", flows: ["Flip a card, or freeze it", "Send money with a slide"] },
  { slug: "m-snack-food-delivery-app", app: "food", tab: "Food", name: "M Snack", kind: "Food delivery app", flows: ["Menu with sizes and search", "Rider tracked live on the map"] },
  { slug: "wayfare-flight-booking-app", app: "flight", tab: "Flights", name: "Wayfare", kind: "Flight booking app", flows: ["Seat map with legroom rows", "A boarding pass that prints in"] },
  { slug: "kora-ai-assistant-app", app: "kora", tab: "AI", name: "Kora", kind: "AI assistant app", flows: ["Answers stream word by word", "Voice mode that listens and speaks"] },
  { slug: "stride-fitness-app", app: "stride", tab: "Fitness", name: "Stride", kind: "Fitness app", flows: ["Activity rings that fill in", "Guided workout player"] },
  { slug: "vela-fashion-shop-app", app: "vela", tab: "Fashion", name: "Vela", kind: "Fashion shop app", flows: ["Swatches recolour the product", "Bag, checkout and order tracking"] },
] as const;

export type Design = (typeof DESIGNS)[number];
