export interface RecentEntry {
  /** Encoded state, as used in the URL query. */
  query: string
  /** Seed hex colors, used as the entry's identity and its thumbnail. */
  swatches: string[]
  savedAt: number
}

export const RECENT_KEY = 'palette-lab:recent'
export const MAX_RECENT = 8

const isEntry = (v: unknown): v is RecentEntry => {
  if (typeof v !== 'object' || v === null) return false
  const e = v as Record<string, unknown>
  return (
    typeof e.query === 'string' &&
    typeof e.savedAt === 'number' &&
    Array.isArray(e.swatches) &&
    e.swatches.every((s) => typeof s === 'string' && /^#[0-9a-f]{6}$/.test(s))
  )
}

export function loadRecent(storage: Pick<Storage, 'getItem'>): RecentEntry[] {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(RECENT_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter(isEntry).slice(0, MAX_RECENT) : []
  } catch {
    // Corrupt or foreign data: start over rather than break the app.
    return []
  }
}

/**
 * Upserts by seed colors: tweaking curves for the same seeds updates one entry
 * instead of flooding the list. Newest first.
 */
export function pushRecent(storage: Pick<Storage, 'getItem' | 'setItem'>, entry: RecentEntry): RecentEntry[] {
  const id = entry.swatches.join()
  const next = [entry, ...loadRecent(storage).filter((e) => e.swatches.join() !== id)].slice(0, MAX_RECENT)
  try {
    storage.setItem(RECENT_KEY, JSON.stringify(next))
  } catch {
    // Storage full or blocked (private mode): the list still works for this session.
  }
  return next
}

export function clearRecent(storage: Pick<Storage, 'removeItem'>): void {
  try {
    storage.removeItem(RECENT_KEY)
  } catch {
    // Blocked storage: nothing persisted to clear.
  }
}

/**
 * `localStorage`, or null where it is unavailable. The getter itself throws a
 * SecurityError when the browser blocks site data, so it must never be read bare.
 */
export function getStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}
