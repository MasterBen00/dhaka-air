# Dhaka Air · air.baniamin.com

Modelled air quality and weather for Dhaka, with a transparent **"Should I ride today?"** score
(0–100) and the best riding windows for motorbike riders. English and বাংলা, dark and light,
phone-first, installable as a PWA.

One Cloudflare Worker does everything: it serves the Vue SPA, a small JSON API and an hourly
Cron Trigger that stores readings in D1. It fits in the Workers **Free** plan.

---

## Data sources and their limits

| What | Source | Key? | Notes |
| --- | --- | --- | --- |
| Air quality: US AQI (+ sub-indices), PM2.5, PM10, NO₂, O₃, CO, SO₂ | [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api) (CAMS global model) | No | CC BY 4.0 |
| Weather: temperature, feels-like, humidity, rain probability and amount, wind and gusts, UV, visibility, weather code, sunrise/sunset | [Open-Meteo Forecast API](https://open-meteo.com/en/docs) | No | CC BY 4.0 |
| Measured reference (optional) | [WAQI](https://aqicn.org/api/) city feed for Dhaka (US Embassy station) | Token, as a Worker secret | Off unless `WAQI_TOKEN` is set |
| Map tiles (Areas → Map) | OpenStreetMap | No | Attributed on the map |

Be honest about what this is:

- **Modelled, not measured.** All air-quality numbers come from the CAMS atmospheric model. The UI
  says so on every screen ("Modelled data, not street-level sensors").
- **Coarse grid.** Nearby neighbourhoods get the same or very similar values. Open-Meteo interpolates,
  so two areas can even report the same grid coordinate and still differ by a few points. The Areas
  page explains that small differences are interpolation, not measurement.
- **Slow headline AQI.** Open-Meteo's US AQI uses 24-hour averages for PM, like the official index, so
  it moves slowly. The ride score uses **this hour's PM2.5** converted with the EPA 2024 breakpoints,
  which is what matters for choosing an hour to ride.
- **No live traffic.** There is no free live traffic feed for Dhaka. The app shows only a static,
  clearly labelled "typical rush hours" guide (Sun–Thu 08–11 and 17–21, Saturday 17–20, Friday none).
  Traffic never affects the score; windows that overlap the guide are only tagged.
- **Other keyless sources?** None found for Dhaka: OpenAQ now needs an API key, WAQI needs a token,
  AirNow needs a key, IQAir needs a key. Hence WAQI is optional and server-side only. No key is ever
  shipped to the client.

## The ride score

```
score = clamp(100 − Σ penalties, 0, 100)
```

Each penalty is a piecewise-linear curve through these points (flat outside them), per hour.
The source of truth is [`shared/ride.ts`](shared/ride.ts) (`CURVES`, `MAX_PENALTY`); the About page
renders the same constants.

| Factor | Input | Curve (value → penalty) | Max |
| --- | --- | --- | --- |
| Air | AQI from this hour's PM2.5 (US AQI if PM2.5 missing) | 50→0 · 100→10 · 150→25 · 200→40 · 300→55 · 400→60 | 60 |
| Rain | probability % **+** amount mm/h | 20%→0 · 100%→15 **+** 0.2mm→0 · 1→8 · 4→20 · 10→30 | 30 |
| Heat | feels-like °C | 32→0 · 38→12 · 44→20 (cold side: 14→0 · 8→6) | 20 |
| Wind | gust km/h (1.5 × wind if gusts missing) | 30→0 · 50→10 · 70→15 | 15 |
| Visibility | metres (winter fog) | 5000→0 · 3000→4 · 1000→12 · 200→20 | 20 |
| UV | UV index, daytime only | 6→0 · 8→4 · 11→8 | 8 |
| Night | `is_day = 0` | dark → 6 | 6 |

**Verdicts:** ≥ 75 *Great* · 55–74 *OK* · 35–54 *Mask up* (if the mask flag is on) or *Caution*
(weather is the problem) · < 35 *Avoid*.

**Mask flag (N95):** on when the air factor's input (this hour's PM2.5 AQI) is above 100, so the flag
and the score never disagree.

**Best riding windows:** over the next 48 h, skipping 23:00–05:00, take every 2-hour run of consecutive
hours, greedily pick the best non-overlapping ones by average score, then grow each (up to 4 h) into
neighbouring hours within 5 points of its average. Up to three, best first.

Unit tests: [`test/ride.test.ts`](test/ride.test.ts) (score, factors, verdicts, mask, windows,
extremes), [`test/aqi.test.ts`](test/aqi.test.ts) (category mapping, EPA PM2.5 breakpoints, main
pollutant), [`test/openmeteo.test.ts`](test/openmeteo.test.ts) (URLs, parsing, time and rush helpers).

## Architecture

```
            ┌──────────────── Cloudflare Worker "dhaka-air" ────────────────┐
 browser ──▶│ static assets (Vue SPA, dist/client)                         │
            │ /api/* (Hono) ──▶ Cache API (5 min) ──▶ D1 "dhaka-air-db"     │
            │ cron "10 * * * *" ──▶ Open-Meteo (2 requests, all areas) ──▶ D1│
            └───────────────────────────────────────────────────────────────┘
```

- **`worker/ingest.ts`** – runs hourly (10 min past the hour). One Air Quality and one Forecast
  request cover all 8 areas (Open-Meteo accepts comma-separated coordinates). It keeps the last
  ~30 h plus 3 days of forecast and upserts rows in chunks through `json_each`, so ~800 rows cost one
  D1 query. Only column groups that actually arrived are written, so a failed half never nulls good data.
  - **Backfill:** until every area is done, each run also pulls ~92 days of past air quality for two
    areas (keeps CPU per run low). After about four runs, History has three months of data.
  - **Self-healing:** if the database is empty or more than 3 h stale (new deploy, cron outage), the
    next visitor triggers one inline fetch, guarded by a 60 s lock.
- **D1 budget:** ~770 rows written per run ≈ 18.5k/day (free plan: 100k/day). Tables are
  `WITHOUT ROWID` with the primary key as the only index. Reads are served from the edge cache.
- **API**
  - `GET /api/dashboard?area=` – past 24 h + next 48 h, sunrise/sunset, optional station reading
  - `GET /api/history?area=&days=7|30|90` – daily avg/min/max and the average by hour of day
  - `GET /api/compare` – current hour and today's max for every area
  - `GET /api/areas`, `GET /api/health` (last ingest, last run errors, backfill progress)
- **Client** – Vue 3 + Vite + TypeScript + Tailwind v4, hand-rolled SVG charts (no chart library),
  Leaflet loaded only on the map view, share card drawn on a `<canvas>` (download, Web Share, copy text).
  The ride score runs in the browser from [`shared/`](shared), the same code the tests cover.
- **PWA** – `manifest.webmanifest`, PNG + SVG icons, and `public/sw.js` (offline shell, cache-first
  hashed assets, network-first API with last-response fallback).

```
shared/    areas, AQI categories, ride score + windows, rush guide, time helpers, API types
worker/    index.ts (Hono API + cron), ingest.ts, morning.ts, db.ts, lib/openmeteo.ts
src/       Vue app: pages/ (Now, Forecast, History, Areas, About), components/, lib/ (i18n, store)
migrations/0001_init.sql
test/      vitest unit tests
```

## Morning Telegram message (optional)

With the `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` secrets set, the hourly cron sends the owner one
message a day: the ride score for the current hour in Dhaka and the best window left today. Without
both secrets nothing is sent.

- It goes out on the first run from 07:00 (so about 07:10). To change the hour, uncomment `MORNING_HOUR`
  (0–23) in `wrangler.jsonc`. After four hours it waits for the next day.
- It is only sent when that run fetched both air quality and weather.
- The day is claimed in the `meta` table before sending, so it's sent at most once. If Telegram refuses the
  message, the next hourly run tries again. If Telegram doesn't answer, the message may have arrived,
  so it isn't repeated that day.

## Local development

Requires Node 22+ and npm.

```bash
npm install
npm run db:migrate:local      # create the local D1 tables
npm run dev                   # Vite + the Worker in workerd, http://localhost:5173
```

Fill the database by triggering the cron (with `npm run dev`, the Vite plugin exposes it at
`/cdn-cgi/handler/scheduled`; with `wrangler dev --test-scheduled` it is `/__scheduled`):

```bash
curl "http://localhost:5173/cdn-cgi/handler/scheduled?cron=10+*+*+*+*"
curl http://localhost:5173/api/health
```

Run it four times to finish the three-month backfill for all areas. (Opening the app on an empty
database also triggers one fetch, without backfill.)

```bash
npm test                      # unit tests
npm run typecheck             # vue-tsc for app, worker, tests and config
npm run build                 # typecheck + build client and Worker into dist/
```

Optional: copy `.dev.vars.example` to `.dev.vars` and set `WAQI_TOKEN` to show the measured station.

## Deploy to Cloudflare

1. **Create the database** and paste its id into `wrangler.jsonc` (replace
   `REPLACE_WITH_YOUR_D1_DATABASE_ID`):
   ```bash
   npx wrangler login
   npx wrangler d1 create dhaka-air-db
   ```
2. **Apply migrations before the code runs** (a Worker without tables returns 500s):
   ```bash
   npx wrangler d1 migrations apply dhaka-air-db --remote && npx wrangler deploy
   ```
   `npm run deploy` does build → migrate → deploy in one go.
3. **Git-connected Workers Builds** (dashboard → Workers & Pages → Create → *Import a repository*;
   a **Worker**, not Pages):
   - Build command: `npm run build`
   - Deploy command: `npx wrangler d1 migrations apply dhaka-air-db --remote && npx wrangler deploy`
   - Environment variable: `NODE_VERSION=22`

   `wrangler.jsonc` also has `"build": { "command": "npm run build:only" }`, so a bare
   `npx wrangler deploy` from a clean checkout builds the SPA first.
4. **Cron** – `triggers.crons` in `wrangler.jsonc` (`10 * * * *`) is registered on deploy. Check
   `/api/health` after the first run; History fills over the first ~4 hours.
5. **Custom domain** – `routes: [{ "pattern": "air.baniamin.com", "custom_domain": true }]` creates
   the DNS record and certificate on deploy (the zone must be on the same Cloudflare account).
6. **Optional secret** – `npx wrangler secret put WAQI_TOKEN` (free token from
   https://aqicn.org/data-platform/token/).
7. **Optional morning message** –
   ```bash
   npx wrangler secret put TELEGRAM_BOT_TOKEN    # from @BotFather
   npx wrangler secret put TELEGRAM_CHAT_ID      # message your bot, then open https://api.telegram.org/bot<token>/getUpdates → chat.id
   ```

## Credits

Made by [Baniamin Shams](https://baniamin.com). Weather and air-quality data by
[Open-Meteo.com](https://open-meteo.com/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/);
contains modified Copernicus Atmosphere Monitoring Service information. Map © OpenStreetMap contributors.

## Licence

The code is open source under the [MIT licence](LICENSE). The air quality and weather data keep the terms of their sources.
