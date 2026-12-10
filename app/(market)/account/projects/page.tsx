import Link from "next/link";
import { Sparkles } from "lucide-react";
import { Empty, Title } from "@/components/market/AccountBits";
import { ProjectDelete } from "@/components/market/ProjectDelete";
import { refById } from "@/components/studio-app/launch";
import { requireUser } from "@/lib/account";
import { freeLeft } from "@/lib/studio/store";
import { myProjects } from "@/lib/studio/projects";
import { shortDate } from "@/lib/format";

export const metadata = { title: "My projects" };

export default async function ProjectsPage() {
  const user = await requireUser("/account/projects");
  const [list, left] = await Promise.all([myProjects(), freeLeft(user.id)]);
  return (
    <>
      <Title title="My projects" sub={`The apps you designed in the studio. ${left === null ? "" : `${left} of 2 free generations left.`}`}>
        <Link className="mk-btn mk-btn-lime" href="/#prompt">New app</Link>
      </Title>
      {list.length === 0 ? (
        <Empty icon={<Sparkles aria-hidden="true" />} title="No projects yet" text="Describe your app idea on the home page and the studio designs it with your own AI. Every app you make is saved here." href="/#prompt" action="Start an app" />
      ) : (
        <ul className="mk-lines">
          {list.map((p) => (
            <li key={p.id} className="mk-line" style={{ gridTemplateColumns: "88px 1fr auto auto", alignItems: "center" }}>
              <span aria-hidden="true" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", width: 88, height: 64, borderRadius: 14, overflow: "hidden", background: "#eef7f2" }}>
                {p.colors.map((c, i) => <span key={i} style={{ background: c }} />)}
              </span>
              <div>
                <h3><Link href={`/studio/p/${p.id}`}>{p.title}</Link></h3>
                <small style={{ color: "var(--mk-ink-3)" }}>
                  Edited {shortDate(p.updated_at)} · {p.versions} version{p.versions === 1 ? "" : "s"}
                  {p.reference_app ? ` · like ${refById(p.reference_app)?.name ?? p.reference_app}` : ""}
                </small>
              </div>
              <Link className="mk-btn mk-btn-ink" href={`/studio/p/${p.id}`}>Open in studio</Link>
              <ProjectDelete id={p.id} title={p.title} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
