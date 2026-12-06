import { describe, expect, it } from 'vitest'
import { bestWindows, extremes, planWindows, ramp, scoreHour, verdictFor, type ScoredHour } from '../shared/ride'
import { addHours } from '../shared/time'
import { hour } from './helpers'

const penalty = (h: ReturnType<typeof scoreHour>, id: string) => h.factors.find((f) => f.id === id)!.penalty

describe('ramp', () => {
  const pts: [number, number][] = [[0, 0], [10, 20], [20, 30]]
  it('is flat outside and linear inside', () => {
    expect(ramp(-5, pts)).toBe(0)
    expect(ramp(5, pts)).toBe(10)
    expect(ramp(15, pts)).toBe(25)
    expect(ramp(99, pts)).toBe(30)
  })
})

describe('scoreHour', () => {
  it('gives a clean, mild, dry day 100 / great', () => {
    const r = scoreHour(hour())
    expect(r.score).toBe(100)
    expect(r.verdict).toBe('great')
    expect(r.mask).toBe(false)
    expect(r.factors.every((f) => f.penalty === 0)).toBe(true)
  })

  it('uses PM2.5 of this hour for the air factor', () => {
    // 45.6 ug/m3 -> AQI 126 -> 10 + (26/50)*15 = 17.8
    const r = scoreHour(hour({ pm25: 45.6, aqi: 116 }))
    expect(penalty(r, 'air')).toBe(17.8)
    expect(r.factors[0].value).toBe(126)
    expect(r.mask).toBe(true)
    expect(r.score).toBe(82)
  })

  it('falls back to US AQI when PM2.5 is missing', () => {
    const r = scoreHour(hour({ pm25: null, aqi: 200 }))
    expect(penalty(r, 'air')).toBe(40)
  })

  it('mask flag follows the same input as the air factor', () => {
    // 24 h-average US AQI is high, but this hour's PM2.5 is moderate: no mask, no big penalty
    expect(scoreHour(hour({ aqi: 140, pm25: 30 })).mask).toBe(false)
    expect(scoreHour(hour({ aqi: 90, pm25: 40 })).mask).toBe(true)
    expect(scoreHour(hour({ aqi: 120, pm25: null })).mask).toBe(true)
  })

  it('a typical bad winter morning lands in mask-up territory', () => {
    // PM2.5 95 -> AQI ~178 -> ~33; fog 800 m -> 14; night 6
    const r = scoreHour(hour({ pm25: 95, aqi: 170, vis: 800, is_day: 0, uv: 0 }))
    expect(r.mask).toBe(true)
    expect(r.score).toBeGreaterThanOrEqual(35)
    expect(r.score).toBeLessThan(55)
    expect(r.verdict).toBe('mask')
  })

  it('heavy rain with clean air is caution or avoid, never mask', () => {
    const r = scoreHour(hour({ pprob: 95, precip: 6 }))
    expect(penalty(r, 'rain')).toBe(30) // capped
    expect(r.mask).toBe(false)
    expect(['ok', 'caution']).toContain(r.verdict)
    const worse = scoreHour(hour({ pprob: 95, precip: 6, feels: 41, gust: 60, vis: 1500 }))
    expect(worse.verdict).toBe('avoid')
  })

  it('penalises heat, wind, UV and night as documented', () => {
    expect(penalty(scoreHour(hour({ feels: 38 })), 'heat')).toBe(12)
    expect(penalty(scoreHour(hour({ feels: 10 })), 'heat')).toBe(4)
    expect(penalty(scoreHour(hour({ gust: 50 })), 'wind')).toBe(10)
    expect(penalty(scoreHour(hour({ uv: 8 })), 'uv')).toBe(4)
    expect(penalty(scoreHour(hour({ uv: 8, is_day: 0 })), 'uv')).toBe(0)
    expect(penalty(scoreHour(hour({ is_day: 0 })), 'night')).toBe(6)
    expect(penalty(scoreHour(hour({ vis: 200 })), 'visibility')).toBe(20)
  })

  it('never goes below 0', () => {
    const r = scoreHour(hour({ pm25: 400, pprob: 100, precip: 20, feels: 46, gust: 90, vis: 100, is_day: 0 }))
    expect(r.score).toBe(0)
    expect(r.verdict).toBe('avoid')
  })

  it('score equals 100 minus the sum of shown penalties (rounded)', () => {
    const r = scoreHour(hour({ pm25: 60, pprob: 50, precip: 0.5, feels: 35, gust: 40, vis: 2500, uv: 9 }))
    const sum = r.factors.reduce((s, f) => s + f.penalty, 0)
    expect(r.score).toBe(Math.round(100 - sum))
  })
})

describe('verdictFor', () => {
  it('maps thresholds', () => {
    expect(verdictFor(75, true)).toBe('great')
    expect(verdictFor(74, false)).toBe('ok')
    expect(verdictFor(55, true)).toBe('ok')
    expect(verdictFor(54, true)).toBe('mask')
    expect(verdictFor(54, false)).toBe('caution')
    expect(verdictFor(34, true)).toBe('avoid')
  })
})

const series = (start: string, scores: number[], mask = false): ScoredHour[] =>
  scores.map((score, i) => ({ ts: addHours(start, i), score, mask }))

describe('bestWindows', () => {
  // 06:00 ... 17:00
  const day = [40, 50, 80, 82, 81, 79, 60, 50, 45, 70, 72, 30]

  it('finds the best run and grows it into nearly-as-good neighbours', () => {
    const [w] = bestWindows(series('2026-11-23T06:00', day), { count: 1 })
    expect(w.start).toBe('2026-11-23T08:00')
    expect(w.end).toBe('2026-11-23T11:00')
    expect(w.hours).toBe(4)
    expect(w.avg).toBe(81)
    expect(w.min).toBe(79)
  })

  it('returns non-overlapping windows, best first', () => {
    const ws = bestWindows(series('2026-11-23T06:00', day), { count: 2 })
    expect(ws).toHaveLength(2)
    expect(ws[0].start).toBe('2026-11-23T08:00')
    expect(ws[1].start).toBe('2026-11-23T15:00')
    expect(ws[1].end).toBe('2026-11-23T16:00')
  })

  it('skips quiet hours (23:00-05:00) even when they score best', () => {
    const hs = series('2026-11-23T21:00', [50, 55, 99, 99, 99, 99, 99, 99, 99, 60, 62])
    const ws = bestWindows(hs, { count: 1 })
    expect(ws[0].start).toBe('2026-11-24T05:00')
    for (const w of bestWindows(hs, { count: 3 })) {
      for (let t = w.start; t <= w.end; t = addHours(t, 1)) {
        const h = Number(t.slice(11, 13))
        expect(h >= 5 && h < 23).toBe(true)
      }
    }
  })

  it('does not join hours across a gap in the data', () => {
    const hs = [...series('2026-11-23T08:00', [90]), ...series('2026-11-23T10:00', [90, 50])]
    const ws = bestWindows(hs, { count: 3 })
    expect(ws).toHaveLength(1)
    expect(ws[0].start).toBe('2026-11-23T10:00')
  })

  it('carries the mask flag and handles empty input', () => {
    expect(bestWindows([], {})).toEqual([])
    const ws = bestWindows(series('2026-11-23T08:00', [60, 60, 60], true), { count: 1 })
    expect(ws[0].mask).toBe(true)
  })
})

describe('extremes', () => {
  it('finds best and worst, earliest on ties', () => {
    const { best, worst } = extremes(series('2026-11-23T08:00', [50, 90, 90, 10, 10]))
    expect(best?.ts).toBe('2026-11-23T09:00')
    expect(worst?.ts).toBe('2026-11-23T11:00')
    expect(extremes([])).toEqual({ best: null, worst: null })
  })
})

describe('planWindows', () => {
  const a = '2026-11-23T10:00'
  const b = '2026-11-23T11:00'
  const c = '2026-11-23T12:00'
  const samples = [
    { ts: a, ride: scoreHour(hour({ precip: 4 })) },
    { ts: b, ride: scoreHour(hour({ feels: 38 })) },
    { ts: c, ride: scoreHour(hour()) },
  ]

  it('ranks exact-duration windows by the portion of each forecast hour they use', () => {
    const [best] = planWindows(samples, '2026-11-23T10:37', '2026-11-23T12:11', 40)
    expect(best.start).toBe('2026-11-23T11:31')
    expect(best.endExclusive).toBe('2026-11-23T12:11')
    expect(best.avg).toBe(91)
    expect(best.drivers).toEqual([{ id: 'heat', penalty: 8.7 }])
  })

  it('does not bridge missing forecast hours or offer rides longer than availability', () => {
    expect(planWindows([samples[0], samples[2]], a, '2026-11-23T13:00', 90)).toEqual([])
    expect(planWindows(samples, a, b, 90)).toEqual([])
  })

  it('allows a planned ride during explicitly requested quiet hours', () => {
    const night = '2026-11-23T23:00'
    const [best] = planWindows([{ ts: night, ride: scoreHour(hour({ is_day: 0 })) }], night, '2026-11-24T00:00', 60)
    expect(best.drivers[0]).toEqual({ id: 'night', penalty: 6 })
  })
})
