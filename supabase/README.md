# Supabase — Stage 2

Schema, Row Level Security policies, storage buckets and seed data for the
battery e-commerce platform. Nothing in the app reads from Supabase yet; that
happens in Stage 4. This stage delivers the database and the client wiring.

## What is here

| Path | Purpose |
|---|---|
| `migrations/0001_enums_and_helpers.sql` | 17 enum types, `set_updated_at()` |
| `migrations/0002_identity.sql` | `profiles`, `addresses`, role helpers, privilege guard |
| `migrations/0003_catalogue.sql` | tax classes, categories, brands, products, variants, images, specs, documents |
| `migrations/0004_fitment.sql` | vehicles, product↔vehicle fitment, part-number cross references |
| `migrations/0005_commerce.sql` | inventory movements, carts, coupons, shipping zones and rates |
| `migrations/0006_orders.sql` | orders, items, status history, shipments, payments, refunds, returns, warranty |
| `migrations/0007_engagement_and_content.sql` | reviews, wishlists, banners, CMS pages, FAQs, enquiries, audit log, settings |
| `migrations/0008_rls_policies.sql` | RLS enabled on all 38 tables + 87 policies |
| `migrations/0009_storage.sql` | 5 storage buckets and their access policies |
| `migrations/0010_grants.sql` | explicit privilege grants for `anon` / `authenticated` / `service_role` |
| `seed.sql` | reference data + 129 vehicles, 59 products, 463 fitment mappings |

## Applying it

You need a Supabase project first. Create one at <https://supabase.com>, then:

### Option A — Supabase CLI (recommended)

```bash
npm install -g supabase
supabase link --project-ref <your-project-ref>
supabase db push          # applies migrations/ in filename order
psql "$DATABASE_URL" -f supabase/seed.sql   # or paste seed.sql into the SQL editor
```

### Option B — SQL editor in the dashboard

Run the files **in filename order**, one at a time: `0001` through `0010`, then
`seed.sql`. Order matters — later migrations depend on earlier ones.

## Environment variables

Copy `.env.example` to `.env.local` and fill in the values from
**Project Settings → API**:

```
NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
SUPABASE_SERVICE_ROLE_KEY=<service role key>
```

`.env.local` is already gitignored. The service role key bypasses every RLS
policy — keep it server-side, never prefix it with `NEXT_PUBLIC_`.

## Authorisation model

RLS is the authorisation layer, not the table grants. A role holding `SELECT`
with no matching policy still reads zero rows.

- **Public read** is limited to `status = 'active'` products, active categories,
  published CMS pages and approved reviews.
- **Customers** reach only their own rows, matched on `auth.uid()`.
- **Staff** reach is decided by the helper functions in `0002`:
  `is_staff()`, `can_edit_catalogue()`, `can_process_orders()`, `is_admin()`,
  `is_super_admin()`. These are `SECURITY DEFINER` with a pinned `search_path`,
  which is what stops a policy on `profiles` from recursing into itself.
- **Orders, payments, refunds, inventory and audit rows** have no customer write
  policy at all. Those writes go through server actions using the service role.
- **The audit log has no UPDATE or DELETE policy**, so history cannot be
  rewritten through the API even by a super admin.

### Role matrix (documentation section 12.2)

| Role | Catalogue | Orders | Coupons / reports | Staff & settings |
|---|---|---|---|---|
| `customer` | read | own only | — | — |
| `support` | read | read | — | — |
| `order_processor` | read | read + progress | — | — |
| `catalogue_editor` | read + write | read | — | — |
| `manager` | read + write | read + progress | yes | — |
| `super_admin` | read + write | read + progress | yes | yes |

## Regenerating types

`src/types/database.ts` is generated from these migrations. Once the Supabase
CLI is linked:

```bash
supabase gen types typescript --linked > src/types/database.ts
```

## Storage buckets

| Bucket | Public | Contents |
|---|---|---|
| `product-images` | yes | product photography (5 MB, image types only) |
| `brand-logos` | yes | brand marks (2 MB) |
| `banners` | yes | homepage and category banners (8 MB) |
| `documents` | yes | datasheets and manuals (20 MB, PDF only) |
| `invoices` | **no** | order invoices, stored under `<user_id>/`, signed URLs only |

---

# Stage 3 — Authentication

## Supabase dashboard setup

**Authentication → URL Configuration**

- Site URL: `http://localhost:3000` (your production domain when you deploy)
- Redirect URLs — add both:
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/auth/confirm`

**Authentication → Providers**

- *Email* — enabled by default. Turn on "Confirm email" so `signUp` sends a
  verification link.
- *Google* — enable it, then paste the Client ID and Secret from the Google
  Cloud console. Google's own "Authorized redirect URI" must be
  `https://<your-ref>.supabase.co/auth/v1/callback` (Supabase's URL, not the
  app's).

## How the flows are wired

| Flow | Entry | Return leg |
|---|---|---|
| Email + password sign in | `/login` | none — session set directly |
| Register | `/register` | `/auth/confirm?next=/account` |
| Magic link | "Email me a sign-in link instead" on `/login` | `/auth/confirm?next=/account` |
| Google OAuth | "Continue with Google" | `/auth/callback?next=…` |
| Password reset | `/forgot-password` → `/reset-password` | `/auth/confirm?next=/reset-password` |
| Sign out | account sidebar | redirects to `/` |

## Route guards

`src/middleware.ts` refreshes the session on every request, then:

- `/account/**` → signed-in users only; guests are redirected to
  `/login?next=<path>` and returned there afterwards.
- `/admin/**` → role-checked per module against `src/lib/auth/roles.ts`, which
  mirrors the SQL policies. A signed-in customer lands on `/account?error=forbidden`.
- `/login`, `/register`, `/forgot-password` → redirect to `/account` when
  already signed in. `/reset-password` is deliberately **not** in that list; it
  needs the recovery session to be active.

The database is still the real authorisation boundary — RLS blocks the data
even if a page is reached. The middleware only decides where people get sent.

## Before Supabase is configured

If `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` are missing,
the middleware returns immediately and every auth action reports that accounts
are not connected yet. The storefront keeps working exactly as before — this is
the state the app ships in until you apply the migrations.

---

# Stage 4 — Catalogue on live data

The storefront now reads products, categories, brands, specifications and
fitment from Supabase instead of the arrays in `src/data/`.

## Where the data comes from

| Surface | Query |
|---|---|
| Home "Batteries people rely on" | `getFeaturedProducts(4)` — badged products first |
| `/products`, `/deals`, `/search`, `/brands/*` | `getCatalogProducts()` |
| `/collections/[slug]` | `getCatalogProducts({ categorySlug })` |
| `/products/[slug]` | `getProductBySlug()`; unknown slugs now 404 |
| Battery finder (both places) | `getFinderData()` — vehicles, batteries, group specs |
| `sitemap.xml` | `getProductSlugs()` |

`src/lib/catalog/mappers.ts` holds the row → view-model translation as pure
functions, with no Supabase import, so it can be tested directly against rows
pulled out of Postgres. `src/lib/catalog/queries.ts` does the fetching.

## Fallback behaviour

Reads fall back to the bundled sample data **only when Supabase is
unconfigured**. A query that fails against a *configured* project throws
rather than falling back — quietly serving stale prices from a sample file is
worse than an error page.

## Migration 0011

Adds `products.tone` (card artwork colour) and `products.badge` (the "Best
seller" / "Top rated" ribbon). These are merchandising decisions that belong to
whoever curates the catalogue, so they are columns rather than something the UI
invents. Apply it along with the others, then re-run `seed.sql`.

## Component shape

`CatalogPage` and `FinderPage` are server components that fetch and pass data
down. `VehicleFinder` takes `categories`, `batteries` and `groupSpec` as props
instead of importing them. The sort dropdown moved into its own small client
component (`SortSelect`) so the catalogue page itself can still prerender.

---

# Stage 5 — Cart, checkout and Razorpay

## Razorpay setup

1. **Dashboard → Settings → API Keys** — generate keys. Use `rzp_test_*` until
   you are ready to take real money.
2. **Dashboard → Settings → Webhooks** — add a webhook pointing at
   `https://<your-site>/api/webhooks/razorpay`, subscribe to
   **payment.captured**, **payment.failed** and **order.paid**, and copy the
   webhook secret. It is a *different* secret from the API key.
3. Put all three in `.env.local`:

```
RAZORPAY_KEY_ID=rzp_test_xxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxx
RAZORPAY_WEBHOOK_SECRET=xxxxxxxx
```

Checkout also needs `SUPABASE_SERVICE_ROLE_KEY`, because orders and payments
are written with the service role — RLS gives customers no insert policy on
either table.

## Payment flow

```
browser                     server                        Razorpay
   |  address form  ------->  startCheckout
   |                          recomputes totals from DB
   |                          inserts order + order_items (pending)
   |                          creates Razorpay order  ------->  /v1/orders
   |  <-- razorpay order id --
   |  checkout.js modal  -------------------------------->  card / UPI / etc
   |  <-- payment id + signature --
   |  confirmPayment  ------>  verify HMAC signature
   |                           re-read payment from Razorpay
   |                           compare amount to the order
   |                           confirm_order_payment()
   |                                                       webhook (independent)
   |                          POST /api/webhooks/razorpay <-------
   |                           verify webhook signature
   |                           confirm_order_payment()
```

Both confirmation paths call the same `confirm_order_payment` function, which
returns false and changes nothing if the order is already paid — so the browser
callback and the webhook can race harmlessly. If the customer closes the tab
mid-payment, the webhook still completes the order.

## What stops a forged payment

- The browser is never trusted for price: `startCheckout` recomputes every
  total from the database and ignores anything the form says about money.
- The checkout callback is verified as an HMAC of `order_id|payment_id` against
  the key secret, compared in constant time.
- The amount is then re-read from Razorpay's API and compared to the order.
  A mismatch marks the payment failed rather than confirming it.
- The webhook verifies its own signature over the **raw** request body.
- Replayed webhook events are dropped by a unique constraint on
  `webhook_events (provider, event_id)`.
- Card details never touch this server.

## Stock and coupons

`confirm_order_payment` does the whole post-payment job in one transaction:
marks the order paid and confirmed, draws down variant stock, writes an
`inventory_movements` row per line, counts the coupon and records the
redemption. Doing it in one place is what stops a crash midway from leaving
stock that was never reserved.

## Cash on delivery

The "Pay on delivery instead" button submits the same address form to
`placeCodOrder`, which creates a confirmed order with `payment_method = 'cod'`
and no gateway involvement. Turn it off by passing `codEnabled={false}` to
`CheckoutForm`.

## Before it is configured

Without Razorpay keys the checkout button reports that online payment is not
connected. Without Supabase the cart is empty and checkout says accounts are
not connected. The storefront keeps working either way.

---

# Stage 6 — Admin panel

17 routes under `/admin`, reading live data and writing through RLS.

## Module status

| Module | State |
|---|---|
| Overview | **Live** — revenue today/month, order count, AOV, 12-day revenue chart, low stock, recent orders, top products |
| Orders | **Live** — filter by status, search by number or email |
| Order detail | **Live** — line items, totals, status history, progress status, record dispatch, payment record |
| Catalogue | **Live** — search, status filter, publish / unpublish |
| Inventory | **Live** — stock on hand, threshold warnings, manual adjustment with reason, movement log |
| Customers | **Live** — directory with order count and lifetime value |
| Coupons | **Live** (read-only listing) |
| Returns | **Live** (read-only listing) |
| Reviews | **Live** — approve / reject |
| Enquiries | **Live** — status workflow |
| Subscribers | **Live** (read-only listing) |
| Staff | **Live** (read-only listing) |
| Audit log | **Live** — append-only trail |
| Fitment | Pending — data is seeded and powers the storefront finder; the CSV editor is not built |
| Content | Pending — tables and policies exist; the editing surface is not built |
| Reports | Pending — the overview carries live figures; exportable period reports are not built |
| Settings | Pending — `store_settings` exists; the form is not built |

## How authorisation works here

Admin queries use the **ordinary cookie client, not the service role**. That is
deliberate: RLS then enforces the section 12.2 role matrix for free, so a
support user querying products gets exactly what support may see. The role
checks in `src/lib/admin/actions.ts` exist to produce a clear error message,
not to provide the security.

The sidebar is filtered through `rolesForAdminPath`, the same table the
middleware guards with, so the panel never offers a door that will be shut in
your face.

The one place the service role is used is `recordAudit` — `audit_logs` has no
INSERT policy for anyone.

### Module access

| Module | Roles |
|---|---|
| Overview, Customers | any staff |
| Orders, Returns | order processor, support, manager, super admin |
| Catalogue, Inventory, Fitment, Content | catalogue editor, manager, super admin |
| Reviews, Enquiries, Subscribers | support, manager, super admin |
| Coupons, Reports, Audit log | manager, super admin |
| Staff, Settings | super admin only |

## Audit trail

Every admin mutation writes an `audit_logs` row: order status changes,
dispatch, product publish/unpublish, stock adjustments, review moderation and
enquiry updates. The table has no UPDATE or DELETE policy, so the trail cannot
be rewritten through the API — verified in the test suite, including that a
super admin cannot tamper with it.

`recordAudit` never throws: a failed audit write must not roll back the
operation it was describing, but it is logged loudly so the gap is visible.

## Getting in

Sign up through `/register`, then promote yourself in the SQL editor — the
schema deliberately blocks self-promotion:

```sql
update public.profiles set role = 'super_admin' where id = '<your-user-id>';
```

---

# Stage 7 — Emails, reports and hardening

## Transactional email (section 14)

Resend over its REST API, no SDK. Every send is recorded in `email_log`, so a
missing confirmation can be traced and staff can see what a customer was told.

| Trigger | Recipient | Fires from |
|---|---|---|
| Order placed | customer + desk | `confirmPayment`, `placeCodOrder`, webhook `payment.captured` |
| Payment failed | customer | webhook `payment.failed` |
| Order shipped | customer | `addShipment` (courier and AWB included) |
| Order delivered | customer | order status → delivered |
| Order cancelled | customer | order status → cancelled |
| Back in stock | subscribers | stock adjusted from 0 upwards |
| New enquiry | desk | contact form |
| Low stock digest | desk | `GET /api/cron/low-stock` |

Account verification and password reset are sent by Supabase Auth, not here.

**Sending never throws.** An order must not fail because the mail provider is
having a bad day — failures are recorded in `email_log` and logged, and the
transaction carries on. Without `RESEND_API_KEY` the send is skipped, logged as
`skipped`, and printed to the console so it is obvious mail is not wired up.

Templates are pure functions in `src/lib/email/templates.ts` with no provider
import, so every message can be rendered and asserted on. All interpolated
values are HTML-escaped.

### Configuration

```
RESEND_API_KEY=re_xxxxxxxx
EMAIL_FROM="BatteryBooking <orders@batterybooking.in>"   # verified sender on your domain
ADMIN_EMAIL=desk@batterybooking.in                 # where alerts go
CRON_SECRET=<random string>                  # protects the digest endpoint
```

Schedule the digest once a day:

```
GET https://<your-site>/api/cron/low-stock
Authorization: Bearer <CRON_SECRET>
```

It fails closed — 503 when `CRON_SECRET` is unset, 403 on a wrong token.

## Reports (section 7, module 24)

`/admin/reports` with a period selector: revenue, order count, average order,
GST collected, discounts given, revenue by day, and breakdowns by category,
brand, product and coupon. `Export CSV` downloads the lot from
`/admin/reports/export`, which re-checks the role rather than relying only on
middleware. CSV is RFC 4180 quoted, so a product name containing a comma
cannot shift columns.

## Rate limiting (section 16)

Counters live in Postgres, not process memory — serverless instances are
short-lived and not shared, so an in-memory counter would reset constantly and
be trivial to walk around.

| Endpoint | Limit |
|---|---|
| Login and magic link | 8 per 5 minutes, per IP **and** email |
| Registration | 5 per hour per IP |
| Password reset | 5 per hour, per IP and email |
| Checkout | 20 per 10 minutes |
| Contact form | 5 per hour |

Login and reset are bucketed per IP *and* email so one person mistyping a
password cannot lock out everyone behind the same office NAT.

**The limiter fails open.** If it is broken, sign-in should still work; the
alternative is locking every customer out over an infrastructure problem.

`prune_rate_limits()` clears windows older than a day — worth scheduling.

## Security headers (section 16)

Set in `next.config.ts` for every route: CSP, HSTS, `X-Content-Type-Options`,
`X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`. The
`X-Powered-By` header is removed.

The CSP allowlist covers what the app actually uses: `checkout.razorpay.com`
for the payment script and its iframe, `api.razorpay.com` for the API,
Supabase over HTTPS and WebSocket, and Google Fonts. `'unsafe-inline'` is
required on `style-src` (React sets inline styles) and on `script-src` (Next's
bootstrap and the JSON-LD blocks).

`/admin`, `/account`, `/cart` and `/checkout` are served
`Cache-Control: private, no-store` so no proxy retains an authenticated page.

## Contact form

`/contact` now stores the enquiry and emails the desk. Anyone may insert under
RLS; only staff may read the inbox.
