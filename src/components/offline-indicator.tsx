'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

/**
 * Calm, fixed offline banner. Shows while the browser reports no connection
 * and disappears on reconnect. No motion beyond a simple opacity fade.
 */
export function OfflineIndicator() {
  const [offline, setOffline] = useState(false)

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

  return (
    <div
      role="status"
      aria-live="polite"
      aria-hidden={!offline}
      className={cn(
        'fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-4 transition-opacity duration-200',
        offline ? 'opacity-100' : 'pointer-events-none opacity-0'
      )}
    >
      <div className="bg-foreground text-background rounded-md px-4 py-2 text-sm font-medium shadow-md">
        Sem conexão — exibindo dados salvos.
      </div>
    </div>
  )
}
