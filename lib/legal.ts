// Business details used by the legal pages. Update these before going live.
export const LEGAL = {
  brand: "uniDev",
  legalName: "uniDev",
  country: "Morocco",
  email: "unidev.contact.hello@gmail.com",
  site: "https://www.unidev.online",
  updated: "December 10, 2026",
};

/**
 * Who takes the payment: Polar, the merchant of record. Polar hands the files over itself right after payment (each
 * product carries a file-download benefit with its ZIPs), so delivery is instant.
 */
export const MERCHANT = {
  name: "Polar",
  legal: "Polar Software, Inc.",
  privacy: "https://polar.sh/legal/privacy",
  buyerTerms: "https://polar.sh/legal/terms",
  instant: true,
};

/** How the files reach the buyer, in one sentence, for the FAQ, terms and success page. */
export const DELIVERY_TEXT = `Your download links appear right after payment and ${MERCHANT.name} emails them to you with your receipt.`;
