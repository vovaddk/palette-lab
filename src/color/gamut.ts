import { clampRgb, linearSrgbToLinearP3, oklchToLinearSrgb, oklchToOklab, oklchToRgb, rgbToOklch } from './convert'
import type { Oklch, Rgb } from './types'

// Tolerance for float noise, e.g. a hex color round-tripped through OKLCH.
const GAMUT_EPS = 1e-6

const inUnitCube = ({ r, g, b }: Rgb): boolean =>
  [r, g, b].every((v) => v >= -GAMUT_EPS && v <= 1 + GAMUT_EPS)

export const inSrgbGamut = (lch: Oklch): boolean => inUnitCube(oklchToLinearSrgb(lch))

export const inP3Gamut = (lch: Oklch): boolean => inUnitCube(linearSrgbToLinearP3(oklchToLinearSrgb(lch)))

/** Euclidean distance in OKLab (ΔEOK). */
export function deltaEOK(x: Oklch, y: Oklch): number {
  const a = oklchToOklab(x)
  const b = oklchToOklab(y)
  return Math.hypot(a.l - b.l, a.a - b.a, a.b - b.b)
}

const clip = (lch: Oklch): Rgb => clampRgb(oklchToRgb(lch))

const JND = 0.02
const EPSILON = 0.0001

/**
 * CSS Color 4 gamut mapping: binary-search chroma in OKLCH (hue and lightness held),
 * accepting a clipped result once it is within one just-noticeable difference.
 * Returns gamma-encoded sRGB in 0–1.
 */
export function gamutMapSrgb(origin: Oklch): Rgb {
  if (origin.l >= 1) return { r: 1, g: 1, b: 1 }
  if (origin.l <= 0) return { r: 0, g: 0, b: 0 }
  if (inSrgbGamut(origin)) return clip(origin)

  let current = origin
  if (deltaEOK(rgbToOklch(clip(current)), current) < JND) return clip(current)

  let min = 0
  let max = origin.c
  let minInGamut = true
  while (max - min > EPSILON) {
    const chroma = (min + max) / 2
    current = { ...current, c: chroma }
    if (minInGamut && inSrgbGamut(current)) {
      min = chroma
      continue
    }
    const clipped = clip(current)
    const error = deltaEOK(rgbToOklch(clipped), current)
    if (error < JND) {
      if (JND - error < EPSILON) return clipped
      minInGamut = false
      min = chroma
    } else {
      max = chroma
    }
  }
  return clip(current)
}
