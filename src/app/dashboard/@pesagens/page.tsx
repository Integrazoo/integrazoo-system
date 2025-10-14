'use client'
import { useEffect, useState, useCallback } from "react";

// Ícones do lucide-react
import { PlusCircle, Weight, AreaChart, Trash2 } from "lucide-react";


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
} from "@/components/ui/card";
import { DeleteWeighingAlert } from "@/components/weighing/delete-wighing-alert";
import { AddWeighingModal } from "@/components/weighing/add-weighing-modal";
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
  const [currentPage, setCurrentPage] = useState(1);

  const [totalWeighings, setTotalWeighings] = useState(0);
  const [weighingToDelete, setWeighingToDelete] = useState<Weighing | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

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
    toast.success("Não foi possível buscar a lista de pesagens.");
  };

  const handleDeleteClick = (weighing: Weighing) => {
    setWeighingToDelete(weighing);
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
      <DeleteWeighingAlert
        isOpen={!!weighingToDelete}
        onClose={() => setWeighingToDelete(null)}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
      />
      <div className="container w-full p-6 md:p-10">
        <div className="flex flex-wrap gap-4 justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Gerenciamento de Pesagens</h1>
          <Button onClick={() => setIsModalOpen(true)}>
            <PlusCircle className="mr-2 h-4 w-4" /> Nova Pesagem
          </Button>
        </div>

        <div className="grid gap-6 mb-6">

          {/* LINHA 1: Cards de Métricas */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Peso Médio Total</CardTitle>
                <Weight className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{averageWeight.toFixed(2)} KG</div>
                <p className="text-xs text-muted-foreground">Média de todo o rebanho</p>
              </CardContent>
            </Card>

            {/* Exemplo: Novo card para equilibrar o visual */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total de Pesagens</CardTitle>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-list-checks"><path d="m3 17 2 2 4-4" /><path d="m3 7 2 2 4-4" /><path d="M13 6h8" /><path d="M13 12h8" /><path d="M13 18h8" /></svg>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{pagination?.totalItems || 0}</div>
                <p className="text-xs text-muted-foreground">Registros no total</p>
              </CardContent>
            </Card>
            {/* Você pode adicionar mais 2 cards aqui se quiser */}
          </div>

          {/* LINHA 2: Gráfico ocupando a largura total */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <AreaChart className="mr-2 h-5 w-5" />
                Evolução do Peso Médio
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* O componente do gráfico precisa ter uma altura definida */}
              <div style={{ height: '300px' }}>
                <WeighingChart data={chartData} />
              </div>
            </CardContent>
          </Card>
        </div>

        <h2 className="text-2xl font-bold mb-4">Últimas Pesagens</h2>
        <Card>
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
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteClick(weighing)}
                        disabled={isDeleting && weighingToDelete?.id === weighing.id}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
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