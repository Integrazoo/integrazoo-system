"use client";

import { useEffect, useState } from "react";
import { ChevronsUpDown, Loader2, Search, X, Tag } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";

export type ParentAnimal = {
    earTag: string;
    name: string | null;
    breed: string | null;
};

interface BovineParentPickerProps {
    sex: "macho" | "fêmea";
    linked: ParentAnimal | null;
    onSelect: (animal: ParentAnimal) => void;
    onClear: () => void;
}

export function BovineParentPicker({ sex, linked, onSelect, onClear }: BovineParentPickerProps) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<ParentAnimal[]>([]);
    const [loading, setLoading] = useState(false);

    // Debounced server-side search; only runs while the popover is open.
    useEffect(() => {
        if (!open) return;
        setLoading(true);
        const handler = setTimeout(async () => {
            try {
                const params = new URLSearchParams({ sex, limit: "50" });
                if (query) params.set("search", query);
                const res = await fetch(`/api/bovinos?${params.toString()}`);
                const data = await res.json();
                setResults(
                    (data.data ?? []).map((b: { earTag: string; name: string | null; breed: string | null }) => ({
                        earTag: b.earTag,
                        name: b.name ?? null,
                        breed: b.breed ?? null,
                    })),
                );
            } catch {
                setResults([]);
            } finally {
                setLoading(false);
            }
        }, 400);
        return () => clearTimeout(handler);
    }, [open, query, sex]);

    // Linked state: show a clearable chip instead of the trigger button.
    if (linked) {
        return (
            <div className="flex items-center gap-2 rounded-lg border border-primary/20 bg-primary-light/50 px-3 py-2 mb-3">
                <span className="text-sm font-medium text-primary flex items-center gap-1.5">
                    🔗 Vinculado: <span className="font-mono">#{linked.earTag}</span>
                    {linked.name ? ` ${linked.name}` : ""}
                </span>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="ml-auto h-6 w-6"
                    onClick={onClear}
                    aria-label="Desvincular animal"
                >
                    <X className="h-3.5 w-3.5" />
                </Button>
            </div>
        );
    }

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-between mb-3 font-normal text-muted-foreground"
                >
                    <span className="flex items-center gap-2">
                        <Search className="h-4 w-4" /> Buscar animal do rebanho…
                    </span>
                    <ChevronsUpDown className="h-4 w-4 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                {/* shouldFilter={false}: results are already filtered server-side. */}
                <Command shouldFilter={false}>
                    <CommandInput
                        placeholder="Buscar por brinco ou nome…"
                        value={query}
                        onValueChange={setQuery}
                    />
                    <CommandList>
                        {loading ? (
                            <div className="py-6 text-center text-sm text-muted-foreground flex items-center justify-center gap-2">
                                <Loader2 className="h-4 w-4 animate-spin" /> Buscando…
                            </div>
                        ) : (
                            <>
                                <CommandEmpty>Nenhum animal encontrado.</CommandEmpty>
                                <CommandGroup>
                                    {results.map((animal) => (
                                        <CommandItem
                                            key={animal.earTag}
                                            value={animal.earTag}
                                            onSelect={() => {
                                                onSelect(animal);
                                                setOpen(false);
                                                setQuery("");
                                            }}
                                        >
                                            <Tag className="h-3.5 w-3.5" />
                                            <span className="font-mono font-medium">#{animal.earTag}</span>
                                            {animal.name && <span className="text-muted-foreground">· {animal.name}</span>}
                                            {animal.breed && (
                                                <span className="ml-auto text-xs text-muted-foreground">{animal.breed}</span>
                                            )}
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            </>
                        )}
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}
