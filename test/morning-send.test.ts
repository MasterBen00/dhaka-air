// The morning message through the real cron handler, against the real schema. Upstreams and Telegram are faked.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AREAS } from '../shared/areas'
import { addHours } from '../shared/time'
import worker from '../worker/index'
import { AQ_VARS, WX_VARS } from '../worker/lib/openmeteo'
import { sendMorning } from '../worker/morning'
import { fakeD1 } from './fake-d1'

const TOKEN = '123456:SECRET-token'
/** Dhaka is UTC+6: 07:10 there is 01:10 UTC. */
const dhaka = (time: string, day = '2026-12-23') => Date.parse(`${day}T${time}:00+06:00`)

const upstream = (vars: Record<string, string>) => {
  const time = Array.from({ length: 96 }, (_, i) => addHours('2026-12-22T00:00', i))
  const hourly = { time, ...Object.fromEntries(Object.keys(vars).map((v) => [v, time.map(() => 20)])) }
  return AREAS.map((a) => ({ latitude: a.lat, longitude: a.lon, hourly, daily: { time: [], sunrise: [], sunset: [] } }))
}

function setup(vars: Record<string, string> = { TELEGRAM_BOT_TOKEN: TOKEN, TELEGRAM_CHAT_ID: '42' }) {
  const db = fakeD1()
  db.raw.prepare("INSERT INTO meta (key, value) VALUES ('backfilled', ?)").run(JSON.stringify(AREAS.map((a) => a.id)))
  const sent: { url: string; body: { chat_id: string; text: string } }[] = []
  const reply = { telegram: (): Response | Promise<Response> => Response.json({ ok: true }), weatherDown: false }
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    if (url.startsWith('https://api.telegram.org/')) {
      sent.push({ url, body: JSON.parse(String(init?.body)) })
      return reply.telegram()
    }
    if (url.includes('air-quality')) return Response.json(upstream(AQ_VARS))
    return reply.weatherDown ? Response.json({ reason: 'down' }, { status: 503 }) : Response.json(upstream(WX_VARS))
  }))
  const env = { DB: db, PUBLIC_URL: 'https://air.example', ...vars } as unknown as Env
  const cron = async (at: number) => {
    vi.setSystemTime(at)
    const pending: Promise<unknown>[] = []
    await worker.scheduled({} as ScheduledController, env, { waitUntil: (p: Promise<unknown>) => pending.push(p) } as unknown as ExecutionContext)
    await Promise.all(pending)
  }
  const meta = (key: string) => (db.raw.prepare('SELECT value FROM meta WHERE key = ?').get(key) as { value: string } | undefined)?.value
  return { env, cron, sent, reply, meta }
}

let logs: unknown[][]
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  logs = []
  for (const m of ['log', 'error', 'warn'] as const) vi.spyOn(console, m).mockImplementation((...a) => void logs.push(a))
})
afterEach(() => {
  expect(logs.map((l) => l.map(String).join(' ')).join('\n')).not.toContain('SECRET')
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('morning message', () => {
  it('goes out once a day, from the first run in the window', async () => {
    const s = setup()
    await s.cron(dhaka('06:10'))
    expect(s.sent).toHaveLength(0)
    await s.cron(dhaka('07:10'))
    await s.cron(dhaka('08:10'))
    expect(s.sent).toHaveLength(1)
    expect(s.sent[0].body).toMatchObject({ chat_id: '42', text: expect.stringContaining('Ride score at 7 AM') })
    await s.cron(dhaka('07:10', '2026-12-24'))
    expect(s.sent).toHaveLength(2)
  })

  it('is off without both secrets', async () => {
    for (const vars of [{}, { TELEGRAM_BOT_TOKEN: TOKEN }, { TELEGRAM_CHAT_ID: '42' }]) {
      const s = setup(vars as Record<string, string>)
      await s.cron(dhaka('07:10'))
      expect(s.sent).toHaveLength(0)
      expect(s.meta('morning_message')).toBeUndefined()
    }
  })

  it('uses the configured hour and never sends after the cutoff', async () => {
    const s = setup({ TELEGRAM_BOT_TOKEN: TOKEN, TELEGRAM_CHAT_ID: '42', MORNING_HOUR: '9' })
    await s.cron(dhaka('08:10'))
    await s.cron(dhaka('13:10'))
    await s.cron(dhaka('19:10'))
    expect(s.sent).toHaveLength(0)
    await s.cron(dhaka('12:10', '2026-12-24'))
    expect(s.sent).toHaveLength(1)
  })

  it('waits when half of the data is missing, then sends on the next good run', async () => {
    const s = setup()
    s.reply.weatherDown = true
    await s.cron(dhaka('07:10'))
    expect(s.sent).toHaveLength(0)
    s.reply.weatherDown = false
    await s.cron(dhaka('08:10'))
    expect(s.sent[0].body.text).toContain('Ride score at 8 AM')
  })

  it('overlapping runs send one message', async () => {
    const s = setup()
    await s.cron(dhaka('06:10'))
    const at = dhaka('07:10')
    const results = await Promise.all([sendMorning(s.env, true, at), sendMorning(s.env, true, at)])
    expect(results.sort()).toEqual(['sent', 'skipped'])
    expect(s.sent).toHaveLength(1)
  })

  it('retries next hour when Telegram refuses, and ingestion is unaffected', async () => {
    const s = setup()
    s.reply.telegram = () => Response.json({ ok: false, description: `Unauthorized ${TOKEN}` }, { status: 401 })
    await s.cron(dhaka('07:10'))
    expect(s.meta('morning_message')).toBeUndefined()
    expect(s.meta('last_ingest')).toBe(String(dhaka('07:10')))
    s.reply.telegram = () => Response.json({ ok: true })
    await s.cron(dhaka('08:10'))
    expect(s.sent).toHaveLength(2)
    expect(s.meta('morning_message')).toBe('2026-12-23')
  })

  it('does not repeat a message that may have arrived', async () => {
    const s = setup()
    s.reply.telegram = () => { throw new TypeError(`fetch failed: https://api.telegram.org/bot${TOKEN}/sendMessage`) }
    await s.cron(dhaka('07:10'))
    s.reply.telegram = () => new Response('Bad gateway', { status: 502 })
    await s.cron(dhaka('08:10'))
    expect(s.sent).toHaveLength(1)
    expect(s.meta('last_ingest')).toBe(String(dhaka('08:10')))
  })

  it('survives a database error', async () => {
    const env = { TELEGRAM_BOT_TOKEN: TOKEN, TELEGRAM_CHAT_ID: '42', DB: { prepare() { throw new Error(TOKEN) } } } as unknown as Env
    expect(await sendMorning(env, true, dhaka('07:10'))).toBe('error')
  })
})
