# AKTN STORE

Storefront and private staff dashboard for AKTN STORE, a Revengers X marketplace.

- **Public site:** home, Discord login with customer profiles (rank, server roles, orders), shop (Yen set amounts up to 5m per order; crates with bundle sizes; exclusive items; search, sort, Plus price calculator, order slip, Gamepass buttons), rewards, top-spenders leaderboard, team (live Discord avatars), and an Info page covering how to buy, payments, rules and sell to us. Phones get an app-style bottom tab bar.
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
   4. `supabase/migrations/0004_plus_accounts.sql` renames Premium to Plus, removes Robux from the public stats, and adds settings. It's safe to re-run.
   5. `supabase/migrations/0005_optional_dates.sql` makes order dates optional. It's safe to re-run.
   6. `supabase/migrations/0006_invites.sql` adds the invite rewards tracker. It's safe to re-run.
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

### Private mode (default)

The site is a **private staff tool**. Every page outside `/admin` redirects to the staff login, and search engines are told not to index anything.

To bring the public storefront back, add `SITE_MODE=public` in Vercel and redeploy. Remove it to lock the site again.

### Invite rewards (`/admin/invites`)

This tracks who invited who, what each inviter has earned, and what's been paid out.

- **Yen per invite:** click "Per invite" and set the amount. Every *valid* invite earns that much. Changing it only affects invites recorded afterwards; old ones keep their amount.
- **Adding invites:**
  - **Sync from Discord (automatic):** reads the same "Join Method / Invited by" data you see in Server Settings → Members, and adds every invite that isn't recorded yet, including the invite code. It runs by itself once a day and whenever you click **Sync from Discord**. Invites you already have are never changed, so your edits and redemptions are safe. Setup:
    1. In Discord, give your bot a role with the **Manage Server** permission. Discord only shares join methods with that permission.
    2. In Supabase, run `supabase/migrations/0007_invite_sync.sql`.
    3. In Vercel, add the env var `CRON_SECRET` (any long random string) for the daily auto-sync, then redeploy.
    - Discord only knows the inviter for people who joined through a normal invite link while that data existed. Members who joined long ago, through the vanity link, or through Server Discovery show no inviter; add those by hand or by CSV.
    - Brand-new joins can take up to a minute to show up in Discord's search.
    - This uses a Discord endpoint bots can call but that isn't officially documented. If Discord ever changes it, the button shows an error and everything else keeps working.
  - **By hand:** use **Add invite** and pick the inviter and the member who joined from your Discord list. You can also paste a Discord ID for someone who left.
  - **From Invite Tracker:** in Discord, run `/exportinvitedlist @user` (an Invite Tracker Premium command) and download the CSV. Then use **Import CSV**, pick the same user and upload the file. People already recorded are skipped, and invites the bot flagged as fake come in as **Fake**. A plain list of Discord IDs works too.
  - Each member can only be invited once, and nobody can invite themselves.
- **Status:** every invite is **Valid**, **Fake** or **Left**. Only valid invites earn Yen.
- **Redeeming:** open an inviter's page, tick the invites you're paying for (or click Redeem all) and confirm. This records the amount, which staff member marked it, the time, and an optional note. Redeemed invites are locked; **Undo** in the redemption history unlocks them if it was a mistake.
- **Inviter page:** shows the full chain of who invited them, everyone they invited, how many people *those* members went on to invite, their customer record, and their redemption history.
- Every action goes into the activity log.

### Members (`/admin/members`)

This lists every Discord member, plus anyone in the invite log who has left. For each person it shows:
- when they joined;
- **who invited them**;
- how many people they've invited, and the Yen they're owed;
- their Roblox name, total spent and orders, if they're a customer.

Filters: invited by someone, no inviter recorded, has invited, owed Yen, customers, left the server. Every column is sortable.

### Spreadsheet exports

The **Export CSV** buttons on Orders, Customers, Invite rewards (inviters, all invites, redemptions) and Members download a `.csv` file that opens in Excel or Google Sheets.

**Permissions:** invite tracking and the members directory use the `invites.manage` permission. Owners always have it; give it to administrators and moderators under **Staff access**.

### Customer login and profiles

Customers can log in with Discord using the **Log in** button in the navbar. This uses the same Discord login as the dashboard, and no extra setup is needed. Their profile page (`/account`) shows their Discord avatar and name, their server roles, their rank and discount, their totals, and all their orders.

- Orders link up through the **Discord ID** on the customer record, so staff should fill in the Discord ID when they add a customer.
- Customers only ever see their own orders. Logging in doesn't give anyone dashboard access.
- Logged-in customers see their own rank discount on prices in the shop and in their copied order.

### Discord server roles on profiles

1. Add to your environment: `DISCORD_BOT_TOKEN` (see below) and `DISCORD_GUILD_ID`. To get the guild ID, turn on Developer Mode in Discord, right-click your server and choose **Copy Server ID**.
2. Add the bot to your server by opening this link with your app's Client ID filled in: `https://discord.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&scope=bot&permissions=0`. It needs no permissions.
3. In the dashboard, go to **Discord roles**, tick the 3–4 customer roles, and save.

Roles show on the customer's profile and on their page in the dashboard, in the roles' own colours. Profile pages fetch roles fresh, and other pages are at most about 20 seconds behind.

**Roles give discounts too.** A role named exactly **Customer**, **Returning Customer**, **Loyal Customer** or **VIP Customer** (capital letters don't matter) gives that rank's discount, even if the customer has no orders on the site yet. If someone qualifies through both their orders and a role, the higher discount wins. This applies everywhere: shop prices for logged-in customers, the copied order, and the order editor's automatic discount, which the server checks again when saving. The **Discord roles** page marks which roles give a discount.

### Community

`/community` is for browsing even if you're not buying. It has:
- profile search by Discord or Roblox username;
- a **Members** list of everyone in the server who has one of the customer roles you picked under **Discord roles** (everyone, if none are picked), with role filters. This needs **Server Members Intent** turned on, and is cached for about 2 minutes;
- a live feed of recent purchases: who bought what, with no prices, and orders with an unknown date listed last;
- top spenders;
- customer counts per rank;
- a wall of VIP customers.

Hidden customers never appear. The home page shows a short version too.

### Public profiles

Every customer, and **every member of your Discord server**, has a public profile at `/u/<name>`. The name can be a **Roblox username**, **Discord username**, **display name** or **server nickname**, with or without `@`. For example: `aktnstore.vercel.app/u/KaitoRX`.

Server members who aren't customers yet get a profile with their Discord avatar, name, the roles you've chosen and their role discount. As soon as staff record an order for someone, using their Discord ID on the customer record, their orders appear on the same profile.

> For server-member lookups, turn on **Server Members Intent** in the Discord developer portal under **Bot → Privileged Gateway Intents**, then save.

Customer profiles show their Discord avatar and name, the roles you've chosen, their rank, their totals, their leaderboard position and their completed orders, but never notes, payment details or Discord IDs. Leaderboard names link to profiles.

- **Hide from leaderboard** on a customer also hides their public profile from everyone except themselves.
- **Your profile is your public page.** Logging in, or tapping your avatar, opens `/u/<your Discord username>`. When it's you, the page also shows log out, the dashboard button for staff, your progress to the next rank, and your pending orders. Only you see those.
- **Owner / Staff label:** anyone on the Team page, matched by Discord ID, gets an **Owner** or **Staff** label (their position) next to their name. Everyone else gets no label.
- **Extra info:** when they joined the server, their last purchase, and how long they've been on Discord.
- **Speed:** profile data is cached for 30 seconds and cleared straight away when staff change anything, and a loading skeleton shows instantly.
- **Badges** come from real data: #1 / Top 3 / Top 10 Spender, Yen Collector (1m+), Yen Whale (10m+), Crate Opener (100+), Crate Hoarder (1,000+), Collector (owns an exclusive item) and Regular (10+ orders).
- Each profile has a **Copy link** button for sharing.

### Order dates

The order date is optional. For older orders where nobody knows the date, tick **Don't know the date** in the order editor. Those orders still count towards totals, ranks, the leaderboard and profiles; they just don't appear on the revenue chart, and they show as "Unknown" in the dashboard.
- A customer's Discord username updates automatically when they log in, so `/u/<discord name>` keeps working after they rename.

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

- **Plus and rank discounts stack.** Roblox Plus transfers skip Roblox's 30% tax, so Plus takes 30% off first, then the rank discount applies to that. For example, a VIP paying with Plus pays 1,000 → 700 → **630 R$**. The rank used is the one the customer held *before* this order.
- Discount modes in the order editor:
  - **Automatic:** applies the rule above.
  - **Keep:** freezes the discount on an existing order, so editing an old order doesn't reprice it.
  - **Manual:** a custom percentage.
- Order lines save a copy of the product's name and price at the time of sale, so later price changes or deleted products don't rewrite history.
- When a status change moves a customer to a new rank, the change is logged automatically.

> All discount maths lives in `stackDiscounts` in `src/lib/pricing.ts`.

### Rounding

Discount amounts round to the nearest Robux, and exact halves round in the customer's favour. For example, 195 R$ with Plus = 195 − 59 = **136 R$**.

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

### Yen

The shop only sells the Yen *set amounts* (the Yen products in **Products → Yen**, each with **Yen delivered** set). Customers can buy more than one of a set amount, up to **5m Yen per order** in total; the cart enforces the limit. Custom amounts are arranged in a Discord ticket, and staff record them with **Add Yen** in the order editor by entering the amount and the price agreed in the ticket.

### Gamepass links

Each product has an optional **Gamepass link** in **Products → Edit**. Only `https://www.roblox.com/...` links are accepted. When it's set:
- the product and the Yen set amount show a **Gamepass** button, with a note to only buy after staff confirm the order in the ticket;
- the link is included in the order message customers paste into their ticket.

Custom Yen amounts never show a Gamepass button, because staff arrange those in the ticket.

### Order message

**Copy order** puts a short message on the customer's clipboard, ready to paste into a ticket, for example:

```
**AKTN Store order**

• 2m Yen — 3,400 R$
• 20 Release Crates — 46 R$
• Headless — 800 R$

Payment: Roblox Plus
Subtotal: 4,246 R$
Plus −30%: −1,274 R$
VIP Customer −10%: −297 R$
**Total: 2,675 R$**

Roblox username: KaitoRX
```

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
