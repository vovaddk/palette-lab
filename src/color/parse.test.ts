import { describe, expect, it } from 'vitest'
import { oklchToRgb, rgbToHex } from './convert'
import { parseColor } from './parse'

const hexOf = (input: string): string | null => {
  const color = parseColor(input)
  return color ? rgbToHex(oklchToRgb(color)) : null
}

describe('parseColor', () => {
  it.each([
    ['#1b7f79', '#1b7f79'],
    ['1B7F79', '#1b7f79'],
    ['#abc', '#aabbcc'],
    ['rgb(255, 0, 0)', '#ff0000'],
    ['rgb(255 128 0)', '#ff8000'],
    ['rgb(100% 0% 20%)', '#ff0033'],
    ['hsl(120, 100%, 30%)', '#009900'],
    ['hsl(240deg 100% 50%)', '#0000ff'],
    ['oklch(62.796% 0.25768 29.2339)', '#ff0000'],
    ['oklch(0.62796 0.25768 29.2339)', '#ff0000'],
    ['  OKLCH(100% 0 0)  ', '#ffffff'],
  ])('reads %s', (input, expected) => {
    expect(hexOf(input)).toBe(expected)
  })

  it('keeps out-of-sRGB OKLCH input as given', () => {
    expect(parseColor('oklch(70% 0.3 150)')).toEqual({ l: 0.7, c: 0.3, h: 150 })
  })

  it('maps oklch chroma percentages to 0.4 = 100%', () => {
    expect(parseColor('oklch(50% 50% 0)')?.c).toBeCloseTo(0.2)
  })

  it.each(['', 'red', '#12345', 'rgb(300, 0, 0)', 'rgb(1, 2)', 'hsl(0, 120%, 50%)', 'oklch(2 0.1 0)', 'oklch(0.5 -1 0)'])(
    'rejects %j',
    (input) => {
      expect(parseColor(input)).toBeNull()
    },
  )
})
