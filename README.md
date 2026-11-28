# AKTN STORE

Premium Revengers X marketplace starter built with Next.js, TypeScript, Tailwind and Supabase.

## Included
- Responsive storefront, product catalogue, rewards, staff, rules and Sell to Us pages.
- Exact catalogue prices from the supplied specification.
- Product search, category filters, sorting, quantity-ready catalogue structure and Roblox Premium 30% price toggle.
- Purchase buttons route to the official Discord invite; no fake checkout.
- Customer rank thresholds in `lib/ranks.ts`.
- Admin entry point reserved for Discord OAuth.
- Supabase schema for customers, products, orders, staff and append-only activity events.

## Important status
The public storefront is ready to run. The admin screen is a protected entry point, not yet a complete CRUD dashboard. To avoid falsely claiming secure persistence, admin CRUD and live analytics remain disabled until Supabase and Discord OAuth credentials are configured and the server-side authorization routes are completed. The public statistics intentionally show dashes rather than invented numbers. Discord avatars/live server stats are not fabricated.

## Run locally
1. Install Node.js 20+.
2. Copy `.env.example` to `.env.local` and fill in Supabase values.
3. Run `npm install`.
4. Create a Supabase project and run `supabase/schema.sql` in its SQL editor.
5. Enable Discord as an OAuth provider in Supabase Authentication and set the callback URL shown by Supabase.
6. Run `npm run dev`, then open http://localhost:3000.

## Security checklist before production
- Configure Discord OAuth in Supabase and set `ADMIN_DISCORD_IDS` to exact Discord user IDs.
- Enforce the allowlist on the server for every admin read/write; never trust a client-side role flag.
- Keep `SUPABASE_SERVICE_ROLE_KEY` server-only. Never prefix it with `NEXT_PUBLIC_`.
- Review and test RLS policies using non-admin and admin accounts.
- Add server-side audit logging for every mutation and prevent ordinary admins from updating/deleting audit events.
- Configure storage bucket policies before enabling product image uploads.
- Set `NEXT_PUBLIC_SITE_URL` to the production domain and configure OAuth redirect URLs.
- Have the owner review the trading/payment rules and Roblox platform requirements before launch.

## Prices and premium calculation
Prices are Robux values exactly as supplied. Premium price is calculated as `listed price × 0.70`, rounded to two decimals. The Gamepass prices already include the stated 30% surcharge.
