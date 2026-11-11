import { describe, expect, it } from 'vitest'
import { hexToRgb, hslToRgb, oklchToRgb, rgbToHex, rgbToOklch } from './convert'
import type { Oklch } from './types'

const oklchOf = (hex: string): Oklch => {
  const rgb = hexToRgb(hex)
  if (!rgb) throw new Error(`bad hex ${hex}`)
  return rgbToOklch(rgb)
}

describe('sRGB → OKLCH reference values', () => {
  // References: CSS Color 4 sample conversions / Ottosson's published values.
  it.each([
    ['#ffffff', { l: 1, c: 0, h: 0 }],
    ['#000000', { l: 0, c: 0, h: 0 }],
    ['#ff0000', { l: 0.62796, c: 0.25768, h: 29.2339 }],
    ['#00ff00', { l: 0.86644, c: 0.29483, h: 142.4953 }],
    ['#0000ff', { l: 0.45201, c: 0.31321, h: 264.052 }],
    ['#808080', { l: 0.59987, c: 0, h: 0 }],
  ])('%s', (hex, expected) => {
    const { l, c, h } = oklchOf(hex)
    expect(l).toBeCloseTo(expected.l, 4)
    expect(c).toBeCloseTo(expected.c, 4)
    if (expected.c > 0) expect(h).toBeCloseTo(expected.h, 2)
  })
})

describe('round trips', () => {
  const samples = ['#000000', '#ffffff', '#1b7f79', '#d6336c', '#f5c518', '#3a0ca3', '#7f7f7f', '#010203', '#fefdfc']

  it.each(samples)('hex → OKLCH → hex is lossless for %s', (hex) => {
    expect(rgbToHex(oklchToRgb(oklchOf(hex)))).toBe(hex)
  })

  it('preserves channels to 1e-6 (published matrices are 10-digit approximations)', () => {
    const rgb = { r: 0.12, g: 0.56, b: 0.91 }
    const back = oklchToRgb(rgbToOklch(rgb))
    expect(back.r).toBeCloseTo(rgb.r, 6)
    expect(back.g).toBeCloseTo(rgb.g, 6)
    expect(back.b).toBeCloseTo(rgb.b, 6)
  })
})

describe('hex and HSL helpers', () => {
  it('expands shorthand hex', () => {
    expect(hexToRgb('#f80')).toEqual(hexToRgb('#ff8800'))
    expect(hexToRgb('nope')).toBeNull()
  })

  it('converts HSL', () => {
    expect(rgbToHex(hslToRgb(0, 1, 0.5))).toBe('#ff0000')
    expect(rgbToHex(hslToRgb(120, 1, 0.25))).toBe('#008000')
    expect(rgbToHex(hslToRgb(-120, 1, 0.5))).toBe('#0000ff')
  })

  it('clamps out-of-range channels when formatting', () => {
    expect(rgbToHex({ r: 1.2, g: -0.1, b: 0.5 })).toBe('#ff0080')
  })
})
