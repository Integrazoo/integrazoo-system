"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search } from "lucide-react";
import { toast } from "sonner";

import {
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import { StatusBadge } from "@/components/bovine/bovine_badges";
import { Bovine } from "@/lib/models/bovine";
import { cn } from "@/lib/utils";

type SearchResult = {
    earTag: string;
    name: string | null;
    status: Bovine["status"];
};

/**
 * Global command palette to jump to any animal by ear tag or name.
 * Opens with Cmd/Ctrl+K (global listener) or via the rendered trigger button.
 * Queries the existing /api/bovinos?search= endpoint with a ~300ms debounce.
 */
export function GlobalAnimalSearch({ className }: { className?: string }) {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<SearchResult[]>([]);
    const [loading, setLoading] = useState(false);

    // Global Cmd/Ctrl+K listener — toggles the palette from any dashboard page.
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                setOpen((prev) => !prev);
            }
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, []);

    // Debounced server-side search; only runs while the dialog is open.
    useEffect(() => {
        if (!open) return;
        setLoading(true);
        const handler = setTimeout(async () => {
            try {
                const params = new URLSearchParams({ limit: "20" });
                if (query) params.set("search", query);
                const res = await fetch(`/api/bovinos?${params.toString()}`);
                if (!res.ok) throw new Error('Falha na busca');
                const data = await res.json();
                setResults(
                    (data.data ?? []).map(
                        (b: { earTag: string; name: string | null; status: Bovine["status"] }) => ({
                            earTag: b.earTag,
                            name: b.name ?? null,
                            status: b.status ?? "ativo",
                        }),
                    ),
                );
            } catch {
                setResults([]);
                // Surface the failure so it isn't mistaken for "no results".
                toast.error("Não foi possível buscar os animais.");
            } finally {
                setLoading(false);
            }
        }, 300);
        return () => clearTimeout(handler);
    }, [open, query]);

    const handleSelect = useCallback(
        (earTag: string) => {
            setOpen(false);
            setQuery("");
            router.push(`/dashboard/bovino/${encodeURIComponent(earTag)}`);
        },
        [router],
    );

    // Reset the query whenever the dialog closes so it reopens clean.
    useEffect(() => {
        if (!open) setQuery("");
    }, [open]);

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label="Buscar animal"
                className={cn(
                    "inline-flex h-10 items-center gap-2 rounded-lg border border-primary-light bg-background px-3 text-sm text-muted-foreground transition-colors hover:bg-primary-light/60 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                    className,
                )}
            >
                <Search className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Buscar animal…</span>
                <kbd className="ml-auto hidden items-center gap-0.5 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline-flex">
                    <span className="text-xs">⌘</span>K
                </kbd>
            </button>

            <CommandDialog
                open={open}
                onOpenChange={setOpen}
                title="Buscar animal"
                description="Busque e acesse qualquer animal por brinco ou nome."
                shouldFilter={false}
            >
                <CommandInput
                    placeholder="Buscar animal por brinco ou nome…"
                    value={query}
                    onValueChange={setQuery}
                />
                <CommandList>
                    {loading ? (
                        <div className="flex items-center justify-center gap-2 py-6 text-center text-sm text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin" /> Buscando…
                        </div>
                    ) : (
                        <>
                            <CommandEmpty>Nenhum animal encontrado</CommandEmpty>
                            <CommandGroup heading="Animais">
                                {results.map((animal) => (
                                    <CommandItem
                                        key={animal.earTag}
                                        value={animal.earTag}
                                        onSelect={() => handleSelect(animal.earTag)}
                                        className="gap-3"
                                    >
                                        <span className="font-mono font-semibold tabular-nums tracking-wide text-primary">
                                            #{animal.earTag}
                                        </span>
                                        {animal.name ? (
                                            <span className="font-medium">{animal.name}</span>
                                        ) : (
                                            <span className="italic text-muted-foreground/50">Sem nome</span>
                                        )}
                                        <span className="ml-auto">
                                            <StatusBadge status={animal.status} />
                                        </span>
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        </>
                    )}
                </CommandList>
            </CommandDialog>
        </>
    );
}
