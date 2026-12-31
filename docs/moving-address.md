# Moving to a new address

Browsers tie a push subscription to the address it was made on, so it can't be carried to another one. The move from `sohba.onrender.com` to `joinsohba.com` therefore runs both addresses side by side, from the same server and the same store, driven by three settings:

- `SITE_URL`: the new address. Stage sets its own; without it no move happens.
- `OLD_SITE_HOSTS`: the host(s) being left.
- `SITE_MOVE`:
  - `off` or empty: nobody is moved.
  - `gentle`: on the old address, visitors without reminders go to the same page on the new one. Members with reminders, and the installed app, stay, with a card inviting them to switch.
  - `everyone`: every page of the old address redirects. Subscribed devices take their token along. Use it once ركن الفانوس shows few devices «لسه على القديم».

`/api/*` and `/sw.js` are never redirected, so the cron and the old address's reminders keep working in every mode. Never disable the Render subdomain while devices are still on it.

How a switch works (`components/SiteMove.tsx`, `lib/push/move.ts`): the old address hands the new one a signed 24-hour token and her choices, after the `#` in the link. When she turns reminders on there, the server sends a push to the new subscription, and only once the push service accepts it is the old device removed. Until then the old one keeps working. The old subscription is remembered as moved, so that browser can't sign up again and get everything twice. The iPhone's Home Screen app can't be carried over, so its members get the steps to add it again.

`node --test tests/site-move.test.mjs` checks all of this against a real build (run `npm run build` first).
