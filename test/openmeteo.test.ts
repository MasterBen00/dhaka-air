import { describe, expect, it } from 'vitest'
import { AREAS } from '../shared/areas'
import { isTypicalRush } from '../shared/rush'
import { addDays, addHours, dhakaHourKey } from '../shared/time'
import { AQ_VARS, airQualityUrl, asLocations, parseHourly, parseSun, weatherUrl } from '../worker/lib/openmeteo'

describe('open-meteo urls', () => {
  it('asks for every area in one request, in Dhaka time, with no key', () => {
    const u = new URL(airQualityUrl(AREAS, 1, 3))
    expect(u.searchParams.get('latitude')!.split(',')).toHaveLength(AREAS.length)
    expect(u.searchParams.get('timezone')).toBe('Asia/Dhaka')
    expect(u.searchParams.get('hourly')).toContain('us_aqi_pm2_5')
    expect(u.search).not.toContain('key')
    const w = new URL(weatherUrl(AREAS.slice(0, 1), 1, 3))
    expect(w.searchParams.get('daily')).toBe('sunrise,sunset')
  })
})

describe('parsing', () => {
  const loc = {
    latitude: 23.8,
    longitude: 90.4,
    hourly: { time: ['2026-11-23T00:00', '2026-11-23T01:00'], us_aqi: [116, null], pm2_5: [45.6, 47.1] },
    daily: { time: ['2026-11-23'], sunrise: ['2026-11-23T06:13'], sunset: ['2026-11-23T17:13'] },
  }
  it('turns column arrays into rows with nulls for missing values', () => {
    const rows = parseHourly(loc, AQ_VARS)
    expect(rows).toHaveLength(2)
    expect(rows[0]).toMatchObject({ ts: '2026-11-23T00:00', aqi: 116, pm25: 45.6, no2: null })
    expect(rows[1].aqi).toBeNull()
  })
  it('accepts an object or an array, and surfaces API errors', () => {
    expect(asLocations(loc)).toHaveLength(1)
    expect(asLocations([loc, loc])).toHaveLength(2)
    expect(() => asLocations({ error: true, reason: 'Bad coords' })).toThrow('Bad coords')
  })
  it('parses sunrise and sunset', () => {
    expect(parseSun(loc)).toEqual([{ date: '2026-11-23', sunrise: '2026-11-23T06:13', sunset: '2026-11-23T17:13' }])
  })
})

describe('time and rush helpers', () => {
  it('computes Dhaka local keys (UTC+6)', () => {
    expect(dhakaHourKey(Date.UTC(2026, 10, 22, 23, 30))).toBe('2026-11-23T05:00')
    expect(addHours('2026-11-23T23:00', 2)).toBe('2026-11-24T01:00')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })
  it('knows typical rush bands (weekdays, lighter Saturday, none on Friday)', () => {
    expect(isTypicalRush('2026-11-23T09:00')).toBe(true) // Monday
    expect(isTypicalRush('2026-11-23T13:00')).toBe(false)
    expect(isTypicalRush('2026-11-27T09:00')).toBe(false) // Friday
    expect(isTypicalRush('2026-11-28T09:00')).toBe(false) // Saturday morning
    expect(isTypicalRush('2026-11-28T18:00')).toBe(true)
  })
})
