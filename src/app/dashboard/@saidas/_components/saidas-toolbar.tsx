'use client'

import { Input } from '@/components/ui/input'
import { Search } from 'lucide-react'

interface SaidasToolbarProps {
  searchTerm: string
  onSearchChange: (value: string) => void
}

export function SaidasToolbar({ searchTerm, onSearchChange }: SaidasToolbarProps) {
  return (
    <div className="flex items-center gap-2 rounded-xl border-[1.5px] border-border bg-card p-[14px_16px]">
      <div className="relative flex-1 max-w-sm">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
        <Input
          placeholder="Ex.: 5123"
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-8 bg-[#fafcfb] border-border"
          aria-label="Filtrar saídas por brinco do animal"
        />
      </div>
    </div>
  )
}
