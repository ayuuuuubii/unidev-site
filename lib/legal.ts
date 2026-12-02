// Business details used by the legal pages. Update these before going live.
export const LEGAL = {
  brand: "uniDev",
  legalName: "uniDev",
  country: "Morocco",
  email: "unidev.contact.hello@gmail.com",
  site: "https://www.unidev.online",
  updated: "December 1, 2026",
};

/**
 * Who takes the payment. Setting NEXT_PUBLIC_POLAR=1 switches the whole site, checkout, copy and legal pages, from
 * Paddle to Polar. Polar hands the files over itself right after payment (each product carries a file-download
 * benefit with its ZIPs), so delivery is instant there.
 */
const POLAR = process.env.NEXT_PUBLIC_POLAR === "1";
export const MERCHANT = POLAR
  ? {
      name: "Polar",
      legal: "Polar Software, Inc.",
      privacy: "https://polar.sh/legal/privacy",
      buyerTerms: "https://polar.sh/legal/terms",
      instant: true,
    }
  : {
      name: "Paddle",
      legal: "Paddle.com",
      privacy: "https://www.paddle.com/legal/privacy",
      buyerTerms: "https://www.paddle.com/legal/checkout-buyer-terms",
      instant: false,
    };

/** How the files reach the buyer, in one sentence, for the FAQ, terms and success page. */
export const DELIVERY_TEXT = MERCHANT.instant
  ? `Your download links appear right after payment and ${MERCHANT.name} emails them to you with your receipt.`
  : "After checkout we email a download link to the address you used, usually within a few hours and always within 24 hours.";
