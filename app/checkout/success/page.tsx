import Image from "next/image";
import Link from "next/link";

export const metadata = { title: "Order received — uniDev" };

export default function CheckoutSuccess() {
  return (
    <main className="success">
      <div className="blob blob-hero" aria-hidden="true">
        <span className="b b1" />
        <span className="b b2" />
        <span className="b b3" />
        <span className="b b4" />
      </div>
      <div className="success-card">
        <Image src="/unidev-mark.png" alt="" width={56} height={56} />
        <h1>Thanks, your order is in.</h1>
        <p>
          Paddle has emailed your receipt. We&apos;ll email your download link to the same address, usually within a few
          hours and always within 24 hours. Didn&apos;t get it? Write to us and we&apos;ll resend it.
        </p>
        <Link className="btn btn-primary" href="/">
          Back to uniDev
        </Link>
      </div>
    </main>
  );
}
