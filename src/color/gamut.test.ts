import { describe, expect, it } from 'vitest'
import { hexToRgb, oklchToRgb, rgbToOklch } from './convert'
import { deltaEOK, gamutMapSrgb, inP3Gamut, inSrgbGamut } from './gamut'
import type { Oklch } from './types'

const hueDistance = (a: number, b: number): number => Math.abs(((a - b + 540) % 360) - 180)

describe('gamut checks', () => {
  it('accepts every sRGB primary as in gamut', () => {
    for (const hex of ['#ff0000', '#00ff00', '#0000ff', '#ffffff', '#000000']) {
      const rgb = hexToRgb(hex)
      if (!rgb) throw new Error(hex)
      expect(inSrgbGamut(rgbToOklch(rgb))).toBe(true)
    }
  })

  it('classifies a P3-only green', () => {
    const p3Green: Oklch = { l: 0.85, c: 0.33, h: 142.5 }
    expect(inSrgbGamut(p3Green)).toBe(false)
    expect(inP3Gamut(p3Green)).toBe(true)
  })

  it('rejects colors outside both gamuts', () => {
    const wild: Oklch = { l: 0.7, c: 0.45, h: 150 }
    expect(inSrgbGamut(wild)).toBe(false)
    expect(inP3Gamut(wild)).toBe(false)
  })
})

describe('gamutMapSrgb', () => {
  it('leaves in-gamut colors untouched', () => {
    const color: Oklch = { l: 0.6, c: 0.1, h: 200 }
    const mapped = gamutMapSrgb(color)
    const exact = oklchToRgb(color)
    expect(mapped.r).toBeCloseTo(exact.r, 9)
    expect(mapped.g).toBeCloseTo(exact.g, 9)
    expect(mapped.b).toBeCloseTo(exact.b, 9)
  })

  it.each([
    { l: 0.7, c: 0.4, h: 150 },
    { l: 0.5, c: 0.35, h: 300 },
    { l: 0.9, c: 0.3, h: 100 },
    { l: 0.3, c: 0.25, h: 30 },
    { l: 0.62, c: 0.32, h: 260 },
  ])('maps %o into sRGB holding lightness and hue', (color) => {
    const mapped = gamutMapSrgb(color)
    for (const v of [mapped.r, mapped.g, mapped.b]) {
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThanOrEqual(1)
    }
    const result = rgbToOklch(mapped)
    expect(Math.abs(result.l - color.l)).toBeLessThan(0.02)
    expect(hueDistance(result.h, color.h)).toBeLessThan(3)
    expect(result.c).toBeLessThan(color.c)
  })

  it('keeps chroma as high as sRGB allows (within one JND of the boundary)', () => {
    const color: Oklch = { l: 0.7, c: 0.4, h: 150 }
    const result = rgbToOklch(gamutMapSrgb(color))
    // A slightly more chromatic version must already be out of gamut.
    expect(inSrgbGamut({ ...result, c: result.c + 0.02 })).toBe(false)
    expect(deltaEOK(result, { ...color, c: result.c })).toBeLessThan(0.02)
  })

  it('returns white and black at the lightness extremes', () => {
    expect(gamutMapSrgb({ l: 1, c: 0.2, h: 40 })).toEqual({ r: 1, g: 1, b: 1 })
    expect(gamutMapSrgb({ l: 0, c: 0.2, h: 40 })).toEqual({ r: 0, g: 0, b: 0 })
  })
})
