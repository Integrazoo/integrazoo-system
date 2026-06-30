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
import { PlusCircle, HeartPulse } from 'lucide-react'
import { toast } from 'sonner'
import { MatrizRow } from '@/lib/models/bovine'
import { Pagination } from '@/lib/models/pagination'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { buildColumns } from './_components/columns'
import { TableSkeleton } from './_components/table-skeleton'
import { ReproducaoToolbar } from './_components/reproducao-toolbar'
import { MatrizEventsModal } from '@/components/reproductive-event/matriz-events-modal'
import { AddReproductiveEventModal } from '@/components/reproductive-event/add-reproductive-event-modal'

export default function ReproductivePage() {
  const [matrizes, setMatrizes] = useState<MatrizRow[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const [searchTerm, setSearchTerm] = useState('')
  const [sorting, setSorting] = useState<SortingState>([])
  const [selectedMatriz, setSelectedMatriz] = useState<MatrizRow | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isAddOpen, setIsAddOpen] = useState(false)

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

  const hasSearch = searchTerm.trim() !== ''

  return (
    <div className="w-full p-6 md:p-10 space-y-6">
      <PageHeader
        title="Reprodução"
        description="Acompanhe os eventos reprodutivos das matrizes do rebanho."
        actions={
          <Button size="lg" className="gap-2" onClick={() => setIsAddOpen(true)}>
            <PlusCircle className="h-4 w-4" />
            Registrar evento
          </Button>
        }
      />

      <ReproducaoToolbar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        totalCount={pagination?.totalItems}
      />

      {!isLoading && table.getRowModel().rows.length === 0 ? (
        <EmptyState
          icon={HeartPulse}
          title={hasSearch ? 'Nenhuma matriz encontrada' : 'Nenhuma matriz no rebanho'}
          description={
            hasSearch
              ? 'Tente outro brinco ou nome. As matrizes são fêmeas ativas com 36+ meses de vida.'
              : 'Matrizes são fêmeas ativas com 36 meses ou mais. Cadastre fêmeas e registre seus eventos para acompanhá-las aqui.'
          }
          action={
            <Button size="lg" className="gap-2" onClick={() => setIsAddOpen(true)}>
              <PlusCircle className="h-4 w-4" />
              Registrar evento
            </Button>
          }
        />
      ) : (
        <div className="bg-card border-[1.5px] border-border rounded-xl overflow-hidden shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow
                  key={headerGroup.id}
                  className="bg-[#fafcfb] border-b-2 border-[#f0f5f2] hover:bg-[#fafcfb]"
                >
                  {headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      className="whitespace-nowrap text-[10px] uppercase tracking-wider font-bold text-[#6b857c]"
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
              ) : (
                table.getRowModel().rows.map((row) => (
                  <TableRow
                    key={row.id}
                    tabIndex={0}
                    role="button"
                    aria-label={`Ver eventos reprodutivos do brinco ${row.original.earTag}`}
                    className="group cursor-pointer border-b border-[#f3f8f5] last:border-b-0 transition-all duration-100 hover:bg-[#f7fdf9] hover:shadow-[inset_3px_0_0_var(--primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
                    onClick={() => {
                      setSelectedMatriz(row.original)
                      setIsModalOpen(true)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setSelectedMatriz(row.original)
                        setIsModalOpen(true)
                      }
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
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-sm text-muted-foreground">
            Página{' '}
            <span className="font-medium text-foreground tabular-nums">
              {pagination.currentPage}
            </span>{' '}
            de{' '}
            <span className="font-medium text-foreground tabular-nums">
              {pagination.totalPages}
            </span>{' '}
            ·{' '}
            <span className="font-medium text-foreground tabular-nums">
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

      <AddReproductiveEventModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onEventAdded={fetchData}
      />
    </div>
  )
}
