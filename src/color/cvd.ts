import { clampRgb, linearToSrgb, srgbToLinear } from './convert'
import type { Rgb } from './types'

export const CVD_TYPES = ['protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia'] as const
export type CvdType = (typeof CVD_TYPES)[number]

export type Matrix3 = readonly [number, number, number, number, number, number, number, number, number]

/**
 * Row-major 3×3 matrices applied to linear sRGB.
 * Dichromacies: Machado, Oliveira & Fernandes (2009), severity 1.0.
 * Achromatopsia: Rec. 709 luminance on every channel.
 */
export const CVD_MATRICES: Record<CvdType, Matrix3> = {
  protanopia: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deuteranopia: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritanopia: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
  achromatopsia: [0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722],
}

/** Simulates how a gamma-encoded sRGB color appears with the given deficiency. */
export function simulateCvd(rgb: Rgb, type: CvdType): Rgb {
  const m = CVD_MATRICES[type]
  const { r, g, b } = srgbToLinear(rgb)
  return linearToSrgb(
    clampRgb({
      r: m[0] * r + m[1] * g + m[2] * b,
      g: m[3] * r + m[4] * g + m[5] * b,
      b: m[6] * r + m[7] * g + m[8] * b,
    }),
  )
}
