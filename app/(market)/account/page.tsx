import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { ClaudeIcon } from "@/components/market/ClaudeIcon";
import { GetFiles } from "@/components/market/GetFiles";
import { Empty, Status, Thumb, Title } from "@/components/market/AccountBits";
import { orders, owned, requireUser } from "@/lib/account";
import { supabaseServer } from "@/lib/supabase/server";
import { money, shortDate } from "@/lib/format";
import { myProjects } from "@/lib/studio/projects";
import { freeLeft } from "@/lib/studio/store";
import { openBilling } from "../pro/actions";

export const metadata = { title: "Overview" };

export default async function Overview({ searchParams }: { searchParams: Promise<{ password?: string; pro?: string; billing?: string }> }) {
  const user = await requireUser();
  const supabase = await supabaseServer();
  const [items, list, tickets, sp, projects, left, subs] = await Promise.all([
    owned(), orders(),
    supabase.from("support_tickets").select("id", { count: "exact", head: true }).neq("status", "resolved"),
    searchParams, myProjects(), freeLeft(user.id),
    supabase.from("pro_subscriptions").select("plan,status,current_period_end,cancel_at_period_end,ends_at").order("updated_at", { ascending: false }).limit(1),
  ]);
  const sub = subs.data?.[0];
  const pro = sub && ["active", "trialing"].includes(sub.status) && (!sub.ends_at || new Date(sub.ends_at) > new Date()) ? sub : null;
  const active = items.filter((i) => i.status === "active" && i.product);
  const spent = list.filter((o) => o.status === "paid").reduce((n, o) => n + o.total_cents, 0);
  const name = (user.user_metadata?.full_name as string | undefined)?.split(" ")[0];

  return (
    <>
      <Title title={name ? `Hi ${name}` : "Your account"} sub="Your apps and your account in one place." />
      {sp.password === "updated" && <div className="mk-alert mk-alert-ok" role="status">Your new password is saved.</div>}
      {sp.pro === "welcome" && <div className="mk-alert mk-alert-ok" role="status">Thank you! Your uniDev Pro is being activated. It shows here within a minute.</div>}
      {sp.billing === "error" && <div className="mk-alert" role="alert">We couldn&apos;t open billing right now. Try again in a minute.</div>}
      <section className="mk-box">
        <div className="mk-box-head">
          <h2>uniDev Pro</h2>
          {pro ? (
            <form action={openBilling}><button className="mk-btn mk-btn-line" type="submit">Manage billing</button></form>
          ) : (
            <Link className="mk-btn mk-btn-lime" href="/pro#plans">Get Pro</Link>
          )}
        </div>
        <p style={{ color: "var(--mk-ink-2)", margin: 0 }}>
          {pro
            ? `Active, ${pro.plan === "yearly" ? "yearly" : "monthly"} plan. ${pro.cancel_at_period_end ? "Ends" : "Renews"} on ${pro.current_period_end ? shortDate(pro.current_period_end) : "–"}.`
            : "Connect your AI agent to the full mobile library, get a new app kit every month and turn your website into an app."}
        </p>
      </section>
      <div className="mk-stats">
        <div className="mk-stat"><span>Projects</span><strong>{projects.length}</strong></div>
        <div className="mk-stat"><span>Free generations left</span><strong>{left ?? "–"}</strong></div>
        {active.length > 0 && <div className="mk-stat"><span>Designs owned</span><strong>{active.length}</strong></div>}
        {spent > 0 && <div className="mk-stat"><span>Total spent</span><strong>{money(spent)}</strong></div>}
        <div className="mk-stat"><span>Open tickets</span><strong>{tickets.count ?? 0}</strong></div>
      </div>

      <section className="mk-box">
        <div className="mk-box-head"><h2>Recent projects</h2><Link className="mk-link" href="/account/projects">All projects</Link></div>
        {projects.length === 0 ? (
          <Empty icon={<Sparkles aria-hidden="true" />} title="No projects yet" text="Describe your app idea and the studio designs it with your own AI." href="/#prompt" action="Start an app" />
        ) : (
          <ul className="mk-lines">
            {projects.slice(0, 3).map((p) => (
              <li key={p.id} className="mk-line" style={{ gridTemplateColumns: "1fr auto", alignItems: "center" }}>
                <div><h3>{p.title}</h3><small style={{ color: "var(--mk-ink-3)" }}>Edited {shortDate(p.updated_at)}</small></div>
                <Link className="mk-btn mk-btn-ink" href={`/studio/p/${p.id}`}>Open in studio</Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {active.length > 0 && (
        <section className="mk-box">
          <div className="mk-box-head"><h2>Recent purchases</h2><Link className="mk-link" href="/account/downloads">All downloads</Link></div>
          <ul className="mk-lines">
            {active.slice(0, 4).map((i) => (
              <li key={i.product_id} className="mk-line" style={{ gridTemplateColumns: "88px 1fr auto" }}>
                <Thumb src={i.product!.cover} mobile={i.product!.kind === "mobile"} />
                <div><h3>{i.product!.title}</h3><small style={{ color: "var(--mk-ink-3)" }}>Version {i.product!.version} · since {shortDate(i.granted_at)}</small></div>
                <GetFiles id={i.product_id} slug={i.product!.slug} formats={i.product!.formats} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {active.length > 0 && (
        <section className="mk-box mk-claude-cta">
          <ClaudeIcon />
          <div><h2>Let Claude adapt your designs</h2><p>Connect your own Claude to uniDev in about a minute. It reads the designs you own and rebuilds them with your brand and your data.</p></div>
          <Link className="mk-btn mk-btn-ink" href="/account/claude">Connect Claude</Link>
        </section>
      )}

      {list.length > 0 && (
        <section className="mk-box">
          <div className="mk-box-head"><h2>Latest orders</h2><Link className="mk-link" href="/account/orders">Order history</Link></div>
          <div className="mk-table-wrap">
            <table className="mk-table">
              <thead><tr><th>Order</th><th>Date</th><th>Status</th><th>Total</th><th /></tr></thead>
              <tbody>
                {list.slice(0, 3).map((o) => (
                  <tr key={o.id}>
                    <td>#{o.number}</td><td className="is-num">{shortDate(o.created_at)}</td><td><Status value={o.status} /></td>
                    <td className="is-num">{money(o.total_cents, o.currency)}</td>
                    <td><Link className="mk-link" href={`/account/orders/${o.id}`}>View <ArrowRight aria-hidden="true" style={{ width: 14, height: 14, verticalAlign: "-2px" }} /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
