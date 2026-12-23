/** Pure half of the owner's morning Telegram message: when it may go out and what it says. */
import { bestWindows, scoreHour, type Verdict } from '../../shared/ride'
import type { Hour } from '../../shared/types'

export const DEFAULT_MORNING_HOUR = 7
/** The first try is at the configured hour; later cron runs may retry until this many hours after it. */
export const MORNING_WINDOW_HOURS = 4

export function morningHour(setting: string | undefined): number {
  const h = setting?.trim() ? Number(setting) : NaN
  return Number.isInteger(h) && h >= 0 && h <= 23 ? h : DEFAULT_MORNING_HOUR
}

/** `now` is a local Dhaka hour key. A cron that recovers after the window waits for tomorrow. */
export function inMorningWindow(now: string, from: number): boolean {
  const h = Number(now.slice(11, 13))
  return h >= from && h < from + MORNING_WINDOW_HOURS
}

const VERDICTS: Record<Verdict, string> = { great: 'Great', ok: 'OK', mask: 'Mask up', caution: 'Caution', avoid: 'Avoid' }

/** A score needs both halves of the data; missing values would otherwise count as perfect. */
const complete = (h: Hour) => (h.pm25 ?? h.aqi) != null && (h.feels ?? h.temp) != null

const clock = (ts: string) => {
  const h = Number(ts.slice(11, 13))
  return `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`
}
const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Telegram text (parse_mode HTML) for today, or null when this hour's data isn't complete. */
export function morningMessage(hours: Hour[], now: string, link?: string): string | null {
  const today = hours.filter((h) => h.ts >= now && h.ts.slice(0, 10) === now.slice(0, 10) && complete(h))
  const current = today.find((h) => h.ts === now)
  if (!current) return null
  const ride = scoreHour(current)
  const scored = today.map((h) => {
    const { score, mask } = scoreHour(h)
    return { ts: h.ts, score, mask }
  })
  const [best] = bestWindows(scored, { count: 1 })
  const air = ride.factors.find((f) => f.id === 'air')?.value
  const date = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${now}:00Z`))
  return [
    `<b>Ride score at ${clock(now)}: ${ride.score}/100 · ${VERDICTS[ride.verdict]}</b>`,
    `Dhaka · ${date}`,
    best
      ? `Best window today: ${clock(best.start)} – ${clock(best.endExclusive)} (average ${best.avg}${best.mask ? ', N95' : ''})`
      : 'No riding window left today.',
    [air != null && `Air AQI ${Math.round(air)}`, `feels like ${Math.round((current.feels ?? current.temp)!)}°C`, current.pprob != null && `rain ${Math.round(current.pprob)}%`]
      .filter(Boolean).join(' · '),
    ...(ride.mask ? ['N95 mask recommended'] : []),
    'Modelled data, not street-level sensors.',
    ...(link ? [`<a href="${escapeHtml(link)}">Open Dhaka Air</a>`] : []),
  ].join('\n')
}
