"use client";

import { PlusCircle, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface RebanhoToolbarProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusChange: (value: string) => void;
  sexFilter: string;
  onSexChange: (value: string) => void;
  classificationFilter: string;
  onClassificationChange: (value: string) => void;
}

export function RebanhoToolbar({
  searchTerm,
  onSearchChange,
  statusFilter,
  onStatusChange,
  sexFilter,
  onSexChange,
  classificationFilter,
  onClassificationChange,
}: RebanhoToolbarProps) {
  return (
    <div
      role="toolbar"
      aria-label="Filtros do rebanho"
      className="flex flex-wrap items-center gap-3 border-b pb-4"
    >
      <div className="flex flex-1 flex-wrap flex-row gap-5">
        <div className="relative flex-1 min-w-48 max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Buscar por brinco ou nome…"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-8"
            aria-label="Buscar bovino"
          />
        </div>

        <Select value={statusFilter} onValueChange={onStatusChange}>
          <SelectTrigger className="w-44" aria-label="Filtrar por status">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os Status</SelectItem>
            <SelectItem value="ativo">Ativo</SelectItem>
            <SelectItem value="vendido">Vendido</SelectItem>
            <SelectItem value="finalizado">Finalizado</SelectItem>
            <SelectItem value="morto">Morto</SelectItem>
          </SelectContent>
        </Select>

        <Select value={sexFilter} onValueChange={onSexChange}>
          <SelectTrigger className="w-40" aria-label="Filtrar por sexo">
            <SelectValue placeholder="Sexo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os Sexos</SelectItem>
            <SelectItem value="macho">Macho</SelectItem>
            <SelectItem value="fêmea">Fêmea</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={classificationFilter}
          onValueChange={onClassificationChange}
        >
          <SelectTrigger
            className="w-44"
            aria-label="Filtrar por classificação"
          >
            <SelectValue placeholder="Classificação" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as Idades</SelectItem>
            <SelectItem value="bezerro">Bezerro (0–18 meses)</SelectItem>
            <SelectItem value="novilha">Novilha (18–36 meses)</SelectItem>
            <SelectItem value="vaca">Vaca (36+ meses)</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Link href="/dashboard?pagina=cadastrar">
        <Button size="sm">
          <PlusCircle className="mr-2 h-4 w-4" />
          Cadastrar Animal
        </Button>
      </Link>
    </div>
  );
}
