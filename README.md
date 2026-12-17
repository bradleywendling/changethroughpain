# Change Through Pain — 1-on-1 Men's Coaching & 6-Facet Life Compass

Rebuilt landing page for Bradley Wendling's 1-on-1 men's coaching services alongside the installable, offline-first **6-Facet Life Compass** companion PWA.

## What's Inside

- **`/` (`index.html`)** — Editorial landing page focused on 1-on-1 men's coaching:
  - Interactive 6-Facet Life Compass preview
  - Direct PWA install flow (iPhone Safari, Android, Chrome/Edge desktop)
  - Bradley Wendling's coaching process and background
  - Curated *Transform, Overcome, Thrive* Spotify podcast episodes + YouTube & Facebook links
  - Netlify Forms discovery-call intake (`coaching-intake`) with honeypot spam filtering and automatic Compass Snapshot attachment from `/app`
- **`/app` (`app.html`)** — Installable **6-Facet Life Compass** PWA:
  - **6-Facet Self-Audit:** Live interactive SVG radar chart across Mental, Emotional, Physical, Spiritual, Social, and Financial life with previous-audit comparison overlay
  - **Weekly Commitments:** Goals tied to a facet and *Release / Rebuild / Replace / Renew* move, Mon–Sun daily check-in tracker, and one-tap coaching templates
  - **Weekly Review & History:** 3-question weekly debrief, facet trend sparklines, and dated audit log
  - **1-on-1 Prep & Backup:** Plain-text Coaching Session Brief generator (copy or carry straight into `/#apply`) + local JSON backup & restore
  - **100% Private & Local-First:** No account or server storage; works offline via `sw.js` and `manifest.json`

## Deploying on Netlify

Zero-build static site configured via `netlify.toml` (`publish = "."`). Ensure **Forms > Form detection** is enabled in the Netlify dashboard for `changethroughpain` so the `coaching-intake` form captures submissions.
