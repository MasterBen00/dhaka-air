/**
 * Open-Meteo request builders and response parsers (pure, unit-testable).
 * Both APIs are free, keyless and CC BY 4.0. One request covers all areas: Open-Meteo
 * accepts comma-separated coordinates and then answers with an array, one per location.
 */
import type { Area } from '../../shared/areas'

export const AQ_BASE = 'https://air-quality-api.open-meteo.com/v1/air-quality'
export const WX_BASE = 'https://api.open-meteo.com/v1/forecast'

/** Open-Meteo hourly variable → our column. */
export const AQ_VARS = {
  us_aqi: 'aqi',
  us_aqi_pm2_5: 'aqi_pm25',
  us_aqi_pm10: 'aqi_pm10',
  us_aqi_nitrogen_dioxide: 'aqi_no2',
  us_aqi_ozone: 'aqi_o3',
  us_aqi_carbon_monoxide: 'aqi_co',
  us_aqi_sulphur_dioxide: 'aqi_so2',
  pm2_5: 'pm25',
  pm10: 'pm10',
  nitrogen_dioxide: 'no2',
  ozone: 'o3',
  carbon_monoxide: 'co',
  sulphur_dioxide: 'so2',
} as const

export const WX_VARS = {
  temperature_2m: 'temp',
  apparent_temperature: 'feels',
  relative_humidity_2m: 'rh',
  precipitation_probability: 'pprob',
  precipitation: 'precip',
  wind_speed_10m: 'wind',
  wind_gusts_10m: 'gust',
  uv_index: 'uv',
  visibility: 'vis',
  is_day: 'is_day',
  weather_code: 'wcode',
} as const

export type AqColumn = (typeof AQ_VARS)[keyof typeof AQ_VARS]
export type WxColumn = (typeof WX_VARS)[keyof typeof WX_VARS]
export const AQ_COLUMNS = Object.values(AQ_VARS) as AqColumn[]
export const WX_COLUMNS = Object.values(WX_VARS) as WxColumn[]

const coords = (areas: Area[]) => ({
  latitude: areas.map((a) => a.lat.toFixed(4)).join(','),
  longitude: areas.map((a) => a.lon.toFixed(4)).join(','),
})

export function airQualityUrl(areas: Area[], pastDays: number, forecastDays: number): string {
  const q = new URLSearchParams({
    ...coords(areas),
    hourly: Object.keys(AQ_VARS).join(','),
    timezone: 'Asia/Dhaka',
    past_days: String(pastDays),
    forecast_days: String(forecastDays),
  })
  return `${AQ_BASE}?${q}`
}

export function weatherUrl(areas: Area[], pastDays: number, forecastDays: number): string {
  const q = new URLSearchParams({
    ...coords(areas),
    hourly: Object.keys(WX_VARS).join(','),
    daily: 'sunrise,sunset',
    timezone: 'Asia/Dhaka',
    past_days: String(pastDays),
    forecast_days: String(forecastDays),
  })
  return `${WX_BASE}?${q}`
}

interface OmLocation {
  latitude: number
  longitude: number
  hourly?: { time: string[] } & Record<string, (number | null)[] | string[]>
  daily?: { time: string[]; sunrise?: string[]; sunset?: string[] }
}

/** A single location response comes back as an object, several as an array. */
export function asLocations(json: unknown): OmLocation[] {
  if (Array.isArray(json)) return json as OmLocation[]
  if (json && typeof json === 'object' && 'latitude' in json) return [json as OmLocation]
  const reason = json && typeof json === 'object' && 'reason' in json ? String((json as { reason: unknown }).reason) : 'unexpected response'
  throw new Error(`Open-Meteo: ${reason}`)
}

export type ParsedRow<C extends string> = { ts: string } & Record<C, number | null>

/** Turn Open-Meteo's column arrays into rows keyed by local hour. */
export function parseHourly<C extends string>(loc: OmLocation, vars: Record<string, C>): ParsedRow<C>[] {
  const h = loc.hourly
  if (!h?.time) return []
  return h.time.map((ts, i) => {
    const row = { ts } as ParsedRow<C>
    for (const [omName, col] of Object.entries(vars)) {
      const v = (h[omName] as (number | null)[] | undefined)?.[i]
      ;(row as Record<string, number | null | string>)[col] = typeof v === 'number' && Number.isFinite(v) ? v : null
    }
    return row
  })
}

export function parseSun(loc: OmLocation): { date: string; sunrise: string; sunset: string }[] {
  const d = loc.daily
  if (!d?.time || !d.sunrise || !d.sunset) return []
  return d.time
    .map((date, i) => ({ date, sunrise: d.sunrise![i], sunset: d.sunset![i] }))
    .filter((r) => r.sunrise && r.sunset)
}
