import type { CSSProperties } from 'react'
import { formatOklch } from '../../color/format'
import { NOTICEABLE_MAPPING, STEPS, type Scale, type Swatch } from '../../color/scale'

const noticeablyMapped = (s: Swatch): boolean => s.mapDelta >= NOTICEABLE_MAPPING
import { copyText, inkFor } from '../helpers'

const gamutTitle = (s: Swatch): string =>
  s.inP3
    ? `Requested chroma ${s.target.c.toFixed(3)} is outside sRGB; mapped to ${s.oklch.c.toFixed(3)}. Displayable on Display P3 screens.`
    : `Requested chroma ${s.target.c.toFixed(3)} is outside sRGB and Display P3; mapped to ${s.oklch.c.toFixed(3)}.`

interface HeroProps {
  scale: Scale
  announce: (message: string) => void
}

export function ScaleHero({ scale, announce }: HeroProps) {
  const mapped = scale.swatches.filter(noticeablyMapped).length
  const points = scale.swatches.map((s, i) => `${((i + 0.5) / STEPS.length) * 100},${(1 - s.oklch.l) * 100}`).join(' ')

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero__head">
        <h2 id="hero-title" className="hero__title">
          {scale.name}
        </h2>
        <p className="hero__meta">
          Seed {formatOklch(scale.seed)} sits on step {STEPS[scale.anchor]}.{' '}
          {mapped === 0
            ? 'Every step fits sRGB without visible change.'
            : `${mapped} ${mapped === 1 ? 'step was' : 'steps were'} visibly changed to fit sRGB.`}
        </p>
      </div>
      <div className="hero__strip">
        <ol className="hero__swatches">
          {scale.swatches.map((s, i) => (
            <li key={s.step} style={{ '--i': i } as CSSProperties}>
              <button
                type="button"
                className="hero__swatch"
                style={{ background: s.hex, color: inkFor(s.rgb) }}
                aria-label={`${scale.name} ${s.step}, ${s.hex}${i === scale.anchor ? ', seed' : ''}${noticeablyMapped(s) ? ', mapped into sRGB' : ''}. Copy hex.`}
                onClick={() => {
                  void copyText(s.hex).then((ok) => {
                    announce(ok ? `Copied ${scale.name}-${s.step} ${s.hex}` : 'Clipboard is blocked in this browser')
                  })
                }}
              >
                <span className="hero__step">{s.step}</span>
                <span className="hero__dot" style={{ '--y': 1 - s.oklch.l } as CSSProperties} aria-hidden="true" />
                <span className="hero__marks" aria-hidden="true">
                  {i === scale.anchor && <span className="mark">seed</span>}
                  {noticeablyMapped(s) && (
                    <span className="mark" title={gamutTitle(s)}>
                      {s.inP3 ? 'P3' : 'mapped'}
                    </span>
                  )}
                </span>
                <span className="hero__hex">{s.hex}</span>
                <span className="hero__lch">
                  L {(s.oklch.l * 100).toFixed(0)} C {s.oklch.c.toFixed(3)} H {s.oklch.h.toFixed(0)}
                </span>
              </button>
            </li>
          ))}
        </ol>
        <svg className="hero__curve" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline points={points} />
        </svg>
      </div>
      <p className="hero__caption">
        The line traces OKLCH lightness: higher is lighter. OKLCH is perceptual, so equal drops on the line look
        like equal steps. Select a step to copy its hex. <span className="mark mark--inline">P3</span> marks steps whose
        requested color only a wide-gamut screen can show.
      </p>
    </section>
  )
}

interface ListProps {
  scales: Scale[]
  focused: string
  onFocus: (name: string) => void
}

export function ScaleList({ scales, focused, onFocus }: ListProps) {
  return (
    <section className="scales" aria-labelledby="scales-title">
      <h2 id="scales-title" className="section-title">
        All scales
      </h2>
      <div className="scales__grid" role="list">
        <div className="scales__row scales__row--head" aria-hidden="true">
          <span />
          {STEPS.map((step) => (
            <span key={step}>{step}</span>
          ))}
        </div>
        {scales.map((scale) => (
          <div key={scale.name} className="scales__row" role="listitem">
            <button
              type="button"
              className="scales__name"
              aria-pressed={scale.name === focused}
              onClick={() => {
                onFocus(scale.name)
              }}
            >
              {scale.name}
            </button>
            {scale.swatches.map((s) => (
              <span
                key={s.step}
                className="scales__chip"
                style={{ background: s.hex }}
                title={`${scale.name}-${s.step} ${s.hex}`}
              />
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}
