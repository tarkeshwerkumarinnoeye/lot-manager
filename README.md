# Vehicle Lot Management System

Lightweight, responsive internal web application for vehicle lot managers and vehicle owners to track vehicle availability, manage lot memberships, and prevent double bookings.

## Tech Stack

- **Framework**: Next.js 16 (App Router) + React 19 + TypeScript (strict)
- **Styling & UI**: Tailwind CSS v4 + shadcn/ui (Radix UI) + Lucide Icons + Sonner
- **Forms & Validation**: React Hook Form + Zod
- **Backend**: Supabase (Auth, PostgreSQL, RLS, RPC Functions) via `@supabase/ssr`
- **Hosting**: Vercel

## Local Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env.local` and set your Supabase public project credentials from **Supabase Dashboard → Project Settings → API**:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://bqruixckrrgkrtojnzan.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
   ```

   Never expose `SUPABASE_SERVICE_ROLE_KEY` in client code, browser bundles, git commits, or `NEXT_PUBLIC_*` environment variables.

3. **Configure Supabase Auth Redirect URLs**

   In **Supabase Dashboard → Authentication → URL Configuration**, verify:
   - **Site URL**: `http://localhost:3000` (for local development) or your Vercel production URL
   - **Redirect URLs** include:
     - `http://localhost:3000/auth/callback`
     - `https://<your-production-domain>/auth/callback`
     - `https://<your-vercel-project>-*.vercel.app/auth/callback` (optional, for Vercel Preview deployments)

4. **Verify and start locally**

   ```bash
   npm run typecheck
   npm run lint
   npm run build
   npm run dev
   ```

   Open `http://localhost:3000` in your browser.

## Useful Scripts

- `npm run dev` — Start local development server
- `npm run build` — Create production build
- `npm run start` — Serve production build locally
- `npm run typecheck` — Run strict TypeScript check (`tsc --noEmit`)
- `npm run lint` — Run ESLint
- `npm run supabase:types` — Regenerate `src/types/database.types.ts` from the linked Supabase project

## Deploying to Vercel

1. Push the repository to GitHub (confirm `.env.local` is gitignored and never committed).
2. In **Vercel Dashboard → Add New Project**, import the repository:
   - **Framework Preset**: Next.js
   - **Root Directory**: project root (`lot-manager` if inside a monorepo)
   - **Build Command**: `npm run build`
3. Add **Environment Variables** in Vercel (**Settings → Environment Variables**) for **Production** (and **Preview** if desired):
   - `NEXT_PUBLIC_SUPABASE_URL` — your Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — your Supabase anon / publishable key
   - `NEXT_PUBLIC_APP_URL` — optional, your production URL (e.g. `https://lot-manager.vercel.app`)
4. Update **Supabase Dashboard → Authentication → URL Configuration**:
   - Set **Site URL** to your production domain (`https://<your-domain>`).
   - Add `https://<your-domain>/auth/callback` to **Redirect URLs**.
5. Deploy and verify the production build using the Pilot Verification Checklist below.

## Known Backend Dependencies (Before Full Feature Enablement)

All core MVP features are live and integrated with the existing Supabase schema, RLS policies, and RPC functions. The following backend items are intentionally gated or documented per specification Section 12:

1. **Identity visibility setting (`owners_can_view_other_owner_identity`)**: Kept disabled in `/lots/[lotId]/settings` because `profile_read_self` RLS currently restricts `profiles` reads to `auth.uid()`.
2. **Notification mark-as-read (`public.notifications`)**: Currently read-only in `/notifications` until `UPDATE` grants are restricted to column-level `GRANT UPDATE (read_at) ON public.notifications TO authenticated`.
3. **Individual member overrides (`public.member_permissions`)**: Ensure `GRANT INSERT ON public.member_permissions TO authenticated;` is present on the live database so managers can create brand-new per-member override rows (covered by existing `member_permissions_insert_manager` RLS).
4. **Rejoining after removal**: Blocked by the existing unique `(lot_id, user_id)` membership constraint; requires a dedicated backend rejoin RPC when needed.
5. **Manager view of bookings created by other managers**: `bookings_read_creator` RLS restricts direct booking reads to the booking creator; other users' reservations appear via `get_vehicle_availability` without exposing customer data.

## Manual Pilot Verification Checklist

Run through these checks across **two separate user accounts** (e.g., User A as Lot Manager and User B as Vehicle Owner) on both **desktop** and **mobile**:

- **Authentication**: Register, login, invalid credentials error, forgot/reset password email callback, protected route redirect (`/dashboard` while signed out), and sign out.
- **Vehicles**: Register vehicle, verify duplicate registration rejection, edit active vehicle, submit vehicle to a lot, archive vehicle (confirm rejection if active reservations exist, confirm archived vehicle cannot be booked).
- **Lots & Members**: Create lot (User A), copy Lot ID, request to join (User B), approve/reject membership (User A), approve/reject vehicle submission (User A), remove member (User A) and confirm removed member immediately loses lot access while retaining their own vehicles and history.
- **Bookings & Global Overlap Prevention**: Create multi-vehicle lot booking (User A), create independent booking (User B), create owner block (User B), attempt an overlapping booking across lots or independently and confirm database `23P01` rejection, cancel own booking and verify dates become available again, verify User B cannot cancel User A's booking.
- **Calendar & Privacy**: Switch Month/Week/Day views, filter by lot and vehicle, toggle Show Cancelled, confirm User B never sees another user's customer name/phone, toggle `owners_can_view_other_vehicle_availability` and individual member overrides in `/lots/[lotId]/settings` and confirm calendar visibility reflects backend precedence.
- **Notifications & Profile**: Trigger independent booking / owner block and verify manager receives availability notification without customer details; update Full Name and Phone on `/profile` and confirm Email remains read-only.
- **Mobile & Security**: Verify mobile drawer + bottom navigation, responsive card layouts for tables/lists, no `SUPABASE_SERVICE_ROLE_KEY` in client bundle, and security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Strict-Transport-Security`) present on Vercel responses.
