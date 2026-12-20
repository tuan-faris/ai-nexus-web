# NEXUS / Private Cloud Monitor

Responsive monitoring website with Supabase Auth, row-level access and Realtime updates.

The repository contains frontend code only. Account information and snapshots remain in Supabase and require an authorized login. No publisher credentials, database passwords, server configuration, MT5 source files or account exports belong here.

## Deployment

GitHub Pages serves the `main` branch from the repository root. Changes to the frontend are automatically published by Pages. `config.js` contains public project identifiers only; Supabase RLS enforces data access.

## Operation

The local NEXUS publisher sends one latest monitoring snapshot every 10 seconds while the PC/VPS and local dashboard are running. The website subscribes to Realtime and reconciles every 30 seconds. When the source stops, the website shows the last snapshot as offline/stale. Browser sessions persist across reloads and refresh automatically until sign-out or session expiry. Use a trusted device.

The interface uses the selected NEXUS mockup: sidebar navigation, dark panels, cyan/gold accents, animated SVG core and responsive layouts across eight views. Gold M5 candles, bounded research reports, source journal records and archive coverage come from the publisher. Missing source data is shown as unavailable; no illustrative figures are mixed with live account data. The overview Gold chart offers 20/40/80-candle windows. EURUSD candle history is shown only when that market's candles are supplied. Activity reflects the bounded source records in the latest snapshot, not an unlimited historical cloud ledger.

## Trade Map

Open `/#trademap` after signing in. The new sidebar page contains the approved full chart design with real broker entry and TP/SL levels, a position selector/table, an always-on All entries view, zoom/pan, crosshair and a full-browser chart mode. Unset or zero SL/TP is shown as `—` and is never plotted as a price level. The chart uses Bid where available; individual SELL positions are marked at their source current price (Ask). Position labels such as POS-01 are display labels, not broker ticket numbers.

M5 uses the published source candles. M15/H1 aggregate those candles, including available partial buckets; M1 is disabled because the source does not provide M1 candles. Entry arrows appear only when an actual source opening timestamp maps into the available candle window. Otherwise only the verified horizontal entry level is drawn. Selection, zoom and timeframe survive Realtime updates.

The same-origin embedded chart receives data only from its authenticated parent. No session tokens or passwords are sent to the frame. Both message endpoints verify origin and window identity. Signing out destroys the chart and clears its parent data reference. Opening the chart document directly shows a waiting state and login link, without accessing private snapshots.

## Passcode access

The compact English interface uses a six-digit passcode. An owner signs in once to set it through Passcode settings. The Supabase Edge Function verifies it against a private bcrypt hash and issues a normal owner session; five failed attempts lock the terminal for 15 minutes. The browser contains no passcode or server key. Existing snapshot RLS stays enforced. Backend source and migrations are maintained separately from this public frontend repository.


Trade Map now opens on H1 and receives up to 2,016 closed M5 bars, clipped to seven days ending at the latest available broker candle. Weekends and market closures contain no fabricated candles. M15/H1 aggregate this complete window; the overview retains its compact 80-bar chart. History refreshes every 60 seconds within the publisher's normal monitoring feed.


## Professional monitoring workspace

Twelve views include Portfolio Analytics (weighted entries, lot exposure and reported stop coverage), System Health (separate cloud, source, MT5 and worker timestamps), Alert Center (current in-session conditions), and private on-demand CSV/JSON exports. No background push service or historical deal analytics is implied. Trade Map offers 1/3/7-day windows and optional EMA20/EMA50 overlays, calculated from available closed bars with an SMA seed. All entries remain plotted. Historical samples before an EMA warm-up are omitted.
