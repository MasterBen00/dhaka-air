/** One modelled hour for one area, as stored in D1 and served by the API. */
export interface Hour {
  /** Local Dhaka hour, e.g. "2026-11-23T06:00" (UTC+6, no DST). */
  ts: string
  aqi: number | null
  aqi_pm25: number | null
  aqi_pm10: number | null
  aqi_no2: number | null
  aqi_o3: number | null
  aqi_co: number | null
  aqi_so2: number | null
  pm25: number | null
  pm10: number | null
  no2: number | null
  o3: number | null
  co: number | null
  so2: number | null
  temp: number | null
  feels: number | null
  rh: number | null
  pprob: number | null
  precip: number | null
  wind: number | null
  gust: number | null
  uv: number | null
  vis: number | null
  is_day: number | null
  wcode: number | null
}

export interface GridCell {
  aq_lat: number | null
  aq_lon: number | null
  wx_lat: number | null
  wx_lon: number | null
}

/** Optional measured reference (WAQI, US Embassy Dhaka station), only if a token is configured. */
export interface StationReading {
  name: string
  aqi: number
  time: string
  url: string
  attribution: string
}

export interface DashboardPayload {
  area: string
  /** Current local Dhaka hour key. */
  now: string
  /** Epoch ms of the last successful upstream fetch. */
  updatedAt: number | null
  /** Past 24 h + next 48 h, in order. */
  hours: Hour[]
  sun: { date: string; sunrise: string; sunset: string }[]
  grid: GridCell | null
  station: StationReading | null
}

export interface HistoryDay {
  date: string
  avg: number
  max: number
  min: number
  pm25: number | null
  hours: number
}

export interface HistoryPayload {
  area: string
  days: number
  daily: HistoryDay[]
  /** Average AQI by local hour of day (0–23) over the period. */
  byHour: { hour: number; avg: number | null }[]
  firstTs: string | null
  totalHours: number
}

export interface CompareRow {
  area: string
  grid: GridCell | null
  current: Hour | null
  todayMax: number | null
  todayAvg: number | null
}

export interface ComparePayload {
  now: string
  updatedAt: number | null
  rows: CompareRow[]
}
