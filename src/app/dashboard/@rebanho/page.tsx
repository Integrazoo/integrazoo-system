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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import Link from "next/link";
import { PlusCircle } from "lucide-react";
import { toast } from "sonner";
import { DeleteBovineAlert } from "@/components/bovine/delete-bovine-alert";
import { Bovine } from "@/lib/models/bovine";
import { Pagination } from "@/lib/models/pagination";

import { buildColumns } from "./_components/columns";
import { TableSkeleton } from "./_components/table-skeleton";
import { RebanhoToolbar } from "./_components/rebanho-toolbar";

// ---------- page ----------

export default function Page() {
  const router = useRouter();

  const [bovines, setBovines] = useState<Bovine[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [bovineToDelete, setBovineToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sexFilter, setSexFilter] = useState("all");
  const [classificationFilter, setClassificationFilter] = useState("all");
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

      const response = await fetch(`/api/bovinos?${params.toString()}`);
      if (!response.ok) throw new Error("Falha ao buscar os dados");
      const resData = await response.json();
      setBovines(resData.data);
      setPagination(resData.pagination);
    } catch (error) {
      console.error("Error fetching bovines:", error);
      toast.error("Não foi possível carregar o rebanho.");
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, searchTerm, statusFilter, sexFilter, classificationFilter]);

  // Debounce search → reset to page 1
  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Refresh when a disposal event is created
  useEffect(() => {
    window.addEventListener("disposal:created", fetchData);
    return () => window.removeEventListener("disposal:created", fetchData);
  }, [fetchData]);

  const columns = useMemo(() => buildColumns(setBovineToDelete), []);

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
        {
          method: "DELETE",
        },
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

  return (
    <div className="w-full p-6 md:p-10 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Rebanho</h1>
      </div>

      <RebanhoToolbar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        statusFilter={statusFilter}
        onStatusChange={(v) => {
          setStatusFilter(v);
          setCurrentPage(1);
        }}
        sexFilter={sexFilter}
        onSexChange={(v) => {
          setSexFilter(v);
          setCurrentPage(1);
        }}
        classificationFilter={classificationFilter}
        onClassificationChange={(v) => {
          setClassificationFilter(v);
          setCurrentPage(1);
        }}
      />

      {/* Table */}
      <div className="rounded-md border overflow-hidden">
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
                    className="whitespace-nowrap font-semibold"
                    style={{
                      width:
                        header.getSize() !== 150 ? header.getSize() : undefined,
                    }}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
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
                  className="cursor-pointer transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-32 text-center text-muted-foreground"
                >
                  Nenhum bovino encontrado para os filtros aplicados.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-sm text-muted-foreground">
            Página{" "}
            <span className="font-medium text-foreground">
              {pagination.currentPage}
            </span>{" "}
            de{" "}
            <span className="font-medium text-foreground">
              {pagination.totalPages}
            </span>{" "}
            ·{" "}
            <span className="font-medium text-foreground">
              {pagination.totalItems}
            </span>{" "}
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

      <DeleteBovineAlert
        isOpen={!!bovineToDelete}
        onClose={() => setBovineToDelete(null)}
        onConfirm={handleDeleteConfirm}
        isDeleting={isDeleting}
        earTag={bovineToDelete}
      />
    </div>
  );
}
