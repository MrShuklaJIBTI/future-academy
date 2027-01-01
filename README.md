# FUTURE ACADEMY — Coaching & Digital Learning Platform

Production web application for **FUTURE ACADEMY** (Classes 9–12 Mathematics & Science), built with Next.js (App Router), TypeScript, Tailwind CSS, and Supabase (PostgreSQL, Auth, Storage).

## Prerequisites

- Node.js 22+
- A Supabase project (PostgreSQL, Auth, and Storage enabled)

## Setup Instructions

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env.local` and fill in your Supabase project credentials:

   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_SITE_URL`

3. **Apply database migrations**

   Run the SQL migrations in `supabase/migrations/` in order against your Supabase PostgreSQL database (via Supabase CLI `supabase db push` or the Supabase SQL Editor):

   - `supabase/migrations/20270101000001_initial_schema.sql`
   - `supabase/migrations/20270101000002_seed_core_data.sql`
   - `supabase/migrations/20270101000003_role_grants.sql`

4. **Provision the initial administrator account**

   There is no public admin registration page. Create the initial `super_admin` account via the secure CLI script (password must be at least 12 characters with uppercase, lowercase, and numbers):

   ```bash
   npm run provision-admin -- --email admin@yourdomain.com --password "YourStrongPassword123" --name "Academy Administrator"
   ```

5. **Run verification & production build**

   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run build
   ```

6. **Configure institute details**

   Sign in at `/admin/login` and configure Academy Name, Logo, About Us, Phone, WhatsApp Number, Address, Google Maps location, and Operating Hours under **Website Settings**.
