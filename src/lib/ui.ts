import { aqiCategory, type AqiCategoryId } from '../../shared/aqi'
import { findArea } from '../../shared/areas'
import type { Verdict } from '../../shared/ride'
import { lang, type I18nKey } from './i18n'

/** CSS colour (theme-aware token) for an AQI value. */
export const aqiColor = (aqi: number | null | undefined) => (aqi == null ? 'var(--c-nodata)' : `var(--aqi-${aqiCategory(aqi).id})`)
export const catColor = (id: AqiCategoryId) => `var(--aqi-${id})`

/** Ride verdict colours reuse the AQI scale so the whole app speaks one colour language. */
export const VERDICT_COLOR: Record<Verdict, string> = {
  great: 'var(--aqi-good)',
  ok: 'var(--aqi-moderate)',
  mask: 'var(--aqi-usg)',
  caution: 'var(--aqi-usg)',
  avoid: 'var(--aqi-unhealthy)',
}
export const scoreColor = (score: number) =>
  score >= 75 ? 'var(--aqi-good)' : score >= 55 ? 'var(--aqi-moderate)' : score >= 35 ? 'var(--aqi-usg)' : 'var(--aqi-unhealthy)'

export type WeatherKind = 'clear' | 'mostly-clear' | 'partly' | 'overcast' | 'fog' | 'drizzle' | 'rain' | 'heavy-rain' | 'showers' | 'storm' | 'unknown'

/** WMO weather code → our coarse kind. */
export function weatherKind(code: number | null | undefined): WeatherKind {
  if (code == null) return 'unknown'
  if (code === 0) return 'clear'
  if (code === 1) return 'mostly-clear'
  if (code === 2) return 'partly'
  if (code === 3) return 'overcast'
  if (code === 45 || code === 48) return 'fog'
  if (code >= 51 && code <= 57) return 'drizzle'
  if (code === 65 || code === 67) return 'heavy-rain'
  if (code >= 61 && code <= 67) return 'rain'
  if (code >= 80 && code <= 82) return 'showers'
  if (code >= 95) return 'storm'
  return 'unknown'
}
export const weatherKey = (code: number | null | undefined) => `wcode.${weatherKind(code)}` as I18nKey

export const areaName = (id: string) => {
  const a = findArea(id)
  return a ? (lang.value === 'bn' ? a.bn : a.name) : id
}
