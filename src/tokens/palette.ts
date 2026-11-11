import { normalizeHue } from '../color/convert'
import { baseLightness, generateScale, type Scale, type ScaleOptions } from '../color/scale'
import type { Oklch } from '../color/types'

export interface Seed {
  name: string
  color: Oklch
}

export interface PaletteOptions extends ScaleOptions {
  /** 0…1. How much of the primary hue tints the neutral scale. */
  neutralTint: number
}

export interface Palette {
  /** Brand scales in seed order, then neutral, then the semantic scales. */
  scales: Scale[]
}

export const DEFAULT_OPTIONS: PaletteOptions = {
  lightnessEase: 0.25,
  chromaTaper: 0.75,
  hueShift: 0,
  neutralTint: 0.5,
}

export const OPTION_RANGES: Record<keyof PaletteOptions, { min: number; max: number }> = {
  lightnessEase: { min: -1, max: 1 },
  chromaTaper: { min: 0, max: 1 },
  hueShift: { min: -60, max: 60 },
  neutralTint: { min: 0, max: 1 },
}

/** Semantic colors: canonical hue, minimum chroma that still reads as the signal, and seed step. */
const SEMANTIC = [
  { name: 'success', hue: 150, minChroma: 0.14, step: 5 },
  { name: 'warning', hue: 80, minChroma: 0.15, step: 4 },
  { name: 'danger', hue: 27, minChroma: 0.19, step: 5 },
  { name: 'info', hue: 245, minChroma: 0.13, step: 5 },
] as const

export const RESERVED_NAMES: readonly string[] = ['neutral', ...SEMANTIC.map((s) => s.name)]

const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v))

/** Signed shortest rotation from `from` to `to`, in (−180, 180]. */
const hueDelta = (from: number, to: number): number => {
  const d = normalizeHue(to - from)
  return d > 180 ? d - 360 : d
}

/**
 * Semantic hues stay recognisable (at most 8° from canonical) but lean toward the
 * primary hue, so green/amber/red/blue share the brand's temperature.
 */
export function harmonizeHue(canonical: number, primary: Oklch): number {
  if (primary.c < 0.02) return canonical
  return normalizeHue(canonical + clamp(hueDelta(canonical, primary.h) * 0.1, -8, 8))
}

export function buildPalette(seeds: readonly Seed[], options: PaletteOptions): Palette {
  if (seeds.length === 0) throw new Error('buildPalette needs at least one seed')
  const primary = seeds[0]
  const scaleOptions: ScaleOptions = {
    lightnessEase: options.lightnessEase,
    chromaTaper: options.chromaTaper,
    hueShift: options.hueShift,
  }
  const base = baseLightness(options.lightnessEase)

  const brand = seeds.map((s) => generateScale(s.name, s.color, scaleOptions))

  // Grey primaries give pure greys; saturated ones a faint tint of their hue.
  const tint = 0.035 * options.neutralTint * Math.min(1, primary.color.c / 0.12)
  const neutral = generateScale(
    'neutral',
    { l: base[5], c: tint, h: primary.color.h },
    { ...scaleOptions, chromaTaper: 0.3, hueShift: 0 },
  )

  // Semantic chroma follows the primary (muted brands get calmer signals) within readable bounds.
  const semantic = SEMANTIC.map((s) =>
    generateScale(
      s.name,
      { l: base[s.step], c: clamp(primary.color.c, s.minChroma, 0.22), h: harmonizeHue(s.hue, primary.color) },
      scaleOptions,
    ),
  )

  return { scales: [...brand, neutral, ...semantic] }
}

/** Token-safe name: lowercase letters, digits and hyphens, starting with a letter. */
export function toTokenName(input: string): string {
  const slug = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24)
  if (!slug) return 'color'
  return /^[a-z]/.test(slug) ? slug : `c-${slug}`.slice(0, 24)
}

/** Makes seed names unique and keeps them clear of the generated scale names. */
export function uniqueNames(names: readonly string[]): string[] {
  const taken = new Set(RESERVED_NAMES)
  return names.map((raw) => {
    const name = toTokenName(raw)
    let candidate = name
    for (let n = 2; taken.has(candidate); n++) candidate = `${name}-${n}`
    taken.add(candidate)
    return candidate
  })
}
