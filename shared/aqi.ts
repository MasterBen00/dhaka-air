/** US EPA AQI categories and helpers. Pure functions, unit-tested. */

export type AqiCategoryId = 'good' | 'moderate' | 'usg' | 'unhealthy' | 'very-unhealthy' | 'hazardous'

export interface AqiCategory {
  id: AqiCategoryId
  /** Inclusive upper bound of the category on the AQI scale. */
  max: number
  label: string
  /** Short label for tight spaces. */
  short: string
  /** The official EPA colour (used for legends and the share card). */
  epa: string
}

export const AQI_CATEGORIES: AqiCategory[] = [
  { id: 'good', max: 50, label: 'Good', short: 'Good', epa: '#00e400' },
  { id: 'moderate', max: 100, label: 'Moderate', short: 'Moderate', epa: '#ffff00' },
  { id: 'usg', max: 150, label: 'Unhealthy for Sensitive Groups', short: 'Sensitive', epa: '#ff7e00' },
  { id: 'unhealthy', max: 200, label: 'Unhealthy', short: 'Unhealthy', epa: '#ff0000' },
  { id: 'very-unhealthy', max: 300, label: 'Very Unhealthy', short: 'Very unhealthy', epa: '#8f3f97' },
  { id: 'hazardous', max: Infinity, label: 'Hazardous', short: 'Hazardous', epa: '#7e0023' },
]

/** Category for an AQI value. Values are rounded first (the AQI is an integer scale). */
export function aqiCategory(aqi: number): AqiCategory {
  const v = Math.max(0, Math.round(aqi))
  return AQI_CATEGORIES.find((c) => v <= c.max)!
}

/**
 * PM2.5 (µg/m³) to US AQI with the EPA breakpoints as revised in 2024.
 * Concentrations are truncated to one decimal, as the EPA method specifies.
 * Note: the official AQI uses a 24 h average; applied to a single hour this is an
 * "instant" index, which is what we want for picking riding hours.
 */
const PM25_BREAKPOINTS: [cLo: number, cHi: number, iLo: number, iHi: number][] = [
  [0, 9.0, 0, 50],
  [9.1, 35.4, 51, 100],
  [35.5, 55.4, 101, 150],
  [55.5, 125.4, 151, 200],
  [125.5, 225.4, 201, 300],
  [225.5, 325.4, 301, 500],
]

export function pm25ToAqi(pm25: number): number {
  if (!Number.isFinite(pm25) || pm25 <= 0) return 0
  const c = Math.floor(pm25 * 10) / 10
  for (const [cLo, cHi, iLo, iHi] of PM25_BREAKPOINTS) {
    if (c <= cHi) return Math.round(((iHi - iLo) / (cHi - cLo)) * (Math.max(c, cLo) - cLo) + iLo)
  }
  return 500 // beyond the scale
}

export type PollutantId = 'pm25' | 'pm10' | 'no2' | 'o3' | 'co' | 'so2'

export const POLLUTANTS: { id: PollutantId; label: string; unit: string }[] = [
  { id: 'pm25', label: 'PM2.5', unit: 'µg/m³' },
  { id: 'pm10', label: 'PM10', unit: 'µg/m³' },
  { id: 'no2', label: 'NO₂', unit: 'µg/m³' },
  { id: 'o3', label: 'O₃', unit: 'µg/m³' },
  { id: 'co', label: 'CO', unit: 'µg/m³' },
  { id: 'so2', label: 'SO₂', unit: 'µg/m³' },
]

/** The pollutant whose sub-index is highest (the one that sets the AQI). */
export function mainPollutant(sub: Partial<Record<PollutantId, number | null>>): PollutantId | null {
  let best: PollutantId | null = null
  let bestVal = -1
  for (const p of POLLUTANTS) {
    const v = sub[p.id]
    if (v != null && Number.isFinite(v) && v > bestVal) {
      best = p.id
      bestVal = v
    }
  }
  return best
}
