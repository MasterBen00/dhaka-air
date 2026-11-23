import { describe, expect, it } from 'vitest'
import { freshStation } from '../worker/lib/station'

const reading = (time: string) => ({ name: 'US Embassy', aqi: 160, time, url: 'https://aqicn.org', attribution: 'WAQI' })

describe('freshStation', () => {
  const now = Date.parse('2026-11-23T14:00:00Z')
  it('keeps a recent reading', () => {
    expect(freshStation(reading('2026-11-23T19:00:00+06:00'), now)).not.toBeNull()
  })
  it('drops a reading older than 6 hours', () => {
    expect(freshStation(reading('2026-11-22T19:00:00+06:00'), now)).toBeNull()
  })
  it('drops a reading with no usable time', () => {
    expect(freshStation(reading(''), now)).toBeNull()
    expect(freshStation(null, now)).toBeNull()
  })
})
