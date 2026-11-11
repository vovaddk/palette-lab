import { describe, expect, it, vi } from 'vitest'
import { clearRecent, getStorage, loadRecent, MAX_RECENT, pushRecent, RECENT_KEY, type RecentEntry } from './recent'

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  }
}

const entry = (swatches: string[], savedAt: number): RecentEntry => ({ query: `q${savedAt}`, swatches, savedAt })

describe('recent palettes', () => {
  it('stores newest first', () => {
    const storage = memoryStorage()
    pushRecent(storage, entry(['#111111'], 1))
    const list = pushRecent(storage, entry(['#222222'], 2))
    expect(list.map((e) => e.savedAt)).toEqual([2, 1])
    expect(loadRecent(storage)).toEqual(list)
  })

  it('updates the entry with the same seeds instead of duplicating it', () => {
    const storage = memoryStorage()
    pushRecent(storage, entry(['#111111', '#222222'], 1))
    pushRecent(storage, entry(['#333333'], 2))
    const list = pushRecent(storage, entry(['#111111', '#222222'], 3))
    expect(list.map((e) => e.savedAt)).toEqual([3, 2])
  })

  it(`keeps at most ${MAX_RECENT}`, () => {
    const storage = memoryStorage()
    for (let i = 0; i < 12; i++) pushRecent(storage, entry([`#${String(i).padStart(6, '0')}`], i))
    expect(loadRecent(storage)).toHaveLength(MAX_RECENT)
  })

  it('ignores corrupt or foreign data', () => {
    expect(loadRecent(memoryStorage({ [RECENT_KEY]: '{not json' }))).toEqual([])
    expect(loadRecent(memoryStorage({ [RECENT_KEY]: '[{"query":1}]' }))).toEqual([])
  })

  it('returns null instead of throwing when localStorage is blocked', () => {
    const blocked = Object.defineProperty({}, 'localStorage', {
      get() {
        throw new DOMException('The operation is insecure.', 'SecurityError')
      },
    })
    vi.stubGlobal('window', blocked)
    try {
      expect(getStorage()).toBeNull()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('swallows storage errors on write and clear', () => {
    const failing = {
      getItem: () => null,
      setItem: () => {
        throw new DOMException('Quota exceeded', 'QuotaExceededError')
      },
      removeItem: () => {
        throw new DOMException('The operation is insecure.', 'SecurityError')
      },
    }
    expect(pushRecent(failing, entry(['#111111'], 1))).toHaveLength(1)
    expect(() => {
      clearRecent(failing)
    }).not.toThrow()
  })

  it('clears', () => {
    const storage = memoryStorage()
    pushRecent(storage, entry(['#111111'], 1))
    clearRecent(storage)
    expect(loadRecent(storage)).toEqual([])
  })
})
