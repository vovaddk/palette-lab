import { describe, expect, it } from 'vitest'
import { hexToRgb, rgbToOklch } from './convert'
import { baseLightness, generateScale, L_MAX, L_MIN, STEPS, type ScaleOptions } from './scale'
import type { Oklch } from './types'

const seedOf = (hex: string): Oklch => {
  const rgb = hexToRgb(hex)
  if (!rgb) throw new Error(hex)
  return rgbToOklch(rgb)
}

const LINEAR: ScaleOptions = { lightnessEase: 0, chromaTaper: 0.5, hueShift: 0 }

describe('baseLightness', () => {
  it('spans L_MAX to L_MIN', () => {
    const curve = baseLightness(0)
    expect(curve).toHaveLength(11)
    expect(curve[0]).toBeCloseTo(L_MAX)
    expect(curve[10]).toBeCloseTo(L_MIN)
  })

  it('positive ease keeps mid steps lighter', () => {
    expect(baseLightness(1)[5]).toBeGreaterThan(baseLightness(0)[5])
    expect(baseLightness(-1)[5]).toBeLessThan(baseLightness(0)[5])
  })
})

describe('generateScale', () => {
  const seeds = ['#1b7f79', '#d6336c', '#f5c518', '#111111', '#fafafa', '#3a0ca3', '#808080']
  const optionSets: ScaleOptions[] = [
    LINEAR,
    { lightnessEase: 1, chromaTaper: 0, hueShift: 40 },
    { lightnessEase: -1, chromaTaper: 1, hueShift: -60 },
  ]

  it('produces the 11 named steps', () => {
    expect(generateScale('x', seedOf('#1b7f79'), LINEAR).swatches.map((s) => s.step)).toEqual([...STEPS])
  })

  it.each(seeds)('lightness strictly decreases for %s under every option set', (hex) => {
    for (const options of optionSets) {
      const { swatches } = generateScale('x', seedOf(hex), options)
      for (let i = 1; i < swatches.length; i++) {
        expect(swatches[i].oklch.l).toBeLessThan(swatches[i - 1].oklch.l)
      }
    }
  })

  it.each(seeds)('places in-gamut seed %s exactly on its anchor step', (hex) => {
    const scale = generateScale('x', seedOf(hex), LINEAR)
    expect(scale.swatches[scale.anchor].hex).toBe(hex)
  })

  it('anchors mid-lightness seeds near the middle', () => {
    expect(generateScale('x', { l: 0.59, c: 0.1, h: 200 }, LINEAR).anchor).toBe(5)
    expect(generateScale('x', { l: 0.975, c: 0.05, h: 90 }, LINEAR).anchor).toBe(0)
  })

  it('maps every swatch into sRGB and flags clipped targets', () => {
    const vivid = generateScale('x', { l: 0.85, c: 0.33, h: 142.5 }, LINEAR)
    for (const s of vivid.swatches) {
      for (const v of [s.rgb.r, s.rgb.g, s.rgb.b]) {
        expect(v).toBeGreaterThanOrEqual(0)
        expect(v).toBeLessThanOrEqual(1)
      }
    }
    expect(vivid.swatches[vivid.anchor].clipped).toBe(true)
    expect(vivid.swatches[vivid.anchor].inP3).toBe(true)
    expect(generateScale('x', { l: 0.6, c: 0.005, h: 0 }, LINEAR).swatches.some((s) => s.clipped)).toBe(false)
  })

  it('tapers chroma toward the ends', () => {
    const { swatches, anchor } = generateScale('x', { l: 0.6, c: 0.1, h: 250 }, { ...LINEAR, chromaTaper: 1 })
    expect(swatches[0].target.c).toBeLessThan(swatches[anchor].target.c)
    expect(swatches[10].target.c).toBeLessThan(swatches[anchor].target.c)
  })

  it('rotates hue by hueShift between the 50 and 950 steps', () => {
    const { swatches } = generateScale('x', { l: 0.6, c: 0.1, h: 250 }, { ...LINEAR, hueShift: 30 })
    expect(swatches[10].target.h - swatches[0].target.h).toBeCloseTo(30)
  })
})
