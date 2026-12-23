/**
 * Optional morning message to the owner, sent from the hourly cron after a fully successful ingest.
 * Off unless TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID are set. Never throws: ingestion doesn't depend on it.
 */
import { DEFAULT_AREA } from '../shared/areas'
import { dhakaHourKey } from '../shared/time'
import { getMeta, hoursBetween } from './db'
import { inMorningWindow, morningHour, morningMessage } from './lib/morning'

const KEY = 'morning_message'

export type MorningResult = 'off' | 'skipped' | 'sent' | 'rejected' | 'unknown' | 'error'

/** Takes the day; only one run can. */
async function claim(db: D1Database, day: string): Promise<boolean> {
  const r = await db
    .prepare('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value WHERE meta.value < excluded.value')
    .bind(KEY, day)
    .run()
  return r.meta.changes === 1
}

const release = (db: D1Database, day: string) => db.prepare('DELETE FROM meta WHERE key = ? AND value = ?').bind(KEY, day).run()

export async function sendMorning(env: Env, fresh: boolean, at = Date.now()): Promise<MorningResult> {
  const token = env.TELEGRAM_BOT_TOKEN
  const chatId = env.TELEGRAM_CHAT_ID
  if (!token || !chatId) return 'off'
  try {
    const now = dhakaHourKey(at)
    const day = now.slice(0, 10)
    if (!fresh || !inMorningWindow(now, morningHour(env.MORNING_HOUR))) return 'skipped'
    if ((await getMeta(env.DB, KEY)) === day) return 'skipped'
    const text = morningMessage(await hoursBetween(env.DB, DEFAULT_AREA, now, `${day}T23:00`), now, env.PUBLIC_URL)
    if (!text || !(await claim(env.DB, day))) return 'skipped'
    const result = await send(token, chatId, text)
    // Only a clear refusal frees the day for the next hourly run. After a timeout the message may have
    // arrived, so the day stays taken rather than risk a second one.
    if (result === 'rejected') await release(env.DB, day)
    return result
  } catch (e) {
    console.error('morning message failed:', errorName(e))
    return 'error'
  }
}

// The bot token is part of the URL, which fetch errors can quote, so only the error's type is logged.
const errorName = (e: unknown) => (e instanceof Error ? e.name : 'unknown error')

async function send(token: string, chatId: string, text: string): Promise<'sent' | 'rejected' | 'unknown'> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true }),
      signal: AbortSignal.timeout(10_000),
    })
    if (res.ok) return 'sent'
    const body = (await res.json().catch(() => null)) as { ok?: boolean; description?: string } | null
    const refused = body?.ok === false
    const why = String(body?.description ?? '').replaceAll(token, '***').slice(0, 200)
    console.error(`morning message: Telegram HTTP ${res.status} ${why}`)
    return refused ? 'rejected' : 'unknown'
  } catch (e) {
    console.error('morning message: no answer from Telegram:', errorName(e))
    return 'unknown'
  }
}
