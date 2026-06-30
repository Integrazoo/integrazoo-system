"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  SortingState,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  Check,
  ChevronsUpDown,
  Search,
  Beef,
} from "lucide-react";
import { toast } from "sonner";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";

import { cn } from "@/lib/utils";
import { Bovine } from "@/lib/models/bovine";
import { Pagination } from "@/lib/models/pagination";

import { buildAdminColumns } from "../../_components/columns";

type UserOption = { id: string; name: string; email: string };

function TableSkeleton({ rows = 8, cols = 7 }: { rows?: number; cols?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <TableRow key={i} className="hover:bg-transparent">
          {Array.from({ length: cols }).map((_, j) => (
            <TableCell key={j}>
              <Skeleton className="h-5 w-full rounded" />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}

export default function AdminPage() {
  // --- Users ---
  const [users, setUsers] = useState<UserOption[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [userPickerOpen, setUserPickerOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string>("");

  // --- Bovine filters ---
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sexFilter, setSexFilter] = useState("all");
  const [classificationFilter, setClassificationFilter] = useState("all");

  // --- Table state ---
  const [bovines, setBovines] = useState<Bovine[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [sorting, setSorting] = useState<SortingState>([]);

  // Fetch users once on mount
  useEffect(() => {
    async function loadUsers() {
      try {
        const res = await fetch("/api/admin/users");
        if (!res.ok) throw new Error("Falha ao carregar usuários");
        const data: UserOption[] = await res.json();
        setUsers(data);
      } catch {
        toast.error("Não foi possível carregar a lista de usuários.");
      } finally {
        setUsersLoading(false);
      }
    }
    loadUsers();
  }, []);

  // Fetch bovines whenever filters or user change
  const fetchBovines = useCallback(async () => {
    if (!selectedUserId) {
      setBovines([]);
      setPagination(null);
      return;
    }
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("userId", selectedUserId);
      params.set("page", String(currentPage));
      if (searchTerm) params.set("search", searchTerm);
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (sexFilter !== "all") params.set("sex", sexFilter);
      if (classificationFilter !== "all")
        params.set("classification", classificationFilter);

      const res = await fetch(`/api/admin/bovinos?${params.toString()}`);
      if (!res.ok) throw new Error("Falha ao buscar bovinos");
      const resData = await res.json();
      setBovines(resData.data);
      setPagination(resData.pagination);
    } catch {
      toast.error("Não foi possível carregar o rebanho do usuário.");
    } finally {
      setIsLoading(false);
    }
  }, [selectedUserId, currentPage, searchTerm, statusFilter, sexFilter, classificationFilter]);

  // Debounce search reset to page 1
  useEffect(() => {
    const timer = setTimeout(() => setCurrentPage(1), 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    fetchBovines();
  }, [fetchBovines]);

  const columns = useMemo(() => buildAdminColumns(), []);

  const table = useReactTable({
    data: bovines,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    manualPagination: true,
    pageCount: pagination?.totalPages ?? -1,
  });

  const selectedUser = users.find((u) => u.id === selectedUserId);

  function handleUserSelect(userId: string) {
    const next = userId === selectedUserId ? "" : userId;
    setSelectedUserId(next);
    setCurrentPage(1);
    setSearchTerm("");
    setStatusFilter("all");
    setSexFilter("all");
    setClassificationFilter("all");
    setUserPickerOpen(false);
  }

  return (
    <div className="w-full p-6 md:p-10 space-y-6">
      <PageHeader
        title="Bovinos por usuário"
        description="Selecione um usuário para inspecionar o rebanho registrado na conta dele."
      />

      {/* User selector */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            Selecionar Usuário
          </CardTitle>
        </CardHeader>
        <CardContent>
          {usersLoading ? (
            <Skeleton className="h-9 w-72 rounded-md" />
          ) : (
            <Popover open={userPickerOpen} onOpenChange={setUserPickerOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={userPickerOpen}
                  aria-label="Selecionar usuário"
                  className="w-80 justify-between font-normal"
                >
                  {selectedUser ? (
                    <span className="truncate">
                      {selectedUser.name}{" "}
                      <span className="text-muted-foreground text-xs">
                        ({selectedUser.email})
                      </span>
                    </span>
                  ) : (
                    <span className="text-muted-foreground">
                      Selecionar usuário…
                    </span>
                  )}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80 p-0" align="start">
                <Command>
                  <CommandInput placeholder="Buscar por nome ou e-mail…" />
                  <CommandList>
                    <CommandEmpty>Nenhum usuário encontrado.</CommandEmpty>
                    <CommandGroup>
                      {users.map((u) => (
                        <CommandItem
                          key={u.id}
                          value={`${u.name} ${u.email}`}
                          onSelect={() => handleUserSelect(u.id)}
                        >
                          <Check
                            className={cn(
                              "mr-2 h-4 w-4",
                              selectedUserId === u.id
                                ? "opacity-100"
                                : "opacity-0"
                            )}
                          />
                          <div className="flex flex-col min-w-0">
                            <span className="font-medium truncate">
                              {u.name}
                            </span>
                            <span className="text-xs text-muted-foreground truncate">
                              {u.email}
                            </span>
                          </div>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          )}
        </CardContent>
      </Card>

      {/* Bovine filters + table */}
      {selectedUserId ? (
        <>
          {/* Toolbar */}
          <div
            role="toolbar"
            aria-label="Filtros do rebanho"
            className="flex flex-wrap items-center gap-3 border-b pb-4"
          >
            <div className="relative flex-1 min-w-48 max-w-sm">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Buscar por brinco ou nome…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
                aria-label="Buscar bovino"
              />
            </div>

            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v);
                setCurrentPage(1);
              }}
            >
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

            <Select
              value={sexFilter}
              onValueChange={(v) => {
                setSexFilter(v);
                setCurrentPage(1);
              }}
            >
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
              onValueChange={(v) => {
                setClassificationFilter(v);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="w-44" aria-label="Filtrar por classificação">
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

          {/* Table */}
          <div className="rounded-xl border border-border overflow-hidden bg-card">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow
                    key={headerGroup.id}
                    className="bg-muted/40 hover:bg-muted/40"
                  >
                    {headerGroup.headers.map((header) => (
                      <TableHead
                        key={header.id}
                        className="whitespace-nowrap text-[11px] uppercase tracking-wider font-bold text-muted-foreground"
                        style={{
                          width:
                            header.getSize() !== 150
                              ? header.getSize()
                              : undefined,
                        }}
                      >
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>

              <TableBody>
                {isLoading ? (
                  <TableSkeleton rows={8} cols={columns.length} />
                ) : table.getRowModel().rows.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={columns.length}
                      className="h-32 text-center text-muted-foreground"
                    >
                      Nenhum bovino encontrado para os filtros aplicados.
                    </TableCell>
                  </TableRow>
                ) : (
                  table.getRowModel().rows.map((row) => (
                    <TableRow key={row.id}>
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>
                {pagination.totalItems} bovino
                {pagination.totalItems !== 1 ? "s" : ""} encontrado
                {pagination.totalItems !== 1 ? "s" : ""}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={!pagination.hasPreviousPage || isLoading}
                >
                  Anterior
                </Button>
                <span className="tabular-nums">
                  {pagination.currentPage} / {pagination.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setCurrentPage((p) =>
                      Math.min(pagination.totalPages, p + 1)
                    )
                  }
                  disabled={!pagination.hasNextPage || isLoading}
                >
                  Próxima
                </Button>
              </div>
            </div>
          )}
        </>
      ) : (
        <EmptyState
          icon={Beef}
          title="Nenhum usuário selecionado"
          description="Escolha um usuário acima para visualizar e filtrar o rebanho registrado na conta dele."
        />
      )}
    </div>
  );
}
