import { useState, type KeyboardEvent } from 'react'
import { apcaContrast, apcaLevel, nearestPassing, wcagContrast, wcagGrades } from '../../color/contrast'
import { STEPS, type Scale, type Swatch } from '../../color/scale'
import { formatLc, formatRatio, inkFor } from '../helpers'

type Metric = 'wcag' | 'apca'

const LAST = STEPS.length - 1

/** Short grade shown inside a matrix cell. */
function cellGrade(metric: Metric, fg: Swatch, bg: Swatch): string {
  if (metric === 'apca') {
    const lc = Math.abs(apcaContrast(fg.rgb, bg.rgb))
    return lc >= 75 ? 'Body' : lc >= 60 ? 'Content' : lc >= 45 ? 'Large' : ''
  }
  const g = wcagGrades(wcagContrast(fg.rgb, bg.rgb))
  return g.aaa ? 'AAA' : g.aa ? 'AA' : g.aaLarge ? 'Large' : ''
}

function cellValue(metric: Metric, fg: Swatch, bg: Swatch): string {
  return metric === 'wcag'
    ? (Math.floor(wcagContrast(fg.rgb, bg.rgb) * 10) / 10).toFixed(1)
    : String(Math.round(Math.abs(apcaContrast(fg.rgb, bg.rgb))))
}

function Inspector({ text, background, row, col }: { text: Scale; background: Scale; row: number; col: number }) {
  const fg = text.swatches[row]
  const bg = background.swatches[col]
  const ratio = wcagContrast(fg.rgb, bg.rgb)
  const lc = apcaContrast(fg.rgb, bg.rgb)
  const grades = wcagGrades(ratio)

  const suggest = (passes: (s: Swatch) => boolean): Swatch | null => {
    const index = nearestPassing(STEPS.length, row, (i) => passes(text.swatches[i]))
    return index === null || index === row ? null : text.swatches[index]
  }
  const aaFix = grades.aa ? null : suggest((s) => wcagContrast(s.rgb, bg.rgb) >= 4.5)
  const aaaFix = grades.aa && !grades.aaa ? suggest((s) => wcagContrast(s.rgb, bg.rgb) >= 7) : null
  const apcaFix = Math.abs(lc) >= 75 ? null : suggest((s) => Math.abs(apcaContrast(s.rgb, bg.rgb)) >= 75)

  const badges = [
    { label: 'AA', pass: grades.aa, need: '4.5:1' },
    { label: 'AA large', pass: grades.aaLarge, need: '3:1' },
    { label: 'AAA', pass: grades.aaa, need: '7:1' },
    { label: 'AAA large', pass: grades.aaaLarge, need: '4.5:1' },
  ]

  return (
    <div className="inspector" aria-live="polite">
      <div className="inspector__sample" style={{ background: bg.hex, color: fg.hex }}>
        <p className="inspector__large">Invoice #1048 is paid</p>
        <p>Northwind Studio settled $4,280.00 on 11 November. A receipt was emailed to the billing contact.</p>
      </div>
      <p className="inspector__pair">
        {text.name}-{fg.step} on {background.name}-{bg.step}
      </p>
      <dl className="inspector__numbers">
        <div>
          <dt>WCAG 2</dt>
          <dd>{formatRatio(ratio)}</dd>
        </div>
        <div>
          <dt>APCA</dt>
          <dd>{formatLc(lc)}</dd>
        </div>
      </dl>
      <p className="inspector__level">APCA reading: {apcaLevel(lc)}</p>
      <ul className="inspector__badges">
        {badges.map((b) => (
          <li key={b.label} className={b.pass ? 'pill pill--pass' : 'pill pill--fail'}>
            {b.label} {b.pass ? 'pass' : 'fail'}
            <span className="visually-hidden">, needs {b.need}</span>
          </li>
        ))}
      </ul>
      <ul className="inspector__fixes">
        {aaFix && (
          <li>
            For AA, use {text.name}-{aaFix.step} ({formatRatio(wcagContrast(aaFix.rgb, bg.rgb))}).
          </li>
        )}
        {aaaFix && (
          <li>
            For AAA, use {text.name}-{aaaFix.step} ({formatRatio(wcagContrast(aaaFix.rgb, bg.rgb))}).
          </li>
        )}
        {apcaFix && (
          <li>
            For APCA body text (Lc 75), use {text.name}-{apcaFix.step} ({formatLc(apcaContrast(apcaFix.rgb, bg.rgb))}).
          </li>
        )}
        {!grades.aa && !aaFix && <li>No step in {text.name} reaches 4.5:1 on this background.</li>}
      </ul>
    </div>
  )
}

const KEY_MOVES: Record<string, [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
}

export function ContrastMatrix({ scales }: { scales: Scale[] }) {
  const [textName, setTextName] = useState('neutral')
  const [bgName, setBgName] = useState('neutral')
  const [metric, setMetric] = useState<Metric>('wcag')
  const [cell, setCell] = useState({ row: 9, col: 0 })

  const text = scales.find((s) => s.name === textName) ?? scales[0]
  const background = scales.find((s) => s.name === bgName) ?? scales[0]

  const onKeyDown = (e: KeyboardEvent<HTMLTableElement>) => {
    let next: { row: number; col: number } | null = null
    const move = KEY_MOVES[e.key] as [number, number] | undefined
    if (move) {
      next = {
        row: Math.min(LAST, Math.max(0, cell.row + move[0])),
        col: Math.min(LAST, Math.max(0, cell.col + move[1])),
      }
    } else if (e.key === 'Home') next = { row: cell.row, col: 0 }
    else if (e.key === 'End') next = { row: cell.row, col: LAST }
    if (!next) return
    e.preventDefault()
    setCell(next)
    e.currentTarget.querySelector<HTMLButtonElement>(`[data-cell="${next.row}-${next.col}"]`)?.focus()
  }

  const scaleSelect = (label: string, value: string, onChange: (v: string) => void) => (
    <label className="select">
      <span>{label}</span>
      <select
        value={value}
        onChange={(e) => {
          onChange(e.target.value)
        }}
      >
        {scales.map((s) => (
          <option key={s.name} value={s.name}>
            {s.name}
          </option>
        ))}
      </select>
    </label>
  )

  return (
    <section className="section" aria-labelledby="contrast-title">
      <div className="section__head">
        <h2 id="contrast-title" className="section-title">
          Contrast
        </h2>
        <div className="toolbar">
          {scaleSelect('Text', textName, setTextName)}
          {scaleSelect('Background', bgName, setBgName)}
          <div className="segmented" role="radiogroup" aria-label="Metric">
            {(['wcag', 'apca'] as const).map((m) => (
              <label key={m}>
                <input
                  type="radio"
                  name="metric"
                  value={m}
                  checked={metric === m}
                  onChange={() => {
                    setMetric(m)
                  }}
                />
                <span>{m === 'wcag' ? 'WCAG 2' : 'APCA'}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="contrast">
        <div className="matrix-wrap">
          <table className="matrix" onKeyDown={onKeyDown}>
            <caption className="visually-hidden">
              {metric === 'wcag' ? 'WCAG 2 contrast ratio' : 'APCA lightness contrast'} of each {text.name} text step
              (rows) on each {background.name} background step (columns). Use arrow keys to move between cells.
            </caption>
            <thead>
              <tr>
                <th scope="col" className="matrix__corner">
                  <span aria-hidden="true">text / bg</span>
                </th>
                {STEPS.map((step) => (
                  <th key={step} scope="col">
                    {step}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {text.swatches.map((fg, row) => (
                <tr key={fg.step}>
                  <th scope="row">{fg.step}</th>
                  {background.swatches.map((bg, col) => {
                    const grade = cellGrade(metric, fg, bg)
                    const selected = cell.row === row && cell.col === col
                    return (
                      <td key={bg.step}>
                        <button
                          type="button"
                          className="matrix__cell"
                          data-cell={`${row}-${col}`}
                          data-weak={grade === '' || undefined}
                          aria-pressed={selected}
                          tabIndex={selected ? 0 : -1}
                          style={{ background: bg.hex, color: inkFor(bg.rgb) }}
                          aria-label={`${text.name}-${fg.step} on ${background.name}-${bg.step}: ${formatRatio(wcagContrast(fg.rgb, bg.rgb))}, ${formatLc(apcaContrast(fg.rgb, bg.rgb))}, ${grade || 'fails'}`}
                          onClick={() => {
                            setCell({ row, col })
                          }}
                        >
                          {/* The sample uses the real pair; the numbers use readable ink. */}
                          <span className="matrix__sample" style={{ color: fg.hex }} aria-hidden="true">
                            Aa
                          </span>
                          <span className="matrix__value" aria-hidden="true">
                            {cellValue(metric, fg, bg)} {grade && <b>{grade}</b>}
                          </span>
                        </button>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Inspector text={text} background={background} row={cell.row} col={cell.col} />
      </div>
    </section>
  )
}
