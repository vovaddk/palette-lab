import type { Oklch } from './types'

const trim = (v: number, digits: number): string => String(Number(v.toFixed(digits)))

/** CSS `oklch()` with lightness as a percentage, e.g. `oklch(62.31% 0.1876 259.81)`. */
export const formatOklch = ({ l, c, h }: Oklch): string =>
  `oklch(${trim(l * 100, 2)}% ${trim(c, 4)} ${trim(c < 1e-4 ? 0 : h, 2)})`

/** Rounds to the precision used for storage and URLs so state round-trips exactly. */
export const roundOklch = ({ l, c, h }: Oklch): Oklch => ({
  l: Number(l.toFixed(4)),
  c: Number(c.toFixed(4)),
  h: Number((c < 1e-4 ? 0 : h).toFixed(2)) % 360,
})
