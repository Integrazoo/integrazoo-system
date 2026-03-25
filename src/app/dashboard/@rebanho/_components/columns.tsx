'use client'

import { ColumnDef } from "@tanstack/react-table";
import { ArrowUp, ArrowDown, ArrowUpDown, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { SexBadge, StatusBadge, BreedingBadge } from "@/components/bovine/bovine_badges";
import { Bovine } from "@/lib/models/bovine";

// ---------- SortableHeader ----------

type SortableColumn = Parameters<
  Exclude<ColumnDef<Bovine>["header"], string | undefined>
>[0]["column"];

export function SortableHeader({
  column,
  label,
}: {
  column: SortableColumn;
  label: string;
}) {
  const sorted = column.getIsSorted();
  return (
    <Button
      variant="ghost"
      size="sm"
      className="-ml-3 h-8 gap-1 data-[state=open]:bg-accent"
      onClick={() => column.toggleSorting(sorted === "asc")}
      aria-label={`Ordenar por ${label}`}
    >
      {label}
      {sorted === "asc" ? (
        <ArrowUp className="h-3.5 w-3.5" />
      ) : sorted === "desc" ? (
        <ArrowDown className="h-3.5 w-3.5" />
      ) : (
        <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />
      )}
    </Button>
  );
}

// ---------- Column factory ----------

export function buildColumns(onDelete: (earTag: string) => void): ColumnDef<Bovine>[] {
  return [
    {
      accessorKey: "earTag",
      header: ({ column }) => <div className="flex justify-center"><SortableHeader column={column} label="Brinco" /></div>,
      cell: ({ getValue }) => (
        <div className="flex justify-center">
          <span className="font-semibold tabular-nums">{getValue() as string}</span>
        </div>
      ),
    },
    {
      accessorKey: "name",
      header: ({ column }) => <div className="flex justify-center"><SortableHeader column={column} label="Nome" /></div>,
      cell: ({ getValue }) => (
        <div className="flex justify-center">
          <span className="text-muted-foreground">{(getValue() as string) || "—"}</span>
        </div>
      ),
    },
    {
      accessorKey: "status",
      header: ({ column }) => <div className="flex justify-center"><SortableHeader column={column} label="Status" /></div>,
      cell: ({ getValue }) => (
        <div className="flex justify-center">
          <StatusBadge status={getValue() as Bovine["status"]} />
        </div>
      ),
    },
    {
      accessorKey: "sex",
      header: ({ column }) => <div className="flex justify-center"><SortableHeader column={column} label="Sexo" /></div>,
      cell: ({ getValue }) => (
        <div className="flex justify-center">
          <SexBadge sex={getValue() as Bovine["sex"]} />
        </div>
      ),
    },
    {
      accessorKey: "breeding",
      header: ({ column }) => <div className="flex justify-center"><SortableHeader column={column} label="Reprodução" /></div>,
      cell: ({ getValue }) => (
        <div className="flex justify-center">
          <BreedingBadge breeding={getValue() as Bovine["breeding"]} />
        </div>
      ),
    },
    {
      accessorKey: "dateOfBirth",
      header: ({ column }) => <div className="flex justify-center"><SortableHeader column={column} label="Nascimento" /></div>,
      cell: ({ getValue }) => {
        const val = getValue() as string | null | undefined;
        return (
          <div className="flex justify-center">
            {val ? (
              <span className="tabular-nums text-sm">
                {new Date(val + "T00:00:00").toLocaleDateString("pt-BR")}
              </span>
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </div>
        );
      },
      sortingFn: (a, b) => {
        const da = a.original.dateOfBirth
          ? new Date(a.original.dateOfBirth as unknown as string).getTime()
          : 0;
        const db = b.original.dateOfBirth
          ? new Date(b.original.dateOfBirth as unknown as string).getTime()
          : 0;
        return da - db;
      },
    },
    {
      accessorKey: "breed",
      header: ({ column }) => <div className="flex justify-center"><SortableHeader column={column} label="Raça" /></div>,
      cell: ({ getValue }) => (
        <div className="flex justify-center">
          <span className="text-sm">{(getValue() as string) || "—"}</span>
        </div>
      ),
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Ações</span>,
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex justify-center">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(row.original.earTag);
            }}
            aria-label={`Excluir bovino ${row.original.earTag}`}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];
}
