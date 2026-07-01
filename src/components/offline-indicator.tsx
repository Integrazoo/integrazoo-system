'use client'

import { useEffect, useRef, useState } from 'react'
import { CloudOff, RefreshCw, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import {
  getOutboxCount,
  OUTBOX_CHANGED_EVENT,
  type OutboxCount,
} from '@/lib/offline/outbox'

/**
 * Live outbox count, refreshed whenever the queue emits 'outbox-changed'.
 * SSR-safe: starts at zero and only reads IndexedDB inside an effect.
 */
export function useOutboxCount(): OutboxCount {
  const [count, setCount] = useState<OutboxCount>({ total: 0, pending: 0, error: 0 })

  useEffect(() => {
    let active = true
    const refresh = async () => {
      const c = await getOutboxCount()
      if (active) setCount(c)
    }
    void refresh()
    window.addEventListener(OUTBOX_CHANGED_EVENT, refresh)
    return () => {
      active = false
      window.removeEventListener(OUTBOX_CHANGED_EVENT, refresh)
    }
  }, [])

  return count
}

/**
 * Status pill. Combines connection state with the offline write queue:
 *  - offline                  → "Sem conexão — exibindo dados salvos."
 *  - online + pending writes  → "N registros pendentes" / "Sincronizando…"
 *  - errored writes           → distinct count, surfaced separately
 *  - queue drains to zero     → a one-shot sonner success toast
 */
export function OfflineIndicator() {
  const [offline, setOffline] = useState(false)
  const { pending, error } = useOutboxCount()
  const prevPendingRef = useRef(0)

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine)
    update()
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])

  // One-shot success toast when a non-empty queue drains to zero pending.
  useEffect(() => {
    if (prevPendingRef.current > 0 && pending === 0 && error === 0 && navigator.onLine) {
      toast.success('Tudo sincronizado.')
    }
    prevPendingRef.current = pending
  }, [pending, error])

  const showPill = offline || pending > 0 || error > 0
  const syncing = !offline && pending > 0

  let label: string
  let Icon = CloudOff
  if (offline) {
    label =
      pending > 0
        ? `Sem conexão — ${pending} ${pending === 1 ? 'registro pendente' : 'registros pendentes'}`
        : 'Sem conexão — exibindo dados salvos.'
    Icon = CloudOff
  } else if (syncing) {
    label = `Sincronizando… ${pending} ${pending === 1 ? 'registro' : 'registros'}`
    Icon = RefreshCw
  } else {
    label = `${error} ${error === 1 ? 'registro com erro' : 'registros com erro'}`
    Icon = AlertTriangle
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-hidden={!showPill}
      className={cn(
        'fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 px-4 pb-4 transition-opacity duration-200',
        showPill ? 'opacity-100' : 'pointer-events-none opacity-0',
      )}
    >
      <div
        className={cn(
          'flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium shadow-md',
          offline
            ? 'bg-foreground text-background'
            : syncing
              ? 'bg-primary text-primary-foreground'
              : 'bg-destructive text-white',
        )}
      >
        <Icon className={cn('h-4 w-4', syncing && 'animate-spin')} />
        {label}
      </div>

      {/* Distinct errored-count badge when there are both pending and errored. */}
      {!offline && syncing && error > 0 && (
        <div className="flex items-center gap-1.5 rounded-md bg-destructive px-3 py-1 text-xs font-medium text-white shadow-md">
          <AlertTriangle className="h-3.5 w-3.5" />
          {error} {error === 1 ? 'com erro' : 'com erros'}
        </div>
      )}
    </div>
  )
}
