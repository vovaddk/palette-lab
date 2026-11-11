import { apcaContrast, nearestPassing, wcagContrast } from '../color/contrast'
import { STEPS, type Scale, type Step, type Swatch } from '../color/scale'
import type { Palette } from './palette'

export type ThemeMode = 'light' | 'dark'

export interface Role {
  name: string
  scale: string
  step: Step
  swatch: Swatch
}

export interface Theme {
  mode: ThemeMode
  roles: Role[]
}

interface RoleSpec {
  name: string
  scale: string
  /** Step index used in light mode. */
  light: number
  /** Role this one must reach `minRatio` (WCAG) against, in both modes. */
  against?: string
  minRatio?: number
  /** Text placed on this role: takes whichever end of the neutral scale contrasts more. */
  on?: string
  /** Surfaces rise toward the viewer, so they stay lighter than the canvas in both modes. */
  elevated?: boolean
  /** Role whose lightness this one is positioned from when deriving dark mode (default canvas). */
  base?: string
  /** Solid fill that carries text: moves to the nearest step where its on-color reaches 4.5:1. */
  solid?: boolean
}

const LAST = STEPS.length - 1

function roleSpecs(palette: Palette): RoleSpec[] {
  const specs: RoleSpec[] = [
    { name: 'canvas', scale: 'neutral', light: 1 },
    { name: 'surface', scale: 'neutral', light: 0, elevated: true },
    { name: 'border', scale: 'neutral', light: 2, base: 'surface' },
    { name: 'border-strong', scale: 'neutral', light: 4, base: 'surface', against: 'surface', minRatio: 3 },
    { name: 'fg', scale: 'neutral', light: 9, against: 'canvas', minRatio: 7 },
    { name: 'fg-muted', scale: 'neutral', light: 6, against: 'canvas', minRatio: 4.5 },
  ]
  for (const { name } of palette.scales) {
    if (name === 'neutral') continue
    specs.push(
      { name, scale: name, light: 6, against: 'canvas', minRatio: 3, solid: true },
      { name: `on-${name}`, scale: 'neutral', light: 0, on: name },
      { name: `${name}-subtle`, scale: name, light: 1 },
      { name: `${name}-fg`, scale: name, light: 7, against: `${name}-subtle`, minRatio: 4.5 },
    )
  }
  return specs
}

function lookup<T>(map: Map<string, T>, key: string): T {
  const value = map.get(key)
  if (value === undefined) throw new Error(`Unknown token "${key}"`)
  return value
}

/** Walks away from `against` in lightness until the WCAG ratio is met or the scale ends. */
function enforceRatio(scale: Scale, index: number, against: Swatch, minRatio: number): number {
  const direction = scale.swatches[index].oklch.l <= against.oklch.l ? 1 : -1
  let i = index
  while (wcagContrast(scale.swatches[i].rgb, against.rgb) < minRatio) {
    const next = i + direction
    if (next < 0 || next > LAST) break
    i = next
  }
  return i
}

/**
 * Step whose lightness is nearest `target`, restricted to the same side of the canvas
 * as the target so that a role can never collapse onto the role it is positioned from.
 */
function nearestByLightness(scale: Scale, target: number, from: number): number {
  const side = Math.abs(target - from) < 0.01 ? 0 : Math.sign(target - from)
  const candidates = scale.swatches
    .map((s, i) => ({ l: s.oklch.l, i }))
    .filter(({ l }) => side === 0 || Math.sign(l - from) === side)
  const pool = candidates.length > 0 ? candidates : scale.swatches.map((s, i) => ({ l: s.oklch.l, i }))
  return pool.reduce((best, c) => (Math.abs(c.l - target) < Math.abs(best.l - target) ? c : best)).i
}

/**
 * Light mode follows fixed step conventions. Dark mode is derived from it: the canvas
 * mirrors to the dark end of the neutral scale, and every other role keeps its OKLCH
 * lightness distance from its base role (the canvas, or the surface for borders) with
 * the direction flipped: ink becomes lighter than the canvas, elevated surfaces stay
 * lighter. Contrast minimums are then re-enforced against the dark counterparts.
 */
export function resolveTheme(palette: Palette, mode: ThemeMode): Theme {
  const scales = new Map(palette.scales.map((s) => [s.name, s]))
  const light = mode === 'dark' ? new Map(resolveTheme(palette, 'light').roles.map((r) => [r.name, r])) : null
  const roles = new Map<string, Role>()
  const neutral = lookup(scales, 'neutral')

  for (const spec of roleSpecs(palette)) {
    const scale = lookup(scales, spec.scale)
    let index: number

    if (spec.on) {
      const under = lookup(roles, spec.on).swatch.rgb
      const lightEnd = wcagContrast(scale.swatches[0].rgb, under)
      index = lightEnd >= wcagContrast(scale.swatches[LAST].rgb, under) ? 0 : LAST
    } else if (!light) {
      index = spec.light
    } else if (spec.name === 'canvas') {
      index = LAST - spec.light
    } else {
      const base = spec.base ?? 'canvas'
      const delta = lookup(light, spec.name).swatch.oklch.l - lookup(light, base).swatch.oklch.l
      const from = lookup(roles, base).swatch.oklch.l
      index = nearestByLightness(scale, from + (spec.elevated ? delta : -delta), from)
    }

    if (spec.against && spec.minRatio) {
      index = enforceRatio(scale, index, lookup(roles, spec.against).swatch, spec.minRatio)
    }
    if (spec.solid) {
      const canvas = lookup(roles, 'canvas').swatch.rgb
      const ends = [neutral.swatches[0].rgb, neutral.swatches[LAST].rgb]
      const fits = (i: number): boolean => {
        const fill = scale.swatches[i].rgb
        return wcagContrast(fill, canvas) >= 3 && Math.max(...ends.map((e) => wcagContrast(e, fill))) >= 4.5
      }
      index = nearestPassing(STEPS.length, index, fits) ?? index
    }
    roles.set(spec.name, { name: spec.name, scale: spec.scale, step: STEPS[index], swatch: scale.swatches[index] })
  }

  return { mode, roles: [...roles.values()] }
}

export function roleSwatch(theme: Theme, name: string): Swatch {
  const role = theme.roles.find((r) => r.name === name)
  if (!role) throw new Error(`Unknown token "${name}"`)
  return role.swatch
}

export interface AuditRow {
  fg: string
  bg: string
  /** Text needs 4.5:1; UI parts (borders, solid fills) need 3:1 (SC 1.4.11). */
  kind: 'text' | 'ui'
  ratio: number
  lc: number
  pass: boolean
}

/** The role pairings a UI built from this theme actually renders. */
export function auditTheme(theme: Theme): AuditRow[] {
  const pairs: [string, string, AuditRow['kind']][] = [
    ['fg', 'canvas', 'text'],
    ['fg', 'surface', 'text'],
    ['fg-muted', 'canvas', 'text'],
    ['fg-muted', 'surface', 'text'],
    ['border-strong', 'surface', 'ui'],
  ]
  for (const { name } of theme.roles) {
    if (!name.startsWith('on-')) continue
    const solid = name.slice(3)
    pairs.push([name, solid, 'text'], [`${solid}-fg`, `${solid}-subtle`, 'text'], [solid, 'canvas', 'ui'])
  }
  return pairs.map(([fg, bg, kind]) => {
    const a = roleSwatch(theme, fg).rgb
    const b = roleSwatch(theme, bg).rgb
    const ratio = wcagContrast(a, b)
    return { fg, bg, kind, ratio, lc: apcaContrast(a, b), pass: ratio >= (kind === 'text' ? 4.5 : 3) }
  })
}
