"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ExternalLink, FileStack, House, LayoutGrid, Library, Package, Palette, Receipt } from "lucide-react";

const LINKS = [
  { href: "/admin", label: "Overview", icon: LayoutGrid },
  { href: "/editor", label: "Home page editor", icon: House },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/pages", label: "Pages & builder", icon: FileStack },
  { href: "/admin/theme", label: "Theme & texts", icon: Palette },
  { href: "/admin/orders", label: "Orders & access", icon: Receipt },
  { href: "/admin/library", label: "Library", icon: Library },
  { href: "/admin/guide", label: "Design with Figma/Framer", icon: BookOpen },
];

export function AdminNav({ email }: { email: string }) {
  const path = usePathname();
  return (
    <nav className="ad-nav" aria-label="Admin">
      <Link href="/admin" className="ad-brand">uniDev <b>admin</b></Link>
      {LINKS.map(({ href, label, icon: Icon }) => {
        const active = href === "/admin" ? path === href : Boolean(path?.startsWith(href));
        return <Link key={href} href={href} aria-current={active ? "page" : undefined}><Icon aria-hidden="true" />{label}</Link>;
      })}
      <div className="ad-nav-foot">
        <a href="/" target="_blank" rel="noreferrer"><ExternalLink aria-hidden="true" />Open the site</a>
        <small>{email}</small>
      </div>
    </nav>
  );
}
