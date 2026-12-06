/**
 * "Should I ride today?" — a transparent 0–100 score for motorbike riders.
 *
 * score = clamp(100 − Σ penalties, 0, 100)
 *
 * Every penalty is a piecewise-linear function of one modelled value, so it can be
 * shown on the About page exactly as computed here. Pure functions, unit-tested.
 */
import { pm25ToAqi } from './aqi'
import { addMinutes } from './time'
import type { Hour } from './types'

export type FactorId = 'air' | 'rain' | 'heat' | 'wind' | 'visibility' | 'uv' | 'night'
export type Verdict = 'great' | 'ok' | 'mask' | 'caution' | 'avoid'

export interface Factor {
  id: FactorId
  /** Points taken off the score (0…max). */
  penalty: number
  /** Largest possible penalty for this factor. */
  max: number
  /** The input the penalty was computed from (AQI, %, °C, km/h, m, index), for display. */
  value: number | null
  /** Secondary input (rain: mm in the hour; air: PM2.5 µg/m³). */
  extra?: number | null
}

export interface RideScore {
  score: number
  verdict: Verdict
  /** N95 recommended: this hour's PM2.5 maps to an AQI above 100 (unhealthy for sensitive groups). */
  mask: boolean
  factors: Factor[]
}

/** Piecewise-linear interpolation through sorted [x, y] points, flat outside the ends. */
export function ramp(x: number, points: [number, number][]): number {
  if (x <= points[0][0]) return points[0][1]
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i]
    if (x <= x1) {
      const [x0, y0] = points[i - 1]
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
    }
  }
  return points[points.length - 1][1]
}

/** The curves, exported so the About page renders the very same numbers. */
export const CURVES = {
  /** AQI from this hour's PM2.5 (falls back to the US AQI if PM2.5 is missing). */
  air: [[50, 0], [100, 10], [150, 25], [200, 40], [300, 55], [400, 60]] as [number, number][],
  /** Rain probability %. */
  rainProb: [[20, 0], [100, 15]] as [number, number][],
  /** Rain amount mm in the hour. */
  rainAmount: [[0.2, 0], [1, 8], [4, 20], [10, 30]] as [number, number][],
  /** Feels-like °C (hot side). */
  heat: [[32, 0], [38, 12], [44, 20]] as [number, number][],
  /** Feels-like °C (cold side; rare in Dhaka). */
  cold: [[8, 6], [14, 0]] as [number, number][],
  /** Wind gust km/h. */
  wind: [[30, 0], [50, 10], [70, 15]] as [number, number][],
  /** Visibility m (winter fog and haze). */
  visibility: [[200, 20], [1000, 12], [3000, 4], [5000, 0]] as [number, number][],
  /** UV index, daytime only. */
  uv: [[6, 0], [8, 4], [11, 8]] as [number, number][],
}

export const MAX_PENALTY: Record<FactorId, number> = {
  air: 60,
  rain: 30,
  heat: 20,
  wind: 15,
  visibility: 20,
  uv: 8,
  night: 6,
}

export const VERDICT_THRESHOLDS = { great: 75, ok: 55, careful: 35 } as const

const round1 = (n: number) => Math.round(n * 10) / 10

export function scoreHour(h: Hour): RideScore {
  const pmAqi = h.pm25 != null ? pm25ToAqi(h.pm25) : null
  const airValue = pmAqi ?? h.aqi
  const air = airValue != null ? ramp(airValue, CURVES.air) : 0

  const p = h.pprob ?? 0
  const mm = h.precip ?? 0
  const rain = Math.min(MAX_PENALTY.rain, ramp(p, CURVES.rainProb) + ramp(mm, CURVES.rainAmount))

  const fl = h.feels ?? h.temp
  const heat = fl == null ? 0 : fl >= 14 ? ramp(fl, CURVES.heat) : ramp(fl, CURVES.cold)

  const gust = h.gust ?? (h.wind != null ? h.wind * 1.5 : null)
  const wind = gust != null ? ramp(gust, CURVES.wind) : 0

  const visibility = h.vis != null ? ramp(h.vis, CURVES.visibility) : 0

  const isNight = h.is_day === 0
  const uv = !isNight && h.uv != null ? ramp(h.uv, CURVES.uv) : 0
  const night = isNight ? MAX_PENALTY.night : 0

  const factors: Factor[] = [
    { id: 'air', penalty: round1(air), max: MAX_PENALTY.air, value: airValue, extra: h.pm25 },
    { id: 'rain', penalty: round1(rain), max: MAX_PENALTY.rain, value: h.pprob, extra: h.precip },
    { id: 'heat', penalty: round1(heat), max: MAX_PENALTY.heat, value: fl },
    { id: 'wind', penalty: round1(wind), max: MAX_PENALTY.wind, value: gust },
    { id: 'visibility', penalty: round1(visibility), max: MAX_PENALTY.visibility, value: h.vis },
    { id: 'uv', penalty: round1(uv), max: MAX_PENALTY.uv, value: h.uv },
    { id: 'night', penalty: night, max: MAX_PENALTY.night, value: h.is_day },
  ]
  const total = factors.reduce((s, f) => s + f.penalty, 0)
  const score = Math.max(0, Math.min(100, Math.round(100 - total)))
  // Same input as the air factor, so the flag and the score never disagree.
  const mask = (airValue ?? 0) > 100
  return { score, verdict: verdictFor(score, mask), mask, factors }
}

/**
 * ≥75 great · 55–74 ok · 35–54 "mask up" when the air is the problem, otherwise
 * "caution" (rain, heat, fog…) · below 35 avoid.
 */
export function verdictFor(score: number, mask: boolean): Verdict {
  if (score >= VERDICT_THRESHOLDS.great) return 'great'
  if (score >= VERDICT_THRESHOLDS.ok) return 'ok'
  if (score >= VERDICT_THRESHOLDS.careful) return mask ? 'mask' : 'caution'
  return 'avoid'
}

export interface ScoredHour {
  ts: string
  score: number
  mask: boolean
}

export interface RideWindow {
  start: string
  /** Last hour included (the window ends at end + 1 h). */
  end: string
  endExclusive: string
  hours: number
  avg: number
  min: number
  mask: boolean
}

export interface WindowOptions {
  /** Windows to return (best first). */
  count?: number
  minHours?: number
  maxHours?: number
  intervalMinutes?: number
  /** Local hours never suggested (late night): [from, to) wrapping midnight. */
  quietFrom?: number
  quietTo?: number
}

const hourOf = (ts: string) => Number(ts.slice(11, 13))

/**
 * Best riding windows: the highest-scoring non-overlapping runs of consecutive hours,
 * skipping quiet hours (default 23:00–05:00). Seeds are `minHours`-long windows chosen
 * greedily by average score; each then grows (up to `maxHours`) into neighbouring hours
 * that are nearly as good (within 5 points of the seed's average).
 */
export function bestWindows(hours: ScoredHour[], opts: WindowOptions = {}): RideWindow[] {
  const { count = 3, minHours = 2, maxHours = 4, quietFrom = 23, quietTo = 5, intervalMinutes = 60 } = opts
  const minSlots = Math.round(minHours * 60 / intervalMinutes)
  const maxSlots = Math.round(maxHours * 60 / intervalMinutes)
  const quiet = (ts: string) => {
    const h = hourOf(ts)
    return quietFrom > quietTo ? h >= quietFrom || h < quietTo : h >= quietFrom && h < quietTo
  }
  const ok = hours.map((h) => !quiet(h.ts))
  const contiguous = hours.map((h, i) => i > 0 && addMinutes(hours[i - 1].ts, intervalMinutes) === h.ts)

  // All candidate seeds.
  const seeds: { i: number; avg: number }[] = []
  let runStart = 0
  const sums = [0]
  for (const [i, sample] of hours.entries()) {
    sums.push(sums[i] + sample.score)
    if (!ok[i]) {
      runStart = i + 1
      continue
    }
    if (!contiguous[i]) runStart = i
    const start = i + 1 - minSlots
    if (start >= runStart) seeds.push({ i: start, avg: (sums[i + 1] - sums[start]) / minSlots })
  }
  seeds.sort((a, b) => b.avg - a.avg || a.i - b.i)

  const taken = new Array<boolean>(hours.length).fill(false)
  const picked: [number, number][] = []
  for (const s of seeds) {
    if (picked.length >= count) break
    let a = s.i
    let b = s.i + minSlots - 1
    let free = true
    for (let k = a; k <= b; k++) if (taken[k]) free = false
    if (!free) continue
    const good = (k: number) => k >= 0 && k < hours.length && ok[k] && !taken[k] && hours[k].score >= s.avg - 5
    while (b - a + 1 < maxSlots) {
      const right = good(b + 1) && contiguous[b + 1] ? hours[b + 1].score : -1
      const left = good(a - 1) && contiguous[a] ? hours[a - 1].score : -1
      if (right < 0 && left < 0) break
      if (right >= left) b++
      else a--
    }
    for (let k = a; k <= b; k++) taken[k] = true
    picked.push([a, b])
  }

  return picked.map(([a, b]) => {
    const slice = hours.slice(a, b + 1)
    const scores = slice.map((h) => h.score)
    return {
      start: hours[a].ts,
      end: hours[b].ts,
      endExclusive: addMinutes(hours[b].ts, intervalMinutes),
      hours: slice.length * intervalMinutes / 60,
      avg: Math.round(scores.reduce((s, x) => s + x, 0) / slice.length),
      min: Math.min(...scores),
      mask: slice.some((h) => h.mask),
    }
  })
}

interface RideForecastHour {
  ts: string
  ride: RideScore
}

export function windowDrivers(window: RideWindow, forecast: RideForecastHour[]) {
  const from = Date.parse(`${window.start}:00Z`)
  const to = Date.parse(`${window.endExclusive}:00Z`)
  const totals = new Map<FactorId, number>()
  for (const { ts, ride } of forecast) {
    const hourStart = Date.parse(`${ts}:00Z`)
    const covered = Math.min(to, hourStart + 3_600_000) - Math.max(from, hourStart)
    if (covered <= 0) continue
    for (const { id, penalty } of ride.factors) {
      totals.set(id, (totals.get(id) ?? 0) + penalty * covered / (to - from))
    }
  }
  return [...totals].map(([id, penalty]) => ({ id, penalty: round1(penalty) }))
    .filter(({ penalty }) => penalty > 0)
    .sort((a, b) => b.penalty - a.penalty)
}

export function planWindows(forecast: RideForecastHour[], from: string, to: string, minutes: number) {
  if (!Number.isSafeInteger(minutes) || minutes < 1 || from >= to) return []
  const slots = forecast.flatMap(({ ts, ride }) => {
    const start = Date.parse(`${ts}:00Z`)
    return Array.from({ length: 60 }, (_, i) => new Date(start + i * 60_000).toISOString().slice(0, 16))
      .filter((slot) => slot >= from && slot < to)
      .map((slot) => ({ ts: slot, score: ride.score, mask: ride.mask }))
  })
  const windows = bestWindows(slots, {
    minHours: minutes / 60, maxHours: minutes / 60, intervalMinutes: 1, quietFrom: 0, quietTo: 0,
  })
  return windows.map((window) => ({ ...window, drivers: windowDrivers(window, forecast) }))
}

/** Best and worst single hours (ties go to the earliest). */
export function extremes(hours: ScoredHour[]): { best: ScoredHour | null; worst: ScoredHour | null } {
  let best: ScoredHour | null = null
  let worst: ScoredHour | null = null
  for (const h of hours) {
    if (!best || h.score > best.score) best = h
    if (!worst || h.score < worst.score) worst = h
  }
  return { best, worst }
}
