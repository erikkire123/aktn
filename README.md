# AKTN STORE

Storefront and private staff dashboard for AKTN STORE, a Revengers X marketplace.

- **Public site:** home, shop (Yen calculator with slider, set amounts and custom amounts; crates with bundle sizes; exclusive items; search, sort, Premium price calculator, order slip, Gamepass buttons), rewards, top-spenders leaderboard, team (live Discord avatars), and an Info page covering how to buy, payments, rules and sell to us. Phones get an app-style bottom tab bar.
- **Dashboard (`/admin`):** Discord sign-in with an allowlist. It has an overview with revenue charts, orders, customers with automatic ranks, products and categories with image uploads, the team page, testimonials, an append-only activity log, and staff access with roles and permissions.
- **No fake data.** Every public number (stats, leaderboard, testimonials) comes from records staff enter. The site never takes payment: every Buy button sends the customer to a Discord ticket.

Stack: Next.js 15 (App Router) · TypeScript · Tailwind CSS 4 · Framer Motion · Supabase (Postgres, Auth, Storage) · Recharts · Zod · Sonner.

---

## Setup (about 15 minutes)

### 1. Install

```bash
npm install
cp .env.example .env.local
```

### 2. Create the Supabase project

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run these two files in order:
   1. `supabase/migrations/0001_schema.sql` creates the tables, security rules, functions, the append-only log and the `media` storage bucket.
   2. `supabase/migrations/0002_seed.sql` loads categories, every product at its launch price, and the team. Run this one **once only**.
   3. `supabase/migrations/0003_gamepass_links.sql` adds Gamepass links to products. It's safe to re-run.
3. Go to **Project Settings → API** and copy into `.env.local`:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` `public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (secret: keep it server-side only)

### 3. Turn on Discord sign-in

1. Go to [discord.com/developers/applications](https://discord.com/developers/applications), choose **New Application**, then **OAuth2**.
2. Copy the **Client ID** and **Client Secret**.
3. Under **Redirects**, add `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback`.
4. In Supabase go to **Authentication → Sign In / Providers → Discord**, enable it, and paste the Client ID and Secret.
5. In Supabase go to **Authentication → URL Configuration**:
   - **Site URL:** your production URL, e.g. `https://aktn.store`
   - **Redirect URLs:** add `http://localhost:3000/auth/callback` and `https://YOUR-DOMAIN/auth/callback`
6. Optional but recommended: in **Authentication → Sign In / Providers**, turn off **Email** sign-ups. Admins sign in with Discord only.

### 4. Owner access

`OWNER_DISCORD_IDS` in `.env.local` is pre-filled with AKTN's ID (`1224620984678613043`). Owners have full access and are the only ones who can grant access to anyone else. Because they're defined in the environment, nobody can remove or demote them from the dashboard.

### 5. Run it

```bash
npm run dev
```

Open <http://localhost:3000>. For the dashboard, go to <http://localhost:3000/admin> and choose **Continue with Discord**.

### 6. Deploy (Vercel)

1. Push the project to GitHub and import it in Vercel.
2. Add every variable from `.env.example` under **Settings → Environment Variables**, and set `NEXT_PUBLIC_SITE_URL` to your real domain.
3. Add `https://YOUR-DOMAIN/auth/callback` to Supabase's Redirect URLs (step 3.5).

---

## How things work

### Orders, ranks and discounts

- Staff record each sale under **Orders → New order** after the ticket is handled. The server recalculates totals, so the browser can't tamper with them.
- **Only completed orders count** towards revenue, the public stats, customer totals, ranks and the leaderboard. Pending, cancelled and refunded orders don't.
- Ranks are worked out live from completed orders (`src/lib/ranks.ts`):

  | Rank | Requirement | Discount |
  |---|---|---|
  | Customer | 1 order | 3% |
  | Returning Customer | 2 orders | 5% |
  | Loyal Customer | 3 orders | 8% |
  | VIP Customer | 5 orders **or** 1,000 R$ spent | 10% |

- **Discounts never stack.** Each order gets the single highest discount it qualifies for: the rank discount or Roblox Premium's 30%. The rank used is the one the customer held *before* this order.
- Discount modes in the order editor:
  - **Automatic:** applies the rule above.
  - **Keep:** freezes the discount on an existing order, so editing an old order doesn't reprice it.
  - **Manual:** a custom percentage.
- Order lines save a copy of the product's name and price at the time of sale, so later price changes or deleted products don't rewrite history.
- When a status change moves a customer to a new rank, the change is logged automatically.

> **Want Premium and loyalty discounts to stack?** Change `resolveDiscount` in `src/lib/pricing.ts`. It's the one place that applies the rule.

### Rounding

Discount amounts round to the nearest Robux, and exact halves round in the customer's favour. For example, 195 R$ with Premium = 195 − 59 = **136 R$**.

### Security

- The public site uses the anon key and can only read categories, products, visible staff, published testimonials, and two aggregate functions: `public_stats` and `public_leaderboard`. Customers, orders, admins and logs are blocked by row-level security and revoked grants.
- Every dashboard page and server action checks the signed-in Discord account against the allowlist and its permissions (`src/lib/auth.ts`). The service-role key is only used after that check.
- **The activity log is append-only.** Database triggers reject `UPDATE`, `DELETE` and `TRUNCATE`, even from the service role, so nobody can quietly edit history from the dashboard or the API.

### Roles

| Role | Access |
|---|---|
| Owner (env) | Everything, including **Staff access** |
| Administrator | Any permission the owner ticks; never staff access |
| Moderator | Limited to view/manage orders and customers; can never delete |

### Product cards with tiers

Products that share a **Card group** within one category appear as one card with a tier picker. For example, the four "Release Crate" bundles become ×1 / ×10 / ×100 / ×1,000. Leave the group empty for single items such as Headless.

### Discord profiles on the Team page

With `DISCORD_BOT_TOKEN` set, the Team page loads each staff member's real Discord avatar, display name and @username from their Discord ID. Results are cached for an hour, so a new profile picture shows up within an hour. An avatar uploaded in the dashboard overrides the Discord one. Without the token, the site shows initials.

To get a token (about 2 minutes):
1. Go to [discord.com/developers/applications](https://discord.com/developers/applications) and open the same app you used for login. Go to **Bot**, click **Reset Token**, and copy the token.
2. In Vercel, go to **Settings → Environment Variables** and add `DISCORD_BOT_TOKEN` as a **Secret**, then redeploy.

The bot needs no permissions and doesn't have to join any server. It's used only to look up public profiles by ID.

Nothing else on the site claims to be live Discord data. Leaderboard avatars come from Roblox's public thumbnails API when a customer has a Roblox user ID on file.

### Yen calculator and custom amounts

The Yen products in **Products → Yen** are the *set amounts* (1k, 10k, 100k, 1m, 2.5m), and each needs its **Yen delivered** field set. Customers can tap a set amount, drag the slider, or type any amount (e.g. `150k` or `1.5m`), from 1k to 10m in steps of 1k.

- Set amounts cost exactly their listed price.
- Custom amounts are priced on a sliding scale between the two nearest set amounts and rounded up to whole Robux. For example, 150k costs 279 R$ and 500k costs 864 R$. More Yen never costs less. The rule is in `src/lib/yen.ts`.
- Editing a set amount's price updates the whole scale.
- Staff can record custom Yen in an order with **Add Yen** in the order editor. The price is recalculated on the server.

### Gamepass links

Each product has an optional **Gamepass link** in **Products → Edit**. Only `https://www.roblox.com/...` links are accepted. When it's set:
- the product and the Yen set amount show a **Gamepass** button, with a note to only buy after staff confirm the order in the ticket;
- the link is included in the order message customers paste into their ticket.

Custom Yen amounts never show a Gamepass button, because staff arrange those in the ticket.

### Testimonials

The homepage shows only testimonials that staff have added **and** published. Add real feedback, such as from your vouches channel.

---

## Project layout

```
supabase/migrations/   SQL schema + seed
src/app/(site)/        public pages (old /payments, /rules, /sell, /how-to-buy redirect to /info)
src/app/admin/         dashboard pages + server actions (_actions/)
src/app/auth/callback  Discord OAuth callback
src/components/site    storefront components
src/components/admin   dashboard components
src/lib/               pricing, ranks, order maths, auth, data access
```

## Scripts

```bash
npm run dev        # local dev server
npm run build      # production build
npm run typecheck  # TypeScript check
```
