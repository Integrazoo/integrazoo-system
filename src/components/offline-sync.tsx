'use client'

import { useEffect, useRef } from 'react'
import { toast } from 'sonner'
import { replayOutbox, putMirrorMany, type HerdMirrorEntry } from '@/lib/offline/outbox'

/**
 * Headless component that drains the offline outbox.
 *
 * Replay triggers (iOS Safari has no Background Sync, so we cover several):
 *  - the window 'online' event
 *  - 'visibilitychange' when the tab becomes visible
 *  - a 30s interval fallback
 *
 * A single in-flight guard prevents overlapping drains. Mounts once in the
 * dashboard layout.
 */
export function OfflineSync() {
  const runningRef = useRef(false)

  useEffect(() => {
    let cancelled = false

    const run = async () => {
      if (runningRef.current) return
      if (typeof navigator !== 'undefined' && !navigator.onLine) return
      runningRef.current = true
      try {
        const result = await replayOutbox()
        if (cancelled) return
        if (result.sessionExpired) {
          toast.error('Sessão expirada. Entre novamente para sincronizar.')
        } else if (result.drained > 0 && result.remaining === 0 && result.errored === 0) {
          toast.success('Registros sincronizados com sucesso.')
        }
      } catch {
        /* non-critical; retried on the next trigger */
      } finally {
        runningRef.current = false
      }
    }

    const onVisibility = () => {
      if (document.visibilityState === 'visible') void run()
    }

    window.addEventListener('online', run)
    document.addEventListener('visibilitychange', onVisibility)
    const interval = window.setInterval(run, 30_000)

    // Seed the WHOLE herd into the offline mirror once on mount, so offline
    // ear-tag search works even for animals the user never opened this session.
    const seedHerd = async () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return
      try {
        const res = await fetch('/api/bovinos/sync/bootstrap')
        if (!res.ok) return
        const rows = (await res.json()) as HerdMirrorEntry[]
        if (cancelled || !Array.isArray(rows)) return
        await putMirrorMany(
          rows.map((r) => ({
            earTag: r.earTag,
            name: r.name ?? null,
            sex: r.sex ?? null,
            status: r.status ?? null,
          })),
        )
      } catch {
        /* non-critical */
      }
    }

    // Initial drain + herd seed on mount.
    void run()
    void seedHerd()

    return () => {
      cancelled = true
      window.removeEventListener('online', run)
      document.removeEventListener('visibilitychange', onVisibility)
      window.clearInterval(interval)
    }
  }, [])

  return null
}
