type Entry = { value: unknown; expires: number }

declare global {
  // eslint-disable-next-line no-var
  var _cmsMemoryCache: Map<string, Entry> | undefined
  // eslint-disable-next-line no-var
  var _cmsMemoryInflight: Map<string, Promise<unknown>> | undefined
}

const store = () => (global._cmsMemoryCache ??= new Map())
const inflight = () => (global._cmsMemoryInflight ??= new Map())

/**
 * Per-instance cache with in-flight de-duplication. Public pages hit the database on
 * every view; this collapses bursts into one query per TTL so serverless instances
 * stop exhausting the Atlas connection limit. Failures are never cached.
 */
export async function cached<T>(key: string, ttlMs: number, loader: () => Promise<T>): Promise<T> {
  const hit = store().get(key)
  if (hit && hit.expires > Date.now()) return hit.value as T

  const pending = inflight().get(key)
  if (pending) return pending as Promise<T>

  const promise = loader()
    .then((value) => {
      store().set(key, { value, expires: Date.now() + ttlMs })
      return value
    })
    .finally(() => {
      inflight().delete(key)
    })
  inflight().set(key, promise)
  return promise
}

export function invalidateCached(prefix: string) {
  for (const key of store().keys()) {
    if (key.startsWith(prefix)) store().delete(key)
  }
}
