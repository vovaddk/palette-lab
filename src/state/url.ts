import { roundOklch } from '../color/format'
import { DEFAULT_OPTIONS, OPTION_RANGES, type PaletteOptions, type Seed, uniqueNames } from '../tokens/palette'

export interface AppState {
  seeds: Seed[]
  options: PaletteOptions
}

export const MAX_SEEDS = 6

// Short, stable query keys: ?seed=primary:0.5423,0.1012,190.12&ease=0.25&taper=0.55&shift=0&tint=0.5
const OPTION_KEYS: Record<keyof PaletteOptions, string> = {
  lightnessEase: 'ease',
  chromaTaper: 'taper',
  hueShift: 'shift',
  neutralTint: 'tint',
}

const optionEntries = Object.entries(OPTION_KEYS) as [keyof PaletteOptions, string][]

export function encodeState({ seeds, options }: AppState): string {
  const params = new URLSearchParams()
  for (const { name, color } of seeds) {
    const { l, c, h } = roundOklch(color)
    params.append('seed', `${name}:${l},${c},${h}`)
  }
  for (const [key, param] of optionEntries) params.set(param, String(Number(options[key].toFixed(3))))
  return params.toString()
}

function decodeSeed(value: string): Seed | null {
  const match = /^([^:]{1,64}):([^,]+),([^,]+),([^,]+)$/.exec(value)
  if (!match) return null
  const [, name, ...rest] = match
  const [l, c, h] = rest.map(Number) as [number, number, number]
  if (![l, c, h].every(Number.isFinite)) return null
  if (l < 0 || l > 1 || c < 0 || c > 0.5 || h < 0 || h >= 360) return null
  return { name, color: { l, c, h } }
}

/**
 * Reads state from a query string. Invalid parts are dropped; returns null if no seed survives.
 * Names go through the same `uniqueNames` path as the editor, so a hand-edited URL can never
 * produce duplicate scales or shadow a generated one (`neutral` becomes `neutral-2`).
 */
export function decodeState(search: string): AppState | null {
  const params = new URLSearchParams(search)
  const decoded = params
    .getAll('seed')
    .map(decodeSeed)
    .filter((s) => s !== null)
    .slice(0, MAX_SEEDS)
  if (decoded.length === 0) return null
  const names = uniqueNames(decoded.map((s) => s.name))
  const seeds = decoded.map((s, i) => ({ ...s, name: names[i] }))

  const options = { ...DEFAULT_OPTIONS }
  for (const [key, param] of optionEntries) {
    const raw = params.get(param)
    const value = raw === null ? Number.NaN : Number(raw)
    if (Number.isFinite(value)) {
      const { min, max } = OPTION_RANGES[key]
      options[key] = Math.min(max, Math.max(min, value))
    }
  }
  return { seeds, options }
}
