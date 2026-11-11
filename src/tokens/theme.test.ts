import { describe, expect, it } from 'vitest'
import { wcagContrast } from '../color/contrast'
import { FIXTURE_OPTIONS, FIXTURE_SEEDS } from './fixtures'
import { buildPalette } from './palette'
import { auditTheme, resolveTheme, roleSwatch } from './theme'

const palette = buildPalette(FIXTURE_SEEDS, FIXTURE_OPTIONS)
const light = resolveTheme(palette, 'light')
const dark = resolveTheme(palette, 'dark')

describe('resolveTheme', () => {
  it('produces the same role names in both modes', () => {
    expect(dark.roles.map((r) => r.name)).toEqual(light.roles.map((r) => r.name))
  })

  it('uses light-mode step conventions', () => {
    const steps = Object.fromEntries(light.roles.map((r) => [r.name, r.step]))
    expect(steps).toMatchObject({ canvas: 100, surface: 50, 'primary-subtle': 100 })
  })

  it('derives dark mode by inverting lightness around the canvas', () => {
    const l = (theme: typeof light, role: string) => roleSwatch(theme, role).oklch.l
    expect(l(dark, 'canvas')).toBeLessThan(0.4)
    expect(l(dark, 'fg')).toBeGreaterThan(l(dark, 'canvas'))
    expect(l(dark, 'primary')).toBeGreaterThan(l(light, 'primary'))
    // Elevated surfaces stay lighter than the canvas in both modes.
    expect(l(light, 'surface')).toBeGreaterThan(l(light, 'canvas'))
    expect(l(dark, 'surface')).toBeGreaterThan(l(dark, 'canvas'))
  })

  it('enforces contrast minimums in both modes', () => {
    for (const theme of [light, dark]) {
      const ratio = (a: string, b: string) => wcagContrast(roleSwatch(theme, a).rgb, roleSwatch(theme, b).rgb)
      expect(ratio('fg', 'canvas')).toBeGreaterThanOrEqual(7)
      expect(ratio('fg-muted', 'canvas')).toBeGreaterThanOrEqual(4.5)
      expect(ratio('primary-fg', 'primary-subtle')).toBeGreaterThanOrEqual(4.5)
      expect(ratio('border-strong', 'surface')).toBeGreaterThanOrEqual(3)
      for (const solid of ['primary', 'accent', 'success', 'warning', 'danger', 'info']) {
        expect(ratio(`on-${solid}`, solid)).toBeGreaterThanOrEqual(4.5)
        expect(ratio(solid, 'canvas')).toBeGreaterThanOrEqual(3)
      }
    }
  })
})

describe('auditTheme', () => {
  it('checks text and UI pairs for every chromatic scale', () => {
    const rows = auditTheme(light)
    expect(rows.filter((r) => r.fg.startsWith('on-')).map((r) => r.bg)).toEqual([
      'primary',
      'accent',
      'success',
      'warning',
      'danger',
      'info',
    ])
    for (const row of rows) expect(row.pass).toBe(row.ratio >= (row.kind === 'text' ? 4.5 : 3))
  })

  it('passes the core text pairs for the fixture palette', () => {
    for (const theme of [light, dark]) {
      const core = auditTheme(theme).filter((r) => r.fg === 'fg' || r.fg === 'fg-muted')
      expect(core.every((r) => r.pass)).toBe(true)
    }
  })
})
