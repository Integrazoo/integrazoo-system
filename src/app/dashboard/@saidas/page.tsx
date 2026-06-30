"use client";
import { useEffect, useState, useCallback, useMemo } from "react";
import { SortingState, flexRender, getCoreRowModel, getSortedRowModel, useReactTable } from '@tanstack/react-table'

import { PlusCircle, LogOut } from "lucide-react";

import { Pagination } from "@/lib/models/pagination";
import { Disposal } from "@/lib/models/disposal";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { AddDisposalModal } from "@/components/disposal/add-disposal-modal";
import { EditDisposalModal } from "@/components/disposal/edit-disposal-modal";
import { DeleteDisposalAlert } from "@/components/disposal/delete-disposal-alert";
import { TableSkeleton } from "@/app/dashboard/@reproducao/_components/table-skeleton";
import { SaidasToolbar } from "@/app/dashboard/@saidas/_components/saidas-toolbar";
import { buildColumns } from "@/app/dashboard/@saidas/_components/columns";

export default function DisposalsPage() {
  const [disposals, setDisposals] = useState<Disposal[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingDisposal, setEditingDisposal] = useState<Disposal | null>(null);
  const [disposalToDelete, setDisposalToDelete] = useState<Disposal | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const router = useRouter();

  const fetchDisposals = useCallback(async () => {
    setIsLoading(true);
    const params = new URLSearchParams({
      page: currentPage.toString(),
      limit: '10',
    });

    if (searchTerm) {
      params.append('earTag', searchTerm.trim());
    }

    try {
      const response = await fetch(`/api/bovinos/saidas?${params.toString()}`);
      if (!response.ok) throw new Error('Falha ao buscar os registros de saída');
      const data = await response.json();
      setDisposals(data.data);
      setPagination(data.pagination);
    } catch {
      toast.error('Não foi possível buscar a lista de saídas.');
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, searchTerm]);

  useEffect(() => {
    const timer = setTimeout(() => setCurrentPage(1), 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    fetchDisposals();
  }, [fetchDisposals]);

  const handleDisposalCreated = () => {
    setIsModalOpen(false);
    fetchDisposals();
    router.refresh();
  };

  const handleDisposalUpdated = () => {
    setIsEditOpen(false);
    setEditingDisposal(null);
    fetchDisposals();
    router.refresh();
  };

  const handleDeleteConfirm = async () => {
    if (!disposalToDelete) return;
    setIsDeleting(true);

    try {
      const res = await fetch(`/api/bovinos/saidas?id=${disposalToDelete.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Falha ao excluir o registro.');
      }

      setDisposalToDelete(null);
      if (disposals.length === 1 && currentPage > 1) setCurrentPage((p) => p - 1);
      else fetchDisposals();
      toast.success('O registro de saída foi removido.');
    } catch (err: any) {
      toast.error(err?.message || 'Não foi possível excluir o registro.');
    } finally {
      setIsDeleting(false);
    }
  };

  const columns = useMemo(
    () =>
      buildColumns(
        (disposal) => {
          setEditingDisposal(disposal);
          setIsEditOpen(true);
        },
        (disposal) => {
          setDisposalToDelete(disposal);
        },
      ),
    [],
  );

  const table = useReactTable({
    data: disposals,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    manualPagination: true,
    pageCount: pagination?.totalPages ?? -1,
  });

  const hasSearch = searchTerm.trim() !== '';

  return (
    <div className="w-full p-6 md:p-10 space-y-6">
      <PageHeader
        title="Saídas"
        description="Registre e acompanhe vendas, mortes e descartes do rebanho."
        actions={
          <Button
            size="lg"
            variant="secondary"
            className="gap-2"
            onClick={() => setIsModalOpen(true)}
          >
            <PlusCircle className="h-4 w-4" />
            Registrar saída
          </Button>
        }
      />

      <SaidasToolbar searchTerm={searchTerm} onSearchChange={setSearchTerm} />

      {!isLoading && table.getRowModel().rows.length === 0 ? (
        <EmptyState
          icon={LogOut}
          title={hasSearch ? 'Nenhuma saída encontrada' : 'Nenhuma saída registrada'}
          description={
            hasSearch
              ? 'Nenhum registro de saída para esse brinco. Tente outro brinco ou limpe a busca.'
              : 'Quando um animal sair do rebanho — por venda, morte ou descarte — registre a saída aqui para manter o histórico completo.'
          }
          action={
            <Button size="lg" variant="secondary" className="gap-2" onClick={() => setIsModalOpen(true)}>
              <PlusCircle className="h-4 w-4" />
              Registrar saída
            </Button>
          }
        />
      ) : (
        <div className="bg-card border-[1.5px] border-border rounded-xl overflow-hidden shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id} className="bg-[#fafcfb] border-b-2 border-[#f0f5f2] hover:bg-[#fafcfb]">
                  {headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      className="whitespace-nowrap text-[10px] uppercase tracking-wider font-bold text-[#6b857c]"
                      style={{ width: header.getSize() !== 150 ? header.getSize() : undefined }}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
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
                    className="border-b border-[#f3f8f5] last:border-b-0 transition-colors hover:bg-[#f7fdf9]"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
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
            <span className="font-medium text-foreground tabular-nums">{pagination.currentPage}</span>{' '}
            de{' '}
            <span className="font-medium text-foreground tabular-nums">{pagination.totalPages}</span>{' '}
            ·{' '}
            <span className="font-medium text-foreground tabular-nums">{pagination.totalItems}</span>{' '}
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

      <AddDisposalModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onDisposalAdded={handleDisposalCreated} />
      <EditDisposalModal
        isOpen={isEditOpen}
        onClose={() => {
          setIsEditOpen(false)
          setEditingDisposal(null)
        }}
        disposal={editingDisposal}
        onDisposalUpdated={handleDisposalUpdated}
      />
      <DeleteDisposalAlert
        isOpen={!!disposalToDelete}
        onClose={() => setDisposalToDelete(null)}
        onConfirm={handleDeleteConfirm}
        isDeleting={isDeleting}
        earTag={disposalToDelete?.bovineEarTag ?? null}
      />
    </div>
  )
}
