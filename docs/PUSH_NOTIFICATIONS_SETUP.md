# Push notification setup

This uses Web Push, a Supabase Edge Function and Postgres `pg_cron` + `pg_net`. It does not use a browser timer. Supabase documents this scheduling combination and recommends keeping the caller secret in Vault: [Schedule Edge Functions](https://supabase.com/docs/guides/functions/schedule-functions).

1. Generate a VAPID key pair on your own computer (do not paste private keys into chat): `npx web-push generate-vapid-keys`. Keep the private key secret.
2. Set `NEXT_PUBLIC_VAPID_PUBLIC_KEY` in local/deployment environment. Set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (for example `mailto:you@example.com`) and a long random `PUSH_CRON_SECRET` as Edge Function secrets:
   `supabase secrets set --project-ref YOUR_PROJECT_REF VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:you@example.com PUSH_CRON_SECRET=...`
3. Deploy the function: `supabase functions deploy send-reminders --project-ref YOUR_PROJECT_REF`. The function checks `x-cron-secret`; its config disables JWT verification only for this function.
4. In Supabase SQL Editor, enable `pg_cron`, `pg_net` and Vault if they are not enabled. Add the project URL and the same random cron secret to Vault (never commit these):
   ```sql
   select vault.create_secret('https://YOUR_PROJECT_REF.supabase.co', 'project_url');
   select vault.create_secret('YOUR_RANDOM_PUSH_CRON_SECRET', 'push_cron_secret');
   ```
5. Create the one-minute job:
   ```sql
   select cron.schedule('my-little-world-push', '* * * * *', $$
     select net.http_post(
       url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/send-reminders',
       headers := jsonb_build_object('Content-Type','application/json','x-cron-secret',
         (select decrypted_secret from vault.decrypted_secrets where name = 'push_cron_secret')),
       body := '{}'::jsonb
     );
   $$);
   ```
6. Sign in from the deployed HTTPS site, allow notifications, then create a task with a due time and reminder. Verify an Edge Function invocation, a `sent` row in `scheduled_reminders`, and a delivered notification on a real installed device. Keep the app's notification preferences enabled.

Choose your IANA timezone in Settings before relying on quiet hours or daily summaries. A once-per-minute job makes about 43,200 invocations per 30-day month, below Supabase Free's currently listed 500,000 Edge Function invocations; each worker has a 150-second Free-plan maximum. Check current [pricing](https://supabase.com/pricing) and [Edge Function limits](https://supabase.com/docs/guides/functions/limits) before deploying.

Each reminder is claimed atomically; per-subscription delivery receipts prevent resending to devices already marked delivered if another subscription fails. Push networks are at-least-once in the event of a process crash after a push provider accepts a message but before its acknowledgement is stored; no Web Push system can guarantee exactly-once delivery. Quiet hours defer eligible reminders. Supabase Free projects may pause after inactivity, so reminders stop while a project is paused. Test on your plan and device before relying on delivery.

iPhone notifications require iOS/iPadOS 16.4 or newer and the app added to the Home Screen. See [iPhone installation](./IPHONE_INSTALLATION.md).
