import type { CompareRow, GridCell, HistoryDay, Hour, StationReading } from '../shared/types'

export const HOUR_COLUMNS =
  'ts, aqi, aqi_pm25, aqi_pm10, aqi_no2, aqi_o3, aqi_co, aqi_so2, pm25, pm10, no2, o3, co, so2, temp, feels, rh, pprob, precip, wind, gust, uv, vis, is_day, wcode'

export async function getMeta(db: D1Database, key: string): Promise<string | null> {
  const row = await db.prepare('SELECT value FROM meta WHERE key = ?').bind(key).first<{ value: string }>()
  return row?.value ?? null
}

export async function setMeta(db: D1Database, key: string, value: string): Promise<void> {
  await db.prepare('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value').bind(key, value).run()
}

export async function lastIngest(db: D1Database): Promise<number | null> {
  const v = await getMeta(db, 'last_ingest')
  return v ? Number(v) : null
}

export async function getStation(db: D1Database): Promise<StationReading | null> {
  const v = await getMeta(db, 'station')
  return v ? (JSON.parse(v) as StationReading) : null
}

export async function hoursBetween(db: D1Database, area: string, from: string, to: string): Promise<Hour[]> {
  const { results } = await db
    .prepare(`SELECT ${HOUR_COLUMNS} FROM hourly WHERE area = ? AND ts >= ? AND ts <= ? ORDER BY ts`)
    .bind(area, from, to)
    .all<Hour>()
  return results
}

export async function sunBetween(db: D1Database, from: string, to: string) {
  const { results } = await db
    .prepare('SELECT date, sunrise, sunset FROM daily_sun WHERE date >= ? AND date <= ? ORDER BY date')
    .bind(from, to)
    .all<{ date: string; sunrise: string; sunset: string }>()
  return results
}

export async function gridFor(db: D1Database, area: string): Promise<GridCell | null> {
  return db.prepare('SELECT aq_lat, aq_lon, wx_lat, wx_lon FROM area_grid WHERE area = ?').bind(area).first<GridCell>()
}

export async function dailyHistory(db: D1Database, area: string, from: string, to: string): Promise<HistoryDay[]> {
  const { results } = await db
    .prepare(
      `SELECT substr(ts, 1, 10) AS date, round(avg(aqi)) AS avg, max(aqi) AS max, min(aqi) AS min,
              round(avg(pm25), 1) AS pm25, count(*) AS hours
       FROM hourly WHERE area = ? AND ts >= ? AND ts <= ? AND aqi IS NOT NULL
       GROUP BY date ORDER BY date`,
    )
    .bind(area, from, to)
    .all<HistoryDay>()
  return results
}

export async function hourOfDayHistory(db: D1Database, area: string, from: string, to: string) {
  const { results } = await db
    .prepare(
      `SELECT CAST(substr(ts, 12, 2) AS INTEGER) AS hour, round(avg(aqi)) AS avg
       FROM hourly WHERE area = ? AND ts >= ? AND ts <= ? AND aqi IS NOT NULL
       GROUP BY hour ORDER BY hour`,
    )
    .bind(area, from, to)
    .all<{ hour: number; avg: number }>()
  return results
}

export async function firstTs(db: D1Database, area: string): Promise<string | null> {
  const r = await db.prepare('SELECT min(ts) AS ts FROM hourly WHERE area = ? AND aqi IS NOT NULL').bind(area).first<{ ts: string | null }>()
  return r?.ts ?? null
}

export async function compareRows(db: D1Database, now: string, dayStart: string, dayEnd: string): Promise<CompareRow[]> {
  const [cur, today, grid] = await db.batch([
    db.prepare(`SELECT area, ${HOUR_COLUMNS} FROM hourly WHERE ts = ?`).bind(now),
    db
      .prepare('SELECT area, max(aqi) AS todayMax, round(avg(aqi)) AS todayAvg FROM hourly WHERE ts >= ? AND ts <= ? GROUP BY area')
      .bind(dayStart, dayEnd),
    db.prepare('SELECT area, aq_lat, aq_lon, wx_lat, wx_lon FROM area_grid'),
  ])
  const curBy = new Map((cur.results as (Hour & { area: string })[]).map((r) => [r.area, r]))
  const todayBy = new Map((today.results as { area: string; todayMax: number; todayAvg: number }[]).map((r) => [r.area, r]))
  const gridBy = new Map((grid.results as (GridCell & { area: string })[]).map((r) => [r.area, r]))
  return [...new Set([...curBy.keys(), ...todayBy.keys()])].map((area) => {
    const c = curBy.get(area)
    const g = gridBy.get(area)
    let current: Hour | null = null
    if (c) {
      const { area: _a, ...rest } = c
      void _a
      current = rest
    }
    return {
      area,
      grid: g ? { aq_lat: g.aq_lat, aq_lon: g.aq_lon, wx_lat: g.wx_lat, wx_lon: g.wx_lon } : null,
      current,
      todayMax: todayBy.get(area)?.todayMax ?? null,
      todayAvg: todayBy.get(area)?.todayAvg ?? null,
    }
  })
}
