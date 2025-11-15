'use client'
import { useEffect, useState, useCallback } from "react";
import { useRouter } from 'next/navigation';

// Ícones do lucide-react
import { PlusCircle, Weight, AreaChart, Trash2, Edit2 } from "lucide-react";


import { Pagination } from "@/lib/models/pagination";

import { toast } from "sonner"

// Componentes shadcn/ui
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
  CardAction,
} from "@/components/ui/card";
import { DeleteWeighingAlert } from "@/components/weighing/delete-wighing-alert";
import { AddWeighingModal } from "@/components/weighing/add-weighing-modal";
import { EditWeighingModal } from "@/components/weighing/edit-weighing-modal";
import { WeighingChart } from "@/components/weighing/weighing-chart";
import { Weighing } from "@/lib/models/wheaning";



// Tipo para os dados do gráfico
interface ChartDataPoint {
  date: string;
  averageWeight: number;
}

export default function Weighings() {
  const [weighings, setWeighings] = useState<Weighing[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [averageWeight, setAverageWeight] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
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
  }, [currentPage, toast]);

  // Função para buscar dados para o gráfico e métricas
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
        const groupedByDate = allWeighings.reduce((acc, w) => {
          const date = new Date(w.date).toISOString().split('T')[0];
          if (!acc[date]) acc[date] = { totalWeight: 0, count: 0 };
          acc[date].totalWeight += w.weightKG || 0;
          acc[date].count += 1;
          return acc;
        }, {} as Record<string, { totalWeight: number, count: number }>);

        const formattedChartData = Object.entries(groupedByDate)
          .map(([date, { totalWeight, count }]) => ({
            date: new Date(date).toLocaleDateString('pt-BR', { timeZone: 'UTC' }),
            averageWeight: totalWeight / count,
          }))
          .sort((a, b) => new Date(a.date.split('/').reverse().join('-')).getTime() - new Date(b.date.split('/').reverse().join('-')).getTime());

        setChartData(formattedChartData);
      }
    } catch (error) {
      console.error("Erro ao buscar dados para o gráfico:", error);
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
    toast.success("Pesagem adicionada com sucesso!");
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
      <div className=" w-full p-6 md:p-10">
        <div className="flex flex-wrap gap-4 justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Gerenciamento de Pesagens</h1>
        </div>


        <Card>
          <CardHeader className="flex items-start justify-between">
            <CardTitle className="text-xl font-semibold">Últimas Pesagens</CardTitle>
            <CardAction>
              <Button onClick={() => setIsModalOpen(true)}>
                <PlusCircle className="mr-2 h-4 w-4" /> Nova Pesagem
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Brinco do Animal</TableHead>
                <TableHead>Peso</TableHead>
                <TableHead>Data da Pesagem</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center h-24">Carregando...</TableCell>
                </TableRow>
              ) : weighings.length > 0 ? (
                weighings.map((weighing) => (
                  <TableRow key={weighing.id}>
                    <TableCell className="font-medium">{weighing.bovineEarTag}</TableCell>
                    <TableCell>{weighing.weightKG} KG</TableCell>
                    <TableCell>
                      {new Date(weighing.date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEditClick(weighing)}
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteClick(weighing)}
                          disabled={isDeleting && weighingToDelete?.id === weighing.id}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="text-center h-24">Nenhuma pesagem encontrada.</TableCell>
                </TableRow>
              )}
            </TableBody>
            </Table>
          </CardContent>
        </Card>

        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-end space-x-2 py-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(prev => prev - 1)}
              disabled={!pagination.hasPreviousPage}
            >
              Anterior
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(prev => prev + 1)}
              disabled={!pagination.hasNextPage}
            >
              Próximo
            </Button>
          </div>
        )}
      </div>
    </>
  );
}