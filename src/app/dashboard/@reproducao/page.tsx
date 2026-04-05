"use client"

import { useEffect, useState, useCallback, useMemo } from 'react'
import {
  SortingState,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { MatrizRow } from '@/lib/models/bovine'
import { Pagination } from '@/lib/models/pagination'
import { buildColumns } from './_components/columns'
import { TableSkeleton } from './_components/table-skeleton'
import { ReproducaoToolbar } from './_components/reproducao-toolbar'
import { MatrizEventsModal } from '@/components/reproductive-event/matriz-events-modal'

export default function ReproductivePage() {
  const [matrizes, setMatrizes] = useState<MatrizRow[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const [searchTerm, setSearchTerm] = useState('')
  const [sorting, setSorting] = useState<SortingState>([])
  const [selectedMatriz, setSelectedMatriz] = useState<MatrizRow | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const fetchData = useCallback(async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      params.append('page', String(currentPage))
      if (searchTerm) params.append('search', searchTerm)
      const res = await fetch(`/api/bovinos/matrizes?${params.toString()}`)
      if (!res.ok) throw new Error('Falha ao buscar matrizes')
      const json = await res.json()
      setMatrizes(json.data)
      setPagination(json.pagination)
    } catch {
      toast.error('Não foi possível carregar as matrizes.')
    } finally {
      setIsLoading(false)
    }
  }, [currentPage, searchTerm])

  // Debounce search — reset to page 1
  useEffect(() => {
    const timer = setTimeout(() => setCurrentPage(1), 400)
    return () => clearTimeout(timer)
  }, [searchTerm])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const columns = useMemo(
    () =>
      buildColumns((m) => {
        setSelectedMatriz(m)
        setIsModalOpen(true)
      }),
    [],
  )

  const table = useReactTable({
    data: matrizes,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    manualPagination: true,
    pageCount: pagination?.totalPages ?? -1,
  })

  return (
    <div className="w-full p-6 md:p-10 space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Reprodução</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Gerencie eventos reprodutivos das matrizes do rebanho.
          </p>
        </div>
      </div>

      <ReproducaoToolbar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        totalCount={pagination?.totalItems}
      />

      <div className="rounded-md border overflow-hidden">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow
                key={headerGroup.id}
                className="bg-muted/40 hover:bg-muted/40"
              >
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className="whitespace-nowrap font-semibold"
                    style={{
                      width:
                        header.getSize() !== 150 ? header.getSize() : undefined,
                    }}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>

          <TableBody>
            {isLoading ? (
              <TableSkeleton rows={8} cols={columns.length} />
            ) : table.getRowModel().rows.length > 0 ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  className="transition-colors hover:bg-muted/50 cursor-pointer"
                  onClick={() => {
                    setSelectedMatriz(row.original)
                    setIsModalOpen(true)
                  }}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-40 text-center"
                >
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <span className="text-3xl select-none">🐄</span>
                    <p className="text-sm font-medium">Nenhuma matriz encontrada</p>
                    <p className="text-xs max-w-[280px]">
                      Matrizes são fêmeas ativas com 36+ meses de vida.
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-sm text-muted-foreground">
            Página{' '}
            <span className="font-medium text-foreground">
              {pagination.currentPage}
            </span>{' '}
            de{' '}
            <span className="font-medium text-foreground">
              {pagination.totalPages}
            </span>{' '}
            ·{' '}
            <span className="font-medium text-foreground">
              {pagination.totalItems}
            </span>{' '}
            itens
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => p - 1)}
              disabled={!pagination.hasPreviousPage}
              aria-label="Página anterior"
            >
              Anterior
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => p + 1)}
              disabled={!pagination.hasNextPage}
              aria-label="Próxima página"
            >
              Próximo
            </Button>
          </div>
        </div>
      )}

      <MatrizEventsModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        matriz={selectedMatriz}
        onEventsChanged={fetchData}
      />
    </div>
  )
}

