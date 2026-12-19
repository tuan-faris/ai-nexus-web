# NEXUS / Private Cloud Monitor

Responsive monitoring website with Supabase Auth, row-level access and Realtime updates.

The repository contains frontend code only. Account information and snapshots remain in Supabase and require an authorized login. No publisher credentials, database passwords, server configuration, MT5 source files or account exports belong here.

## Deployment

GitHub Pages serves the `main` branch from the repository root. Changes to the frontend are automatically published by Pages. `config.js` contains public project identifiers only; Supabase RLS enforces data access.

## Operation

The local NEXUS publisher sends one latest monitoring snapshot every 10 seconds while the PC/VPS and local dashboard are running. The website subscribes to Realtime and reconciles every 30 seconds. When the source stops, the website shows the last snapshot as offline/stale. Browser sessions are held in memory and a page reload requires signing in again.

The interface uses the selected NEXUS mockup: sidebar navigation, dark panels, cyan/gold accents, animated SVG core and responsive layouts across eight views. Gold M5 candles, bounded research reports, source journal records and archive coverage come from the publisher. Missing source data is shown as unavailable; no illustrative figures are mixed with live account data. The overview Gold chart offers 20/40/80-candle windows. EURUSD candle history is shown only when that market's candles are supplied. Activity reflects the bounded source records in the latest snapshot, not an unlimited historical cloud ledger.

## Trade Map

Open `/#trademap` after signing in. The new sidebar page contains the approved full chart design with real broker entry and TP/SL levels, a position selector/table, focused and all-entry views, zoom/pan, crosshair and a full-browser chart mode. Unset or zero SL/TP is shown as `—` and is never plotted as a price level. The chart uses Bid where available; individual SELL positions are marked at their source current price (Ask). Position labels such as POS-01 are display labels, not broker ticket numbers.

M5 uses the published source candles. M15/H1 aggregate those candles, including available partial buckets; M1 is disabled because the source does not provide M1 candles. Entry arrows appear only when an actual source opening timestamp maps into the available candle window. Otherwise only the verified horizontal entry level is drawn. Selection, zoom and timeframe survive Realtime updates.

The same-origin embedded chart receives data only from its authenticated parent. No session tokens or passwords are sent to the frame. Both message endpoints verify origin and window identity. Signing out destroys the chart and clears its parent data reference. Opening the chart document directly shows a waiting state and login link, without accessing private snapshots.
