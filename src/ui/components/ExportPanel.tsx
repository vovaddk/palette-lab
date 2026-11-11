import { useId, useMemo, useState, type KeyboardEvent } from 'react'
import { EXPORT_FORMATS, exportTokens, type ColorFormat, type ExportFormat, type ExportInput } from '../../tokens/export'
import { copyText, downloadText } from '../helpers'

interface Props {
  input: Omit<ExportInput, 'colorFormat'>
  announce: (message: string) => void
}

export function ExportPanel({ input, announce }: Props) {
  const id = useId()
  const [format, setFormat] = useState<ExportFormat>('css')
  const [colorFormat, setColorFormat] = useState<ColorFormat>('oklch')
  const code = useMemo(() => exportTokens(format, { ...input, colorFormat }), [format, input, colorFormat])
  const current = EXPORT_FORMATS.find((f) => f.id === format) ?? EXPORT_FORMATS[0]

  // Tabs follow the ARIA pattern: arrow keys move and select.
  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!delta) return
    e.preventDefault()
    const index = EXPORT_FORMATS.findIndex((f) => f.id === format)
    const next = EXPORT_FORMATS[(index + delta + EXPORT_FORMATS.length) % EXPORT_FORMATS.length]
    setFormat(next.id)
    e.currentTarget.querySelector<HTMLButtonElement>(`#${CSS.escape(`${id}-${next.id}`)}`)?.focus()
  }

  return (
    <section className="section" aria-labelledby="export-title">
      <div className="section__head">
        <h2 id="export-title" className="section-title">
          Export
        </h2>
        <div className="segmented" role="radiogroup" aria-label="Color values">
          {(['oklch', 'hex'] as const).map((f) => (
            <label key={f}>
              <input
                type="radio"
                name="color-format"
                value={f}
                checked={colorFormat === f}
                onChange={() => {
                  setColorFormat(f)
                }}
              />
              <span>{f === 'hex' ? 'Hex' : 'OKLCH'}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="export">
        <div className="tabs" role="tablist" aria-label="Export format" onKeyDown={onTabKey}>
          {EXPORT_FORMATS.map((f) => (
            <button
              key={f.id}
              id={`${id}-${f.id}`}
              type="button"
              role="tab"
              aria-selected={f.id === format}
              aria-controls={`${id}-panel`}
              tabIndex={f.id === format ? 0 : -1}
              onClick={() => {
                setFormat(f.id)
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${format}`} className="export__panel">
          <div className="export__actions">
            <span className="export__file">{current.filename}</span>
            <button
              type="button"
              className="button"
              onClick={() => {
                void copyText(code).then((ok) => {
                  announce(ok ? `Copied ${current.label}` : 'Clipboard is blocked. Select the code and copy it manually.')
                })
              }}
            >
              Copy code
            </button>
            <button
              type="button"
              className="button button--quiet"
              onClick={() => {
                downloadText(code, current.filename, current.mime)
                announce(`Downloaded ${current.filename}`)
              }}
            >
              Download
            </button>
          </div>
          <pre className="code" tabIndex={0} aria-label={`${current.label} code`}>
            <code>{code}</code>
          </pre>
        </div>
      </div>
    </section>
  )
}
