import "./auth.css";

/**
 * Sign-in, sign-up and password pages, in the home page's style: the form on a soft mint background, and on wide
 * screens a quiet deep green panel with the uniDev logo and one line of text. The panel is hidden on small screens.
 */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mk-auth">
      <aside className="mk-auth-side" aria-hidden="true">
        <div className="mk-auth-brand">
          <img src="/u/logo-loop-light.png" alt="" width={72} height={72} />
          <span>uniDev Studio</span>
        </div>
        <p>Describe your app. See it designed for iPhone and Android.</p>
      </aside>
      <div className="mk-auth-main">
        <div className="mk-auth-card">{children}</div>
      </div>
    </div>
  );
}
