import { hexToRgb, hslToRgb, normalizeHue, rgbToOklch } from './convert'
import type { Oklch } from './types'

const FUNCTION_RE = /^(rgb|hsl|oklch)\(\s*([^)]*?)\s*\)$/

/** Parses a CSS number or percentage; `percentScale` is what 100% maps to. */
function parseComponent(token: string, percentScale: number): number | null {
  const match = /^(-?(?:\d+\.?\d*|\.\d+))(%|deg)?$/.exec(token)
  if (!match) return null
  const value = Number(match[1])
  return match[2] === '%' ? (value / 100) * percentScale : value
}

/**
 * Parses hex (#rgb, #rrggbb), rgb(), hsl() and oklch() into OKLCH.
 * Accepts comma- or space-separated arguments; alpha is not supported.
 * Returns null for anything it cannot read.
 */
export function parseColor(input: string): Oklch | null {
  const text = input.trim().toLowerCase()
  const hex = hexToRgb(text)
  if (hex) return rgbToOklch(hex)

  const fn = FUNCTION_RE.exec(text)
  if (!fn) return null
  const args = fn[2].split(/[\s,]+/).filter(Boolean)
  if (args.length !== 3) return null
  const [first, second, third] = args as [string, string, string]

  if (fn[1] === 'rgb') {
    const channels = args.map((t) => parseComponent(t, 255))
    if (channels.some((v) => v === null || v < 0 || v > 255)) return null
    const [r, g, b] = channels as [number, number, number]
    return rgbToOklch({ r: r / 255, g: g / 255, b: b / 255 })
  }

  if (fn[1] === 'hsl') {
    const h = parseComponent(first, 360)
    // Saturation and lightness are percentages; bare numbers are read as percent, as in CSS Color 4.
    const s = parseComponent(second.replace('%', ''), 1)
    const l = parseComponent(third.replace('%', ''), 1)
    if (h === null || s === null || l === null) return null
    if (s < 0 || s > 100 || l < 0 || l > 100) return null
    return rgbToOklch(hslToRgb(h, s / 100, l / 100))
  }

  const l = parseComponent(first, 1)
  const c = parseComponent(second, 0.4)
  const h = parseComponent(third, 360)
  if (l === null || c === null || h === null) return null
  if (l < 0 || l > 1 || c < 0 || c > 0.5) return null
  return { l, c, h: normalizeHue(h) }
}
