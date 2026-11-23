import type { Hour } from '../shared/types'

export function hour(p: Partial<Hour> = {}): Hour {
  return {
    ts: '2026-11-23T10:00',
    aqi: 30, aqi_pm25: 30, aqi_pm10: 10, aqi_no2: 5, aqi_o3: 5, aqi_co: 2, aqi_so2: 1,
    pm25: 5, pm10: 10, no2: 5, o3: 20, co: 200, so2: 2,
    temp: 26, feels: 27, rh: 60, pprob: 0, precip: 0, wind: 8, gust: 15, uv: 3, vis: 20000, is_day: 1, wcode: 0,
    ...p,
  }
}
