import { Phone } from "@/components/market/Phone";

/** Sign-in pages: the form on one side, a dark panel with real app screens on the other (hidden on small screens). */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mk-auth">
      <aside className="mk-auth-side" aria-hidden="true">
        <div className="mk-auth-phones">
          <Phone src="/previews/stride-fitness-app/cover.webp" alt="" sizes="170px" />
          <Phone src="/previews/vela-fashion-shop-app/cover.webp" alt="" sizes="170px" />
          <Phone src="/previews/fennec-banking-app/cover.webp" alt="" sizes="170px" />
        </div>
        <h2>Everything you buy, in one place.</h2>
        <p>Your downloads, Figma files, invoices and support tickets live in your account. Download again any time.</p>
      </aside>
      <div className="mk-auth-main">
        <div className="mk-auth-card">{children}</div>
      </div>
    </div>
  );
}
