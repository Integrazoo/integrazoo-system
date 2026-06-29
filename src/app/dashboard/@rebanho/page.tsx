"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  SortingState,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";

import Link from "next/link";
import { PlusCircle } from "lucide-react";
import { toast } from "sonner";
import { DeleteBovineAlert } from "@/components/bovine/delete-bovine-alert";
import { MoveAnimalsDialog } from "@/components/paddock/move-animals-dialog";
import { Bovine } from "@/lib/models/bovine";
import { Pagination } from "@/lib/models/pagination";

import { buildColumns } from "./_components/columns";
import { TableSkeleton } from "./_components/table-skeleton";
import { RebanhoToolbar } from "./_components/rebanho-toolbar";
import { StatPill } from "./_components/stat-pills";
import { ExportCsvButton } from "./_components/export-csv-button";
import { ImportCsvDialog } from "./_components/import-csv-dialog";

// ---------- types ----------

type HerdStats = {
  total: number;
  ativo: number;
  vendido: number;
  morto: number;
  finalizado: number;
  femea: number;
};

// ---------- page ----------

export default function Page() {
  const router = useRouter();

  const [bovines, setBovines] = useState<Bovine[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [stats, setStats] = useState<HerdStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [bovineToDelete, setBovineToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [bovineToMove, setBovineToMove] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sexFilter, setSexFilter] = useState("all");
  const [classificationFilter, setClassificationFilter] = useState("all");
  const [minWeight, setMinWeight] = useState("");
  const [maxWeight, setMaxWeight] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      params.append("page", String(currentPage));
      if (searchTerm) params.append("search", searchTerm);
      if (statusFilter !== "all") params.append("status", statusFilter);
      if (sexFilter !== "all") params.append("sex", sexFilter);
      if (classificationFilter !== "all")
        params.append("classification", classificationFilter);
      if (minWeight !== "") params.append("minWeight", minWeight);
      if (maxWeight !== "") params.append("maxWeight", maxWeight);

      const response = await fetch(`/api/bovinos?${params.toString()}`);
      if (!response.ok) throw new Error("Falha ao buscar os dados");
      const resData = await response.json();
      setBovines(resData.data);
      setPagination(resData.pagination);
      setStats(resData.stats ?? null);
    } catch (error) {
      console.error("Error fetching bovines:", error);
      toast.error("Não foi possível carregar o rebanho.");
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, searchTerm, statusFilter, sexFilter, classificationFilter, minWeight, maxWeight]);

  // Debounce search + weight range → reset to page 1
  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchTerm, minWeight, maxWeight]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    window.addEventListener("disposal:created", fetchData);
    return () => window.removeEventListener("disposal:created", fetchData);
  }, [fetchData]);

  const columns = useMemo(() => buildColumns(setBovineToDelete, setBovineToMove), []);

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

  const handleDeleteConfirm = async () => {
    if (!bovineToDelete) return;
    setIsDeleting(true);
    try {
      const response = await fetch(
        `/api/bovinos/${encodeURIComponent(bovineToDelete)}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Falha ao excluir bovino.");
      }
      toast.success("Bovino excluído com sucesso.");
      if (bovines.length === 1 && currentPage > 1) {
        setCurrentPage((p) => p - 1);
      } else {
        fetchData();
      }
      try {
        router.refresh();
      } catch (_) {
        /* ignore */
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Erro ao excluir bovino.",
      );
    } finally {
      setIsDeleting(false);
      setBovineToDelete(null);
    }
  };

  const hasActiveFilters =
    statusFilter !== "all" ||
    sexFilter !== "all" ||
    classificationFilter !== "all" ||
    minWeight !== "" ||
    maxWeight !== "" ||
    searchTerm !== "";

  return (
    <div className="w-full p-6 md:p-10 space-y-5">

      {/* Page title + CTA */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-tight leading-none text-[#1e3129]">
            Rebanho
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {stats ? `${stats.total} animais registrados` : "Carregando…"}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <ExportCsvButton />
          <ImportCsvDialog onImported={fetchData} />
          <Link href="/dashboard?pagina=cadastrar">
            <Button className="gap-2 bg-[#008754] hover:bg-[#006e43]">
              <PlusCircle className="h-4 w-4" />
              Cadastrar Animal
            </Button>
          </Link>
        </div>
      </div>

      {/* Stat pills */}
      {stats && (
        <div className="flex gap-2 flex-wrap">
          <StatPill
            label="Total"
            value={stats.total}
            colorVariant="default"
            active={statusFilter === "all" && sexFilter === "all"}
            onClick={() => { setStatusFilter("all"); setSexFilter("all"); setClassificationFilter("all"); setMinWeight(""); setMaxWeight(""); setCurrentPage(1); }}
          />
          <StatPill
            label="Ativos"
            value={stats.ativo}
            colorVariant="green"
            active={statusFilter === "ativo"}
            onClick={() => { setStatusFilter("ativo"); setCurrentPage(1); }}
          />
          <StatPill
            label="Vendidos"
            value={stats.vendido}
            colorVariant="amber"
            active={statusFilter === "vendido"}
            onClick={() => { setStatusFilter("vendido"); setCurrentPage(1); }}
          />
          <StatPill
            label="Mortos"
            value={stats.morto}
            colorVariant="red"
            active={statusFilter === "morto"}
            onClick={() => { setStatusFilter("morto"); setCurrentPage(1); }}
          />
          <StatPill
            label="Fêmeas"
            value={stats.femea}
            colorVariant="slate"
            active={sexFilter === "fêmea"}
            onClick={() => { setSexFilter("fêmea"); setCurrentPage(1); }}
          />
        </div>
      )}

      {/* Toolbar */}
      <RebanhoToolbar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        statusFilter={statusFilter}
        onStatusChange={(v) => { setStatusFilter(v); setCurrentPage(1); }}
        sexFilter={sexFilter}
        onSexChange={(v) => { setSexFilter(v); setCurrentPage(1); }}
        classificationFilter={classificationFilter}
        onClassificationChange={(v) => { setClassificationFilter(v); setCurrentPage(1); }}
        minWeight={minWeight}
        onMinWeightChange={setMinWeight}
        maxWeight={maxWeight}
        onMaxWeightChange={setMaxWeight}
      />

      {/* Results summary */}
      {!isLoading && pagination && (
        <div className="flex items-center justify-between text-xs text-muted-foreground px-0.5">
          <span>
            {!hasActiveFilters
              ? `Mostrando todos os ${pagination.totalItems} animais`
              : `${pagination.totalItems} ${pagination.totalItems === 1 ? "animal encontrado" : "animais encontrados"} com filtros aplicados`}
          </span>
          {pagination.totalPages > 1 && (
            <span>
              Página{" "}
              <span className="font-medium text-foreground">{pagination.currentPage}</span>{" "}
              de{" "}
              <span className="font-medium text-foreground">{pagination.totalPages}</span>
            </span>
          )}
        </div>
      )}

      {/* Table */}
      <div className="bg-white border-[1.5px] border-border rounded-xl overflow-hidden shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow
                key={headerGroup.id}
                className="bg-[#fafcfb] border-b-2 border-[#f0f5f2] hover:bg-[#fafcfb]"
              >
                {headerGroup.headers.map((header, i) => (
                  <TableHead
                    key={header.id}
                    className={`whitespace-nowrap text-[10px] uppercase tracking-wider font-bold text-[#6b857c]${i === 0 ? " pl-6" : ""}`}
                    style={{
                      width: header.getSize() !== 150 ? header.getSize() : undefined,
                    }}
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
            ) : table.getRowModel().rows.length > 0 ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  tabIndex={0}
                  role="button"
                  aria-label={`Ver detalhes do bovino ${row.original.earTag}`}
                  onClick={() =>
                    router.push(`/dashboard/bovino/${row.original.earTag}`)
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      router.push(`/dashboard/bovino/${row.original.earTag}`);
                    }
                  }}
                  className="group cursor-pointer border-b border-[#f3f8f5] last:border-b-0 transition-all duration-100 hover:bg-[#f7fdf9] hover:shadow-[inset_3px_0_0_#008754] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
                >
                  {row.getVisibleCells().map((cell, i) => (
                    <TableCell key={cell.id} className={i === 0 ? "pl-6" : ""}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-36 text-center"
                >
                  <div className="flex flex-col items-center gap-2.5 text-muted-foreground">
                    <div className="w-11 h-11 rounded-full bg-[#f3f8f6] flex items-center justify-center">
                      <svg className="w-5 h-5 text-[#a8bfb8]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
                      </svg>
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-foreground">Nenhum animal encontrado</p>
                      <p className="text-xs mt-0.5">Tente ajustar os filtros ou o termo de busca.</p>
                    </div>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-1">
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">
              {(pagination.currentPage - 1) * (pagination.perPage) + 1}–
              {Math.min(pagination.currentPage * pagination.perPage, pagination.totalItems)}
            </span>{" "}
            de{" "}
            <span className="font-medium text-foreground">{pagination.totalItems}</span>{" "}
            animais
          </p>
          <div className="flex gap-1.5 items-center">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => p - 1)}
              disabled={!pagination.hasPreviousPage}
              aria-label="Página anterior"
            >
              Anterior
            </Button>
            {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setCurrentPage(p)}
                className={`w-8 h-8 rounded-lg border text-sm font-medium transition-all ${
                  p === pagination.currentPage
                    ? "bg-[#008754] border-[#008754] text-white font-bold"
                    : "bg-white border-border text-muted-foreground hover:bg-muted/50"
                }`}
              >
                {p}
              </button>
            ))}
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

      <DeleteBovineAlert
        isOpen={!!bovineToDelete}
        onClose={() => setBovineToDelete(null)}
        onConfirm={handleDeleteConfirm}
        isDeleting={isDeleting}
        earTag={bovineToDelete}
      />

      <MoveAnimalsDialog
        isOpen={!!bovineToMove}
        onClose={() => setBovineToMove(null)}
        earTags={bovineToMove ? [bovineToMove] : []}
        onMoved={() => {
          setBovineToMove(null);
          fetchData();
        }}
      />
    </div>
  );
}
