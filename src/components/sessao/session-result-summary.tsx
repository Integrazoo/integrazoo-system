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
      <div className="grid grid-cols-3 divide-x rounded-md border bg-card">
        <div className="px-4 py-3">
          <p className="text-xs text-muted-foreground">Total</p>
          <p className="mt-0.5 text-xl font-semibold tabular-nums">
            {summary.total}
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="text-xs text-muted-foreground">Criadas</p>
          <p className="mt-0.5 text-xl font-semibold tabular-nums text-[#008754]">
            {summary.created}
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="text-xs text-muted-foreground">Erros</p>
          <p className="mt-0.5 text-xl font-semibold tabular-nums text-destructive">
            {summary.errors}
          </p>
        </div>
      </div>

      {errors.length === 0 ? (
        <div className="flex items-center gap-3 rounded-md border border-[#bce6d2] bg-[#eafaf1] px-4 py-3 text-[#1e3129]">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#008754]" />
          <p className="text-sm font-medium">
            Sessão salva com sucesso. Nenhum erro.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium text-destructive">
            <AlertTriangle className="h-4 w-4" />
            Entradas com erro
          </div>
          <div className="overflow-hidden rounded-md border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="font-semibold">Brinco</TableHead>
                  <TableHead className="font-semibold">Motivo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {errors.map((e) => (
                  <TableRow key={e.clientRef}>
                    <TableCell className="font-mono font-medium">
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

      <Button onClick={onNewSession} className="h-12 w-full text-base">
        Nova sessão
      </Button>
    </div>
  );
}
