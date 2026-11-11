import { clampRgb, srgbToLinear } from './convert'
import type { Rgb } from './types'

/** WCAG 2.x relative luminance of a gamma-encoded sRGB color. */
export function relativeLuminance(rgb: Rgb): number {
  const { r, g, b } = srgbToLinear(clampRgb(rgb))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG 2.x contrast ratio, 1–21. Symmetric in its arguments. */
export function wcagContrast(a: Rgb, b: Rgb): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

export interface WcagGrades {
  /** Normal text, 4.5:1 (SC 1.4.3). */
  aa: boolean
  /** Large text (≥ 24px, or ≥ 18.66px bold) and UI components, 3:1. */
  aaLarge: boolean
  /** Normal text, 7:1 (SC 1.4.6). */
  aaa: boolean
  /** Large text, 4.5:1. */
  aaaLarge: boolean
}

// Thresholds are compared unrounded: 4.49:1 fails AA.
export const wcagGrades = (ratio: number): WcagGrades => ({
  aa: ratio >= 4.5,
  aaLarge: ratio >= 3,
  aaa: ratio >= 7,
  aaaLarge: ratio >= 4.5,
})

// APCA 0.0.98G-4g constants (Myndex, apca-w3 reference implementation).
const APCA = {
  mainTRC: 2.4,
  rCo: 0.2126729,
  gCo: 0.7151522,
  bCo: 0.072175,
  normBG: 0.56,
  normTXT: 0.57,
  revTXT: 0.62,
  revBG: 0.65,
  blkThrs: 0.022,
  blkClmp: 1.414,
  scale: 1.14,
  loOffset: 0.027,
  loClip: 0.1,
  deltaYmin: 0.0005,
} as const

function apcaY(rgb: Rgb): number {
  const { r, g, b } = clampRgb(rgb)
  const y = APCA.rCo * r ** APCA.mainTRC + APCA.gCo * g ** APCA.mainTRC + APCA.bCo * b ** APCA.mainTRC
  // Soft-clamp near-black to model flare.
  return y > APCA.blkThrs ? y : y + (APCA.blkThrs - y) ** APCA.blkClmp
}

/**
 * APCA lightness contrast (Lc), roughly −108…106. Not symmetric:
 * positive = dark text on light background, negative = light text on dark background.
 */
export function apcaContrast(text: Rgb, background: Rgb): number {
  const yText = apcaY(text)
  const yBg = apcaY(background)
  if (Math.abs(yBg - yText) < APCA.deltaYmin) return 0

  if (yBg > yText) {
    const sapc = (yBg ** APCA.normBG - yText ** APCA.normTXT) * APCA.scale
    return sapc < APCA.loClip ? 0 : (sapc - APCA.loOffset) * 100
  }
  const sapc = (yBg ** APCA.revBG - yText ** APCA.revTXT) * APCA.scale
  return sapc > -APCA.loClip ? 0 : (sapc + APCA.loOffset) * 100
}

/** Minimum |Lc| for common uses, from the APCA "bronze" readability guidance. */
export const APCA_LEVELS = [
  { min: 90, label: 'Preferred body text' },
  { min: 75, label: 'Body text' },
  { min: 60, label: 'Content text' },
  { min: 45, label: 'Headlines, large text' },
  { min: 30, label: 'Spot text, placeholders' },
  { min: 15, label: 'Non-text elements only' },
] as const

export function apcaLevel(lc: number): string {
  const level = APCA_LEVELS.find((l) => Math.abs(lc) >= l.min)
  return level ? level.label : 'Not readable'
}

/**
 * Index nearest to `from` (in 0…count-1) for which `passes` holds, searching outward.
 * At equal distance the lower index wins. Returns null if none pass.
 */
export function nearestPassing(count: number, from: number, passes: (index: number) => boolean): number | null {
  for (let d = 0; d < count; d++) {
    for (const i of d === 0 ? [from] : [from - d, from + d]) {
      if (i >= 0 && i < count && passes(i)) return i
    }
  }
  return null
}
