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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

import { Bovine } from '@/lib/validators';
import Link from "next/link";
import { PlusCircle } from "lucide-react";

// Tipagem para o objeto de paginação retornado pela API
interface Pagination {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export default function Page() {
  // Estados para os dados e controle da UI
  const [bovines, setBovines] = useState<Bovine[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  const router = useRouter();

  // Estados para os filtros e busca
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); 
  const [sexFilter, setSexFilter] = useState('all'); 

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentPage(1); // Reseta para a primeira página ao realizar uma nova busca
      fetchData();
    }, 500); // Aguarda 500ms após o usuário parar de digitar

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Função para buscar os dados, agora dependente dos filtros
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



  const capitalizeFirstLetter = (string: string) => {
    if (!string) return '';
    return string.charAt(0).toUpperCase() + string.slice(1);
  };

  const getStatusBadgeClass = (status?: string) => {
    switch (status) {
      case 'ativo': return "bg-green-100 text-green-800 border-green-300";
      case 'vendido': return "bg-yellow-100 text-yellow-800 border-yellow-300";
      case 'finalizado': return "bg-slate-100 text-slate-800 border-slate-300";
      case 'morto': return "bg-red-200 text-red-800 border-red-300";
      default: return "bg-gray-100 text-gray-800 border-gray-300";
    }
  };

  return (
    <div className="container w-full p-6 md:p-10">
      <h1 className="text-3xl font-bold mb-4">Lista de Bovinos</h1>

      {/* Seção de Filtros e Busca */}
      <div className="flex flex-row flex-wrap items-center gap-4 mb-4">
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
        <Link href={'/dashboard/cadastrar'}><Button> <PlusCircle></PlusCircle> Cadastrar Animal </Button></Link>
      </div>

      {/* Tabela de Dados */}

        <Table className="">
          <TableHeader>
            <TableRow>
              <TableHead className="">Brinco</TableHead>
              <TableHead>Nome</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Sexo</TableHead>
              <TableHead>Nascimento</TableHead>
              <TableHead className="text-right">Raça</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center">Carregando...</TableCell>
              </TableRow>
            ) : bovines.length > 0 ? (
              bovines.map((bovine) => (
                <TableRow
                  key={bovine.earTag}
                  onClick={() => router.push(`/dashboard/rebanho/${bovine.earTag}`)}
                  className="cursor-pointer hover:bg-muted/50"
                >
                    <TableCell className="font-medium">{bovine.earTag}</TableCell>
                  <TableCell>{bovine.name || 'N/A'}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={getStatusBadgeClass(bovine.status)}>
                      {capitalizeFirstLetter(bovine.status || '')}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={bovine.sex === 'fêmea' ? "bg-pink-100 text-pink-800 border-pink-300" : "bg-blue-100 text-blue-800 border-blue-300"}>
                      {capitalizeFirstLetter(bovine.sex)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {bovine.dateOfBirth ? new Date(bovine.dateOfBirth).toLocaleDateString('pt-BR') : 'N/A'}
                  </TableCell>
                  <TableCell className="text-right">{bovine.breed || 'N/A'}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="text-center">Nenhum bovino encontrado.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

      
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