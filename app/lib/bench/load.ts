/**
 * Data loader for the benches. In the Next app the JSON ships from /public/data and is
 * fetched on demand. In the standalone single-file build the same JSON is inlined on
 * window.__TX_DATA__ keyed by path, so the components never need to know which host they run in.
 */
declare global { interface Window { __TX_DATA__?: Record<string, unknown> } }

export async function loadJson<T>(path: string): Promise<T> {
  if (typeof window !== 'undefined' && window.__TX_DATA__ && path in window.__TX_DATA__) return window.__TX_DATA__[path] as T
  const r = await fetch(path); if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return r.json() as Promise<T>
}
