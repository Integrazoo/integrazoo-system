"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Plus, WifiOff } from "lucide-react";
import { toast } from "sonner";

import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MAX_BATCH_SESSAO_ENTRIES } from "@/lib/models/wheaning";

import {
  loadSessao,
  saveSessao,
  clearSessao,
  newIdempotencyKey,
  type SessaoQueueRow,
} from "@/components/sessao/session-storage";
import { SessionQueueList } from "@/components/sessao/session-queue-list";
import { SessionScanButton } from "@/components/sessao/session-scan-button";
import {
  SessionResultSummary,
  type SessaoCommitResult,
} from "@/components/sessao/session-result-summary";

const ENDPOINT = "/api/bovinos/sessao";

export default function SessaoPage() {
  const { data: session } = authClient.useSession();
  const userId = session?.user?.id ?? null;

  // Queue + idempotency key (mirrored to localStorage on every mutation).
  const [queue, setQueue] = useState<SessaoQueueRow[]>([]);
  const [idempotencyKey, setIdempotencyKey] = useState<string>("");
  const [hydrated, setHydrated] = useState(false);

  // Form inputs.
  const [earTag, setEarTag] = useState("");
  const [weight, setWeight] = useState("");

  // Commit state.
  const [isSaving, setIsSaving] = useState(false);
  const [result, setResult] = useState<SessaoCommitResult | null>(null);
  const [savedOffline, setSavedOffline] = useState(false);

  const earTagRef = useRef<HTMLInputElement | null>(null);
  // Guards the offline auto-retry so triggers can't overlap.
  const retryingRef = useRef(false);

  // ---- Hydrate from localStorage once the user id is known ----
  useEffect(() => {
    if (!userId) return;
    const stored = loadSessao(userId);
    if (stored) {
      setQueue(stored.queue);
      setIdempotencyKey(stored.idempotencyKey);
    } else {
      setIdempotencyKey(newIdempotencyKey());
    }
    setHydrated(true);
  }, [userId]);

  // ---- Persist on every mutation ----
  useEffect(() => {
    if (!userId || !hydrated || !idempotencyKey) return;
    saveSessao(userId, { idempotencyKey, queue });
  }, [userId, hydrated, idempotencyKey, queue]);

  // Ear tags that appear more than once in the queue → "já na fila" badge.
  const duplicateTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of queue) {
      counts.set(r.bovineEarTag, (counts.get(r.bovineEarTag) ?? 0) + 1);
    }
    const dups = new Set<string>();
    for (const [tag, n] of counts) if (n > 1) dups.add(tag);
    return dups;
  }, [queue]);

  const totalKg = useMemo(
    () => queue.reduce((sum, r) => sum + r.weightKG, 0),
    [queue],
  );

  const focusEarTag = useCallback(() => {
    requestAnimationFrame(() => earTagRef.current?.focus());
  }, []);

  // ---- Add a row ----
  const handleAdd = useCallback(() => {
    const tag = earTag.trim();
    const kg = Number(weight);

    if (!tag) {
      toast.error("Informe o brinco.");
      earTagRef.current?.focus();
      return;
    }
    if (!Number.isFinite(kg) || !Number.isInteger(kg) || kg <= 0 || kg > 2000) {
      toast.error("Peso inválido. Use um número inteiro entre 1 e 2000 kg.");
      return;
    }
    if (queue.length >= MAX_BATCH_SESSAO_ENTRIES) {
      toast.error(`Limite de ${MAX_BATCH_SESSAO_ENTRIES} entradas por sessão.`);
      return;
    }

    setQueue((prev) => [
      ...prev,
      { clientRef: newIdempotencyKey(), bovineEarTag: tag, weightKG: kg },
    ]);
    setEarTag("");
    setWeight("");
    focusEarTag();
  }, [earTag, weight, queue.length, focusEarTag]);

  const handleRemove = useCallback((clientRef: string) => {
    setQueue((prev) => prev.filter((r) => r.clientRef !== clientRef));
  }, []);

  // ---- Commit (shared by manual save and offline retry) ----
  const commit = useCallback(
    async (
      key: string,
      rows: SessaoQueueRow[],
      opts: { silent?: boolean } = {},
    ): Promise<boolean> => {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: key,
          entries: rows.map((r) => ({
            type: "weighing",
            clientRef: r.clientRef,
            bovineEarTag: r.bovineEarTag,
            weightKG: r.weightKG,
          })),
        }),
      });

      if (!res.ok) {
        // 4xx (e.g. validation) — surface the message; queue stays put.
        let message = "Falha ao salvar a sessão.";
        try {
          const data = await res.json();
          if (data?.error) message = data.error;
        } catch {
          /* ignore */
        }
        if (!opts.silent) toast.error(message);
        return false;
      }

      const data = (await res.json()) as SessaoCommitResult;
      if (userId) clearSessao(userId);
      setResult(data);
      setSavedOffline(false);
      setQueue([]);
      return true;
    },
    [userId],
  );

  const handleFinalize = useCallback(async () => {
    if (queue.length === 0 || !idempotencyKey) return;
    setIsSaving(true);
    try {
      await commit(idempotencyKey, queue);
    } catch {
      // Network failure: keep queue + key in localStorage and retry later.
      setSavedOffline(true);
      toast.warning("Salvo no aparelho — será enviado quando houver sinal.");
    } finally {
      setIsSaving(false);
    }
  }, [queue, idempotencyKey, commit]);

  // ---- Offline auto-retry: identical POST on 'online' / on open ----
  useEffect(() => {
    if (!hydrated || !idempotencyKey) return;

    const tryRetry = async () => {
      if (retryingRef.current) return;
      if (typeof navigator !== "undefined" && !navigator.onLine) return;
      if (queue.length === 0) return;
      retryingRef.current = true;
      try {
        const ok = await commit(idempotencyKey, queue, { silent: true });
        if (ok) toast.success("Sessão sincronizada.");
      } catch {
        /* still offline; retried on the next trigger */
      } finally {
        retryingRef.current = false;
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible" && queue.length > 0) {
        void tryRetry();
      }
    };

    // Retry on regained connectivity, on tab becoming visible, and once on
    // mount/open if a restored queue is non-empty and we are already online.
    // The retryingRef guard + server-side idempotencyKey make a redundant POST
    // a safe no-op, so this is not gated on the `savedOffline` flag.
    window.addEventListener("online", tryRetry);
    document.addEventListener("visibilitychange", onVisibilityChange);
    if (
      queue.length > 0 &&
      (typeof navigator === "undefined" || navigator.onLine)
    ) {
      void tryRetry();
    }

    return () => {
      window.removeEventListener("online", tryRetry);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [hydrated, idempotencyKey, queue, commit]);

  const handleNewSession = useCallback(() => {
    setResult(null);
    setSavedOffline(false);
    setQueue([]);
    setIdempotencyKey(newIdempotencyKey());
    setEarTag("");
    setWeight("");
    focusEarTag();
  }, [focusEarTag]);

  // ---- Result view ----
  if (result) {
    return (
      <div className="mx-auto w-full max-w-md px-4 py-6">
        <h1 className="mb-1 font-[family-name:var(--font-display)] text-2xl font-extrabold leading-tight tracking-tight text-ink">
          Sessão de manejo
        </h1>
        <p className="mb-5 text-sm text-muted-foreground">
          Resultado do envio.
        </p>
        <SessionResultSummary
          result={result}
          onNewSession={handleNewSession}
        />
      </div>
    );
  }

  // ---- Entry view (single-column, one-handed phone layout) ----
  return (
    <div className="mx-auto flex h-full w-full max-w-md flex-col">
      <div className="flex-1 space-y-5 px-4 py-6">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold leading-tight tracking-tight text-ink">
            Sessão de manejo
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Registre brinco e peso em sequência. A fila fica salva no aparelho.
          </p>
        </div>

        {savedOffline && (
          <div className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-sm font-medium text-amber-900">
            <WifiOff className="h-4 w-4 shrink-0" />
            Salvo no aparelho — será enviado quando houver sinal.
          </div>
        )}

        {/* Inputs */}
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="sessao-eartag" className="text-[15px]">Brinco</Label>
            <div className="flex gap-2">
              <Input
                id="sessao-eartag"
                ref={earTagRef}
                value={earTag}
                onChange={(e) => setEarTag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    // Move to weight if empty, else add.
                    document.getElementById("sessao-weight")?.focus();
                  }
                }}
                placeholder="Ex.: 0427"
                autoComplete="off"
                autoCapitalize="characters"
                className="h-12 text-base tabular-nums"
              />
              <SessionScanButton
                onResult={(value) => {
                  setEarTag(value);
                  document.getElementById("sessao-weight")?.focus();
                }}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sessao-weight" className="text-[15px]">Peso (kg)</Label>
            <Input
              id="sessao-weight"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAdd();
                }
              }}
              inputMode="numeric"
              placeholder="Ex.: 320"
              autoComplete="off"
              className="h-12 text-base tabular-nums"
            />
          </div>

          <Button
            type="button"
            onClick={handleAdd}
            size="lg"
            className="h-14 w-full text-base"
          >
            <Plus className="mr-1 h-5 w-5" />
            Adicionar à fila
          </Button>
        </div>

        {/* Queue */}
        <SessionQueueList
          queue={queue}
          duplicateTags={duplicateTags}
          onRemove={handleRemove}
        />
      </div>

      {/* Sticky footer: running count + total kg + finalize */}
      <div className="sticky bottom-0 border-t border-border bg-background/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex w-full max-w-md flex-col gap-2.5">
          <div className="flex items-stretch gap-2">
            <div className="flex-1 rounded-lg border border-border bg-card px-3 py-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Na fila
              </p>
              <p className="text-xl font-extrabold tabular-nums text-ink">
                {queue.length}{" "}
                <span className="text-sm font-semibold text-muted-foreground">
                  {queue.length === 1 ? "entrada" : "entradas"}
                </span>
              </p>
            </div>
            <div className="flex-1 rounded-lg border border-border bg-card px-3 py-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Peso total
              </p>
              <p className="text-xl font-extrabold tabular-nums text-ink">
                {totalKg.toLocaleString("pt-BR")}{" "}
                <span className="text-sm font-semibold text-muted-foreground">kg</span>
              </p>
            </div>
          </div>
          <Button
            type="button"
            onClick={handleFinalize}
            disabled={queue.length === 0 || isSaving}
            size="lg"
            className="h-14 w-full text-base"
          >
            {isSaving
              ? "Salvando…"
              : queue.length === 0
                ? "Finalizar e salvar"
                : `Finalizar e salvar (${queue.length})`}
          </Button>
        </div>
      </div>
    </div>
  );
}
