import { describe, expect, it } from 'vitest'
import { inMorningWindow, morningHour, morningMessage } from '../worker/lib/morning'
import { hour } from './helpers'

const NOW = '2026-12-23T07:00'
const at = (h: number, p = {}) => hour({ ts: `2026-12-23T${String(h).padStart(2, '0')}:00`, ...p })

describe('morning window', () => {
  it('defaults to 07 and ignores bad settings', () => {
    expect([undefined, '', ' ', 'x', '24', '-1', '6.5'].map(morningHour)).toEqual([7, 7, 7, 7, 7, 7, 7])
    expect([morningHour('0'), morningHour('09'), morningHour('23')]).toEqual([0, 9, 23])
  })
  it('opens at the hour and closes four hours later', () => {
    expect(['06', '07', '10', '11', '19'].map((h) => inMorningWindow(`2026-12-23T${h}:00`, 7))).toEqual([false, true, true, false, false])
  })
})

describe('morningMessage', () => {
  it('gives the current score and the best window left today', () => {
    const hours = [at(5), at(6), at(7, { pm25: 90 }), at(8, { pm25: 90 }), at(9, { pm25: 90 }), at(15), at(16), at(17, { pm25: 90 }), { ...at(8), ts: '2026-12-24T08:00' }]
    const text = morningMessage(hours, NOW, 'https://air.example/?a=1&b=2')!
    expect(text).toMatch(/^<b>Ride score at 7 AM: \d+\/100 · /)
    expect(text).toContain('Dhaka · Wednesday')
    expect(text).toContain('Best window today: 3 PM – 5 PM (average 100)')
    expect(text).toContain('N95 mask recommended')
    expect(text).toContain('feels like 27°C · rain 0%')
    expect(text).toContain('href="https://air.example/?a=1&amp;b=2"')
  })
  it('says so when no window is left', () => {
    expect(morningMessage([at(7)], NOW)).toContain('No riding window left today.')
  })
  it('is null when this hour is missing or incomplete', () => {
    expect(morningMessage([at(8), at(9)], NOW)).toBeNull()
    expect(morningMessage([at(7, { pm25: null, aqi: null }), at(8)], NOW)).toBeNull()
    expect(morningMessage([at(7, { feels: null, temp: null }), at(8)], NOW)).toBeNull()
  })
})
