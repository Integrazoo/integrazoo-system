'use client'
import { useEffect, useState, useCallback } from "react";

// Ícones do lucide-react
import { PlusCircle, Trash2, LogOut, ListFilter } from "lucide-react";

// Tipos e Modelos
import { Pagination } from "@/lib/models/pagination";
import { Disposal } from "@/lib/models/disposal"; // Supondo que você tenha um tipo 'Disposal'

import { toast } from "sonner"

// Componentes shadcn/ui
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { AddDisposalModal } from "@/components/disposal/add-disposal-modal";
import { DeleteDisposalAlert } from "@/components/disposal/delete-disposal-alert";



// Interface para os filtros
interface DisposalFilters {
    earTag: string;
}

export default function DisposalsPage() {
    const [disposals, setDisposals] = useState<Disposal[]>([]);
    const [pagination, setPagination] = useState<Pagination | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [filters, setFilters] = useState<DisposalFilters>({ earTag: '' });

    const [disposalToDelete, setDisposalToDelete] = useState<Disposal | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    // Função para buscar os dados da API, agora com filtros
    const fetchDisposals = useCallback(async () => {
        setIsLoading(true);
        const params = new URLSearchParams({
            page: currentPage.toString(),
            limit: '10',
        });

        if (filters.earTag) {
            params.append('earTag', filters.earTag);
        }

        try {
            const response = await fetch(`/api/bovinos/saidas?${params.toString()}`);
            if (!response.ok) throw new Error('Falha ao buscar os registros de saída');
            const data = await response.json();
            setDisposals(data.data);
            setPagination(data.pagination);
        } catch (error) {
            toast.error("Não foi possível buscar a lista de saídas.");
        } finally {
            setIsLoading(false);
        }
    }, [currentPage, filters]);

    useEffect(() => {
        fetchDisposals();
    }, [fetchDisposals]);

    // Handler para quando um novo registro é adicionado
    const handleDisposalAdded = () => {
        setIsModalOpen(false);
        fetchDisposals(); // Recarrega os dados para mostrar o novo item
        toast.success("Registro de saída adicionado com sucesso!");
    };

    // Abre o alerta de confirmação para deleção
    const handleDeleteClick = (disposal: Disposal) => {
        setDisposalToDelete(disposal);
    };

    // Confirma e executa a deleção
    const handleConfirmDelete = async () => {
        if (!disposalToDelete) return;

        setIsDeleting(true);
        try {
            const response = await fetch(`/api/bovinos/saidas?id=${disposalToDelete.id}`, {
                method: 'DELETE',
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Falha ao excluir o registro.');
            }

            setDisposalToDelete(null);
            // Reseta para a primeira página se o último item da página atual for deletado
            if (disposals.length === 1 && currentPage > 1) {
                setCurrentPage(currentPage - 1);
            } else {
                fetchDisposals();
            }
            toast.success("O registro de saída foi removido.");

        } catch (error: any) {
            toast.error(error.message || "Não foi possível excluir o registro.");
        } finally {
            setIsDeleting(false);
        }
    };

    const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFilters(prev => ({ ...prev, [name]: value }));
    };

    const applyFilters = () => {
        setCurrentPage(1); // Reseta para a primeira página ao aplicar filtro
        fetchDisposals();
    }

    return (
        <>
            {/* O Modal para adicionar um novo registro de saída */}
            <AddDisposalModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onDisposalAdded={handleDisposalAdded}
            />

            {/* O Alerta para confirmar a exclusão */}
            <DeleteDisposalAlert
                isOpen={!!disposalToDelete}
                onClose={() => setDisposalToDelete(null)}
                onConfirm={handleConfirmDelete}
                isDeleting={isDeleting}
            />

            <div className="container w-full p-6 md:p-10">
                {/* Cabeçalho da página */}
                <div className="flex flex-wrap gap-4 justify-between items-center mb-6">
                    <h1 className="text-3xl font-bold">Gerenciamento de Saídas</h1>
                    <Button onClick={() => setIsModalOpen(true)}>
                        <PlusCircle className="mr-2 h-4 w-4" /> Registrar Saída
                    </Button>
                </div>

                <div>
                    <ListFilter className="mr-2 h-5 w-5" />
                    Filtros
                    <Input
                        placeholder="Filtrar por brinco do animal..."
                        name="earTag"
                        value={filters.earTag}
                        onChange={handleFilterChange}
                        className="max-w-sm"
                    />
                    <Button onClick={applyFilters}>Aplicar Filtros</Button>
                </div>

                {/* Tabela com os registros */}
                <h2 className="text-2xl font-bold mb-4">Últimas Saídas Registradas</h2>
                <Card>


                    <Table>

                        <TableHeader>

                            <TableRow>
                                <TableHead>Brinco do Animal</TableHead>
                                <TableHead>Data da Saída</TableHead>
                                <TableHead>Motivo / Observação</TableHead>
                                <TableHead className="text-right">Ações</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center h-24">Carregando...</TableCell>
                                </TableRow>
                            ) : disposals.length > 0 ? (
                                disposals.map((disposal) => (
                                    <TableRow key={disposal.id}>
                                        <TableCell className="font-medium">{disposal.bovineEarTag}</TableCell>
                                        <TableCell>
                                            {new Date(disposal.date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                                        </TableCell>
                                        <TableCell>{disposal.observation || 'N/A'}</TableCell>
                                        <TableCell className="text-right">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => handleDeleteClick(disposal)}
                                                disabled={isDeleting && disposalToDelete?.id === disposal.id}
                                            >
                                                <Trash2 className="h-4 w-4 text-red-500" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center h-24">Nenhum registro de saída encontrado.</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </Card>

                {/* Paginação */}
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