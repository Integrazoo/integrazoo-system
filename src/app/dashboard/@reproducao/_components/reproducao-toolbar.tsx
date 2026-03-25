'use client'

import { Input } from '@/components/ui/input'
import { Search } from 'lucide-react'

interface ReproducaoToolbarProps {
  searchTerm: string
  onSearchChange: (value: string) => void
}

export function ReproducaoToolbar({
  searchTerm,
  onSearchChange,
}: ReproducaoToolbarProps) {
  return (
    <div className="flex items-center gap-2">
      <div className="relative flex-1 max-w-sm">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar por brinco ou nome..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-8"
        />
      </div>
    </div>
  )
}
