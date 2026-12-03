import Image from "next/image";
import Link from "next/link";
import { STATUS_LABEL } from "@/lib/account";

export function Title({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <header className="mk-acct-title">
      <div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
      {children}
    </header>
  );
}

export function Status({ value }: { value: string }) {
  const [label, tone] = STATUS_LABEL[value] ?? [value, "is-wait"];
  return <span className={`mk-status ${tone}`}>{label}</span>;
}

export function Empty({ icon, title, text, href, action }: { icon: React.ReactNode; title: string; text: string; href?: string; action?: string }) {
  return (
    <div className="mk-empty">
      {icon}
      <h3>{title}</h3>
      <p>{text}</p>
      {href && <Link className="mk-btn mk-btn-ink" href={href}>{action}</Link>}
    </div>
  );
}

export function Thumb({ src, mobile }: { src: string; mobile: boolean }) {
  return (
    <span className={`mk-line-thumb${mobile ? " is-mobile" : ""}`} style={{ display: "block", width: 88 }}>
      <Image src={src} alt="" fill sizes="88px" />
    </span>
  );
}
