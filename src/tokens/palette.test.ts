import { describe, expect, it } from 'vitest'
import { FIXTURE_OPTIONS, FIXTURE_SEEDS } from './fixtures'
import { buildPalette, harmonizeHue, toTokenName, uniqueNames } from './palette'

const hueDistance = (a: number, b: number): number => Math.abs(((a - b + 540) % 360) - 180)

describe('buildPalette', () => {
  const palette = buildPalette(FIXTURE_SEEDS, FIXTURE_OPTIONS)
  const scale = (name: string) => {
    const found = palette.scales.find((s) => s.name === name)
    if (!found) throw new Error(name)
    return found
  }

  it('orders brand scales, then neutral, then semantics', () => {
    expect(palette.scales.map((s) => s.name)).toEqual(['primary', 'accent', 'neutral', 'success', 'warning', 'danger', 'info'])
  })

  it('tints the neutral scale faintly with the primary hue', () => {
    const neutral = scale('neutral')
    expect(neutral.seed.h).toBeCloseTo(FIXTURE_SEEDS[0].color.h)
    for (const s of neutral.swatches) expect(s.target.c).toBeLessThan(0.04)
  })

  it('gives a grey primary a pure grey neutral', () => {
    const grey = buildPalette([{ name: 'primary', color: { l: 0.5, c: 0, h: 0 } }], FIXTURE_OPTIONS)
    expect(grey.scales.find((s) => s.name === 'neutral')?.seed.c).toBe(0)
  })

  it('keeps semantic hues recognisable', () => {
    const canonical = { success: 150, warning: 80, danger: 27, info: 245 }
    for (const [name, hue] of Object.entries(canonical)) {
      expect(hueDistance(scale(name).seed.h, hue)).toBeLessThanOrEqual(8)
    }
  })

  it('throws without seeds', () => {
    expect(() => buildPalette([], FIXTURE_OPTIONS)).toThrow()
  })
})

describe('harmonizeHue', () => {
  it('leans toward the primary by at most 8°', () => {
    expect(harmonizeHue(150, { l: 0.5, c: 0.1, h: 160 })).toBeCloseTo(151)
    expect(harmonizeHue(150, { l: 0.5, c: 0.1, h: 300 })).toBeCloseTo(158)
    expect(harmonizeHue(27, { l: 0.5, c: 0.1, h: 350 })).toBeCloseTo(23.3)
  })
  it('ignores achromatic primaries', () => {
    expect(harmonizeHue(150, { l: 0.5, c: 0, h: 300 })).toBe(150)
  })
})

describe('names', () => {
  it('slugifies to token-safe names', () => {
    expect(toTokenName('Brand Blue!')).toBe('brand-blue')
    expect(toTokenName('42')).toBe('c-42')
    expect(toTokenName('***')).toBe('color')
  })
  it('deduplicates and avoids generated scale names', () => {
    expect(uniqueNames(['brand', 'Brand', 'neutral', 'danger'])).toEqual(['brand', 'brand-2', 'neutral-2', 'danger-2'])
  })
})
