import { describe, expect, it } from 'vitest'
import { CVD_MATRICES, CVD_TYPES, simulateCvd } from './cvd'

describe('color-vision deficiency simulation', () => {
  it.each(CVD_TYPES)('%s keeps neutrals neutral (rows sum to 1)', (type) => {
    const m = CVD_MATRICES[type]
    for (let row = 0; row < 3; row++) expect(m[row * 3] + m[row * 3 + 1] + m[row * 3 + 2]).toBeCloseTo(1, 5)
    const white = simulateCvd({ r: 1, g: 1, b: 1 }, type)
    expect(white.r).toBeCloseTo(1, 4)
    expect(white.g).toBeCloseTo(1, 4)
    expect(white.b).toBeCloseTo(1, 4)
  })

  it('collapses red and green for protanopia and deuteranopia', () => {
    for (const type of ['protanopia', 'deuteranopia'] as const) {
      const red = simulateCvd({ r: 0.8, g: 0.2, b: 0.2 }, type)
      const green = simulateCvd({ r: 0.2, g: 0.6, b: 0.2 }, type)
      // Red/green difference shrinks drastically compared with the original 0.6 / 0.4 gaps.
      expect(Math.abs(red.r - red.g)).toBeLessThan(0.25)
      expect(Math.abs(green.r - green.g)).toBeLessThan(0.25)
    }
  })

  it('makes achromatopsia fully grey', () => {
    const out = simulateCvd({ r: 0.9, g: 0.3, b: 0.1 }, 'achromatopsia')
    expect(out.r).toBeCloseTo(out.g, 9)
    expect(out.g).toBeCloseTo(out.b, 9)
  })
})
