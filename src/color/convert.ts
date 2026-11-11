import type { Oklab, Oklch, Rgb } from './types'

// sRGB transfer function (IEC 61966-2-1), extended symmetrically for negative values.
const toLinear = (v: number): number => {
  const a = Math.abs(v)
  return a <= 0.04045 ? v / 12.92 : Math.sign(v) * ((a + 0.055) / 1.055) ** 2.4
}

const toGamma = (v: number): number => {
  const a = Math.abs(v)
  return a <= 0.0031308 ? v * 12.92 : Math.sign(v) * (1.055 * a ** (1 / 2.4) - 0.055)
}

export const srgbToLinear = ({ r, g, b }: Rgb): Rgb => ({ r: toLinear(r), g: toLinear(g), b: toLinear(b) })

export const linearToSrgb = ({ r, g, b }: Rgb): Rgb => ({ r: toGamma(r), g: toGamma(g), b: toGamma(b) })

// Matrices from Björn Ottosson, "A perceptual color space for image processing" (2020).
export function linearSrgbToOklab({ r, g, b }: Rgb): Oklab {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  }
}

export function oklabToLinearSrgb({ l: L, a, b }: Oklab): Rgb {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return {
    r: 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    b: -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  }
}

export const normalizeHue = (h: number): number => ((h % 360) + 360) % 360

export function oklabToOklch({ l, a, b }: Oklab): Oklch {
  const c = Math.hypot(a, b)
  // Hue is powerless for achromatic colors; pin it to 0 so output is deterministic.
  const h = c < 1e-7 ? 0 : normalizeHue((Math.atan2(b, a) * 180) / Math.PI)
  return { l, c, h }
}

export function oklchToOklab({ l, c, h }: Oklch): Oklab {
  const rad = (h * Math.PI) / 180
  return { l, a: c * Math.cos(rad), b: c * Math.sin(rad) }
}

export const rgbToOklch = (rgb: Rgb): Oklch => oklabToOklch(linearSrgbToOklab(srgbToLinear(rgb)))

export const oklchToLinearSrgb = (lch: Oklch): Rgb => oklabToLinearSrgb(oklchToOklab(lch))

/** Unclamped: out-of-gamut colors return channels outside 0–1. */
export const oklchToRgb = (lch: Oklch): Rgb => linearToSrgb(oklchToLinearSrgb(lch))

/** Linear sRGB to linear Display P3 (both D65), via XYZ. */
export function linearSrgbToLinearP3({ r, g, b }: Rgb): Rgb {
  return {
    r: 0.8224621 * r + 0.177538 * g,
    g: 0.0331941 * r + 0.9668058 * g,
    b: 0.0170827 * r + 0.0723974 * g + 0.9105199 * b,
  }
}

/** HSL with hue in degrees, saturation and lightness in 0–1. */
export function hslToRgb(h: number, s: number, l: number): Rgb {
  const hue = normalizeHue(h)
  const a = s * Math.min(l, 1 - l)
  const f = (n: number): number => {
    const k = (n + hue / 30) % 12
    return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
  }
  return { r: f(0), g: f(8), b: f(4) }
}

export function hexToRgb(hex: string): Rgb | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim())
  if (!match) return null
  const raw = match[1]
  const digits = raw.length === 3 ? raw.replace(/./g, '$&$&') : raw
  const n = Number.parseInt(digits, 16)
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 }
}

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v))

export const clampRgb = ({ r, g, b }: Rgb): Rgb => ({ r: clamp01(r), g: clamp01(g), b: clamp01(b) })

export function rgbToHex(rgb: Rgb): string {
  const { r, g, b } = clampRgb(rgb)
  const ch = (v: number): string => Math.round(v * 255).toString(16).padStart(2, '0')
  return `#${ch(r)}${ch(g)}${ch(b)}`
}
