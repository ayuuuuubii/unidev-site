"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ExternalLink, FileStack, House, LayoutGrid, Library, Package, Palette, Receipt, Sparkles } from "lucide-react";

const GROUPS = [
  { title: "", links: [
    { href: "/admin", label: "Overview", icon: LayoutGrid },
    { href: "/admin/assistant", label: "Gemini assistant", icon: Sparkles },
  ] },
  { title: "Site", links: [
    { href: "/editor", label: "Home page editor", icon: House },
    { href: "/admin/pages", label: "Pages & builder", icon: FileStack },
    { href: "/admin/theme", label: "Theme & texts", icon: Palette },
  ] },
  { title: "Store", links: [
    { href: "/admin/products", label: "Products", icon: Package },
    { href: "/admin/orders", label: "Orders & access", icon: Receipt },
    { href: "/admin/library", label: "Library", icon: Library },
  ] },
  { title: "Help", links: [
    { href: "/admin/guide", label: "Design with Figma/Framer", icon: BookOpen },
  ] },
];

export function AdminNav({ email }: { email: string }) {
  const path = usePathname();
  return (
    <nav className="ad-nav" aria-label="Admin">
      <Link href="/admin" className="ad-brand">uniDev <b>admin</b></Link>
      {GROUPS.map((g) => [
        g.title && <span key={g.title} className="ad-nav-group">{g.title}</span>,
        ...g.links.map(({ href, label, icon: Icon }) => {
          const active = href === "/admin" ? path === href : Boolean(path?.startsWith(href));
          return <Link key={href} href={href} aria-current={active ? "page" : undefined}><Icon aria-hidden="true" />{label}</Link>;
        }),
      ])}
      <div className="ad-nav-foot">
        <a href="/" target="_blank" rel="noreferrer"><ExternalLink aria-hidden="true" />Open the site</a>
        <small>{email}</small>
      </div>
    </nav>
  );
}
