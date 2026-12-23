import { Hono, type Context } from 'hono'
import { AREAS, DEFAULT_AREA, findArea } from '../shared/areas'
import { addDays, addHours, dhakaDateKey, dhakaHourKey } from '../shared/time'
import type { ComparePayload, DashboardPayload, HistoryPayload } from '../shared/types'
import {
  compareRows,
  dailyHistory,
  firstTs,
  getMeta,
  getStation,
  gridFor,
  hourOfDayHistory,
  hoursBetween,
  lastIngest,
  setMeta,
  sunBetween,
} from './db'
import { ingest } from './ingest'
import { freshStation } from './lib/station'
import { sendMorning } from './morning'

type AppEnv = { Bindings: Env }
const app = new Hono<AppEnv>()

/** Visitors get an edge-cached copy for this long; the data itself changes hourly. */
const CACHE_TTL_S = 300
/** If the cron hasn't run for this long (or never), the next visitor triggers one fetch. */
const STALE_MS = 3 * 3_600_000

app.onError((err, c) => {
  console.error(err)
  return c.json({ error: 'Internal error' }, 500)
})

const edgeCache = () => (typeof caches !== 'undefined' ? caches.default : null)

/** Serve from the Cache API when possible; otherwise build, return, and store. */
async function cached(c: Context<AppEnv>, build: () => Promise<unknown>): Promise<Response> {
  const cache = edgeCache()
  const url = new URL(c.req.url)
  url.searchParams.sort()
  const key = new Request(url.toString(), { method: 'GET' })
  if (cache) {
    const hit = await cache.match(key)
    if (hit) {
      const res = new Response(hit.body, hit)
      res.headers.set('x-cache', 'HIT')
      return res
    }
  }
  const body = JSON.stringify(await build())
  const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': `public, max-age=${CACHE_TTL_S}` }
  if (cache) c.executionCtx.waitUntil(cache.put(key, new Response(body, { headers })))
  return new Response(body, { headers: { ...headers, 'x-cache': 'MISS' } })
}

/**
 * Self-healing for a brand-new deployment (or a cron outage): fetch upstream once,
 * inline, with a short lock so a burst of first visitors doesn't all go upstream.
 */
async function ensureFresh(env: Env): Promise<void> {
  const last = await lastIngest(env.DB)
  if (last && Date.now() - last < STALE_MS) return
  const lock = Number((await getMeta(env.DB, 'ingest_lock')) ?? 0)
  if (Date.now() - lock < 60_000) return
  await setMeta(env.DB, 'ingest_lock', String(Date.now()))
  // An upstream outage must not turn into a 500: serve whatever D1 already has.
  try {
    await ingest(env, { backfill: false })
  } catch (e) {
    console.error('inline ingest failed', e)
  }
}


const areaParam = (c: Context<AppEnv>) => findArea(c.req.query('area'))?.id ?? DEFAULT_AREA

app.get('/api/areas', (c) => c.json(AREAS, 200, { 'cache-control': 'public, max-age=86400' }))

app.get('/api/dashboard', async (c) => {
  await ensureFresh(c.env)
  const area = areaParam(c)
  return cached(c, async (): Promise<DashboardPayload> => {
    const now = dhakaHourKey()
    const today = now.slice(0, 10)
    const [hours, sun, grid, updatedAt, station] = await Promise.all([
      hoursBetween(c.env.DB, area, addHours(now, -24), addHours(now, 48)),
      sunBetween(c.env.DB, addDays(today, -1), addDays(today, 2)),
      gridFor(c.env.DB, area),
      lastIngest(c.env.DB),
      getStation(c.env.DB),
    ])
    return { area, now, updatedAt, hours, sun, grid, station: freshStation(station) }
  })
})

app.get('/api/history', async (c) => {
  const area = areaParam(c)
  const days = Math.min(365, Math.max(1, Math.floor(Number(c.req.query('days'))) || 30))
  return cached(c, async (): Promise<HistoryPayload> => {
    const now = dhakaHourKey()
    const from = `${addDays(now.slice(0, 10), -(days - 1))}T00:00`
    const [daily, byHourRows, first] = await Promise.all([
      dailyHistory(c.env.DB, area, from, now),
      hourOfDayHistory(c.env.DB, area, from, now),
      firstTs(c.env.DB, area),
    ])
    const byHourMap = new Map(byHourRows.map((r) => [r.hour, r.avg]))
    return {
      area,
      days,
      daily,
      byHour: Array.from({ length: 24 }, (_, hour) => ({ hour, avg: byHourMap.get(hour) ?? null })),
      firstTs: first,
      totalHours: daily.reduce((s, d) => s + d.hours, 0),
    }
  })
})

app.get('/api/compare', async (c) => {
  await ensureFresh(c.env)
  return cached(c, async (): Promise<ComparePayload> => {
    const now = dhakaHourKey()
    const today = dhakaDateKey()
    const [rows, updatedAt] = await Promise.all([
      compareRows(c.env.DB, now, `${today}T00:00`, `${today}T23:00`),
      lastIngest(c.env.DB),
    ])
    const order = new Map(AREAS.map((a, i) => [a.id, i]))
    rows.sort((a, b) => (order.get(a.area) ?? 99) - (order.get(b.area) ?? 99))
    return { now, updatedAt, rows }
  })
})

app.get('/api/health', async (c) => {
  const [last, run, backfilled] = await Promise.all([
    lastIngest(c.env.DB),
    getMeta(c.env.DB, 'last_run'),
    getMeta(c.env.DB, 'backfilled'),
  ])
  return c.json(
    { ok: true, lastIngest: last, lastRun: run ? JSON.parse(run) : null, backfilled: backfilled ? JSON.parse(backfilled) : [] },
    200,
    { 'cache-control': 'no-store' },
  )
})

app.all('/api/*', (c) => c.json({ error: 'Not found' }, 404))

export default {
  fetch: app.fetch,
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(
      ingest(env).then(async (r) => {
        ;(r.errors.length ? console.error : console.log)('ingest', JSON.stringify(r))
        await sendMorning(env, r.fresh)
      }),
    )
  },
} satisfies ExportedHandler<Env>
