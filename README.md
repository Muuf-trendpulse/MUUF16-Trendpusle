# MUUF16 Trendpusle — manual update pack

This is a static web app/PWA. It can be hosted on Netlify and updated through the connected GitHub repository without using Netlify AI credits.

## This build
- Trend list reads from the Supabase `trends` table when configured.
- Search, category filters and local saved items.
- Idea Studio now offers platform, audience and style choices and produces a template-based content pack (hooks, ideas, sample script and caption).
- The Studio is explicitly template-based; no live AI service is connected.
- Trend entries must be added/verified by the owner; do not describe the feed as live trend tracking until a trend provider is integrated.

## Deploy update
1. Download and unzip this package.
2. Upload the updated files into the root of the GitHub repository `MUUF16-Trendpusle`, replacing the existing `index.html`, `styles.css`, `app.js`, and `README.md`. Keep `manifest.webmanifest`, icons, and `sw.js` unless you are also updating them.
3. Commit the changes. Netlify should automatically deploy from GitHub.
4. Open the published site and refresh. If an old version persists, clear the site's cache or unregister the service worker in browser settings.

## Important
Pro payment details in the existing interface are not connected to automatic verification or access control. Do not accept payments until payment processing, verification, and Pro entitlements are properly implemented and tested.
