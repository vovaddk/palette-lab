import { useId, type Dispatch } from 'react'
import { OPTION_RANGES, type PaletteOptions } from '../../tokens/palette'
import type { Action } from '../usePalette'

interface SliderSpec {
  key: keyof PaletteOptions
  label: string
  hint: string
  step: number
  format: (v: number) => string
}

const percent = (v: number): string => `${Math.round(v * 100)}%`

const SLIDERS: SliderSpec[] = [
  {
    key: 'lightnessEase',
    label: 'Lightness curve',
    hint: 'Right keeps more steps light; left darkens sooner.',
    step: 0.05,
    format: (v) => (v > 0 ? `+${v.toFixed(2)}` : v.toFixed(2)),
  },
  {
    key: 'chromaTaper',
    label: 'Chroma taper',
    hint: 'How much colorfulness fades toward the lightest and darkest steps.',
    step: 0.05,
    format: percent,
  },
  {
    key: 'hueShift',
    label: 'Hue shift',
    hint: 'Rotation from the 50 step to the 950 step. The seed keeps its hue.',
    step: 1,
    format: (v) => `${v > 0 ? '+' : ''}${v}°`,
  },
  {
    key: 'neutralTint',
    label: 'Neutral tint',
    hint: 'How much of the first seed’s hue the grays carry.',
    step: 0.05,
    format: percent,
  },
]

function Slider({ spec, value, dispatch }: { spec: SliderSpec; value: number; dispatch: Dispatch<Action> }) {
  const id = useId()
  const { min, max } = OPTION_RANGES[spec.key]
  return (
    <div className="slider">
      <div className="slider__head">
        <label htmlFor={id}>{spec.label}</label>
        <output htmlFor={id}>{spec.format(value)}</output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={spec.step}
        value={value}
        aria-describedby={`${id}-hint`}
        aria-valuetext={spec.format(value)}
        onChange={(e) => {
          dispatch({ type: 'setOption', key: spec.key, value: Number(e.target.value) })
        }}
      />
      <p id={`${id}-hint`} className="slider__hint">
        {spec.hint}
      </p>
    </div>
  )
}

export function ShapeControls({ options, dispatch }: { options: PaletteOptions; dispatch: Dispatch<Action> }) {
  return (
    <section className="panel" aria-labelledby="shape-title">
      <div className="panel__row">
        <h2 id="shape-title" className="panel__title">
          Scale shape
        </h2>
        <button
          type="button"
          className="button button--quiet button--small"
          onClick={() => {
            dispatch({ type: 'resetOptions' })
          }}
        >
          Reset
        </button>
      </div>
      {SLIDERS.map((spec) => (
        <Slider key={spec.key} spec={spec} value={options[spec.key]} dispatch={dispatch} />
      ))}
    </section>
  )
}
