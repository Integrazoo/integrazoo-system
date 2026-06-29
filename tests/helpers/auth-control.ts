// Controls the session returned by the mocked `@/lib/auth` (see tests/setup.ts).
// Tests call setSession(...) to act as a given user.
export type TestSession = {
  user: { id: string; role?: string; name?: string; email?: string };
} | null;

let current: TestSession = null;

export function setSession(session: TestSession): void {
  current = session;
}

export function getSession(): TestSession {
  return current;
}

export function clearSession(): void {
  current = null;
}
