# Troubleshooting

- **Magic link does not return to the app:** check Supabase Auth URL Configuration and email provider settings; allow the exact local/deployed redirect URL.
- **Push button is unavailable:** sign in, serve over HTTPS (or localhost), set the public VAPID key and allow browser notifications.
- **No scheduled push:** check the Supabase cron job, Edge Function logs, `scheduled_reminders` status/error, `notification_preferences.enabled`, task due time and quiet hours. Free projects pause after a week inactive.
- **iPhone has no notifications:** use iOS 16.4+, install from Safari to Home Screen, open the installed app, then grant permission there.
- **Offline changes are missing:** reopen the same browser profile/device; IndexedDB holds local tasks and the sync outbox. Sign in and return online to sync. Journal, self-care, money, goals and vision-board data stay on that device.
- **App does not update:** close and reopen it once online; the service worker refreshes cached app-shell files on a successful visit.
