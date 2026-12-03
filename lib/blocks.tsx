import Link from "next/link";
import type { Config, Data } from "@puckeditor/core";
import { ArrowRight, BadgeCheck, Code2, Download, Heart, Lock, Rocket, Sparkles, Star, Zap } from "lucide-react";
import type { Category, Product } from "@/lib/market";
import type { Texts } from "@/lib/site";
import { ProductCard } from "@/components/market/ProductCard";
import { CategoryBento } from "@/components/market/CategoryBento";
import { AppStage } from "@/components/market/stage/AppStage";
import { FigmaIcon } from "@/components/market/FigmaIcon";
import { ImageInput } from "@/components/admin/Upload";

/*
 * The page builder's blocks (Puck). Each block is a section of the site you can drag onto a page in /admin and
 * edit with a form. The same config renders pages on the server and in the editor. New sections designed in Figma
 * or Framer become new entries here (ask Claude Code: "turn this Figma frame into a page-builder block").
 */

export type BlockMeta = { products: Product[]; categories: Category[]; texts: Texts };
type Ctx = { puck: { metadata: BlockMeta } };

const ICONS = { sparkles: Sparkles, download: Download, figma: FigmaIcon, code: Code2, lock: Lock, star: Star, zap: Zap, heart: Heart, rocket: Rocket, check: BadgeCheck } as const;
type IconName = keyof typeof ICONS;
const iconOptions = Object.keys(ICONS).map((k) => ({ label: k, value: k }));

const imageField = { type: "custom" as const, label: "Image", render: ({ value, onChange }: { value: string; onChange: (v: string) => void }) => <ImageInput value={value ?? ""} onChange={onChange} /> };
const yesNo = [{ label: "Yes", value: true }, { label: "No", value: false }];

function Head({ title, sub, linkLabel, linkHref }: { title?: string; sub?: string; linkLabel?: string; linkHref?: string }) {
  if (!title && !sub && !linkLabel) return null;
  return (
    <div className="mk-sec-head">
      <div>{title && <h2 className="mk-h2">{title}</h2>}{sub && <p>{sub}</p>}</div>
      {linkLabel && linkHref && <Link className="mk-btn mk-btn-line" href={linkHref}>{linkLabel} <ArrowRight aria-hidden="true" /></Link>}
    </div>
  );
}

function pick(products: Product[], source: string, category: string, count: number) {
  const paid = products.filter((p) => !p.is_free);
  const list =
    source === "featured" ? [...paid.filter((p) => p.featured), ...paid.filter((p) => !p.featured)]
    : source === "latest" ? [...paid].sort((a, b) => b.created_at.localeCompare(a.created_at) || b.sort - a.sort)
    : source === "free" ? products.filter((p) => p.is_free)
    : source === "mobile" ? products.filter((p) => p.kind === "mobile")
    : source === "category" ? products.filter((p) => p.category_slug === category)
    : products;
  return list.slice(0, Math.max(1, Math.min(24, Number(count) || 6)));
}

type Props = {
  Hero: { badgeTag: string; badge: string; title: string; lead: string; primary: string; primaryHref: string; secondary: string; secondaryHref: string; stats: boolean };
  AppPhones: Record<string, never>;
  Categories: { title: string; sub: string; linkLabel: string; linkHref: string };
  Products: { title: string; sub: string; source: string; category: string; count: number; layout: string; soft: boolean; linkLabel: string; linkHref: string };
  FreeBand: { title: string; sub: string; button: string };
  Features: { title: string; sub: string; items: { icon: IconName; title: string; text: string }[] };
  Text: { title: string; text: string; align: string; soft: boolean };
  Picture: { src: string; alt: string; width: string };
  Cta: { title: string; text: string; button: string; href: string; tone: string };
  Spacer: { size: number };
  Html: { html: string };
};

export const blocks: Config<Props> = {
  root: {
    render: ({ children }) => <>{children}</>,
  },
  categories: {
    sections: { title: "Site sections", components: ["Hero", "AppPhones", "Categories", "Products", "FreeBand", "Features", "Cta"] },
    basics: { title: "Basics", components: ["Text", "Picture", "Spacer", "Html"] },
  },
  components: {
    Hero: {
      label: "Hero",
      fields: {
        badgeTag: { type: "text", label: "Badge tag (empty = site text)" }, badge: { type: "text", label: "Badge text" },
        title: { type: "textarea", label: "Headline (new line = line break)" }, lead: { type: "textarea", label: "Intro" },
        primary: { type: "text", label: "Main button" }, primaryHref: { type: "text", label: "Main button link" },
        secondary: { type: "text", label: "Second button" }, secondaryHref: { type: "text", label: "Second button link" },
        stats: { type: "radio", label: "Show the 3 facts", options: yesNo },
      },
      defaultProps: { badgeTag: "", badge: "", title: "", lead: "", primary: "", primaryHref: "", secondary: "", secondaryHref: "", stats: true },
      render: (p) => {
        const { texts, products } = (p as unknown as Ctx).puck.metadata;
        const v = (k: keyof Props["Hero"] & keyof Texts | string, t: string) => (String((p as Record<string, unknown>)[k] ?? "").trim() || t);
        const title = v("title", texts.heroTitle).split("\n");
        return (
          <section className="mk-hero">
            <div className="mk-wrap">
              <div className="mk-hero-copy mk-enter">
                {v("badge", texts.announcement) && <span className="mk-hero-badge"><b>{v("badgeTag", texts.announcementTag)}</b>{v("badge", texts.announcement)}</span>}
                <h1 className="mk-h1">{title.map((l, i) => <span key={i}>{l}{i < title.length - 1 && <br />}</span>)}</h1>
                <p className="mk-lead">{v("lead", texts.heroLead)}</p>
                <div className="mk-hero-cta">
                  <Link className="mk-btn mk-btn-ink mk-btn-lg" href={v("primaryHref", texts.heroPrimaryHref)}>{v("primary", texts.heroPrimary)}</Link>
                  <Link className="mk-btn mk-btn-line mk-btn-lg" href={v("secondaryHref", texts.heroSecondaryHref)}>{v("secondary", texts.heroSecondary)}</Link>
                </div>
                {p.stats && (
                  <div className="mk-hero-stats">
                    <span><BadgeCheck aria-hidden="true" />{products.length} products</span>
                    <span><BadgeCheck aria-hidden="true" />Pay once, no subscription</span>
                    <span><BadgeCheck aria-hidden="true" />Download again any time</span>
                  </div>
                )}
              </div>
            </div>
          </section>
        );
      },
    },

    AppPhones: {
      label: "3D phones (app designs)",
      fields: {},
      render: (p) => <AppStage products={(p as unknown as Ctx).puck.metadata.products.filter((x) => x.kind === "mobile")} />,
    },

    Categories: {
      label: "Browse by category",
      fields: { title: { type: "text" }, sub: { type: "text", label: "Subtitle" }, linkLabel: { type: "text", label: "Button" }, linkHref: { type: "text", label: "Button link" } },
      defaultProps: { title: "Browse by category", sub: "Four kinds of design, each one finished and ready to download.", linkLabel: "All templates", linkHref: "/templates" },
      render: (p) => {
        const { categories, products } = (p as unknown as Ctx).puck.metadata;
        return <section className="mk-sec"><div className="mk-wrap"><Head {...p} /><CategoryBento categories={categories} products={products} /></div></section>;
      },
    },

    Products: {
      label: "Product grid",
      fields: {
        title: { type: "text" }, sub: { type: "text", label: "Subtitle" },
        source: { type: "select", label: "Which products", options: [
          { label: "Featured", value: "featured" }, { label: "Latest", value: "latest" }, { label: "Free", value: "free" },
          { label: "Mobile app designs", value: "mobile" }, { label: "One category", value: "category" }, { label: "All", value: "all" },
        ] },
        category: { type: "text", label: "Category slug (for One category)" },
        count: { type: "number", label: "How many", min: 1, max: 24 },
        layout: { type: "select", options: [{ label: "Big first two", value: "feature" }, { label: "4 columns", value: "grid" }, { label: "3 columns", value: "grid3" }] },
        soft: { type: "radio", label: "Tinted background", options: yesNo },
        linkLabel: { type: "text", label: "Button" }, linkHref: { type: "text", label: "Button link" },
      },
      defaultProps: { title: "Featured products", sub: "", source: "featured", category: "", count: 6, layout: "feature", soft: false, linkLabel: "See all", linkHref: "/templates" },
      render: (p) => {
        const { products, categories } = (p as unknown as Ctx).puck.metadata;
        const name = (s: string) => categories.find((c) => c.slug === s)?.name ?? "";
        const list = pick(products, p.source, p.category, p.count);
        const grid = p.layout === "feature" ? "mk-grid mk-grid-feature" : p.layout === "grid3" ? "mk-grid mk-grid-3" : "mk-grid";
        return (
          <section className={p.soft ? "mk-sec mk-sec-soft" : "mk-sec"}>
            <div className="mk-wrap">
              <Head {...p} />
              <div className={grid}>{list.map((x, n) => <ProductCard key={x.id} product={x} categoryName={name(x.category_slug)} priority={n < 2} />)}</div>
            </div>
          </section>
        );
      },
    },

    FreeBand: {
      label: "Free templates band",
      fields: { title: { type: "text" }, sub: { type: "textarea", label: "Text" }, button: { type: "text" } },
      defaultProps: { title: "Free templates", sub: "Free to download and use, with the same files and licence as everything else. Sign in, and they stay in your account.", button: "All freebies" },
      render: (p) => {
        const { products, categories } = (p as unknown as Ctx).puck.metadata;
        const free = products.filter((x) => x.is_free).slice(0, 3);
        if (!free.length) return <></>;
        return (
          <section className="mk-sec mk-sec-soft">
            <div className="mk-wrap mk-free-band">
              <div className="mk-sec-head"><div>
                <span className="mk-chip mk-chip-free" style={{ justifySelf: "start" }}>Free</span>
                <h2 className="mk-h2">{p.title}</h2><p>{p.sub}</p>
                <Link className="mk-btn mk-btn-ink" href="/freebies" style={{ justifySelf: "start" }}>{p.button}</Link>
              </div></div>
              <div className="mk-grid mk-grid-3">{free.map((x) => <ProductCard key={x.id} product={x} categoryName={categories.find((c) => c.slug === x.category_slug)?.name ?? ""} />)}</div>
            </div>
          </section>
        );
      },
    },

    Features: {
      label: "Features list",
      fields: {
        title: { type: "text" }, sub: { type: "text", label: "Subtitle" },
        items: { type: "array", label: "Items", getItemSummary: (i) => i.title || "Item", arrayFields: {
          icon: { type: "select", options: iconOptions }, title: { type: "text" }, text: { type: "textarea" },
        }, defaultItemProps: { icon: "sparkles", title: "New point", text: "" } },
      },
      defaultProps: { title: "Why unidev.online", sub: "Everything is made to be opened, read and shipped by a real person.", items: [
        { icon: "sparkles", title: "Premium quality", text: "Every screen and section is designed and coded by hand, with real content instead of filler." },
        { icon: "download", title: "Instant downloads", text: "Your ZIP is ready the moment payment clears, and it stays in your account to download again." },
        { icon: "figma", title: "Figma ready", text: "Products marked Figma include a file you duplicate into your own workspace." },
        { icon: "code", title: "Developer friendly", text: "Plain HTML, CSS and JavaScript with clear structure. No lock-in, no build step required." },
        { icon: "lock", title: "Secure purchases", text: "Checkout by Polar with VAT handled for you. One-time payments, never a subscription." },
      ] },
      render: (p) => (
        <section className="mk-sec">
          <div className="mk-wrap">
            <Head title={p.title} sub={p.sub} />
            <ul className="mk-why">
              {p.items.map((it, i) => { const Icon = ICONS[it.icon] ?? Sparkles; return <li key={i}><span className="mk-why-ic"><Icon aria-hidden="true" /></span><h3>{it.title}</h3><p>{it.text}</p></li>; })}
            </ul>
          </div>
        </section>
      ),
    },

    Text: {
      label: "Text",
      fields: { title: { type: "text" }, text: { type: "textarea" }, align: { type: "radio", options: [{ label: "Left", value: "left" }, { label: "Centre", value: "center" }] }, soft: { type: "radio", label: "Tinted background", options: yesNo } },
      defaultProps: { title: "A heading", text: "Write something here.", align: "left", soft: false },
      render: (p) => (
        <section className={p.soft ? "mk-sec mk-sec-soft" : "mk-sec"}>
          <div className="mk-wrap" style={{ textAlign: p.align as "left" | "center", maxWidth: 820 }}>
            {p.title && <h2 className="mk-h2">{p.title}</h2>}
            {p.text.split(/\n{2,}/).map((para, i) => <p key={i} className="mk-lead" style={{ marginTop: 14 }}>{para}</p>)}
          </div>
        </section>
      ),
    },

    Picture: {
      label: "Image",
      fields: { src: imageField, alt: { type: "text", label: "Description (for screen readers)" }, width: { type: "select", options: [{ label: "Content width", value: "wrap" }, { label: "Narrow", value: "narrow" }, { label: "Full width", value: "full" }] } },
      defaultProps: { src: "", alt: "", width: "wrap" },
      render: (p) => p.src ? (
        <section className="mk-sec" style={{ paddingBlock: 24 }}>
          <div className={p.width === "full" ? "" : "mk-wrap"} style={p.width === "narrow" ? { maxWidth: 760 } : undefined}>
            {/\.(mp4|webm)$/i.test(p.src)
              ? <video src={p.src} autoPlay muted loop playsInline style={{ width: "100%", borderRadius: p.width === "full" ? 0 : "var(--mk-r3)" }} />
              : <img src={p.src} alt={p.alt} style={{ width: "100%", height: "auto", display: "block", borderRadius: p.width === "full" ? 0 : "var(--mk-r3)" }} />}
          </div>
        </section>
      ) : <></>,
    },

    Cta: {
      label: "Call to action",
      fields: { title: { type: "text" }, text: { type: "textarea" }, button: { type: "text" }, href: { type: "text", label: "Button link" }, tone: { type: "select", options: [{ label: "Dark", value: "dark" }, { label: "Violet", value: "violet" }, { label: "Lime", value: "lime" }] } },
      defaultProps: { title: "Start with something finished.", text: "", button: "Explore templates", href: "/templates", tone: "dark" },
      render: (p) => {
        const bg = p.tone === "violet" ? "var(--mk-violet)" : p.tone === "lime" ? "var(--mk-lime)" : "var(--mk-deep)";
        const fg = p.tone === "lime" ? "var(--mk-ink)" : "#fff";
        return (
          <section className="mk-sec">
            <div className="mk-wrap">
              <div style={{ background: bg, color: fg, borderRadius: "var(--mk-r3)", padding: "clamp(28px, 5vw, 64px)", display: "grid", gap: 16, justifyItems: "start" }}>
                <h2 className="mk-h2" style={{ color: fg }}>{p.title}</h2>
                {p.text && <p style={{ maxWidth: 620, opacity: 0.85 }}>{p.text}</p>}
                {p.button && <Link className={p.tone === "lime" ? "mk-btn mk-btn-ink mk-btn-lg" : "mk-btn mk-btn-lime mk-btn-lg"} href={p.href || "/"}>{p.button}</Link>}
              </div>
            </div>
          </section>
        );
      },
    },

    Spacer: {
      label: "Space",
      fields: { size: { type: "number", label: "Height in pixels", min: 0, max: 400 } },
      defaultProps: { size: 48 },
      render: (p) => <div style={{ height: Math.max(0, Math.min(400, Number(p.size) || 0)) }} aria-hidden="true" />,
    },

    Html: {
      label: "Custom HTML",
      fields: { html: { type: "textarea", label: "HTML (from Figma, Framer, or any code)" } },
      defaultProps: { html: "<div style=\"padding:48px;text-align:center\">Your HTML here</div>" },
      render: (p) => <div dangerouslySetInnerHTML={{ __html: p.html }} />,
    },
  },
};

/** The home page as blocks: what the site shows until a home page is published from the builder. */
export const DEFAULT_HOME: Data = {
  root: { props: { title: "Home" } },
  content: [
    { type: "Hero", props: { id: "hero", ...blocks.components.Hero.defaultProps } },
    { type: "AppPhones", props: { id: "phones" } },
    { type: "Categories", props: { id: "cats", ...blocks.components.Categories.defaultProps } },
    { type: "Products", props: { id: "featured", ...blocks.components.Products.defaultProps, sub: "Open any demo in your browser before you buy. What you see is what you download.", soft: true } },
    { type: "Products", props: { id: "latest", title: "Latest templates", sub: "The newest additions to the collection.", source: "latest", category: "", count: 4, layout: "grid", soft: false, linkLabel: "", linkHref: "" } },
    { type: "FreeBand", props: { id: "free", ...blocks.components.FreeBand.defaultProps } },
    { type: "Features", props: { id: "why", ...blocks.components.Features.defaultProps } },
  ],
};
