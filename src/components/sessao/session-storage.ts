// ---------------------------------------------------------------------------
// localStorage persistence for the "Sessão de manejo" (chute-day) queue.
// ---------------------------------------------------------------------------
// The queue lives in React state and is mirrored here on every mutation so a
// phone lock / reload mid-chute never loses entries. ONE idempotencyKey is
// generated per session-commit and persisted alongside the queue, so an
// offline retry replays the IDENTICAL POST (a no-op on the server).
//
// Keyed per user so two accounts on the same device never collide.

export type SessaoQueueRow = {
  /** Stable per-row id; doubles as clientRef sent to the API. */
  clientRef: string;
  bovineEarTag: string;
  weightKG: number;
};

export type SessaoPersistedState = {
  idempotencyKey: string;
  queue: SessaoQueueRow[];
};

const KEY_PREFIX = "integrazoo:sessao:";

function storageKey(userId: string): string {
  return `${KEY_PREFIX}${userId}`;
}

export function loadSessao(userId: string): SessaoPersistedState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SessaoPersistedState;
    if (
      !parsed ||
      typeof parsed.idempotencyKey !== "string" ||
      !Array.isArray(parsed.queue)
    ) {
      return null;
    }
    // Defensive: keep only well-formed rows.
    const queue = parsed.queue.filter(
      (r): r is SessaoQueueRow =>
        !!r &&
        typeof r.clientRef === "string" &&
        typeof r.bovineEarTag === "string" &&
        typeof r.weightKG === "number",
    );
    return { idempotencyKey: parsed.idempotencyKey, queue };
  } catch {
    return null;
  }
}

export function saveSessao(userId: string, state: SessaoPersistedState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(state));
  } catch {
    /* storage full / private mode — non-critical, queue stays in memory */
  }
}

export function clearSessao(userId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(storageKey(userId));
  } catch {
    /* non-critical */
  }
}

export function newIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `sessao-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
