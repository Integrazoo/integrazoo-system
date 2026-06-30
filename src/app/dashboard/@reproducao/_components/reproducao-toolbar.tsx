'use client'

import { Input } from '@/components/ui/input'
import { Search } from 'lucide-react'

interface ReproducaoToolbarProps {
  searchTerm: string
  onSearchChange: (value: string) => void
  totalCount?: number
}

export function ReproducaoToolbar({
  searchTerm,
  onSearchChange,
  totalCount,
}: ReproducaoToolbarProps) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border-[1.5px] border-border bg-card p-[14px_16px]">
      <div className="relative flex-1 max-w-sm">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
        <Input
          placeholder="Ex.: 5123 ou Mimosa"
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-8 bg-[#fafcfb] border-border"
          aria-label="Buscar matriz por brinco ou nome"
        />
      </div>
      {totalCount != null && (
        <p className="text-sm text-muted-foreground hidden sm:block shrink-0">
          {totalCount} {totalCount === 1 ? 'matriz' : 'matrizes'}
        </p>
      )}
    </div>
  )
}
