'use client'

import { ColumnDef } from "@tanstack/react-table";
import { ArrowUp, ArrowDown, ArrowUpDown, Trash2, ChevronRight, ArrowRightLeft } from "lucide-react";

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
}) {""
  const sorted = column.getIsSorted();
  return (
    <Button
      variant="ghost"
      size="sm"
      className="-ml-3 h-8 gap-1 uppercase tracking-wider text-[11px] data-[state=open]:bg-accent"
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

export function buildColumns(
  onDelete: (earTag: string) => void,
  onMove?: (earTag: string) => void,
): ColumnDef<Bovine>[] {
  return [
    {
      accessorKey: "earTag",
      header: ({ column }) => <SortableHeader column={column} label="Brinco" />,
      cell: ({ getValue }) => (
        <span className="font-mono font-semibold text-[#008754] tracking-wide tabular-nums text-[13.5px]">
          #{getValue() as string}
        </span>
      ),
    },
    {
      accessorKey: "name",
      header: ({ column }) => <SortableHeader column={column} label="Nome" />,
      cell: ({ getValue }) => {
        const name = getValue() as string | null;
        return name
          ? <span className="font-semibold text-sm">{name}</span>
          : <span className="text-muted-foreground/40 italic text-sm">Sem nome</span>;
      },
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
      header: ({ column }) => <SortableHeader column={column} label="Nascimento" />,
      cell: ({ getValue }) => {
        const val = getValue() as string | null | undefined;
        return val ? (
          <span className="tabular-nums text-sm font-medium">
            {new Date(val + "T00:00:00").toLocaleDateString("pt-BR")}
          </span>
        ) : (
          <span className="text-muted-foreground/30 text-base">·</span>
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
      header: ({ column }) => <SortableHeader column={column} label="Raça" />,
      cell: ({ getValue }) => {
        const val = getValue() as string;
        return val
          ? <span className="text-sm font-medium">{val}</span>
          : <span className="text-muted-foreground/30 text-base">·</span>;
      },
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Ações</span>,
      enableSorting: false,
      size: 80,
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1 pr-2 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
          {onMove && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-[#008754] hover:bg-[#e4f5ec] border border-[#c5e6d4] bg-[#f7fcf9]"
              onClick={(e) => {
                e.stopPropagation();
                onMove(row.original.earTag);
              }}
              aria-label={`Mover bovino ${row.original.earTag}`}
            >
              <ArrowRightLeft className="h-3.5 w-3.5 text-[#008754]" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="relative h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10 border border-[#ffc5c5] bg-[#fff5f5] before:absolute before:left-1/2 before:top-1/2 before:size-11 before:-translate-x-1/2 before:-translate-y-1/2 before:content-['']"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(row.original.earTag);
            }}
            aria-label={`Excluir bovino ${row.original.earTag}`}
          >
            <Trash2 className="h-3.5 w-3.5 text-[#d63c3c]" />
          </Button>
          <ChevronRight className="h-4 w-4 text-[#008754] shrink-0" />
        </div>
      ),
    },
  ];
}
