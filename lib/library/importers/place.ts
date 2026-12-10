/**
 * Puts an imported item in a library category from its name, title and description. Rules are ordered: the
 * first match wins, so specific patterns (hero, pricing, login) come before generic ones (card, button).
 */
export type Place = { category: string; sub: string };

const ui = (sub: string): Place => ({ category: "ui-components", sub });
const web = (sub: string): Place => ({ category: "website-design", sub });

const RULES: [RegExp, Place][] = [
  [/\b(hero|jumbotron|header-section|landing)\b/, web("website-sections")],
  [/\b(pricing|plans?|billing|subscription)\b/, ui("pricing-cards")],
  [/\b(login|log-in|sign-?in|sign-?up|register|auth|otp|password|forgot)\b/, ui("authentication-forms")],
  [/\b(dashboard|admin|app-shell|stats?|kpi|analytics)\b/, web("dashboards")],
  [/\b(footer)s?\b/, ui("footers")],
  [/\b(navbar|nav|navigation|menu|menubar|breadcrumbs?|pagination|header|dock|side-?menu|vertical-menu)\b/, ui("navigation-bars")],
  [/\b(sidebar)s?\b/, ui("sidebars")],
  [/\b(cta|call-to-action|features?|feature-grid|testimonials?|logo-cloud|logos|faqs?|team|blog|newsletter|contact|announcement|banner|bento|stats-section|integrations?)\b/, web("website-sections")],
  [/\b(cart|checkout|product|shop|e-?commerce|store)\b/, web("e-commerce")],
  [/\b(text|typing|typewriter|word|letter|number-ticker|counter|gradient-text|marquee-text|scramble|morph)\b/, ui("text-effects")],
  [/\b(background|grid-pattern|dot-pattern|particles|meteors|aurora|beams?|ripple|retro-grid|flickering|warp|noise|globe|spotlight)\b/, ui("backgrounds")],
  [/\b(pattern)s?\b/, ui("patterns")],
  [/\b(chart|graph|sparkline|heatmap)s?\b/, ui("charts")],
  [/\b(calendar|date-?picker|date|time-?picker)s?\b/, ui("calendars")],
  [/\b(dialog|modal|sheet|drawer|popup|lightbox)s?\b/, ui("modals")],
  [/\b(table|data-table|details-list|list)s?\b/, ui("tables")],
  [/\b(dropdown|select|combobox|command|context-menu|autocomplete|listbox)s?\b/, ui("dropdowns")],
  [/\b(tooltip|popover|hover-card)s?\b/, ui("tooltips")],
  [/\b(accordion|collapsible|disclosure)s?\b/, ui("accordion")],
  [/\b(tab|tabs|segmented)\b/, ui("tabs")],
  [/\b(toast|alert|notification|sonner|snackbar)s?\b/, ui("notifications")],
  [/\b(loader|spinner|skeleton|progress|loading)s?\b/, ui("loaders")],
  [/\b(switch|toggle)s?\b/, ui("toggle-switches")],
  [/\b(checkbox)(es)?\b/, ui("checkboxes")],
  [/\b(radio)s?\b/, ui("radio-buttons")],
  [/\b(form|field|fieldset|file-upload|uploader|form-layout)s?\b/, ui("forms")],
  [/\b(input|textarea|slider|range|search|number-field|tag-input|color-picker|rating)s?\b/, ui("inputs")],
  [/\b(button|btn|button-group|fab)s?\b/, ui("buttons")],
  [/\b(card|tile|blog-card|product-card)s?\b/, ui("cards")],
  [/\b(mockup|iphone|android|safari|browser|device|phone)s?\b/, ui("interactive-components")],
  [/\b(animated|animation|motion|magnetic|tilt|parallax|cursor|scroll|reveal|carousel|slider|marquee|orbit|confetti|dock|lens|flip|hover|drag|sortable|kanban|cursor)\b/, ui("interactive-components")],
];

export function placeByText(...parts: (string | null | undefined)[]): Place | null {
  const text = parts.filter(Boolean).join(" ").toLowerCase().replace(/[_/]+/g, "-");
  return RULES.find(([re]) => re.test(text))?.[1] ?? null;
}

export function place(...parts: (string | null | undefined)[]): Place {
  return placeByText(...parts) ?? ui("other-components");
}
