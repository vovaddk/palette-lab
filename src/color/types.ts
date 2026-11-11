/** OKLCH: lightness 0–1, chroma ≥ 0, hue in degrees [0, 360). */
export interface Oklch {
  l: number
  c: number
  h: number
}

/** OKLab: lightness 0–1, a/b opponent axes. */
export interface Oklab {
  l: number
  a: number
  b: number
}

/** RGB triplet with channels nominally in 0–1 (may fall outside for out-of-gamut colors). */
export interface Rgb {
  r: number
  g: number
  b: number
}
