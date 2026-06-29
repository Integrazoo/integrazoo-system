/**
 * Offline write queue (outbox) backed by raw IndexedDB — no external deps.
 *
 * Two object stores:
 *  - 'outbox'      keyPath 'id'      — pending/errored writes to replay
 *  - 'herd_mirror' keyPath 'earTag'  — lean herd projection for offline search
 *
 * Every IndexedDB access is SSR-guarded (typeof window / indexedDB checks) so
 * the production build and server render never touch a missing global.
 */

export type OutboxStatus = 'pending' | 'error'

export interface OutboxEntry {
  /** Stable UUID minted ONCE at capture time and reused on every retry. */
  id: string
  url: string
  method: string
  /** Logical entity name, e.g. 'pesagem' | 'saude' | 'reproducao' | 'bovino'. */
  entity: string
  body: unknown
  status: OutboxStatus
  error?: string
  createdAt: number
}

export interface HerdMirrorEntry {
  earTag: string
  name: string | null
  sex: string | null
  status: string | null
}

const DB_NAME = 'integrazoo-offline'
const DB_VERSION = 1
const OUTBOX_STORE = 'outbox'
const MIRROR_STORE = 'herd_mirror'

const OUTBOX_CHANGED_EVENT = 'outbox-changed'

/** True only in a browser with IndexedDB available. */
function hasIndexedDB(): boolean {
  return typeof window !== 'undefined' && typeof indexedDB !== 'undefined'
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDB()) {
      reject(new Error('IndexedDB indisponível'))
      return
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(OUTBOX_STORE)) {
        db.createObjectStore(OUTBOX_STORE, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(MIRROR_STORE)) {
        db.createObjectStore(MIRROR_STORE, { keyPath: 'earTag' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function tx<T>(
  store: string,
  mode: IDBTransactionMode,
  run: (s: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDB().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(store, mode)
        const req = run(transaction.objectStore(store))
        transaction.oncomplete = () => {
          db.close()
          resolve(req.result)
        }
        transaction.onerror = () => {
          db.close()
          reject(transaction.error)
        }
        transaction.onabort = () => {
          db.close()
          reject(transaction.error)
        }
      }),
  )
}

/** Notify listeners (status pill, sync component) that the queue changed. */
function emitChanged() {
  if (typeof window === 'undefined') return
  try {
    window.dispatchEvent(new CustomEvent(OUTBOX_CHANGED_EVENT))
  } catch {
    /* non-critical */
  }
}

// ─── Outbox CRUD ─────────────────────────────────────────────────────────────

export async function addToOutbox(entry: OutboxEntry): Promise<void> {
  if (!hasIndexedDB()) return
  await tx(OUTBOX_STORE, 'readwrite', (s) => s.put(entry))
  emitChanged()
}

export async function getOutboxEntry(id: string): Promise<OutboxEntry | undefined> {
  if (!hasIndexedDB()) return undefined
  return tx<OutboxEntry | undefined>(OUTBOX_STORE, 'readonly', (s) => s.get(id))
}

export async function getAllOutbox(): Promise<OutboxEntry[]> {
  if (!hasIndexedDB()) return []
  const all = await tx<OutboxEntry[]>(OUTBOX_STORE, 'readonly', (s) => s.getAll())
  return (all ?? []).sort((a, b) => a.createdAt - b.createdAt)
}

export async function updateOutboxEntry(entry: OutboxEntry): Promise<void> {
  if (!hasIndexedDB()) return
  await tx(OUTBOX_STORE, 'readwrite', (s) => s.put(entry))
  emitChanged()
}

export async function deleteOutboxEntry(id: string): Promise<void> {
  if (!hasIndexedDB()) return
  await tx(OUTBOX_STORE, 'readwrite', (s) => s.delete(id))
  emitChanged()
}

export interface OutboxCount {
  total: number
  pending: number
  error: number
}

export async function getOutboxCount(): Promise<OutboxCount> {
  const all = await getAllOutbox()
  let pending = 0
  let error = 0
  for (const e of all) {
    if (e.status === 'error') error++
    else pending++
  }
  return { total: all.length, pending, error }
}

// ─── herd_mirror get/put/search ──────────────────────────────────────────────

export async function putMirror(entry: HerdMirrorEntry): Promise<void> {
  if (!hasIndexedDB()) return
  await tx(MIRROR_STORE, 'readwrite', (s) => s.put(entry))
}

export async function putMirrorMany(entries: HerdMirrorEntry[]): Promise<void> {
  if (!hasIndexedDB() || entries.length === 0) return
  const db = await openDB()
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(MIRROR_STORE, 'readwrite')
    const store = transaction.objectStore(MIRROR_STORE)
    for (const e of entries) store.put(e)
    transaction.oncomplete = () => {
      db.close()
      resolve()
    }
    transaction.onerror = () => {
      db.close()
      reject(transaction.error)
    }
    transaction.onabort = () => {
      db.close()
      reject(transaction.error)
    }
  })
}

export async function getMirror(earTag: string): Promise<HerdMirrorEntry | undefined> {
  if (!hasIndexedDB()) return undefined
  return tx<HerdMirrorEntry | undefined>(MIRROR_STORE, 'readonly', (s) => s.get(earTag))
}

export async function searchMirror(query: string, limit = 5): Promise<HerdMirrorEntry[]> {
  if (!hasIndexedDB()) return []
  const all = await tx<HerdMirrorEntry[]>(MIRROR_STORE, 'readonly', (s) => s.getAll())
  const q = query.trim().toLowerCase()
  const rows = all ?? []
  const filtered = q
    ? rows.filter(
        (r) =>
          r.earTag.toLowerCase().includes(q) ||
          (r.name ?? '').toLowerCase().includes(q),
      )
    : rows
  return filtered.slice(0, limit)
}

// ─── queuedFetch ─────────────────────────────────────────────────────────────

/**
 * Build an optimistic synthetic 201 Response so the calling modal closes with a
 * "será sincronizado" message exactly as it would on a real success.
 */
function optimisticResponse(entry: OutboxEntry): Response {
  const payload = {
    queued: true,
    id: entry.id,
    message: 'Sem conexão — o registro será sincronizado automaticamente.',
  }
  return new Response(JSON.stringify(payload), {
    status: 201,
    headers: { 'Content-Type': 'application/json' },
  })
}

/**
 * Network-aware fetch with offline persistence.
 *
 * - If online AND the live fetch resolves (any HTTP status), it is passed
 *   through untouched — the caller handles non-ok statuses (e.g. 409/400).
 * - If offline, OR the fetch throws (network TypeError), the request is
 *   persisted to the outbox and an optimistic 201 is resolved.
 *
 * The request body is expected to be a JSON string carrying the pre-minted
 * `id`. That same id keys the outbox row so retries reuse it verbatim.
 */
export async function queuedFetch(
  url: string,
  opts: RequestInit,
  entity: string,
): Promise<Response> {
  const method = (opts.method || 'GET').toUpperCase()
  let parsedBody: unknown = undefined
  if (typeof opts.body === 'string') {
    try {
      parsedBody = JSON.parse(opts.body)
    } catch {
      parsedBody = opts.body
    }
  }

  const id =
    parsedBody && typeof parsedBody === 'object' && 'id' in (parsedBody as Record<string, unknown>)
      ? String((parsedBody as Record<string, unknown>).id)
      : mintId()

  const entry: OutboxEntry = {
    id,
    url,
    method,
    entity,
    body: parsedBody,
    status: 'pending',
    createdAt: Date.now(),
  }

  const online = typeof navigator === 'undefined' ? true : navigator.onLine

  if (online) {
    try {
      const res = await fetch(url, opts)
      return res
    } catch {
      // Network failure mid-flight: fall through to persist.
    }
  }

  await addToOutbox(entry)
  return optimisticResponse(entry)
}

// ─── replayOutbox ────────────────────────────────────────────────────────────

export interface ReplayResult {
  drained: number
  errored: number
  remaining: number
  sessionExpired: boolean
}

/**
 * Drain pending outbox items in createdAt order.
 *
 * - On 401 from a replay: STOP immediately, keep everything queued, surface
 *   `sessionExpired: true` so the caller can show "Sessão expirada".
 * - On 409 (duplicate / conflicting ear tag): mark the item status 'error'.
 * - On 2xx success: delete the item.
 * - On other failures / network errors: leave the item pending and stop the
 *   drain (it will be retried later).
 */
export async function replayOutbox(): Promise<ReplayResult> {
  const result: ReplayResult = {
    drained: 0,
    errored: 0,
    remaining: 0,
    sessionExpired: false,
  }
  if (!hasIndexedDB()) return result
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const all = await getAllOutbox()
    result.remaining = all.filter((e) => e.status === 'pending').length
    return result
  }

  const all = await getAllOutbox()
  const pending = all.filter((e) => e.status === 'pending')

  for (const entry of pending) {
    let res: Response
    try {
      res = await fetch(entry.url, {
        method: entry.method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry.body),
      })
    } catch {
      // Network dropped mid-drain: stop, keep this and the rest pending.
      break
    }

    if (res.status === 401) {
      result.sessionExpired = true
      break
    }

    if (res.status === 409) {
      await updateOutboxEntry({
        ...entry,
        status: 'error',
        error: 'Brinco em conflito — registro não sincronizado.',
      })
      result.errored++
      continue
    }

    if (res.ok) {
      await deleteOutboxEntry(entry.id)
      result.drained++
      continue
    }

    // Other 4xx/5xx: park as error so it does not block the queue forever.
    let message = `Falha ao sincronizar (HTTP ${res.status}).`
    try {
      const data = await res.json()
      if (data?.error) message = String(data.error)
    } catch {
      /* ignore */
    }
    await updateOutboxEntry({ ...entry, status: 'error', error: message })
    result.errored++
  }

  const after = await getAllOutbox()
  result.remaining = after.filter((e) => e.status === 'pending').length
  return result
}

// ─── sign-out teardown ───────────────────────────────────────────────────────

/**
 * Wipe ALL offline state (outbox + herd mirror) by deleting the IndexedDB
 * database. Called on sign-out so a shared device never leaks one user's
 * queued writes or herd projection to the next person who logs in.
 *
 * Resolves even when IndexedDB is unavailable or the delete is blocked, so it
 * never stalls a sign-out redirect.
 */
export async function clearOfflineData(): Promise<void> {
  if (!hasIndexedDB()) return
  await new Promise<void>((resolve) => {
    let settled = false
    const done = () => {
      if (settled) return
      settled = true
      resolve()
    }
    try {
      const req = indexedDB.deleteDatabase(DB_NAME)
      req.onsuccess = done
      req.onerror = done
      // Another open connection can block deletion; do not hang the sign-out.
      req.onblocked = done
    } catch {
      done()
    }
  })
  emitChanged()
}

// ─── helpers ─────────────────────────────────────────────────────────────────

/** Mint a UUID. Falls back to a manual v4 when crypto.randomUUID is absent. */
export function mintId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  // RFC4122 v4 fallback
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

export { OUTBOX_CHANGED_EVENT }
