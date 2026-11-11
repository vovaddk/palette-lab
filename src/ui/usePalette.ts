import { useEffect, useMemo, useReducer } from 'react'
import { normalizeHue } from '../color/convert'
import { roundOklch } from '../color/format'
import { parseColor } from '../color/parse'
import type { Oklch } from '../color/types'
import { buildPalette, DEFAULT_OPTIONS, type PaletteOptions, uniqueNames } from '../tokens/palette'
import { resolveTheme } from '../tokens/theme'
import { getStorage, pushRecent } from '../state/recent'
import { decodeState, encodeState, MAX_SEEDS, type AppState } from '../state/url'

const seed = (name: string, css: string) => {
  const color = parseColor(css)
  if (!color) throw new Error(`Invalid default color ${css}`)
  return { name, color: roundOklch(color) }
}

export const DEFAULT_STATE: AppState = {
  seeds: [seed('primary', '#1b7f79'), seed('accent', '#d6336c')],
  options: DEFAULT_OPTIONS,
}

export type Action =
  | { type: 'setColor'; index: number; color: Oklch }
  | { type: 'rename'; index: number; name: string }
  | { type: 'add' }
  | { type: 'remove'; index: number }
  | { type: 'setOption'; key: keyof PaletteOptions; value: number }
  | { type: 'resetOptions' }
  | { type: 'load'; state: AppState }

const SUGGESTED_NAMES = ['accent', 'secondary', 'tertiary', 'highlight', 'support']

function reducer(state: AppState, action: Action): AppState {
  const { seeds } = state
  switch (action.type) {
    case 'setColor':
      return {
        ...state,
        seeds: seeds.map((s, i) => (i === action.index ? { ...s, color: roundOklch(action.color) } : s)),
      }
    case 'rename': {
      const others = seeds.filter((_, i) => i !== action.index).map((s) => s.name)
      const name = uniqueNames([...others, action.name]).at(-1) ?? action.name
      return { ...state, seeds: seeds.map((s, i) => (i === action.index ? { ...s, name } : s)) }
    }
    case 'add': {
      if (seeds.length >= MAX_SEEDS) return state
      const taken = seeds.map((s) => s.name)
      const suggestion = SUGGESTED_NAMES.find((n) => !taken.includes(n)) ?? 'color'
      const name = uniqueNames([...taken, suggestion]).at(-1) ?? suggestion
      // Start from a split-complement of the primary so the new scale is visibly distinct.
      const { l, c, h } = seeds[0].color
      const color = roundOklch({ l, c: Math.max(c, 0.08), h: normalizeHue(h + 150 + seeds.length * 37) })
      return { ...state, seeds: [...seeds, { name, color }] }
    }
    case 'remove':
      return seeds.length > 1 ? { ...state, seeds: seeds.filter((_, i) => i !== action.index) } : state
    case 'setOption':
      return { ...state, options: { ...state.options, [action.key]: action.value } }
    case 'resetOptions':
      return { ...state, options: DEFAULT_OPTIONS }
    case 'load':
      return action.state
  }
}

const initialState = (): AppState => decodeState(window.location.search) ?? DEFAULT_STATE

/** App state, its derived palette and themes, and persistence to the URL and recent list. */
export function usePalette() {
  const [state, dispatch] = useReducer(reducer, undefined, initialState)

  const palette = useMemo(() => buildPalette(state.seeds, state.options), [state])
  const light = useMemo(() => resolveTheme(palette, 'light'), [palette])
  const dark = useMemo(() => resolveTheme(palette, 'dark'), [palette])

  useEffect(() => {
    const query = encodeState(state)
    // Debounced: slider drags would otherwise hit browsers' replaceState rate limits.
    const urlTimer = window.setTimeout(() => {
      window.history.replaceState(null, '', `${window.location.pathname}?${query}`)
    }, 250)
    const recentTimer = window.setTimeout(() => {
      const storage = getStorage()
      if (!storage) return
      const swatches = state.seeds.map((s) => {
        const scale = palette.scales.find((sc) => sc.name === s.name)
        return scale ? scale.swatches[scale.anchor].hex : '#000000'
      })
      pushRecent(storage, { query, swatches, savedAt: Date.now() })
      window.dispatchEvent(new Event(RECENT_EVENT))
    }, 1500)
    return () => {
      window.clearTimeout(urlTimer)
      window.clearTimeout(recentTimer)
    }
  }, [state, palette])

  return { state, dispatch, palette, light, dark }
}

/** Fired on window after the recent list changes, so the menu can refresh. */
export const RECENT_EVENT = 'palette-lab:recent'
