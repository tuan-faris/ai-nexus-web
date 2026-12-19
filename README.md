# NEXUS / Private Cloud Monitor

Responsive monitoring website with Supabase Auth, row-level access and Realtime updates.

The repository contains frontend code only. Account information and snapshots remain in Supabase and require an authorized login. No publisher credentials, database passwords, server configuration, MT5 source files or account exports belong here.

## Deployment

GitHub Pages serves the `main` branch from the repository root. Changes to the frontend are automatically published by Pages. `config.js` contains public project identifiers only; Supabase RLS enforces data access.

## Operation

The local NEXUS publisher sends one latest monitoring snapshot every 10 seconds while the PC/VPS and local dashboard are running. The website subscribes to Realtime and reconciles every 30 seconds. When the source stops, the website shows the last snapshot as offline/stale. Browser sessions are held in memory and a page reload requires signing in again.

The interface uses the selected NEXUS mockup: sidebar navigation, dark panels, cyan/gold accents, animated SVG core and responsive layouts across all seven views. Gold M5 candles, bounded research reports, source journal records and archive coverage come from the publisher. Missing source data is shown as unavailable; no illustrative figures are mixed with live account data. The Gold chart offers 20/40/80-candle windows. EURUSD candle history is shown only when that market's candles are supplied. Activity reflects the bounded source records in the latest snapshot, not an unlimited historical cloud ledger.
