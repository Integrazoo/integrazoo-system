'use client'
import { formatKg } from "@/lib/utils";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from 'next/navigation';

import { PlusCircle, Scale, Layers, ChevronDown, Edit2, Trash2 } from "lucide-react";

import { Pagination } from "@/lib/models/pagination";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { DeleteWeighingAlert } from "@/components/weighing/delete-wighing-alert";
import { AddWeighingModal } from "@/components/weighing/add-weighing-modal";
import { EditWeighingModal } from "@/components/weighing/edit-weighing-modal";
import { BulkWeighingModal } from "@/components/weighing/bulk-weighing-modal";
import { Weighing } from "@/lib/models/wheaning";



export default function Weighings() {
  const [weighings, setWeighings] = useState<Weighing[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [averageWeight, setAverageWeight] = useState<number>(0);
  const [lastWeighingDate, setLastWeighingDate] = useState<Date | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const router = useRouter();
  const [currentPage, setCurrentPage] = useState(1);

  const [totalWeighings, setTotalWeighings] = useState(0);
  const [weighingToDelete, setWeighingToDelete] = useState<Weighing | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingWeighing, setEditingWeighing] = useState<Weighing | null>(null);

  const fetchWeighings = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/bovinos/pesagens?page=${currentPage}&limit=10`);
      if (!response.ok) throw new Error('Falha ao buscar pesagens');
      const data = await response.json();
      setWeighings(data.data);
      setPagination(data.pagination);
    } catch {
      toast.error("Não foi possível buscar a lista de pesagens.");
    } finally {
      setIsLoading(false);
    }
  }, [currentPage]);

  const fetchChartAndMetricsData = useCallback(async () => {
    try {
      const response = await fetch(`/api/bovinos/pesagens?page=1&limit=1000`);
      if (!response.ok) throw new Error('Falha ao buscar dados para o gráfico');
      const data = await response.json();
      const allWeighings: Weighing[] = data.data;

      setTotalWeighings(allWeighings.length);
      if (allWeighings.length > 0) {
        const totalWeight = allWeighings.reduce((sum, w) => sum + (w.weightKG || 0), 0);
        setAverageWeight(totalWeight / allWeighings.length);

        const latest = allWeighings.reduce(
          (max, w) => Math.max(max, new Date(w.date).getTime()),
          0,
        );
        setLastWeighingDate(latest ? new Date(latest) : null);
      } else {
        setAverageWeight(0);
        setLastWeighingDate(null);
      }
    } catch {
      toast.error("Não foi possível carregar as métricas de pesagem.");
    }
  }, []);

  useEffect(() => {
    fetchWeighings();
  }, [fetchWeighings]);

  useEffect(() => {
    fetchChartAndMetricsData();
  }, [fetchChartAndMetricsData]);

  const handleWeighingAdded = () => {
    setIsModalOpen(false);
    fetchWeighings();
    fetchChartAndMetricsData();
  };

  const handleBulkAdded = () => {
    setIsBulkOpen(false);
    fetchWeighings();
    fetchChartAndMetricsData();
  };

  const handleDeleteClick = (weighing: Weighing) => {
    setWeighingToDelete(weighing);
  };

  const handleEditClick = (weighing: Weighing) => {
    setEditingWeighing(weighing);
    setIsEditOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!weighingToDelete) return;

    setIsDeleting(true);
    try {
      const response = await fetch(`/api/bovinos/pesagens?id=${weighingToDelete.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Falha ao excluir a pesagem.');
      }

      setWeighingToDelete(null);

      // Força a recarga total para garantir consistência
      await fetchWeighings();
      await fetchChartAndMetricsData();

      toast.success("O registro de pesagem foi removido.");

    } catch (error: any) {
      toast.error(error?.message || "Não foi possível excluir a pesagem.");
    } finally {
      setIsDeleting(false);
    }
  };


  return (
    <>
      <AddWeighingModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onWeighingAdded={handleWeighingAdded}
      />
      <EditWeighingModal
        isOpen={isEditOpen}
        onClose={() => { setIsEditOpen(false); setEditingWeighing(null); }}
        weighing={editingWeighing}
        onWeighingUpdated={() => {
          setIsEditOpen(false);
          setEditingWeighing(null);
          fetchWeighings();
          try { router.refresh(); } catch(e) { /* ignore */ }
        }}
      />
      <DeleteWeighingAlert
        isOpen={!!weighingToDelete}
        onClose={() => setWeighingToDelete(null)}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
        earTag={weighingToDelete?.bovineEarTag ?? null}
        weightKG={weighingToDelete?.weightKG ?? null}
      />
      <BulkWeighingModal
        isOpen={isBulkOpen}
        onClose={() => setIsBulkOpen(false)}
        onBulkAdded={handleBulkAdded}
      />

      <div className="w-full p-6 md:p-10 space-y-6">
        {/* Page header */}
        <PageHeader
          title="Pesagens"
          description="Controle de peso e evolução do rebanho."
          actions={
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="lg" className="w-full gap-2 sm:w-auto">
                  <PlusCircle className="h-4 w-4" />
                  Registrar pesagem
                  <ChevronDown className="h-4 w-4 opacity-80" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setIsModalOpen(true)}>
                  <Scale className="mr-2 h-4 w-4" />
                  Pesagem individual
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setIsBulkOpen(true)}>
                  <Layers className="mr-2 h-4 w-4" />
                  Pesagem em lote
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          }
        />

        {/* Resumo */}
        <div className="grid grid-cols-1 divide-y rounded-xl border bg-card sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="px-5 py-4">
            <p className="text-sm text-muted-foreground">Total de pesagens</p>
            {isLoading ? (
              <Skeleton className="mt-1.5 h-7 w-12" />
            ) : (
              <p className="mt-0.5 text-2xl font-semibold tabular-nums text-ink">{totalWeighings}</p>
            )}
          </div>
          <div className="px-5 py-4">
            <p className="text-sm text-muted-foreground">Peso médio</p>
            {isLoading ? (
              <Skeleton className="mt-1.5 h-7 w-20" />
            ) : (
              <p className="mt-0.5 text-2xl font-semibold tabular-nums text-ink">
                {averageWeight > 0 ? formatKg(averageWeight) : "—"}
              </p>
            )}
          </div>
          <div className="px-5 py-4">
            <p className="text-sm text-muted-foreground">Último registro</p>
            {isLoading ? (
              <Skeleton className="mt-1.5 h-7 w-24" />
            ) : (
              <p className="mt-0.5 text-2xl font-semibold tabular-nums text-ink">
                {lastWeighingDate
                  ? lastWeighingDate.toLocaleDateString("pt-BR", { timeZone: "UTC" })
                  : "—"}
              </p>
            )}
          </div>
        </div>

        {/* Histórico */}
        {!isLoading && weighings.length === 0 ? (
          <EmptyState
            icon={Scale}
            title="Nenhuma pesagem registrada"
            description="Registre o peso dos seus animais para acompanhar o ganho e a evolução do rebanho ao longo do tempo."
            action={
              <Button size="lg" className="gap-2" onClick={() => setIsModalOpen(true)}>
                <PlusCircle className="h-4 w-4" />
                Registrar primeira pesagem
              </Button>
            }
          />
        ) : (
          <div className="bg-card border-[1.5px] border-border rounded-xl overflow-hidden shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#fafcfb] border-b-2 border-[#f0f5f2] hover:bg-[#fafcfb]">
                  <TableHead className="whitespace-nowrap pl-6 text-[10px] uppercase tracking-wider font-bold text-[#6b857c]">Brinco</TableHead>
                  <TableHead className="whitespace-nowrap text-[10px] uppercase tracking-wider font-bold text-[#6b857c]">Peso</TableHead>
                  <TableHead className="whitespace-nowrap text-[10px] uppercase tracking-wider font-bold text-[#6b857c]">Data</TableHead>
                  <TableHead className="whitespace-nowrap text-right text-[10px] uppercase tracking-wider font-bold text-[#6b857c]">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i} className="hover:bg-transparent">
                      <TableCell className="pl-6"><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-7 w-16 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="ml-auto h-8 w-16 rounded-md" /></TableCell>
                    </TableRow>
                  ))
                ) : (
                  weighings.map((weighing) => (
                    <TableRow
                      key={weighing.id}
                      className="border-b border-[#f3f8f5] last:border-b-0 transition-colors hover:bg-[#f7fdf9]"
                    >
                      <TableCell className="pl-6">
                        <span className="font-semibold tabular-nums text-ink">
                          {weighing.bovineEarTag}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center rounded-full bg-primary-light px-2.5 py-1 text-sm font-bold tabular-nums text-primary">
                          {weighing.weightKG} kg
                        </span>
                      </TableCell>
                      <TableCell className="text-muted-foreground tabular-nums">
                        {new Date(weighing.date).toLocaleDateString("pt-BR", { timeZone: "UTC" })}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-muted-foreground hover:text-foreground"
                            onClick={() => handleEditClick(weighing)}
                            aria-label={`Editar pesagem do brinco ${weighing.bovineEarTag}`}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-muted-foreground hover:text-destructive"
                            onClick={() => handleDeleteClick(weighing)}
                            disabled={isDeleting && weighingToDelete?.id === weighing.id}
                            aria-label={`Excluir pesagem do brinco ${weighing.bovineEarTag}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Pagination */}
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
      </div>
    </>
  );
}
