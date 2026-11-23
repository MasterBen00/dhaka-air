import { describe, expect, it } from 'vitest'
import { aqiCategory, mainPollutant, pm25ToAqi } from '../shared/aqi'

describe('aqiCategory', () => {
  it.each([
    [0, 'good'], [50, 'good'], [51, 'moderate'], [100, 'moderate'], [101, 'usg'], [150, 'usg'],
    [151, 'unhealthy'], [200, 'unhealthy'], [201, 'very-unhealthy'], [300, 'very-unhealthy'],
    [301, 'hazardous'], [999, 'hazardous'],
  ])('AQI %i is %s', (aqi, id) => {
    expect(aqiCategory(aqi).id).toBe(id)
  })
  it('rounds before bucketing and clamps negatives', () => {
    expect(aqiCategory(50.4).id).toBe('good')
    expect(aqiCategory(50.5).id).toBe('moderate')
    expect(aqiCategory(-3).id).toBe('good')
  })
})

describe('pm25ToAqi (EPA 2024 breakpoints)', () => {
  it.each([
    [0, 0], [9.0, 50], [9.1, 51], [35.4, 100], [35.5, 101], [55.4, 150], [55.5, 151],
    [125.4, 200], [125.5, 201], [225.4, 300], [225.5, 301], [325.4, 500], [600, 500],
  ])('%f ug/m3 is AQI %i', (c, aqi) => {
    expect(pm25ToAqi(c)).toBe(aqi)
  })
  it('interpolates inside a band and truncates to 0.1', () => {
    expect(pm25ToAqi(45.6)).toBe(126)
    expect(pm25ToAqi(9.09)).toBe(50) // truncated to 9.0
  })
  it('handles junk', () => {
    expect(pm25ToAqi(Number.NaN)).toBe(0)
    expect(pm25ToAqi(-5)).toBe(0)
  })
})

describe('mainPollutant', () => {
  it('picks the highest sub-index', () => {
    expect(mainPollutant({ pm25: 116, pm10: 40, no2: 22, o3: 1 })).toBe('pm25')
    expect(mainPollutant({ pm25: 20, o3: 80 })).toBe('o3')
  })
  it('ignores nulls and returns null when nothing is known', () => {
    expect(mainPollutant({ pm25: null, pm10: 12 })).toBe('pm10')
    expect(mainPollutant({})).toBeNull()
  })
})
