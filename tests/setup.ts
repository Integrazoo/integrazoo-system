import { vi } from 'vitest';

// Point the app's db at the in-memory PGlite instance.
vi.mock('@/db', async () => {
  const mod = await import('./helpers/test-db');
  return { db: mod.db };
});

// next/headers only works inside a request scope; routes pass the result to
// getSession, which we mock anyway, so a bare Headers object is enough.
vi.mock('next/headers', () => ({
  headers: async () => new Headers(),
}));

// Replace better-auth with a controllable session source. This also avoids
// pulling in the real @/lib/auth (which builds a drizzle adapter on @/db).
vi.mock('@/lib/auth', async () => {
  const ctrl = await import('./helpers/auth-control');
  return {
    auth: {
      api: {
        getSession: async () => ctrl.getSession(),
      },
    },
    isAdmin: (s: { user?: { role?: string } } | null) => s?.user?.role === 'ADMIN',
    requireAdmin: (s: { user?: { role?: string } } | null) => {
      if (s?.user?.role !== 'ADMIN') {
        const e = new Error('Admin role required') as Error & { status: number };
        e.status = 403;
        throw e;
      }
      return s;
    },
    ROLE_USER: 'USER',
    ROLE_ADMIN: 'ADMIN',
  };
});
