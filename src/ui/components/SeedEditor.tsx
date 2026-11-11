import { useId, useState, type Dispatch } from 'react'
import { inP3Gamut, inSrgbGamut } from '../../color/gamut'
import { parseColor } from '../../color/parse'
import type { Scale } from '../../color/scale'
import type { Seed } from '../../tokens/palette'
import { MAX_SEEDS } from '../../state/url'
import { seedText } from '../helpers'
import type { Action } from '../usePalette'

interface RowProps {
  seed: Seed
  scale: Scale
  index: number
  canRemove: boolean
  dispatch: Dispatch<Action>
}

function SeedRow({ seed, scale, index, canRemove, dispatch }: RowProps) {
  const id = useId()
  // Drafts hold what the user is typing; null means "show the committed value".
  const [colorDraft, setColorDraft] = useState<string | null>(null)
  const [nameDraft, setNameDraft] = useState<string | null>(null)
  const invalid = colorDraft !== null && parseColor(colorDraft) === null
  const swatch = scale.swatches[scale.anchor]

  const commitName = () => {
    if (nameDraft !== null && nameDraft !== seed.name) dispatch({ type: 'rename', index, name: nameDraft })
    setNameDraft(null)
  }

  const gamutNote = inSrgbGamut(seed.color)
    ? null
    : inP3Gamut(seed.color)
      ? 'Outside sRGB: shown mapped here, exact on Display P3 screens.'
      : 'Outside sRGB and Display P3: shown mapped.'

  return (
    <li className="seed">
      <label className="seed__picker" style={{ background: swatch.hex }}>
        <span className="visually-hidden">Pick {seed.name} color</span>
        <input
          type="color"
          value={swatch.hex}
          onChange={(e) => {
            const color = parseColor(e.target.value)
            if (color) dispatch({ type: 'setColor', index, color })
            setColorDraft(null)
          }}
        />
      </label>
      <div className="seed__fields">
        <label className="visually-hidden" htmlFor={`${id}-name`}>
          Token name
        </label>
        <input
          id={`${id}-name`}
          className="seed__name"
          value={nameDraft ?? seed.name}
          spellCheck={false}
          autoComplete="off"
          onChange={(e) => {
            setNameDraft(e.target.value)
          }}
          onBlur={commitName}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commitName()
          }}
        />
        <label className="visually-hidden" htmlFor={`${id}-value`}>
          {seed.name} color value
        </label>
        <input
          id={`${id}-value`}
          className="seed__value"
          value={colorDraft ?? seedText(seed.color)}
          spellCheck={false}
          autoComplete="off"
          aria-invalid={invalid}
          aria-describedby={invalid || gamutNote ? `${id}-note` : undefined}
          onChange={(e) => {
            setColorDraft(e.target.value)
            const color = parseColor(e.target.value)
            if (color) dispatch({ type: 'setColor', index, color })
          }}
          onBlur={() => {
            setColorDraft(null)
          }}
        />
        {(invalid || gamutNote) && (
          <p id={`${id}-note`} className={invalid ? 'seed__note seed__note--error' : 'seed__note'}>
            {invalid ? 'Use hex, rgb(), hsl() or oklch(), e.g. oklch(62% 0.18 250).' : gamutNote}
          </p>
        )}
      </div>
      {canRemove && (
        <button
          type="button"
          className="icon-button"
          aria-label={`Remove ${seed.name}`}
          onClick={() => {
            dispatch({ type: 'remove', index })
          }}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>
      )}
    </li>
  )
}

interface Props {
  seeds: Seed[]
  scales: Scale[]
  dispatch: Dispatch<Action>
}

export function SeedEditor({ seeds, scales, dispatch }: Props) {
  return (
    <section className="panel" aria-labelledby="seeds-title">
      <h2 id="seeds-title" className="panel__title">
        Seed colors
      </h2>
      <p className="panel__hint">Each seed becomes an 11-step scale. The first one also tints the neutrals.</p>
      <ul className="seeds">
        {seeds.map((s, i) => (
          <SeedRow key={s.name} seed={s} scale={scales[i]} index={i} canRemove={seeds.length > 1} dispatch={dispatch} />
        ))}
      </ul>
      <button
        type="button"
        className="button button--quiet"
        disabled={seeds.length >= MAX_SEEDS}
        onClick={() => {
          dispatch({ type: 'add' })
        }}
      >
        Add seed
      </button>
    </section>
  )
}
