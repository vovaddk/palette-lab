import { describe, expect, it } from 'vitest'
import { apcaContrast, apcaLevel, nearestPassing, wcagContrast, wcagGrades } from './contrast'
import { hexToRgb } from './convert'
import type { Rgb } from './types'

const rgb = (hex: string): Rgb => {
  const value = hexToRgb(hex)
  if (!value) throw new Error(hex)
  return value
}

describe('WCAG 2.x contrast', () => {
  it.each([
    ['#000000', '#ffffff', 21],
    ['#ffffff', '#ffffff', 1],
    ['#767676', '#ffffff', 4.54],
    ['#777777', '#ffffff', 4.48],
    ['#0000ff', '#ffffff', 8.59],
    ['#ff0000', '#ffffff', 4],
  ])('%s on %s ≈ %f', (fg, bg, expected) => {
    expect(wcagContrast(rgb(fg), rgb(bg))).toBeCloseTo(expected, 2)
  })

  it('is symmetric', () => {
    expect(wcagContrast(rgb('#1b7f79'), rgb('#fafafa'))).toBe(wcagContrast(rgb('#fafafa'), rgb('#1b7f79')))
  })

  it('grades without rounding up', () => {
    expect(wcagGrades(4.49)).toEqual({ aa: false, aaLarge: true, aaa: false, aaaLarge: false })
    expect(wcagGrades(4.5)).toEqual({ aa: true, aaLarge: true, aaa: false, aaaLarge: true })
    expect(wcagGrades(7)).toEqual({ aa: true, aaLarge: true, aaa: true, aaaLarge: true })
    expect(wcagGrades(2.9).aaLarge).toBe(false)
  })
})

describe('APCA (0.0.98G-4g)', () => {
  // Reference values from the apca-w3 test suite.
  it.each([
    ['#000000', '#ffffff', 106.04],
    ['#ffffff', '#000000', -107.88],
    ['#888888', '#ffffff', 63.06],
    ['#ffffff', '#888888', -68.54],
    ['#000000', '#aaaaaa', 58.15],
    ['#aaaaaa', '#000000', -56.24],
  ])('text %s on %s → Lc %f', (text, bg, expected) => {
    expect(apcaContrast(rgb(text), rgb(bg))).toBeCloseTo(expected, 1)
  })

  it('is polarity-aware, not symmetric', () => {
    expect(apcaContrast(rgb('#ffffff'), rgb('#888888'))).not.toBeCloseTo(-apcaContrast(rgb('#888888'), rgb('#ffffff')), 1)
  })

  it('returns 0 for identical and near-identical colors', () => {
    expect(apcaContrast(rgb('#777777'), rgb('#777777'))).toBe(0)
    expect(apcaContrast(rgb('#f0f0f0'), rgb('#f4f4f4'))).toBe(0)
  })

  it('labels readability levels by magnitude', () => {
    expect(apcaLevel(106)).toBe('Preferred body text')
    expect(apcaLevel(-76)).toBe('Body text')
    expect(apcaLevel(47)).toBe('Headlines, large text')
    expect(apcaLevel(5)).toBe('Not readable')
  })
})

describe('nearestPassing', () => {
  const passing = new Set([2, 7])
  it('returns the start index when it already passes', () => {
    expect(nearestPassing(11, 7, (i) => passing.has(i))).toBe(7)
  })
  it('searches outward and prefers the nearer index', () => {
    expect(nearestPassing(11, 5, (i) => passing.has(i))).toBe(7)
    expect(nearestPassing(11, 4, (i) => passing.has(i))).toBe(2)
  })
  it('breaks ties toward the lower index', () => {
    expect(nearestPassing(11, 1, (i) => i === 0 || i === 2)).toBe(0)
  })
  it('returns null when nothing passes', () => {
    expect(nearestPassing(11, 5, () => false)).toBeNull()
  })
})
