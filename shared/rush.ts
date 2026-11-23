/**
 * A STATIC guide to Dhaka's commonly known rush hours. This is not live traffic:
 * there is no free live traffic feed for Dhaka, so we never present this as one.
 * Weekdays are Sunday–Thursday; Friday (and for many offices Saturday) is the weekend.
 */
export interface RushBand {
  from: number // local hour, inclusive
  to: number // local hour, exclusive
}

export const WEEKDAY_RUSH: RushBand[] = [
  { from: 8, to: 11 },
  { from: 17, to: 21 },
]
export const SATURDAY_RUSH: RushBand[] = [{ from: 17, to: 20 }]

/** Day of week (0 = Sunday) for a local "YYYY-MM-DDTHH:mm" key. */
export const dayOfWeek = (ts: string) => new Date(`${ts.slice(0, 10)}T00:00:00Z`).getUTCDay()

export function rushBandsFor(ts: string): RushBand[] {
  const d = dayOfWeek(ts)
  if (d === 5) return [] // Friday
  if (d === 6) return SATURDAY_RUSH
  return WEEKDAY_RUSH
}

/** Is this local hour inside a typical rush band? */
export function isTypicalRush(ts: string): boolean {
  const h = Number(ts.slice(11, 13))
  return rushBandsFor(ts).some((b) => h >= b.from && h < b.to)
}
