'use client'
import { useEffect, useState, useCallback } from "react";
import { useRouter } from 'next/navigation';

import { PlusCircle, Scale, Layers, ChevronDown, Edit2, Trash2, TrendingUp, Hash } from "lucide-react";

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
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { DeleteWeighingAlert } from "@/components/weighing/delete-wighing-alert";
import { AddWeighingModal } from "@/components/weighing/add-weighing-modal";
import { EditWeighingModal } from "@/components/weighing/edit-weighing-modal";
import { BulkWeighingModal } from "@/components/weighing/bulk-weighing-modal";
import { Weighing } from "@/lib/models/wheaning";



export default function Weighings() {
  const [weighings, setWeighings] = useState<Weighing[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [averageWeight, setAverageWeight] = useState<number>(0);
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
    } catch (error) {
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
      }
    } catch (error) {
      console.error("Erro ao buscar métricas:", error);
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
      console.error("Erro ao excluir pesagem:", error);
      toast.error(error.message || "Não foi possível excluir a pesagem.");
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
      />
      <BulkWeighingModal
        isOpen={isBulkOpen}
        onClose={() => setIsBulkOpen(false)}
        onBulkAdded={handleBulkAdded}
      />

      <div className="w-full p-6 md:p-10 space-y-6">
        {/* Page header */}
        <div className="flex flex-wrap gap-4 justify-between items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Pesagens</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Controle de peso e evolução do rebanho.
            </p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button>
                <PlusCircle className="mr-2 h-4 w-4" />
                Registrar Pesagem
                <ChevronDown className="ml-2 h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setIsModalOpen(true)}>
                <Scale className="mr-2 h-4 w-4" />
                Pesagem Individual
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setIsBulkOpen(true)}>
                <Layers className="mr-2 h-4 w-4" />
                Pesagem em Lote
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2 pt-4 px-5">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                <Hash className="h-3.5 w-3.5" /> Total de Pesagens
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-4">
              {isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <p className="text-3xl font-bold">{totalWeighings}</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2 pt-4 px-5">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5" /> Peso Médio
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-4">
              {isLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <p className="text-3xl font-bold">
                  {averageWeight > 0 ? `${averageWeight.toFixed(1)} kg` : "—"}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2 pt-4 px-5">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                <Scale className="h-3.5 w-3.5" /> Último Registro
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-4">
              {isLoading ? (
                <Skeleton className="h-8 w-28" />
              ) : (
                <p className="text-3xl font-bold">
                  {weighings.length > 0
                    ? new Date(weighings[0].date).toLocaleDateString("pt-BR", { timeZone: "UTC" })
                    : "—"}
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Table card */}
        <Card>
          <CardHeader className="px-6 pt-5 pb-4">
            <CardTitle className="text-base font-semibold">Histórico de Pesagens</CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Brinco</TableHead>
                  <TableHead>Peso</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead className="text-right pr-6">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell className="pl-6"><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-16 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell className="pr-6"><Skeleton className="h-8 w-16 ml-auto rounded-md" /></TableCell>
                    </TableRow>
                  ))
                ) : weighings.length > 0 ? (
                  weighings.map((weighing) => (
                    <TableRow key={weighing.id} className="group">
                      <TableCell className="pl-6 font-mono font-medium">
                        {weighing.bovineEarTag}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="font-mono">
                          {weighing.weightKG} kg
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {new Date(weighing.date).toLocaleDateString("pt-BR", { timeZone: "UTC" })}
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleEditClick(weighing)}
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleDeleteClick(weighing)}
                            disabled={isDeleting && weighingToDelete?.id === weighing.id}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4}>
                      <div className="flex flex-col items-center justify-center h-36 gap-3 text-muted-foreground">
                        <Scale className="h-8 w-8 opacity-30" />
                        <div className="text-center space-y-1">
                          <p className="text-sm font-medium">Nenhuma pesagem registrada</p>
                          <p className="text-xs">Use o botão acima para adicionar a primeira pesagem.</p>
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between text-sm">
            <p className="text-muted-foreground">
              Página {pagination.currentPage} de {pagination.totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => p - 1)}
                disabled={!pagination.hasPreviousPage}
              >
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => p + 1)}
                disabled={!pagination.hasNextPage}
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