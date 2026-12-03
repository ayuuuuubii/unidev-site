import { requireAdmin } from "@/lib/admin";
import { DEFAULT_TEXTS, DEFAULT_THEME, type Texts, type Theme } from "@/lib/site";
import { saveSettings } from "./actions";

export const metadata = { title: "Theme & texts" };

const COLORS: [keyof Theme, string][] = [
  ["bg", "Page background"], ["ink", "Text and dark buttons"], ["violet", "Accent (violet)"],
  ["violetSoft", "Soft accent background"], ["lime", "Highlight (lime)"], ["deep", "Dark sections"],
];
const TEXTS: [keyof Texts, string, boolean?][] = [
  ["announcementTag", "Announcement tag"], ["announcement", "Announcement (top of the home page)"],
  ["heroTitle", "Home headline (new line = line break)", true], ["heroLead", "Home intro", true],
  ["heroPrimary", "Main button text"], ["heroPrimaryHref", "Main button link"],
  ["heroSecondary", "Second button text"], ["heroSecondaryHref", "Second button link"],
  ["footerTitle", "Footer headline"], ["footerNote", "Footer description", true],
];

export default async function ThemePage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const [{ supabase }, sp] = await Promise.all([requireAdmin(), searchParams]);
  const { data } = await supabase.from("site_settings").select("key,value").in("key", ["theme", "texts"]);
  const theme = { ...DEFAULT_THEME, ...(data?.find((r) => r.key === "theme")?.value ?? {}) } as Theme;
  const texts = { ...DEFAULT_TEXTS, ...(data?.find((r) => r.key === "texts")?.value ?? {}) } as Texts;

  return (
    <>
      <header className="ad-head"><div><h1>Theme & texts</h1><p>Colours and words used across the whole site. The page builder can override the home texts block by block.</p></div></header>
      {sp.saved && <div className="ad-ok" role="status">Saved. Open the site to see it.</div>}
      <form action={saveSettings} className="ad-form">
        <section className="ad-card">
          <h2>Colours</h2>
          <div className="ad-grid3">
            {COLORS.map(([k, label]) => (
              <label key={k} className="ad-field"><span>{label}</span>
                <span className="ad-color"><input type="color" name={k} defaultValue={String(theme[k])} /><code>{String(theme[k])}</code></span>
              </label>
            ))}
          </div>
          <label className="ad-field" style={{ maxWidth: 360 }}><span>Corner roundness</span>
            <select name="radius" defaultValue={String(theme.radius)}>
              <option value="0">Square</option><option value="0.5">Slightly round</option><option value="1">Round (default)</option><option value="1.5">Very round</option>
            </select>
          </label>
          <label className="ad-check"><input type="checkbox" name="reset_theme" /> Go back to the original colours</label>
        </section>
        <section className="ad-card">
          <h2>Texts</h2>
          <div className="ad-grid2">
            {TEXTS.map(([k, label, long]) => (
              <label key={k} className="ad-field" style={long ? { gridColumn: "1 / -1" } : undefined}><span>{label}</span>
                {long ? <textarea name={`t_${k}`} defaultValue={texts[k]} rows={3} /> : <input name={`t_${k}`} defaultValue={texts[k]} />}
              </label>
            ))}
          </div>
        </section>
        <div className="ad-actions"><button className="mk-btn mk-btn-ink mk-btn-lg">Save</button></div>
      </form>
    </>
  );
}
