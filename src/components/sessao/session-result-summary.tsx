"use client";

import { CheckCircle2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export type SessaoCommitError = {
  clientRef: string;
  earTag?: string;
  reason: string;
};

export type SessaoCommitResult = {
  summary: { total: number; created: number; errors: number };
  errors: SessaoCommitError[];
};

/**
 * Import-style summary shown after a successful commit. Created/errors counts
 * plus a table of failed rows identified by ear tag (clientRef-backed) so the
 * operator can quickly re-enter the ones that bounced.
 */
export function SessionResultSummary({
  result,
  onNewSession,
}: {
  result: SessaoCommitResult;
  onNewSession: () => void;
}) {
  const { summary, errors } = result;

  return (
    <div className="space-y-5">
      {errors.length === 0 ? (
        <div className="flex items-center gap-3 rounded-lg border border-primary/30 bg-primary-light px-4 py-4 text-ink">
          <CheckCircle2 className="h-7 w-7 shrink-0 text-primary" />
          <div>
            <p className="text-base font-bold">Sessão salva com sucesso</p>
            <p className="text-sm text-muted-foreground tabular-nums">
              {summary.created} pesage{summary.created === 1 ? "m registrada" : "ns registradas"}.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-4 text-amber-950">
          <AlertTriangle className="h-7 w-7 shrink-0 text-amber-600" />
          <div>
            <p className="text-base font-bold tabular-nums">
              {summary.created} de {summary.total} salva{summary.created === 1 ? "" : "s"}
            </p>
            <p className="text-sm text-amber-900 tabular-nums">
              {summary.errors} entrada{summary.errors === 1 ? "" : "s"} com erro — revise abaixo.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 divide-x divide-border rounded-lg border border-border bg-card">
        <div className="px-4 py-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Total</p>
          <p className="mt-0.5 text-xl font-extrabold tabular-nums text-ink">
            {summary.total}
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Salvas</p>
          <p className="mt-0.5 text-xl font-extrabold tabular-nums text-primary">
            {summary.created}
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Erros</p>
          <p className="mt-0.5 text-xl font-extrabold tabular-nums text-destructive">
            {summary.errors}
          </p>
        </div>
      </div>

      {errors.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-destructive">
            <AlertTriangle className="h-4 w-4" />
            Entradas com erro
          </div>
          <div className="overflow-hidden rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="text-[11px] uppercase tracking-wider font-bold text-muted-foreground">Brinco</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wider font-bold text-muted-foreground">Motivo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {errors.map((e) => (
                  <TableRow key={e.clientRef}>
                    <TableCell className="font-semibold tabular-nums text-ink">
                      {e.earTag || "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {e.reason}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      <Button onClick={onNewSession} size="lg" className="h-14 w-full text-base">
        Nova sessão
      </Button>
    </div>
  );
}
