import { normalizeHue, rgbToHex, rgbToOklch } from './convert'
import { deltaEOK, gamutMapSrgb, inP3Gamut, inSrgbGamut } from './gamut'
import type { Oklch, Rgb } from './types'

export const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const
export type Step = (typeof STEPS)[number]

/** Lightness of the lightest (50) and darkest (950) steps before anchoring to the seed. */
export const L_MAX = 0.985
export const L_MIN = 0.2

/** Mapping below half the 0.02 ΔEOK just-noticeable difference is not worth flagging in the UI. */
export const NOTICEABLE_MAPPING = 0.01

export interface ScaleOptions {
  /** −1…1. Positive keeps more steps light (darkens late); negative darkens early. 0 is linear. */
  lightnessEase: number
  /** 0…1. How much chroma falls off toward the ends of the scale, relative to the seed. */
  chromaTaper: number
  /** Degrees of hue rotation from the 50 step to the 950 step; the seed step keeps its hue. */
  hueShift: number
}

export interface Swatch {
  step: Step
  /** Requested color before gamut mapping. */
  target: Oklch
  /** Displayed color: target mapped into sRGB. */
  rgb: Rgb
  oklch: Oklch
  hex: string
  /** True when the target is outside sRGB and was mapped. */
  clipped: boolean
  /** ΔEOK between target and displayed color: how much the mapping changed it. */
  mapDelta: number
  /** True when the target is displayable on Display P3 screens. */
  inP3: boolean
}

export interface Scale {
  name: string
  seed: Oklch
  /** Index of the step that holds the seed exactly. */
  anchor: number
  swatches: Swatch[]
}

// Step names are positions on a 0–1000 axis; 50 and 950 sit half-way to the ends.
const POSITIONS = STEPS.map((s) => (s - 50) / 900)

/** The eased lightness curve every scale starts from, lightest first. */
export function baseLightness(ease: number): number[] {
  const exponent = 2 ** ease
  return POSITIONS.map((u) => L_MAX - (L_MAX - L_MIN) * u ** exponent)
}

/**
 * The seed claims the step whose base lightness is nearest its own. The curve on each
 * side is rescaled linearly so that step lands exactly on the seed, which keeps the
 * eased shape and strict monotonicity.
 */
function anchoredLightness(seedL: number, base: number[]): { anchor: number; lightness: number[] } {
  let anchor = 0
  base.forEach((l, i) => {
    if (Math.abs(l - seedL) < Math.abs(base[anchor] - seedL)) anchor = i
  })
  const at = base[anchor]
  const lightness = base.map((l, i) => {
    if (i < anchor) return seedL + ((l - at) * (L_MAX - seedL)) / (L_MAX - at)
    if (i > anchor) return seedL - ((at - l) * (seedL - L_MIN)) / (at - L_MIN)
    return seedL
  })
  return { anchor, lightness }
}

function toSwatch(step: Step, target: Oklch): Swatch {
  const rgb = gamutMapSrgb(target)
  const oklch = rgbToOklch(rgb)
  return {
    step,
    target,
    rgb,
    oklch,
    hex: rgbToHex(rgb),
    clipped: !inSrgbGamut(target),
    mapDelta: deltaEOK(target, oklch),
    inP3: inP3Gamut(target),
  }
}

export function generateScale(name: string, seed: Oklch, options: ScaleOptions): Scale {
  const { anchor, lightness } = anchoredLightness(seed.l, baseLightness(options.lightnessEase))
  const pivot = POSITIONS[anchor]
  const reach = Math.max(pivot, 1 - pivot)

  const swatches = STEPS.map((step, i) => {
    const u = POSITIONS[i]
    const distance = Math.abs(u - pivot) / reach
    const c = seed.c * (1 - options.chromaTaper * distance ** 2)
    const h = normalizeHue(seed.h + options.hueShift * (u - pivot))
    return toSwatch(step, i === anchor ? seed : { l: lightness[i], c, h })
  })

  return { name, seed, anchor, swatches }
}
