'use client'
import { useEffect, useState, useCallback } from "react";

import { useRouter } from 'next/navigation';

// shadcn/ui components
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardAction } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
// Removed unused Badge import
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

import Link from "next/link";
import { PlusCircle, Trash2 } from "lucide-react";
import { toast } from "sonner"
import { DeleteBovineAlert } from '@/components/bovine/delete-bovine-alert'
import { SexBadge, StatusBadge } from "@/components/bovine/bovine_badges";
import { Bovine } from "@/lib/models/bovine";
import { Pagination } from "@/lib/models/pagination";



export default function Page() {
  const [bovines, setBovines] = useState<Bovine[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const router = useRouter();

  const [currentPage, setCurrentPage] = useState(1);
  // const [deletingEarTag, setDeletingEarTag] = useState<string | null>(null);
  const [bovineToDelete, setBovineToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sexFilter, setSexFilter] = useState('all');

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentPage(1);
      fetchData();
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('page', String(currentPage));
      if (searchTerm) params.append('search', searchTerm);


      if (statusFilter && statusFilter !== 'all') params.append('status', statusFilter);
      if (sexFilter && sexFilter !== 'all') params.append('sex', sexFilter);


      const response = await fetch(`/api/bovinos?${params.toString()}`);
      if (!response.ok) {
        throw new Error('Falha ao buscar os dados');
      }
      const resData = await response.json();

      setBovines(resData.data);
      setPagination(resData.pagination);
    } catch (error) {
      console.error("Error fetching bovines:", error);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, searchTerm, statusFilter, sexFilter]);


  useEffect(() => {
    fetchData();
  }, [currentPage, statusFilter, sexFilter, fetchData]);


  useEffect(() => {
    const handler = () => {
      fetchData();
    };
    window.addEventListener('disposal:created', handler);
    return () => window.removeEventListener('disposal:created', handler);
  }, [fetchData]);



  return (
    <div className=" w-full p-6 md:p-10">
      <h1 className="text-3xl font-bold mb-4">Lista de Bovinos</h1>

      <Card>
        <CardHeader className="flex items-start justify-between">
          <CardTitle>Rebanho</CardTitle>
          <CardAction>
            <Link href={'/dashboard?pagina=cadastrar'}>
              <Button>
                <PlusCircle className="mr-2 h-4 w-4" /> Cadastrar Animal
              </Button>
            </Link>
          </CardAction>
        </CardHeader>
        <CardContent>
          <div role="toolbar" className="flex flex-wrap items-center gap-4 mb-4 border-b pb-4">
            <Input
              placeholder="Buscar por brinco ou nome..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="md:max-w-sm min-w-2xs"
            />
            <Select value={statusFilter} onValueChange={(value) => { setStatusFilter(value); setCurrentPage(1); }}>
              <SelectTrigger>
                <SelectValue placeholder="Filtrar por status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os Status</SelectItem>
                <SelectItem value="ativo">Ativo</SelectItem>
                <SelectItem value="vendido">Vendido</SelectItem>
                <SelectItem value="finalizado">Finalizado</SelectItem>
                <SelectItem value="morto">Morto</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sexFilter} onValueChange={(value) => { setSexFilter(value); setCurrentPage(1); }}>
              <SelectTrigger>
                <SelectValue placeholder="Filtrar por sexo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os Sexos</SelectItem>
                <SelectItem value="macho">Macho</SelectItem>
                <SelectItem value="fêmea">Fêmea</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Table className="">
            <TableHeader>
              <TableRow>
                <TableHead className="">Brinco</TableHead>
                <TableHead>Nome</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Sexo</TableHead>
                <TableHead>Nascimento</TableHead>
                <TableHead className="text-right">Raça</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                  <TableRow>
                  <TableCell colSpan={7} className="text-center h-24">Carregando...</TableCell>
                </TableRow>
              ) : bovines.length > 0 ? (
                bovines.map((bovine) => (
                  <TableRow
                    key={bovine.earTag}
                    onClick={() => router.push(`/dashboard/bovino/${bovine.earTag}`)}
                    className="cursor-pointer hover:bg-muted/50"
                  >
                    <TableCell className="font-medium">{bovine.earTag}</TableCell>
                    <TableCell>{bovine.name || 'N/A'}</TableCell>
                    <TableCell>
                      <StatusBadge status={bovine.status} ></StatusBadge>
                    </TableCell>
                    <TableCell>
                      <SexBadge sex={bovine.sex}></SexBadge>
                    </TableCell>
                    <TableCell>
                      {bovine.dateOfBirth ? new Date(bovine.dateOfBirth + 'T00:00:00').toLocaleDateString('pt-BR') : 'N/A'}
                    </TableCell>
                    <TableCell className="text-right">{bovine.breed || 'N/A'}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            setBovineToDelete(bovine.earTag);
                          }}
                          aria-label={`Excluir bovino ${bovine.earTag}`}
                        >
                          <Trash2 className={`h-4 w-4 text-red-500`} />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="text-center h-24">Nenhum bovino encontrado.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <DeleteBovineAlert
        isOpen={!!bovineToDelete}
        onClose={() => setBovineToDelete(null)}
        onConfirm={async () => {
          if (!bovineToDelete) return;
          setIsDeleting(true);
          try {
            const response = await fetch(`/api/bovinos/${encodeURIComponent(bovineToDelete)}`, { method: 'DELETE' });
            if (!response.ok) {
              const errorData = await response.json();
              throw new Error(errorData.error || 'Falha ao excluir bovino.');
            }
            toast.success('Bovino excluído com sucesso.');
            if (bovines.length === 1 && currentPage > 1) {
              setCurrentPage(currentPage - 1);
            } else {
              fetchData();
            }
            try { router.refresh(); } catch (e) { /* ignore */ }
          } catch (err: any) {
            toast.error(err.message || 'Erro ao excluir bovino.');
          } finally {
            setIsDeleting(false);
            setBovineToDelete(null);
          }
        }}
        isDeleting={isDeleting}
        earTag={bovineToDelete}
      />


      {/* Seção de Paginação */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <span className="text-sm text-muted-foreground">
            Página {pagination.currentPage} de {pagination.totalPages}
          </span>
          <div className="flex gap-2">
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
        </div>
      )}
    </div>
  )
}