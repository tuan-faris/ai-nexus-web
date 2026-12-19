# NEXUS / Private Cloud Monitor

Responsive monitoring website with Supabase Auth, row-level access and Realtime updates.

The repository contains frontend code only. Account information and snapshots remain in Supabase and require an authorized login. No publisher credentials, database passwords, server configuration, MT5 source files or account exports belong here.

## Deployment

GitHub Pages serves the `main` branch from the repository root. Changes to the frontend are automatically published by Pages. `config.js` contains public project identifiers only; Supabase RLS enforces data access.

## Operation

The local NEXUS publisher sends one latest monitoring snapshot every 10 seconds while the PC/VPS and local dashboard are running. The website subscribes to Realtime and reconciles every 30 seconds. When the source stops, the website shows the last snapshot as offline/stale. Browser sessions are held in memory and a page reload requires signing in again.

This first cloud version includes account/position monitoring, research status/counts, connection status and the latest snapshot receipt. Full chart archives and a historical event ledger are not uploaded by this version. The design concept is maintained separately.
