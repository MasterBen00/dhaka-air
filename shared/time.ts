/** Dhaka is UTC+6 all year (no DST), so local keys are plain arithmetic. */
export const DHAKA_OFFSET_MS = 6 * 3_600_000
export const dhakaMinuteKey = (epochMs: number = Date.now()) =>
  new Date(epochMs + DHAKA_OFFSET_MS).toISOString().slice(0, 16)

/** Local Dhaka hour key, e.g. "2026-11-23T06:00". */
export function dhakaHourKey(epochMs: number = Date.now()): string {
  return dhakaMinuteKey(epochMs).slice(0, 13) + ':00'
}

/** Local Dhaka date key, e.g. "2026-11-23". */
export const dhakaDateKey = (epochMs: number = Date.now()) => dhakaHourKey(epochMs).slice(0, 10)

/** Add hours to a local key. */
export function addHours(ts: string, hours: number): string {
  return addMinutes(ts, hours * 60)
}

export const addMinutes = (ts: string, minutes: number) =>
  new Date(Date.parse(`${ts}:00Z`) + minutes * 60_000).toISOString().slice(0, 16)

/** Add days to a date key. */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}
