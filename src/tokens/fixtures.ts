import { DEFAULT_OPTIONS, type Seed } from './palette'

/** Fixed inputs shared by token tests so snapshots stay stable. */
export const FIXTURE_SEEDS: Seed[] = [
  { name: 'primary', color: { l: 0.5423, c: 0.0941, h: 189.12 } },
  { name: 'accent', color: { l: 0.5826, c: 0.1889, h: 4.21 } },
]

export const FIXTURE_OPTIONS = DEFAULT_OPTIONS
