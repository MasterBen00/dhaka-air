/**
 * Upstream → D1. Runs from the hourly Cron Trigger (and once inline if a visitor
 * arrives to an empty or very stale database).
 *
 * Free-plan budget per run: 2 upstream fetches (+1 optional WAQI, +1 backfill), and a
 * handful of D1 queries; rows are upserted in chunks through json_each, so ~800 rows
 * cost one query rather than 800.
 */
import { AREAS, type Area } from '../shared/areas'
import { addHours, dhakaHourKey } from '../shared/time'
import {
  AQ_COLUMNS,
  AQ_VARS,
  WX_COLUMNS,
  WX_VARS,
  airQualityUrl,
  asLocations,
  parseHourly,
  parseSun,
  weatherUrl,
} from './lib/openmeteo'
import { getMeta, setMeta } from './db'

const UA = 'DhakaAir/1.0 (+https://air.baniamin.com)'
/** Areas backfilled with ~3 months of past air quality per run, until all are done. */
const BACKFILL_PER_RUN = 2
const BACKFILL_DAYS = 92
const CHUNK = 500
/** Give up on a slow upstream rather than hang the cron (or a visitor's request). */
const FETCH_TIMEOUT_MS = 20_000

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, {
    headers: { 'user-agent': UA, accept: 'application/json' },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  })
  const body = await res.json().catch(() => null)
  if (!res.ok) {
    const reason = body && typeof body === 'object' && 'reason' in body ? (body as { reason: string }).reason : res.statusText
    throw new Error(`${new URL(url).host} ${res.status}: ${reason}`)
  }
  return body
}

type Row = { area: string; ts: string } & Record<string, number | null | string>

/** Upsert rows. Only the given columns are written, so an AQ-only backfill keeps existing weather. */
async function upsert(db: D1Database, rows: Row[], columns: string[], now: number): Promise<number> {
  if (!rows.length) return 0
  const cols = ['area', 'ts', ...columns]
  const select = cols.map((_c, i) => `json_extract(value, '$[${i}]')`).join(', ')
  const update = [...columns, 'updated_at'].map((c) => `${c} = excluded.${c}`).join(', ')
  const sql = `INSERT INTO hourly (${cols.join(', ')}, updated_at)
    SELECT ${select}, ?2 FROM json_each(?1) WHERE true
    ON CONFLICT (area, ts) DO UPDATE SET ${update}`
  const stmt = db.prepare(sql)
  const batch: D1PreparedStatement[] = []
  for (let i = 0; i < rows.length; i += CHUNK) {
    const chunk = rows.slice(i, i + CHUNK).map((r) => cols.map((c) => r[c] ?? null))
    batch.push(stmt.bind(JSON.stringify(chunk), now))
  }
  await db.batch(batch)
  return rows.length
}

export interface IngestResult {
  rows: number
  backfilled: string[]
  station: boolean
  /** Air quality and weather both arrived in this run. */
  fresh: boolean
  errors: string[]
  ms: number
}

export async function ingest(env: Env, opts: { backfill?: boolean } = {}): Promise<IngestResult> {
  const started = Date.now()
  const db = env.DB
  const errors: string[] = []
  // Keep a little past (fills gaps after missed runs) and 48 h+ of forecast.
  const oldest = addHours(dhakaHourKey(started), -30)

  const [aqRes, wxRes] = await Promise.allSettled([
    getJson(airQualityUrl(AREAS, 1, 3)),
    getJson(weatherUrl(AREAS, 1, 3)),
  ])

  const merged = new Map<string, Row>()
  const grid: { area: string; aq_lat?: number; aq_lon?: number; wx_lat?: number; wx_lon?: number }[] = AREAS.map((a) => ({ area: a.id }))
  const put = (area: Area, r: { ts: string }) => {
    if (r.ts < oldest) return
    const key = `${area.id}|${r.ts}`
    merged.set(key, { ...(merged.get(key) ?? { area: area.id }), ...r, area: area.id })
  }

  let aqOk = false
  let wxOk = false
  if (aqRes.status === 'fulfilled') {
    try {
      asLocations(aqRes.value).forEach((loc, i) => {
        const area = AREAS[i]
        if (!area) return
        grid[i].aq_lat = loc.latitude
        grid[i].aq_lon = loc.longitude
        for (const r of parseHourly(loc, AQ_VARS)) put(area, r)
      })
      aqOk = true
    } catch (e) {
      errors.push(String(e))
    }
  } else errors.push(String(aqRes.reason))

  let sun: ReturnType<typeof parseSun> = []
  if (wxRes.status === 'fulfilled') {
    try {
      const locs = asLocations(wxRes.value)
      locs.forEach((loc, i) => {
        const area = AREAS[i]
        if (!area) return
        grid[i].wx_lat = loc.latitude
        grid[i].wx_lon = loc.longitude
        for (const r of parseHourly(loc, WX_VARS)) put(area, r)
      })
      sun = parseSun(locs[0])
      wxOk = true
    } catch (e) {
      errors.push(String(e))
    }
  } else errors.push(String(wxRes.reason))

  // Only write the column groups we actually received, so a failed half never nulls good data.
  const columns = [...(aqOk ? AQ_COLUMNS : []), ...(wxOk ? WX_COLUMNS : [])]
  let rows = 0
  if (columns.length) rows += await upsert(db, [...merged.values()], columns, started)

  const stmts: D1PreparedStatement[] = []
  for (const s of sun) {
    stmts.push(
      db.prepare('INSERT INTO daily_sun (date, sunrise, sunset) VALUES (?, ?, ?) ON CONFLICT (date) DO UPDATE SET sunrise = excluded.sunrise, sunset = excluded.sunset').bind(s.date, s.sunrise, s.sunset),
    )
  }
  if (aqOk || wxOk) {
    for (const g of grid) {
      stmts.push(
        db
          .prepare(
            `INSERT INTO area_grid (area, aq_lat, aq_lon, wx_lat, wx_lon) VALUES (?1, ?2, ?3, ?4, ?5)
             ON CONFLICT (area) DO UPDATE SET aq_lat = coalesce(?2, aq_lat), aq_lon = coalesce(?3, aq_lon),
               wx_lat = coalesce(?4, wx_lat), wx_lon = coalesce(?5, wx_lon)`,
          )
          .bind(g.area, g.aq_lat ?? null, g.aq_lon ?? null, g.wx_lat ?? null, g.wx_lon ?? null),
      )
    }
  }
  if (stmts.length) await db.batch(stmts)

  // Optional measured reference: WAQI (US Embassy Dhaka). Only with a configured token.
  let station = false
  if (env.WAQI_TOKEN) {
    try {
      station = await fetchStation(env)
    } catch (e) {
      errors.push(String(e))
    }
  }

  // Backfill ~3 months of past air quality, a couple of areas per run (keeps CPU low).
  const backfilled: string[] = []
  if (opts.backfill !== false && aqOk) {
    const done = new Set<string>(JSON.parse((await getMeta(db, 'backfilled')) ?? '[]'))
    const todo = AREAS.filter((a) => !done.has(a.id)).slice(0, BACKFILL_PER_RUN)
    if (todo.length) {
      try {
        const locs = asLocations(await getJson(airQualityUrl(todo, BACKFILL_DAYS, 1)))
        const back: Row[] = []
        locs.forEach((loc, i) => {
          const area = todo[i]
          if (!area) return
          for (const r of parseHourly(loc, AQ_VARS)) if (r.ts < oldest) back.push({ ...r, area: area.id })
        })
        rows += await upsert(db, back, AQ_COLUMNS, started)
        for (const a of todo) {
          done.add(a.id)
          backfilled.push(a.id)
        }
        await setMeta(db, 'backfilled', JSON.stringify([...done]))
      } catch (e) {
        errors.push(`backfill: ${String(e)}`)
      }
    }
  }

  if (aqOk || wxOk) await setMeta(db, 'last_ingest', String(started))
  await setMeta(db, 'last_run', JSON.stringify({ at: started, rows, errors }))
  return { rows, backfilled, station, fresh: aqOk && wxOk, errors, ms: Date.now() - started }
}

async function fetchStation(env: Env): Promise<boolean> {
  const json = (await getJson(`https://api.waqi.info/feed/dhaka/?token=${encodeURIComponent(env.WAQI_TOKEN!)}`)) as {
    status: string
    data?: { aqi: number | string; city?: { name?: string; url?: string }; time?: { iso?: string; s?: string }; attributions?: { name: string }[] }
  }
  const d = json.data
  if (json.status !== 'ok' || !d || typeof d.aqi !== 'number') return false
  const reading = {
    name: d.city?.name ?? 'Dhaka',
    aqi: d.aqi,
    time: d.time?.iso ?? d.time?.s ?? '',
    url: d.city?.url ?? 'https://aqicn.org/city/dhaka/',
    attribution: ['World Air Quality Index Project', ...(d.attributions ?? []).map((a) => a.name)].slice(0, 3).join(' · '),
  }
  await setMeta(env.DB, 'station', JSON.stringify(reading))
  return true
}
