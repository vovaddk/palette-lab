import { describe, expect, it } from 'vitest'
import { DEFAULT_OPTIONS } from '../tokens/palette'
import { decodeState, encodeState, MAX_SEEDS, type AppState } from './url'

const state: AppState = {
  seeds: [
    { name: 'primary', color: { l: 0.5423, c: 0.0941, h: 189.12 } },
    { name: 'brand-2', color: { l: 0.7, c: 0.3, h: 150 } },
  ],
  options: { lightnessEase: -0.4, chromaTaper: 0.8, hueShift: 25, neutralTint: 0 },
}

describe('URL state', () => {
  it('round-trips encode → decode exactly', () => {
    expect(decodeState(encodeState(state))).toEqual(state)
    expect(decodeState(`?${encodeState(state)}`)).toEqual(state)
  })

  it('produces a readable query', () => {
    expect(encodeState(state)).toBe(
      'seed=primary%3A0.5423%2C0.0941%2C189.12&seed=brand-2%3A0.7%2C0.3%2C150&ease=-0.4&taper=0.8&shift=25&tint=0',
    )
  })

  it('returns null when no valid seed is present', () => {
    expect(decodeState('')).toBeNull()
    expect(decodeState('seed=:0.5,0.1,10')).toBeNull()
    expect(decodeState('seed=x:2,0.1,10')).toBeNull()
    expect(decodeState('seed=x:0.5,abc,10')).toBeNull()
  })

  it('drops invalid seeds and renames duplicates, like the editor does', () => {
    const decoded = decodeState('seed=a:0.5,0.1,10&seed=a:0.6,0.1,10&seed=b:0.5,9,10&seed=c:0.4,0.2,20')
    expect(decoded?.seeds.map((s) => s.name)).toEqual(['a', 'a-2', 'c'])
  })

  it('renames seeds that would collide with generated scales', () => {
    const query = ['neutral', 'danger', 'success', 'warning', 'info'].map((n) => `seed=${n}:0.5,0.1,200`).join('&')
    expect(decodeState(query)?.seeds.map((s) => s.name)).toEqual([
      'neutral-2',
      'danger-2',
      'success-2',
      'warning-2',
      'info-2',
    ])
  })

  it('slugifies hand-edited names and dedupes case variants', () => {
    const decoded = decodeState('seed=Brand:0.5,0.1,10&seed=brand:0.6,0.1,20&seed=Brand%20Blue!:0.4,0.1,30')
    expect(decoded?.seeds.map((s) => s.name)).toEqual(['brand', 'brand-2', 'brand-blue'])
  })

  it('caps the number of seeds', () => {
    const query = Array.from({ length: 10 }, (_, i) => `seed=s${i}:0.5,0.1,${i * 10}`).join('&')
    expect(decodeState(query)?.seeds).toHaveLength(MAX_SEEDS)
  })

  it('clamps options and falls back to defaults', () => {
    const decoded = decodeState('seed=a:0.5,0.1,10&ease=5&shift=-500&taper=oops')
    expect(decoded?.options).toEqual({
      ...DEFAULT_OPTIONS,
      lightnessEase: 1,
      hueShift: -60,
    })
  })
})
