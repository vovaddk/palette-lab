import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { roleSwatch } from './tokens/theme'
import { ContrastMatrix } from './ui/components/ContrastMatrix'
import { ExportPanel } from './ui/components/ExportPanel'
import { Preview } from './ui/components/Preview'
import { RecentMenu } from './ui/components/RecentMenu'
import { ScaleHero, ScaleList } from './ui/components/ScaleView'
import { SeedEditor } from './ui/components/SeedEditor'
import { ShapeControls } from './ui/components/ShapeControls'
import { copyText } from './ui/helpers'
import { usePalette } from './ui/usePalette'

function useAnnouncer() {
  const [message, setMessage] = useState('')
  const timer = useRef<number>(undefined)
  const announce = useCallback((text: string) => {
    window.clearTimeout(timer.current)
    setMessage(text)
    timer.current = window.setTimeout(() => {
      setMessage('')
    }, 2600)
  }, [])
  useEffect(() => () => {
    window.clearTimeout(timer.current)
  }, [])
  return { message, announce }
}

export default function App() {
  const { state, dispatch, palette, light, dark } = usePalette()
  const { message, announce } = useAnnouncer()
  const [focusedName, setFocusedName] = useState(state.seeds[0].name)

  const focused = palette.scales.find((s) => s.name === focusedName) ?? palette.scales[0]
  const primary = state.seeds[0].name
  const brandScales = palette.scales.slice(0, state.seeds.length)
  const exportInput = useMemo(() => ({ palette, light, dark }), [palette, light, dark])

  // The tool wears the palette it is building: its one accent is the generated primary role.
  const chrome = {
    '--accent': roleSwatch(light, primary).hex,
    '--on-accent': roleSwatch(light, `on-${primary}`).hex,
    '--accent-fg': roleSwatch(light, `${primary}-fg`).hex,
  } as CSSProperties

  return (
    <div className="app" style={chrome}>
      <a className="skip-link" href="#main">
        Skip to the palette
      </a>
      <header className="masthead">
        <div className="wordmark">
          <h1>palette-lab</h1>
          <span className="wordmark__bar" aria-hidden="true">
            {palette.scales[0].swatches.map((s) => (
              <span key={s.step} style={{ background: s.hex }} />
            ))}
          </span>
        </div>
        <p className="masthead__lede">OKLCH scales, contrast checks and design tokens from your brand colors.</p>
        <div className="masthead__actions">
          <RecentMenu
            onLoad={(next) => {
              dispatch({ type: 'load', state: next })
              setFocusedName(next.seeds[0].name)
              announce('Loaded palette from history')
            }}
          />
          <button
            type="button"
            className="button"
            onClick={() => {
              void copyText(window.location.href).then((ok) => {
                announce(ok ? 'Copied link to this palette' : 'Clipboard is blocked. Copy the address bar instead.')
              })
            }}
          >
            Copy share link
          </button>
        </div>
      </header>

      <div className="layout">
        <aside className="controls" aria-label="Palette controls">
          <SeedEditor seeds={state.seeds} scales={brandScales} dispatch={dispatch} />
          <ShapeControls options={state.options} dispatch={dispatch} />
        </aside>

        <main id="main" className="workspace">
          <ScaleHero scale={focused} announce={announce} />
          <ScaleList scales={palette.scales} focused={focused.name} onFocus={setFocusedName} />
          <Preview light={light} dark={dark} brand={primary} accent={state.seeds.at(1)?.name ?? primary} />
          <ContrastMatrix scales={palette.scales} />
          <ExportPanel input={exportInput} announce={announce} />
        </main>
      </div>

      <footer className="footer">
        <p>
          Color math runs in your browser. Scales are mapped into sRGB with the CSS Color 4 algorithm; contrast uses
          WCAG 2.2 and APCA 0.0.98G.
        </p>
      </footer>

      <div className="toast" role="status" aria-live="polite" data-visible={message !== '' || undefined}>
        {message}
      </div>
    </div>
  )
}
