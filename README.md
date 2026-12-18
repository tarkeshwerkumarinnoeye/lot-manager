# Vehicle Lot Management System

Lightweight, responsive internal web application for vehicle lot managers and vehicle owners to track vehicle availability, manage lot memberships, and prevent double bookings.

## Tech Stack

- **Framework**: Next.js (App Router) + React + TypeScript
- **Styling & UI**: Tailwind CSS v4 + shadcn/ui + Lucide Icons + Sonner
- **Forms & Validation**: React Hook Form + Zod
- **Backend**: Supabase (Auth, PostgreSQL, RLS, RPC Functions) via `@supabase/ssr`
- **Hosting**: Vercel

## Local Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Update `.env.local` with your Supabase project credentials from **Supabase Dashboard → Project Settings → API**:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://bqruixckrrgkrtojnzan.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
   ```

   Never expose `SUPABASE_SERVICE_ROLE_KEY` in client code or `NEXT_PUBLIC_*` variables.

3. **Configure Supabase Auth Redirect URLs**

   In **Supabase Dashboard → Authentication → URL Configuration**, ensure:
   - Site URL: `http://localhost:3000`
   - Redirect URLs include: `http://localhost:3000/auth/callback`

4. **Start the development server**

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000` in your browser.

## Useful Scripts

- `npm run dev` — Start local development server
- `npm run build` — Create production build
- `npm run typecheck` — Run strict TypeScript check (`tsc --noEmit`)
- `npm run lint` — Run ESLint
- `npm run supabase:types` — Regenerate `src/types/database.types.ts` from the linked Supabase project

## Deployment (Vercel)

1. Import this repository in Vercel with Root Directory set to the project root.
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel Environment Variables.
3. Add your Vercel production URL callback (`https://<your-domain>/auth/callback`) to Supabase Auth Redirect URLs.
