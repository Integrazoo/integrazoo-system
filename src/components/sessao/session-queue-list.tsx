"use client";

import { Trash2, ClipboardList } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { SessaoQueueRow } from "./session-storage";

/**
 * Scrollable accumulating list of queued entries. Tap-to-delete on each row.
 * Rows that duplicate an ear tag already in the queue get a "já na fila"
 * badge (the set of duplicated tags is computed by the parent).
 */
export function SessionQueueList({
  queue,
  duplicateTags,
  onRemove,
}: {
  queue: SessaoQueueRow[];
  duplicateTags: Set<string>;
  onRemove: (clientRef: string) => void;
}) {
  if (queue.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-card py-10 text-center">
        <div className="grid size-11 place-items-center rounded-full bg-primary-light text-primary">
          <ClipboardList className="size-5" aria-hidden />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-ink">Nenhuma entrada na fila</p>
          <p className="mx-auto max-w-[260px] text-xs text-muted-foreground">
            Informe o brinco e o peso acima e toque em &quot;Adicionar à fila&quot;.
          </p>
        </div>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border rounded-lg border border-border bg-card">
      {/* Newest on top for one-handed review. */}
      {[...queue].reverse().map((row) => {
        const isDup = duplicateTags.has(row.bovineEarTag);
        return (
          <li
            key={row.clientRef}
            className="flex items-center justify-between gap-3 px-4 py-3"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tabular-nums text-ink truncate">
                  {row.bovineEarTag}
                </span>
                {isDup && (
                  <Badge
                    variant="secondary"
                    className="shrink-0 text-[11px] font-semibold uppercase tracking-wide"
                  >
                    já na fila
                  </Badge>
                )}
              </div>
              <span className="text-sm font-medium text-muted-foreground tabular-nums">
                {row.weightKG.toLocaleString("pt-BR")} kg
              </span>
            </div>
            <button
              type="button"
              onClick={() => onRemove(row.clientRef)}
              aria-label={`Remover entrada do brinco ${row.bovineEarTag}`}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Trash2 className="h-5 w-5" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
