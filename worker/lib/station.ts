import type { StationReading } from '../../shared/types'

/** The WAQI reading is only shown while it is recent; an old one would pose as "now". */
export const STATION_MAX_AGE_MS = 6 * 3_600_000

export function freshStation(s: StationReading | null, now = Date.now()): StationReading | null {
  if (!s) return null
  const t = Date.parse(s.time)
  return Number.isFinite(t) && now - t <= STATION_MAX_AGE_MS ? s : null
}
