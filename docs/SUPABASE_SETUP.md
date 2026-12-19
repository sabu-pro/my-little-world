# Supabase setup

1. Create a project at [supabase.com/dashboard](https://supabase.com/dashboard). Copy its **Project URL** and **anon/public key** from Project Settings → API.
2. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. These two values are public; do not expose the service-role key in the browser.
3. Install the Supabase CLI, sign in with `supabase login`, then link this folder: `supabase link --project-ref YOUR_PROJECT_REF`.
4. Apply the schema: `supabase db push`. This migration creates private tables, RLS policies, a user-provisioning trigger, idempotent `complete_task`/`purchase_shop_item` RPCs and reminder queues.
5. In Authentication → URL Configuration, set the local redirect URL to `http://localhost:3000` and add the production URL after deployment.
6. In Authentication → Email Templates → Magic Link, include `{{ .Token }}` in the message so users can enter the six-digit code in the app. You may also keep the `{{ .ConfirmationURL }}` link as a same-browser alternative.
7. Run `npm run dev`, open Settings, enter an email and request a sign-in code. Enter the code from the email in the same app.

When signed in, planner changes queue in IndexedDB and sync to your private account when online. Completion rewards and purchases use authenticated atomic RPCs; offline completion rewards reconcile through idempotent task completion records. Without Supabase configuration, the app stays in device-local mode and its coins are not a secure shared wallet. Journal entries, self-care checkmarks, money log, goals and vision board remain local to the browser.
