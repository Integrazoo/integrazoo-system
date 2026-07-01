'use client';

import { useMemo, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  createColumnHelper,
  type SortingState,
} from '@tanstack/react-table';
import { ArrowUpDown, DollarSign } from 'lucide-react';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { brl, type FinanceiroAnimalRow } from '@/lib/export-financeiro-pdf';

const columnHelper = createColumnHelper<FinanceiroAnimalRow>();

function MoneyCell({ value }: { value: number | null }) {
  return <span className="tabular-nums">{brl(value)}</span>;
}

function MarginCell({ value }: { value: number | null }) {
  if (value === null) return <span className="tabular-nums text-muted-foreground">—</span>;
  return (
    <span
      className={cn(
        'tabular-nums font-semibold',
        value > 0 ? 'text-emerald-600' : value < 0 ? 'text-red-600' : 'text-muted-foreground',
      )}
    >
      {brl(value)}
    </span>
  );
}

export function FinanceiroAnimalTable({ rows }: { rows: FinanceiroAnimalRow[] }) {
  const [sorting, setSorting] = useState<SortingState>([]);

  const columns = useMemo(
    () => [
      columnHelper.accessor('earTag', {
        header: 'Brinco',
        cell: (info) => <span className="font-medium tabular-nums">{info.getValue()}</span>,
      }),
      columnHelper.accessor('name', {
        header: 'Nome',
        cell: (info) => <span className="text-muted-foreground">{info.getValue() || '—'}</span>,
      }),
      columnHelper.accessor('mark', {
        header: 'Marca',
        cell: (info) => <span className="text-muted-foreground">{info.getValue() || '—'}</span>,
      }),
      columnHelper.accessor('acquisitionCost', {
        header: 'Custo de aquisição',
        cell: (info) => <MoneyCell value={info.getValue()} />,
        sortUndefined: 'last',
      }),
      columnHelper.accessor('healthCost', {
        header: 'Custo saúde',
        cell: (info) => <MoneyCell value={info.getValue()} />,
        sortUndefined: 'last',
      }),
      columnHelper.accessor('salePrice', {
        header: 'Preço de venda',
        cell: (info) => <MoneyCell value={info.getValue()} />,
        sortUndefined: 'last',
      }),
      columnHelper.accessor('buyer', {
        header: 'Comprador',
        cell: (info) => <span className="text-muted-foreground">{info.getValue() || '—'}</span>,
      }),
      columnHelper.accessor('saleWeightKg', {
        header: 'R$/kg',
        cell: (info) => {
          const row = info.row.original;
          if (row.salePrice == null || !row.saleWeightKg) {
            return <span className="tabular-nums text-muted-foreground">—</span>;
          }
          const perKg = row.salePrice / row.saleWeightKg;
          return <span className="tabular-nums">{brl(Number(perKg.toFixed(2)))}</span>;
        },
        enableSorting: false,
      }),
      columnHelper.accessor('margin', {
        header: 'Margem',
        cell: (info) => <MarginCell value={info.getValue()} />,
        sortUndefined: 'last',
      }),
    ],
    [],
  );

  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center gap-2">
        <DollarSign className="h-8 w-8 text-muted-foreground/25" />
        <p className="text-sm text-muted-foreground">
          Nenhum animal com dados financeiros registrados.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((hg) => (
            <TableRow key={hg.id}>
              {hg.headers.map((header) => {
                const canSort = header.column.getCanSort();
                return (
                  <TableHead key={header.id}>
                    {canSort ? (
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        <ArrowUpDown className="h-3 w-3 opacity-50" />
                      </button>
                    ) : (
                      flexRender(header.column.columnDef.header, header.getContext())
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => (
            <TableRow key={row.id}>
              {row.getVisibleCells().map((cell) => (
                <TableCell key={cell.id}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
