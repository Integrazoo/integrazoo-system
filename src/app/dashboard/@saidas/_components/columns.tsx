'use client'

import { ColumnDef } from '@tanstack/react-table'
import { ArrowUp, ArrowDown, ArrowUpDown, Edit2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Disposal } from '@/lib/models/disposal'
import { ReasonBadge } from '@/components/bovine/bovine_badges'

type SortableColumn = Parameters<
  Exclude<ColumnDef<Disposal>['header'], string | undefined>
>[0]['column']

export function SortableHeader({ column, label }: { column: SortableColumn; label: string }) {
  const sorted = column.getIsSorted()

  return (
    <Button
      variant="ghost"
      size="sm"
      className="-ml-3 h-8 gap-1 data-[state=open]:bg-accent"
      onClick={() => column.toggleSorting(sorted === 'asc')}
      aria-label={`Ordenar por ${label}`}
    >
      {label}
      {sorted === 'asc' ? (
        <ArrowUp className="h-3.5 w-3.5" />
      ) : sorted === 'desc' ? (
        <ArrowDown className="h-3.5 w-3.5" />
      ) : (
        <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />
      )}
    </Button>
  )
}

function formatDate(date?: string | Date) {
  if (!date) return '—'
  const dt = typeof date === 'string' ? new Date(date) : date
  return dt.toLocaleDateString('pt-BR', { timeZone: 'UTC' })
}

export function buildColumns(
  onEdit: (disposal: Disposal) => void,
  onDelete: (disposal: Disposal) => void,
): ColumnDef<Disposal>[] {
  return [
    {
      accessorFn: (row) => row.bovineEarTag,
      id: 'bovineEarTag',
      header: ({ column }) => <SortableHeader column={column} label="Brinco" />,
      cell: ({ getValue }) => <span className="font-medium tabular-nums">{getValue() as string}</span>,
    },
    {
      accessorKey: 'date',
      header: ({ column }) => <SortableHeader column={column} label="Data da saída" />,
      cell: ({ getValue }) => <span className="tabular-nums">{formatDate(getValue() as string | Date)}</span>,
      sortingFn: (a, b) => {
        const da = new Date(a.original.date).getTime() || 0
        const db = new Date(b.original.date).getTime() || 0
        return da - db
      },
    },
    {
      accessorKey: 'reason',
      header: ({ column }) => <SortableHeader column={column} label="Motivo" />,
      cell: ({ getValue }) => <ReasonBadge reason={getValue() as string} />,
    },
    {
      accessorKey: 'observation',
      header: ({ column }) => <SortableHeader column={column} label="Descrição" />,
      cell: ({ getValue }) => <span>{(getValue() as string) || 'N/A'}</span>,
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">Ações</span>,
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation()
              onEdit(row.original)
            }}
            aria-label="Editar saída"
          >
            <Edit2 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation()
              onDelete(row.original)
            }}
            aria-label="Excluir saída"
          >
            <Trash2 className="h-4 w-4 text-red-500" />
          </Button>
        </div>
      ),
    },
  ]
}
