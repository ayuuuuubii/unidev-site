# Going live: what is still needed

The marketplace runs on Next.js + Supabase (accounts, orders, downloads) + Polar (payments) + Resend (email).
Everything below needs your accounts, so it can't be done from code. Put each value in Vercel → Project → Settings →
Environment Variables (Production), then redeploy. `.env.example` lists every variable.

## 1. Supabase

1. **Secret key.** Supabase → Project settings → API keys → create a secret key (`sb_secret_...`).
   Set it as `SUPABASE_SECRET_KEY`. Without it, paid orders are never marked paid and the "Resend purchase email" button fails.
2. **Auth URLs.** Authentication → URL configuration:
   - Site URL: `https://www.unidev.online`
   - Redirect URLs: `https://www.unidev.online/auth/callback` (add `http://localhost:3000/auth/callback` for local tests)
3. **Auth emails through Resend.** Authentication → Emails → SMTP settings → enable custom SMTP:
   host `smtp.resend.com`, port `465`, user `resend`, password = your Resend API key, sender `no-reply@unidev.online`.
   Supabase's built-in mailer only sends a few emails an hour, which isn't enough for sign-ups and password resets.

## 2. Polar

1. **Access token.** Polar → Settings → Developers → New token, with `checkouts:write`, `orders:read` and `products:read`.
   Set it as `POLAR_ACCESS_TOKEN`.
2. **Order product.** Create one product named "uniDev order", one-time payment, any price (the site sends the cart
   total as a custom price), and hide or archive it from your storefront. Copy its ID into `POLAR_ORDER_PRODUCT_ID`.
3. **Webhook.** Settings → Webhooks → Add endpoint `https://www.unidev.online/api/polar/webhook`, format Raw,
   events `order.paid` and `order.refunded`. Copy the secret into `POLAR_WEBHOOK_SECRET`.
4. Test once with a real purchase of a cheap product, then refund it from Polar: the order should show as Refunded
   in My Account and the download should disappear.

## 3. Resend (email)

1. Resend → Domains → add `unidev.online`, then add the DNS records it shows at your domain provider (Vercel DNS).
2. When it shows Verified, set `DELIVERY_FROM_EMAIL` to `uniDev <orders@unidev.online>`.
   Until then Resend only delivers to your own address, so customers won't get purchase emails.
3. `CONTACT_TO_EMAIL`: the inbox where new support tickets are copied.

## 4. Other values

- `NEXT_PUBLIC_SITE_URL=https://www.unidev.online`
- `NEXT_PUBLIC_POLAR=1`
- `DOWNLOAD_SECRET`: keep the current one (old download links depend on it).

## What already works without these

Browsing, accounts, cart, free downloads, the customer dashboard, PDF invoices and support tickets.
Paid checkout shows "Payments are being set up" until the Polar values are in place.
