import { useId, useState, type CSSProperties } from 'react'
import { CVD_MATRICES, CVD_TYPES, type CvdType } from '../../color/cvd'
import { auditTheme, type Theme, type ThemeMode } from '../../tokens/theme'
import { formatLc, formatRatio } from '../helpers'

const CVD_LABELS: Record<CvdType, string> = {
  protanopia: 'Protanopia (no red cones)',
  deuteranopia: 'Deuteranopia (no green cones)',
  tritanopia: 'Tritanopia (no blue cones)',
  achromatopsia: 'Achromatopsia (no color)',
}

/** feColorMatrix wants a 4×5 RGBA matrix; the simulation only touches RGB. */
const feMatrix = (type: CvdType): string => {
  const m = CVD_MATRICES[type]
  return `${m[0]} ${m[1]} ${m[2]} 0 0 ${m[3]} ${m[4]} ${m[5]} 0 0 ${m[6]} ${m[7]} ${m[8]} 0 0 0 0 0 1 0`
}

function CvdFilters() {
  return (
    <svg className="visually-hidden" aria-hidden="true" focusable="false">
      {CVD_TYPES.map((type) => (
        <filter key={type} id={`cvd-${type}`} colorInterpolationFilters="linearRGB">
          <feColorMatrix type="matrix" values={feMatrix(type)} />
        </filter>
      ))}
    </svg>
  )
}

/**
 * Every role as `--t-<role>`, plus fixed `--pv-brand*` / `--pv-accent*` aliases for the
 * first two seeds, whose names are user-defined and so unknown to the stylesheet.
 */
function themeVars(theme: Theme, brand: string, accent: string): CSSProperties {
  const vars: Record<string, string> = Object.fromEntries(theme.roles.map((r) => [`--t-${r.name}`, r.swatch.hex]))
  for (const [alias, name] of [
    ['brand', brand],
    ['accent', accent],
  ] as const) {
    vars[`--pv-${alias}`] = vars[`--t-${name}`]
    vars[`--pv-on-${alias}`] = vars[`--t-on-${name}`]
    vars[`--pv-${alias}-subtle`] = vars[`--t-${name}-subtle`]
    vars[`--pv-${alias}-fg`] = vars[`--t-${name}-fg`]
  }
  return vars
}

const INVOICES = [
  { id: '#1048', customer: 'Northwind Studio', amount: '$4,280.00', status: 'Paid', tone: 'success' },
  { id: '#1047', customer: 'Kettle & Co.', amount: '$960.00', status: 'Sent', tone: 'info' },
  { id: '#1046', customer: 'Okafor Design', amount: '$2,115.50', status: 'Due soon', tone: 'warning' },
  { id: '#1045', customer: 'Lumen Bikes', amount: '$730.00', status: 'Overdue', tone: 'danger' },
] as const

function MiniApp() {
  const id = useId()
  return (
    <div className="mini">
      <div className="mini__nav">
        <span className="mini__brand">Ledgerly</span>
        <span className="mini__navitem" aria-current="page">
          Invoices
        </span>
        <span className="mini__navitem">Customers</span>
        <span className="mini__navitem">Reports</span>
        <span className="mini__badge">New</span>
      </div>

      <div className="mini__body">
        <div className="mini__alerts">
          <p className="mini__alert" data-tone="info">3 invoices are due this week.</p>
          <p className="mini__alert" data-tone="success">Northwind Studio paid invoice #1048.</p>
          <p className="mini__alert" data-tone="warning">The card on file expires in 12 days.</p>
          <p className="mini__alert" data-tone="danger">Invoice #1045 is 9 days overdue.</p>
        </div>

        <article className="mini__card">
          <p className="mini__muted">Invoice #1049, draft</p>
          <p className="mini__amount">$3,412.00</p>
          <p className="mini__muted">Okafor Design, due 28 November</p>
          <div className="mini__actions">
            <button type="button" className="mini__button" data-tone="brand">
              Send invoice
            </button>
            <button type="button" className="mini__button mini__button--outline">
              Download PDF
            </button>
            <button type="button" className="mini__button" data-tone="danger">
              Delete
            </button>
          </div>
          <span className="mini__link">View payment history</span>
        </article>

        <form
          className="mini__card mini__form"
          onSubmit={(e) => {
            e.preventDefault()
          }}
        >
          <label htmlFor={`${id}-email`}>Billing email</label>
          <input id={`${id}-email`} type="email" defaultValue="accounts@okafor.design" />
          <label htmlFor={`${id}-terms`}>Payment terms</label>
          <select id={`${id}-terms`} defaultValue="30">
            <option value="14">Net 14</option>
            <option value="30">Net 30</option>
            <option value="60">Net 60</option>
          </select>
          <label className="mini__check">
            <input type="checkbox" defaultChecked /> Send a reminder 3 days before the due date
          </label>
          <button type="submit" className="mini__button" data-tone="brand">
            Save terms
          </button>
        </form>

        <table className="mini__table">
          <caption className="visually-hidden">Recent invoices</caption>
          <thead>
            <tr>
              <th scope="col">Invoice</th>
              <th scope="col">Customer</th>
              <th scope="col" className="num">
                Amount
              </th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {INVOICES.map((row) => (
              <tr key={row.id}>
                <td>{row.id}</td>
                <td>{row.customer}</td>
                <td className="num">{row.amount}</td>
                <td>
                  <span className="mini__status" data-tone={row.tone}>
                    {row.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

interface Props {
  light: Theme
  dark: Theme
  /** Seed names shown as the preview's main brand color and its secondary accent. */
  brand: string
  accent: string
}

export function Preview({ light, dark, brand, accent }: Props) {
  const [mode, setMode] = useState<ThemeMode>('light')
  const [cvd, setCvd] = useState<CvdType | 'none'>('none')
  const theme = mode === 'light' ? light : dark
  const audit = auditTheme(theme)
  const failing = audit.filter((r) => !r.pass).length

  return (
    <section id="preview" className="section" aria-labelledby="preview-title">
      <CvdFilters />
      <div className="section__head">
        <h2 id="preview-title" className="section-title">
          Preview
        </h2>
        <div className="toolbar">
          <div className="segmented" role="radiogroup" aria-label="Theme">
            {(['light', 'dark'] as const).map((m) => (
              <label key={m}>
                <input
                  type="radio"
                  name="preview-mode"
                  value={m}
                  checked={mode === m}
                  onChange={() => {
                    setMode(m)
                  }}
                />
                <span>{m === 'light' ? 'Light' : 'Dark'}</span>
              </label>
            ))}
          </div>
          <label className="select">
            <span>Vision</span>
            <select
              value={cvd}
              onChange={(e) => {
                setCvd(e.target.value as CvdType | 'none')
              }}
            >
              <option value="none">Typical color vision</option>
              {CVD_TYPES.map((t) => (
                <option key={t} value={t}>
                  {CVD_LABELS[t]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="preview" style={themeVars(theme, brand, accent)}>
        <div
          className="preview__stage"
          data-mode={mode}
          style={{ filter: cvd === 'none' ? undefined : `url(#cvd-${cvd})` }}
        >
          <MiniApp />
        </div>

        <div className="audit">
          <h3 className="audit__title">
            {mode === 'light' ? 'Light' : 'Dark'} theme pairs
            <span className={failing ? 'pill pill--fail' : 'pill pill--pass'}>
              {failing ? `${failing} below minimum` : 'All pass'}
            </span>
          </h3>
          <p className="panel__hint">
            Dark roles are derived from light ones by flipping each role’s lightness distance from the canvas, then
            re-checking contrast. Text needs 4.5:1, UI parts 3:1.
          </p>
          <table className="audit__table">
            <thead>
              <tr>
                <th scope="col">Pair</th>
                <th scope="col" className="num">
                  WCAG
                </th>
                <th scope="col" className="num">
                  APCA
                </th>
                <th scope="col">
                  <span className="visually-hidden">Result</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {audit.map((row) => (
                <tr key={`${row.fg}/${row.bg}`}>
                  <th scope="row">
                    <span className="audit__pair" style={{ background: `var(--t-${row.bg})`, color: `var(--t-${row.fg})` }}>
                      Aa
                    </span>
                    {row.fg} on {row.bg}
                  </th>
                  <td className="num">{formatRatio(row.ratio)}</td>
                  <td className="num">{formatLc(row.lc)}</td>
                  <td>
                    <span className={row.pass ? 'pill pill--pass' : 'pill pill--fail'}>{row.pass ? 'Pass' : 'Fail'}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
