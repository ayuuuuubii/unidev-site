import type { Block, Nav, NavSpec, ScreenSpec } from "../loop/blocks";
import { TEMPLATE } from "./template";

/*
 * Code export: a LOOP design becomes a real Expo (React Native) project the customer can run, change and ship.
 * The blocks are drawn by a hand-written component library (expo-template/src/ui.tsx, the same for every app);
 * each screen is a short file listing its blocks with their text, and the look lives in src/theme.ts.
 */

/** What LOOP keeps of a design so it can be exported as code (stored with the version, next to the HTML). */
export type LoopApp = {
  v: 1;
  specs: ScreenSpec[];
  nav: Nav;
  ctas: Record<string, string>;
  tokens: { bg: string; surface: string; ink: string; muted: string; primary: string; onPrimary: string; accent: string; line: string; displayFont: string; textFont: string };
  shape: "sharp" | "soft" | "round" | "pill";
  elevation: "flat" | "outlined" | "soft" | "layered" | "hard";
  density: "compact" | "regular" | "airy";
  dark: boolean;
  seed: number;
  subject: string;
  icons: { prefix: string; name: string; svg: Record<string, string> };
  photos: string[];
  logo?: string;
  /** A fingerprint of the screens' HTML when LOOP drew them: if the HTML changed since, the design was edited. */
  html: string;
};

export function htmlPrint(screens: { html: string }[]) {
  let h = 2166136261;
  for (const s of screens) for (let i = 0; i < s.html.length; i++) h = Math.imul(h ^ s.html.charCodeAt(i), 16777619) >>> 0;
  return `${screens.length}:${h.toString(36)}`;
}

const RADII = { sharp: [2, 4, 6], soft: [8, 12, 16], round: [14, 20, 28], pill: [12, 22, 999] } as const;
const GAPS = { compact: [12, 16], regular: [18, 20], airy: [24, 22] } as const;
const ONE_WEIGHT = ["Bebas Neue", "Anton", "Abril Fatface", "DM Serif Display"];
const pascal = (f: string) => f.replace(/[^A-Za-z0-9]/g, "");
const kebab = (f: string) => f.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const slug = (s: string) => kebab(s) || "app";
const RESERVED = new Set(["index", "_layout", "+not-found", "_sitemap"]);
const routeId = (id: string) => (RESERVED.has(id) ? `screen-${id}` : id);
const routeOf = (id: string) => (id ? `/${routeId(id)}` : "");

/** A JSX attribute list from props (strings stay readable, everything else as JSON). */
function attrs(props: Record<string, unknown>) {
  return Object.entries(props)
    .filter(([, v]) => v !== undefined && v !== "" && !(Array.isArray(v) && v.length === 0))
    .map(([k, v]) => (typeof v === "string" && !/["{}\n\\<>]/.test(v) ? `${k}="${v}"` : `${k}={${JSON.stringify(v)}}`))
    .join(" ");
}

const COMPONENT: Record<Block["type"], string> = {
  appbar: "AppBar", greeting: "Greeting", search: "Search", chips: "Chips", segmented: "Segmented", categories: "Categories", banner: "Banner",
  carousel: "Carousel", list: "List", grid: "Grid", stats: "Stats", balance: "Balance", chart: "Chart", progress: "Progress", hero: "Hero",
  info: "Info", options: "Options", fields: "Fields", summary: "Summary", map: "MapCard", tracker: "Tracker", chat: "Chat", schedule: "Schedule",
  profile: "Profile", settings: "Settings", feed: "Feed", player: "Player", cta: "Cta", welcome: "Welcome", toggles: "Toggles", addons: "Addons",
};

function blockJsx(b: Block, app: LoopApp, sc: ScreenSpec) {
  const { type, ...props } = b as Block & Record<string, unknown>;
  const detail = routeOf(app.nav.detail);
  const extra: Record<string, unknown> = {};
  if (type === "carousel" || type === "list" || type === "grid" || type === "banner") extra.to = detail;
  if (type === "cta") extra.to = routeOf(app.ctas[sc.id] ?? app.nav.home);
  return `<${COMPONENT[type]} ${attrs({ ...props, ...extra })} />`;
}

function screenFile(sc: ScreenSpec, app: LoopApp, isIndex: boolean) {
  const used = new Set<string>(["Screen"]);
  const welcome = sc.blocks.find((b) => b.type === "welcome");
  const name = pascal(sc.title.replace(/^\w/, (c) => c.toUpperCase())) || "Page";
  if (welcome) {
    const { type: _t, ...props } = welcome;
    void _t;
    return `import { Welcome } from "@/src/ui";

/** ${sc.title} */
export default function ${name}Screen() {
  return <Welcome ${attrs({ ...props, to: routeOf(app.nav.home) })} />;
}
`;
  }
  const cta = sc.blocks.find((b) => b.type === "cta");
  const body = sc.blocks.filter((b) => b.type !== "cta").map((b) => {
    used.add(COMPONENT[b.type]);
    return `      ${blockJsx(b, app, sc)}`;
  });
  if (cta) used.add("Cta");
  const tab = sc.tab !== null && app.nav.tabs.length >= 2 ? routeOf(sc.id) : undefined;
  const hero = sc.blocks[0]?.type === "hero";
  const screenProps = [hero ? "hero" : "", tab ? `tab="${tab}"` : "", cta ? `footer={${blockJsx(cta, app, sc)}}` : ""].filter(Boolean).join(" ");
  return `${tab ? 'import { Stack } from "expo-router";\n' : ""}import { ${[...used].sort().join(", ")} } from "@/src/ui";

/** ${sc.title.replace(/\*\//g, "")}${isIndex ? " (the screen the app opens on)" : ""} */
export default function ${name}Screen() {
  return (
    <Screen${screenProps ? ` ${screenProps}` : ""}>
${tab ? `      <Stack.Screen options={{ animation: "none" }} />\n` : ""}${body.join("\n")}
    </Screen>
  );
}
`;
}

function theme(app: LoopApp) {
  const t = app.tokens;
  const [r1, r2, r3] = RADII[app.shape];
  const [gap, pad] = GAPS[app.density];
  const card =
    app.elevation === "outlined" ? `{ backgroundColor: "${t.surface}", borderRadius: ${r2}, borderWidth: 1, borderColor: "${t.line}" }`
    : app.elevation === "hard" ? `{ backgroundColor: "${t.surface}", borderRadius: ${r2}, borderWidth: 1.5, borderColor: "${t.ink}", boxShadow: "3px 3px 0 ${t.ink}" }`
    : app.elevation === "flat" ? `{ backgroundColor: "${t.surface}", borderRadius: ${r2}, borderWidth: 1, borderColor: "${t.line}" }`
    : `{ backgroundColor: "${t.surface}", borderRadius: ${r2}, borderWidth: 1, borderColor: "${t.line}", boxShadow: \`0 1px 2px \${alpha("${t.ink}", 0.06)}, 0 8px 24px -6px \${alpha("${t.ink}", 0.12)}\` }`;
  return `/** The look of the app. Change a colour, a radius or a font here and every screen follows. */

/** A colour with transparency, from #rrggbb. */
export function alpha(hex: string, a: number) {
  const n = parseInt(hex.slice(1, 7), 16);
  return \`rgba(\${(n >> 16) & 255}, \${(n >> 8) & 255}, \${n & 255}, \${a})\`;
}

/** Mixes two #rrggbb colours: \`amount\` of the second one. */
export function mix(a: string, b: string, amount: number) {
  const x = parseInt(a.slice(1, 7), 16), y = parseInt(b.slice(1, 7), 16);
  const c = (s: number) => Math.round(((x >> s) & 255) * (1 - amount) + ((y >> s) & 255) * amount);
  return \`#\${((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1)}\`;
}

const base = {
  bg: "${t.bg}",
  surface: "${t.surface}",
  ink: "${t.ink}",
  muted: "${t.muted}",
  primary: "${t.primary}",
  onPrimary: "${t.onPrimary}",
  accent: "${t.accent}",
  line: "${t.line}",
  dark: ${app.dark},
  /** Corner radius: small, cards, large. */
  r1: ${r1},
  r2: ${r2},
  r3: ${r3},
  /** Space between blocks, and side margins. */
  gap: ${gap},
  pad: ${pad},
  /** Font names, loaded in app/_layout.tsx. */
  display: "Display",
  text: "Text",
  textSemi: "TextSemi",
  textBold: "TextBold",
};

export const T = { ...base, card: ${card} as const };
`;
}

function fontsOf(app: LoopApp) {
  const d = app.tokens.displayFont, t = app.tokens.textFont;
  const dWeight = ONE_WEIGHT.includes(d) ? "400Regular" : "700Bold";
  const loads: Record<string, string> = { Display: `${pascal(d)}_${dWeight}`, Text: `${pascal(t)}_400Regular`, TextSemi: `${pascal(t)}_600SemiBold`, TextBold: `${pascal(t)}_700Bold` };
  const byPkg = new Map<string, Set<string>>();
  const add = (family: string, id: string) => {
    const pkg = `@expo-google-fonts/${kebab(family)}`;
    if (!byPkg.has(pkg)) byPkg.set(pkg, new Set());
    byPkg.get(pkg)!.add(id);
  };
  add(d, loads.Display!);
  for (const k of ["Text", "TextSemi", "TextBold"]) add(t, loads[k]!);
  return { loads, byPkg };
}

function layout(app: LoopApp) {
  const { loads, byPkg } = fontsOf(app);
  const anim = app.nav.feel?.trans === "fade" ? "fade" : app.nav.feel?.trans === "rise" ? "fade_from_bottom" : "default";
  return `import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
${[...byPkg].map(([pkg, ids]) => `import { ${[...ids].join(", ")} } from "${pkg}";`).join("\n")}
import { T } from "@/src/theme";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded] = useFonts({ ${Object.entries(loads).map(([k, v]) => `${k}: ${v}`).join(", ")} });
  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);
  if (!loaded) return null;
  return (
    <>
      <StatusBar style={T.dark ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false, animation: "${anim}", contentStyle: { backgroundColor: T.bg } }} />
    </>
  );
}
`;
}

function config(app: LoopApp, name: string) {
  const nav = app.nav;
  const spec: NavSpec = nav.spec ?? { float: false, labels: "always", indicator: "none", center: false, blur: true };
  const NAV = {
    spec,
    tabs: nav.tabs.map((t) => ({ label: t.label, icon: t.icon, route: routeOf(t.target) })),
    ...(nav.action ? { action: { label: nav.action.label, icon: nav.action.icon, route: routeOf(nav.action.target) } } : {}),
  };
  return `/** What uniDev decided for this app. */

export const APP_NAME = ${JSON.stringify(name)};

/** Bottom navigation chosen by uniDev's UX library: floating or full, labels, how the open tab is marked, a centre action. */
export const NAV: {
  spec: { float: boolean; labels: "always" | "active" | "none"; indicator: "pill" | "fill" | "dot" | "line" | "none"; center: boolean; blur: boolean };
  tabs: { label: string; icon: string; route: string }[];
  action?: { label: string; icon: string; route: string };
} = ${JSON.stringify(NAV, null, 2)};

/** Photos from your website, used for pictures (empty: drawn pictures in your colours instead). */
export const PHOTOS: string[] = ${JSON.stringify(app.photos, null, 2)};

/** Your logo (empty: none). */
export const LOGO = ${JSON.stringify(app.logo ?? "")};

/** Keeps the drawn pictures the same every time. */
export const SEED = ${app.seed >>> 0};
`;
}

function icons(app: LoopApp) {
  return `/** Icons: ${app.icons.name} (open source, see CREDITS.md). They follow the text colour (currentColor). */

export const SUBJECT = ${JSON.stringify(app.subject)};

export const ICONS: Record<string, string> = ${JSON.stringify(app.icons.svg, null, 2)};
`;
}

function packageJson(name: string, app: LoopApp) {
  const { byPkg } = fontsOf(app);
  const deps: Record<string, string> = {
    "@expo/metro-runtime": "~58.0.19",
    expo: "~58.1.2",
    "expo-blur": "~58.0.6",
    "expo-constants": "~58.0.16",
    "expo-font": "~58.0.12",
    "expo-image": "~58.0.19",
    "expo-linear-gradient": "~58.0.4",
    "expo-linking": "~58.0.17",
    "expo-router": "~58.0.35",
    "expo-splash-screen": "~58.0.15",
    "expo-status-bar": "~58.0.6",
    react: "19.3.0",
    "react-dom": "19.3.0",
    "react-native": "0.88.2",
    "react-native-safe-area-context": "~5.11.1",
    "react-native-screens": "~4.31.0",
    "react-native-svg": "15.16.0",
    "react-native-web": "^0.21.4",
  };
  for (const pkg of byPkg.keys()) deps[pkg] = "^0.4.0";
  return JSON.stringify({
    name: slug(name),
    version: "1.0.0",
    private: true,
    main: "expo-router/entry",
    scripts: { start: "expo start", android: "expo start --android", ios: "expo start --ios", web: "expo start --web", typecheck: "tsc --noEmit" },
    dependencies: Object.fromEntries(Object.entries(deps).sort(([a], [b]) => a.localeCompare(b))),
    devDependencies: { "@types/react": "~19.3.0", typescript: "~6.0.3" },
  }, null, 2) + "\n";
}

function appJson(name: string, app: LoopApp) {
  const s = slug(name);
  return JSON.stringify({
    expo: {
      name,
      slug: s,
      scheme: s.replace(/-/g, ""),
      version: "1.0.0",
      orientation: "portrait",
      userInterfaceStyle: app.dark ? "dark" : "light",
      newArchEnabled: true,
      ios: { supportsTablet: false, bundleIdentifier: `com.example.${s.replace(/-/g, "")}`, infoPlist: { CADisableMinimumFrameDurationOnPhone: true } },
      android: { package: `com.example.${s.replace(/-/g, "")}`, edgeToEdgeEnabled: true },
      web: { output: "static", bundler: "metro" },
      plugins: ["expo-router", ["expo-splash-screen", { backgroundColor: app.tokens.bg, imageWidth: 120 }], "expo-font"],
      experiments: { typedRoutes: false },
    },
  }, null, 2) + "\n";
}

const TSCONFIG = JSON.stringify({ extends: "expo/tsconfig.base", compilerOptions: { strict: true, paths: { "@/*": ["./*"] } }, include: ["**/*.ts", "**/*.tsx", ".expo/types/**/*.ts", "expo-env.d.ts"] }, null, 2) + "\n";
const GITIGNORE = "node_modules/\n.expo/\ndist/\nweb-build/\n*.log\n.env*.local\nios/\nandroid/\n";

/** The project's files, ready to zip. `edited`: the design was changed after LOOP drew it. */
export function expoFiles(app: LoopApp, name: string, summary: string, edited: boolean) {
  const first = app.specs.find((s) => s.blocks.some((b) => b.type === "welcome")) ?? null;
  const files: { name: string; text: string }[] = [];
  for (const sc of app.specs) {
    const isIndex = sc === first;
    files.push({ name: `app/${isIndex ? "index" : routeId(sc.id)}.tsx`, text: screenFile(sc, app, isIndex) });
  }
  if (!first) files.push({ name: "app/index.tsx", text: `import { Redirect, type Href } from "expo-router";\n\nexport default function Index() {\n  return <Redirect href={"${routeOf(app.nav.home)}" as Href} />;\n}\n` });
  // A welcome screen opens the app; its own route name then points back to it.
  const routes = app.specs.map((s) => `- \`${s === first ? "app/index.tsx" : `app/${routeId(s.id)}.tsx`}\`: ${s.title}${s.tab !== null ? " (tab)" : ""}`).join("\n");
  files.push(
    { name: "app/_layout.tsx", text: layout(app) },
    { name: "src/theme.ts", text: theme(app) },
    { name: "src/config.ts", text: config(app, name) },
    { name: "src/icons.ts", text: icons(app) },
    ...Object.entries(TEMPLATE).map(([n, text]) => ({ name: n, text })),
    { name: "package.json", text: packageJson(name, app) },
    { name: "app.json", text: appJson(name, app) },
    { name: "tsconfig.json", text: TSCONFIG },
    { name: ".gitignore", text: GITIGNORE },
    { name: "README.md", text: `# ${name}

${summary}

A React Native app made with [Expo](https://expo.dev), designed with uniDev Studio.

## Run it

\`\`\`
npm install
npx expo install --fix
npx expo start
\`\`\`

Then scan the QR code with the Expo Go app on your phone, or press \`i\` (iOS simulator), \`a\` (Android emulator) or \`w\` (web).

## Where things are

- \`src/theme.ts\`: colours, corner radius, spacing and fonts. Change them here and every screen follows.
- \`src/config.ts\`: the bottom navigation, your photos and your logo.
- \`src/ui.tsx\`: the building blocks (cards, lists, buttons, forms…), drawn with React Native.
- \`src/TabBar.tsx\`: the bottom navigation.
- \`app/\`: one file per screen ([Expo Router](https://docs.expo.dev/router/introduction/)):
${routes}

The screens show sample content. Connect your own data where a block gets its items.
${edited ? "\nNote: this design was edited in uniDev Studio after it was generated. The code follows the design as uniDev generated it; the later edits are in the HTML export.\n" : ""}` },
  );
  return files;
}

/** Does this saved design carry what code export needs? */
export function loopAppOf(doc: { app?: unknown }): LoopApp | null {
  const a = doc.app as LoopApp | undefined;
  return a && a.v === 1 && Array.isArray(a.specs) && a.specs.length ? a : null;
}
