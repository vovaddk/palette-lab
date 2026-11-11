import { describe, expect, it } from 'vitest'
import { exportTokens, type ExportInput } from './export'
import { FIXTURE_OPTIONS, FIXTURE_SEEDS } from './fixtures'
import { buildPalette } from './palette'
import { resolveTheme } from './theme'

const palette = buildPalette(FIXTURE_SEEDS, FIXTURE_OPTIONS)
const input: ExportInput = {
  palette,
  light: resolveTheme(palette, 'light'),
  dark: resolveTheme(palette, 'dark'),
  colorFormat: 'hex',
}

describe('exporters', () => {
  it.each(['css', 'tailwind', 'json', 'scss'] as const)('%s (hex) matches snapshot', (format) => {
    expect(exportTokens(format, input)).toMatchSnapshot()
  })

  it('css (oklch) matches snapshot', () => {
    expect(exportTokens('css', { ...input, colorFormat: 'oklch' })).toMatchSnapshot()
  })

  it('emits valid DTCG JSON whose aliases all resolve', () => {
    const tokens = JSON.parse(exportTokens('json', { ...input, colorFormat: 'oklch' })) as {
      color: Record<string, Record<string, { $value: { colorSpace: string; components: number[]; hex: string } }>>
      theme: Record<'light' | 'dark', Record<string, { $value: string } | string>>
    }
    expect(tokens.color.primary['500'].$value.colorSpace).toBe('oklch')
    expect(tokens.color.primary['500'].$value.components).toHaveLength(3)
    for (const mode of ['light', 'dark'] as const) {
      for (const [key, token] of Object.entries(tokens.theme[mode])) {
        if (key === '$type' || typeof token === 'string') continue
        const [, scale, step] = /^\{color\.([a-z0-9-]+)\.(\d+)\}$/.exec(token.$value) ?? []
        expect(tokens.color[scale][step]).toBeDefined()
      }
    }
  })

  it('declares every scale step in Tailwind @theme', () => {
    const css = exportTokens('tailwind', input)
    expect(css).toContain('@theme {')
    expect(css.match(/--color-[a-z-]+-\d+:/g)).toHaveLength(palette.scales.length * 11)
  })
})
