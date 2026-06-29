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
      <div className="flex flex-col items-center justify-center gap-3 py-12 text-muted-foreground">
        <ClipboardList className="h-8 w-8 opacity-30" />
        <div className="text-center space-y-1">
          <p className="text-sm font-medium">Nenhuma entrada na fila</p>
          <p className="text-xs max-w-[260px]">
            Informe o brinco e o peso acima e toque em Adicionar.
          </p>
        </div>
      </div>
    );
  }

  return (
    <ul className="divide-y rounded-md border bg-card">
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
                <span className="font-mono font-medium truncate">
                  {row.bovineEarTag}
                </span>
                {isDup && (
                  <Badge
                    variant="secondary"
                    className="shrink-0 text-[10px] font-medium uppercase tracking-wide"
                  >
                    já na fila
                  </Badge>
                )}
              </div>
              <span className="text-sm text-muted-foreground tabular-nums">
                {row.weightKG} kg
              </span>
            </div>
            <button
              type="button"
              onClick={() => onRemove(row.clientRef)}
              aria-label={`Remover entrada do brinco ${row.bovineEarTag}`}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
