'use client'

import { ColumnDef } from '@tanstack/react-table'
import { ArrowUp, ArrowDown, ArrowUpDown, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { MatrizRow } from '@/lib/models/bovine'

type SortableColumn = Parameters<
  Exclude<ColumnDef<MatrizRow>['header'], string | undefined>
>[0]['column']

export function SortableHeader({
  column,
  label,
}: {
  column: SortableColumn
  label: string
}) {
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

function formatAge(dateOfBirth: string | null): string {
  if (!dateOfBirth) return '—'
  const birth = new Date(dateOfBirth + 'T00:00:00')
  const now = new Date()
  let years = now.getFullYear() - birth.getFullYear()
  let months = now.getMonth() - birth.getMonth()
  if (months < 0) { years--; months += 12 }
  if (years === 0) return `${months} meses`
  if (months === 0) return `${years} anos`
  return `${years} anos ${months} meses`
}

export function buildColumns(
  onOpenModal: (m: MatrizRow) => void,
): ColumnDef<MatrizRow>[] {
  return [
    {
      accessorKey: 'earTag',
      header: ({ column }) => (
        <div className="flex justify-center">
          <SortableHeader column={column} label="Brinco" />
        </div>
      ),
      cell: ({ getValue }) => (
        <div className="flex justify-center">
          <span className="font-semibold tabular-nums text-ink">{getValue() as string}</span>
        </div>
      ),
    },
    {
      accessorKey: 'name',
      header: ({ column }) => (
        <div className="flex justify-center">
          <SortableHeader column={column} label="Nome" />
        </div>
      ),
      cell: ({ getValue }) => (
        <div className="flex justify-center">
          <span className="text-muted-foreground">{(getValue() as string) || '—'}</span>
        </div>
      ),
    },
    {
      accessorKey: 'breed',
      header: ({ column }) => (
        <div className="flex justify-center">
          <SortableHeader column={column} label="Raça" />
        </div>
      ),
      cell: ({ getValue }) => (
        <div className="flex justify-center">
          <span className="text-sm">{(getValue() as string) || '—'}</span>
        </div>
      ),
    },
    {
      accessorKey: 'dateOfBirth',
      header: ({ column }) => (
        <div className="flex justify-center">
          <SortableHeader column={column} label="Idade" />
        </div>
      ),
      cell: ({ getValue }) => (
        <div className="flex justify-center">
          <span className="text-sm tabular-nums">
            {formatAge(getValue() as string | null)}
          </span>
        </div>
      ),
      sortingFn: (a, b) => {
        const da = a.original.dateOfBirth
          ? new Date(a.original.dateOfBirth + 'T00:00:00').getTime()
          : 0
        const db = b.original.dateOfBirth
          ? new Date(b.original.dateOfBirth + 'T00:00:00').getTime()
          : 0
        return da - db
      },
    },
    {
      accessorKey: 'eventCount',
      header: ({ column }) => (
        <div className="flex justify-center">
          <SortableHeader column={column} label="Eventos" />
        </div>
      ),
      cell: ({ getValue }) => {
        const count = getValue() as number
        return (
          <div className="flex justify-center">
            <span
              className={
                count > 0
                  ? 'inline-flex min-w-7 items-center justify-center rounded-full bg-primary-light px-2 py-0.5 text-sm font-bold tabular-nums text-primary'
                  : 'inline-flex min-w-7 items-center justify-center rounded-full bg-muted px-2 py-0.5 text-sm font-medium tabular-nums text-muted-foreground'
              }
            >
              {count}
            </span>
          </div>
        )
      },
    },
    {
      id: 'actions',
      header: () => null,
      enableSorting: false,
      size: 40,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <Button
            variant="ghost"
            size="icon"
            className="relative h-8 w-8 text-muted-foreground hover:text-foreground before:absolute before:left-1/2 before:top-1/2 before:size-11 before:-translate-x-1/2 before:-translate-y-1/2 before:content-['']"
            onClick={(e) => {
              e.stopPropagation()
              onOpenModal(row.original)
            }}
            aria-label={`Ver eventos de ${row.original.earTag}`}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ]
}
