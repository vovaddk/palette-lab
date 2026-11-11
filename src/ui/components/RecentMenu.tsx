import { useEffect, useRef, useState } from 'react'
import { clearRecent, getStorage, loadRecent, type RecentEntry } from '../../state/recent'
import { decodeState, type AppState } from '../../state/url'
import { RECENT_EVENT } from '../usePalette'

const readRecent = (): RecentEntry[] => {
  const storage = getStorage()
  return storage ? loadRecent(storage) : []
}

const timeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export function RecentMenu({ onLoad }: { onLoad: (state: AppState) => void }) {
  const [entries, setEntries] = useState<RecentEntry[]>(readRecent)
  const details = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    const refresh = () => {
      setEntries(readRecent())
    }
    window.addEventListener(RECENT_EVENT, refresh)
    // Another tab may have saved palettes too.
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener(RECENT_EVENT, refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])

  const close = () => {
    if (details.current) details.current.open = false
  }

  return (
    <details
      ref={details}
      className="recent"
      onKeyDown={(e) => {
        if (e.key === 'Escape') close()
      }}
    >
      <summary className="button button--quiet">Recent</summary>
      <div className="recent__menu">
        {entries.length === 0 ? (
          <p className="recent__empty">Palettes you build are kept here, on this device only.</p>
        ) : (
          <>
            <ul>
              {entries.map((entry) => (
                <li key={entry.query}>
                  <button
                    type="button"
                    className="recent__item"
                    onClick={() => {
                      const state = decodeState(entry.query)
                      if (state) onLoad(state)
                      close()
                    }}
                  >
                    <span className="recent__chips" aria-hidden="true">
                      {entry.swatches.map((hex, i) => (
                        <span key={i} style={{ background: hex }} />
                      ))}
                    </span>
                    <span>
                      {entry.swatches.join(', ')}
                      <small>{timeFormat.format(entry.savedAt)}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              className="button button--quiet button--small"
              onClick={() => {
                const storage = getStorage()
                if (storage) clearRecent(storage)
                setEntries([])
              }}
            >
              Clear history
            </button>
          </>
        )}
      </div>
    </details>
  )
}
