// localStorage can be missing or throw (private mode, blocked site data); the shop must still work without it.
const PREFIX = 'backline:'

/** Reads a saved value. The shape is not checked here: callers validate what they get back. */
export function load(key: string, fallback: unknown): unknown {
  try {
    const raw = window.localStorage.getItem(PREFIX + key)
    return raw == null ? fallback : (JSON.parse(raw) as unknown)
  } catch {
    return fallback
  }
}

export function save(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // Nothing to do: the state simply lives for this visit only.
  }
}

/**
 * Calls `handler` with the new value whenever another tab of the shop changes `key`.
 * The browser fires `storage` only in the other tabs, never in the one that wrote, so this cannot loop.
 */
export function onExternalChange(key: string, handler: (value: unknown) => void): () => void {
  const listener = (event: StorageEvent) => {
    // key === null means another tab cleared all storage.
    if (event.key !== null && event.key !== PREFIX + key) return
    let value: unknown
    try {
      value = event.newValue == null ? null : JSON.parse(event.newValue)
    } catch {
      return
    }
    handler(value)
  }
  window.addEventListener('storage', listener)
  return () => window.removeEventListener('storage', listener)
}
