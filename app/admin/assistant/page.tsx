import { requireAdmin } from "@/lib/admin";
import { geminiModel, hasGemini } from "@/lib/gemini";
import { Assistant } from "@/components/admin/Assistant";

export const metadata = { title: "Gemini assistant" };

/** Change the site's texts and products by asking Gemini, with a preview of every change before it is saved. */
export default async function AssistantPage() {
  await requireAdmin("/admin/assistant");
  const ready = hasGemini();
  return (
    <>
      <header className="ad-head">
        <div>
          <h1>Gemini assistant</h1>
          <p>Ask in Darija, French or English. Gemini proposes the changes, you check them, then press Apply.</p>
        </div>
        {ready && <span className="ad-pill is-on">{geminiModel()}</span>}
      </header>
      {ready ? <Assistant /> : (
        <section className="ad-card">
          <h2>Connect your Gemini key</h2>
          <ol className="ad-steps">
            <li>Create a key at <b>aistudio.google.com</b> → Get API key.</li>
            <li>On your computer: add a line <code>GEMINI_API_KEY=your-key</code> to <code>.env.local</code> in the website folder, then restart <code>npm run dev</code>.</li>
            <li>For the live site: Vercel → project <b>unidev-site-uork</b> → Settings → Environment Variables → add <code>GEMINI_API_KEY</code>, then redeploy.</li>
            <li>Optional: <code>GEMINI_MODEL</code> to pick another model (default <code>{geminiModel()}</code>).</li>
          </ol>
          <p className="ad-muted">The key stays on the server. It is never sent to the browser or saved in the code.</p>
        </section>
      )}
    </>
  );
}
