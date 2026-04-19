'use client';

import { ReactNode } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

export interface RecordListColumn<T> {
  key: string;
  label: string;
  renderCell?: (item: T) => ReactNode;
  mobileVisible?: boolean;
  className?: string;
}

export interface ResponsiveRecordListProps<T> {
  columns: RecordListColumn<T>[];
  data: T[];
  keyExtractor: (item: T) => string;
  actions?: (item: T) => ReactNode;
  emptyState?: ReactNode;
  /** Optional callback to highlight primary column visually on mobile card */
  primaryColumn?: string;
}

export function ResponsiveRecordList<T extends Record<string, any>>({
  columns,
  data,
  keyExtractor,
  actions,
  emptyState,
  primaryColumn,
}: ResponsiveRecordListProps<T>) {
  if (data.length === 0 && emptyState) {
    return <>{emptyState}</>;
  }

  const mobileColumns = columns.filter((c) => c.mobileVisible !== false);

  return (
    <>
      {/* Desktop table */}
      <div className="hidden md:block rounded-lg border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              {columns.map((col) => (
                <TableHead
                  key={col.key}
                  className={cn(
                    'text-xs font-semibold uppercase tracking-wide text-muted-foreground',
                    col.className,
                  )}
                >
                  {col.label}
                </TableHead>
              ))}
              {actions && (
                <TableHead className="text-right w-[100px] text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Ações
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((item) => (
              <TableRow
                key={keyExtractor(item)}
                className="transition-colors hover:bg-primary/5 data-[state=selected]:bg-primary/10"
              >
                {columns.map((col) => (
                  <TableCell
                    key={col.key}
                    className={cn('text-sm py-3', col.className)}
                  >
                    {col.renderCell
                      ? col.renderCell(item)
                      : String(item[col.key] ?? '—')}
                  </TableCell>
                ))}
                {actions && (
                  <TableCell className="text-right py-3">
                    <div className="flex items-center justify-end gap-1">
                      {actions(item)}
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Mobile card list */}
      <div className="md:hidden space-y-2.5">
        {data.map((item) => (
          <div
            key={keyExtractor(item)}
            className={cn(
              'rounded-lg border bg-card p-4',
              'transition-colors duration-200 hover:border-primary/40',
              'active:scale-[0.99]',
            )}
          >
            <div className="space-y-2">
              {mobileColumns.map((col) => {
                const isPrimary = primaryColumn && col.key === primaryColumn;
                return (
                  <div
                    key={col.key}
                    className={cn(
                      'flex items-start justify-between gap-3',
                      isPrimary && 'pb-1.5 border-b mb-1',
                    )}
                  >
                    <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground shrink-0 pt-0.5">
                      {col.label}
                    </span>
                    <span
                      className={cn(
                        'text-sm text-right min-w-0',
                        isPrimary ? 'font-semibold text-base' : 'font-medium',
                      )}
                    >
                      {col.renderCell
                        ? col.renderCell(item)
                        : String(item[col.key] ?? '—')}
                    </span>
                  </div>
                );
              })}
            </div>
            {actions && (
              <div className="flex items-center justify-end gap-1 pt-3 mt-3 border-t">
                {actions(item)}
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
