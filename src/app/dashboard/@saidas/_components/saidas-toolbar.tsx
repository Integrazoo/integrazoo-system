'use client'

import { Input } from '@/components/ui/input'
import { Search } from 'lucide-react'

interface SaidasToolbarProps {
  searchTerm: string
  onSearchChange: (value: string) => void
}

export function SaidasToolbar({ searchTerm, onSearchChange }: SaidasToolbarProps) {
  return (
    <div className="flex items-center gap-2">
      <div className="relative flex-1 max-w-sm">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Filtrar por brinco do animal..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-8"
        />
      </div>
    </div>
  )
}
