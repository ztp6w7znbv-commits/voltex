# VOLTEX

VOLTEX is a Next.js 15 storefront using React 19, Tailwind CSS, and Supabase.

## Requirements

- Node.js 20.9 or newer
- npm
- A free Supabase project for authentication and database-backed store features

## Run locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` from `.env.example` and fill in your Supabase project values:

   ```env
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY
   ```

   Keep `SUPABASE_SERVICE_ROLE_KEY` private. Never expose it in browser code or commit `.env.local`.

3. In your Supabase project's SQL Editor, run the contents of `supabase/schema.sql`.

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open http://localhost:3000.

## Create an administrator

Register a normal account first. Then, from the Supabase SQL Editor, promote that account using its exact email address:

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'YOUR_ACCOUNT_EMAIL';
```

Only do this for an account you control.

## Production

Run:

```bash
npm run build
npm run start
```

Set the same environment variables in your hosting provider before deploying.

## Notes

- The storefront uses USD formatting in `src/lib/utils.ts`.
- Checkout/order routes are included, but a payment provider integration is not included in this source archive. Do not treat an order as paid until a real payment provider has confirmed it.
- Configure Supabase Auth redirect URLs for your local and production domains.
- Review database permissions and policies before accepting real customer data or payments.
