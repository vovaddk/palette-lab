import { apcaContrast } from '../color/contrast'
import { formatOklch } from '../color/format'
import { rgbToHex } from '../color/convert'
import { gamutMapSrgb, inSrgbGamut } from '../color/gamut'
import type { Oklch, Rgb } from '../color/types'

/** Black or white, whichever reads better on `background` by APCA. */
export function inkFor(background: Rgb): '#000000' | '#ffffff' {
  const black = Math.abs(apcaContrast({ r: 0, g: 0, b: 0 }, background))
  const white = Math.abs(apcaContrast({ r: 1, g: 1, b: 1 }, background))
  return black >= white ? '#000000' : '#ffffff'
}

/** How a seed is shown in its text field: hex when sRGB can hold it, oklch() otherwise. */
export const seedText = (color: Oklch): string =>
  inSrgbGamut(color) ? rgbToHex(gamutMapSrgb(color)) : formatOklch(color)

export const formatRatio = (ratio: number): string => `${(Math.floor(ratio * 100) / 100).toFixed(2)}:1`

export const formatLc = (lc: number): string => `Lc ${Math.round(Math.abs(lc))}`

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export function downloadText(text: string, filename: string, mime: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: `${mime};charset=utf-8` }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
