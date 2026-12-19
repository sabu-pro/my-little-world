# Vercel deployment

1. Push this folder to a private GitHub repository. Do not commit `.env.local`.
2. Import the repository at [vercel.com/new](https://vercel.com/new) and use the default Next.js build settings.
3. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_VAPID_PUBLIC_KEY` in Vercel → Project → Settings → Environment Variables.
4. Deploy. Add the Vercel HTTPS URL to Supabase Authentication → URL Configuration and configure the allowed redirect URLs.
5. Deploy the Supabase migration and Edge Function separately; Vercel does not run the Supabase scheduler. Follow the push setup guide.
6. Test sign-in, offline task viewing, install, and a scheduled push on a real phone before sharing the app.

Use the free Vercel Hobby tier only if its current terms fit this personal project. Supabase Free may pause an inactive project; scheduled reminders stop while paused.
