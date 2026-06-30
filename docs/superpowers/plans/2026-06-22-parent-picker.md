# Parent Picker in Add-Animal Form Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the user pick an already-registered animal as the father or mother in the add-animal form, auto-filling the existing parent fields.

**Architecture:** A new self-contained `BovineParentPicker` combobox (Popover + cmdk Command) searches the user's herd server-side via the existing `GET /api/bovinos` endpoint, filtered by sex. Selecting an animal copies its `earTag`/`name`/`breed` into the form's existing parent text fields ("copy-only" model — no schema change, no FK). The form keeps the three text inputs visible and editable; a clearable "Vinculado" chip shows when a parent came from the herd.

**Tech Stack:** Next.js 16 (App Router, client components), React 19, React Hook Form, Tailwind v4, Radix UI Popover, cmdk (`Command`), lucide-react icons.

## Global Constraints

- **No schema/DB migration.** Parents remain the existing six text columns on `bovine`: `fatherEarTag`/`fatherName`/`fatherBreed`, `motherEarTag`/`motherName`/`motherBreed`. Verbatim model in `src/lib/models/bovine.tsx` (all optional strings).
- **No new API endpoint.** Reuse `GET /api/bovinos`, which already supports `?search=`, `?sex=`, and `?limit=` and returns `{ data: Bovine[], pagination, stats }`.
- **Scope: add form only** (`src/components/add-animal-form.tsx`, step 2 "Genealogia"). Do **not** touch the detail-page inline editor (`src/components/bovine/genealogy_info_block.tsx`).
- **Father picker → `sex=macho`; mother picker → `sex=fêmea`. All statuses included** (do not filter by status).
- **No automated test runner exists** in this repo (per `CLAUDE.md`). The verification gate for every task is: (1) `npm run build` compiles with no type errors, and (2) the scripted manual checks in that task pass in `npm run dev`.
- **Portuguese UI strings**, matching existing copy conventions.
- **Debounce** search requests (~400ms), mirroring the existing ear-tag check pattern (800ms) in the same form.

---

### Task 1: `BovineParentPicker` combobox component

**Files:**
- Create: `src/components/ui/bovine-parent-picker.tsx`
- Reference (read-only, do not modify): `src/components/ui/command.tsx`, `src/components/ui/popover.tsx`, `src/components/ui/button.tsx`, `src/app/api/bovinos/route.ts` (GET response shape)

**Interfaces:**
- Consumes: `GET /api/bovinos?sex=<macho|fêmea>&search=<q>&limit=50` → JSON `{ data: Array<{ earTag: string; name: string | null; breed: string | null; ...}> }`.
- Produces (used by Task 2):
  - `export type ParentAnimal = { earTag: string; name: string | null; breed: string | null }`
  - `export function BovineParentPicker(props: { sex: "macho" | "fêmea"; linked: ParentAnimal | null; onSelect: (animal: ParentAnimal) => void; onClear: () => void }): JSX.Element`

- [ ] **Step 1: Create the component file**

Create `src/components/ui/bovine-parent-picker.tsx` with this exact content:

```tsx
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
```

- [ ] **Step 2: Type-check the new file**

Run: `npm run build`
Expected: Build completes with no TypeScript errors. (The component is not yet imported anywhere; this confirms it compiles in isolation.)

- [ ] **Step 3: Commit**

```bash
git add src/components/ui/bovine-parent-picker.tsx
git commit -m "feat: add BovineParentPicker combobox component"
```

---

### Task 2: Wire the picker into the add-animal form (father + mother)

**Files:**
- Modify: `src/components/add-animal-form.tsx` (imports near top ~line 26; step-2 block lines 211–272; reset effect lines 58–63)
- Reference (read-only): `src/app/dashboard/@cadastrar/page.tsx` (confirms `form.reset()` then `setResetSteps(true)` on successful submit — no change needed there)

**Interfaces:**
- Consumes from Task 1: `BovineParentPicker`, `ParentAnimal` from `@/components/ui/bovine-parent-picker`.
- Produces: no exports; this is the integration point. Picker selection writes to the existing form fields `fatherEarTag`/`fatherName`/`fatherBreed` and `motherEarTag`/`motherName`/`motherBreed` via `form.setValue`.

- [ ] **Step 1: Add the import**

In `src/components/add-animal-form.tsx`, immediately after the existing line `import { BovineForm } from "@/lib/models/bovine";` (line 26), add:

```tsx
import { BovineParentPicker, type ParentAnimal } from "@/components/ui/bovine-parent-picker";
```

- [ ] **Step 2: Add linked-parent state**

Inside the `AddAnimalForm` component, just after the existing `earTagStatus` `useState` block (after line 53, before `const earTagValue = form.watch("earTag");`), add:

```tsx
    const [linkedFather, setLinkedFather] = useState<ParentAnimal | null>(null);
    const [linkedMother, setLinkedMother] = useState<ParentAnimal | null>(null);
```

- [ ] **Step 3: Add selection/clear handlers**

Immediately after the state added in Step 2, add these four handlers:

```tsx
    const handleSelectFather = (animal: ParentAnimal) => {
        setLinkedFather(animal);
        form.setValue("fatherEarTag", animal.earTag);
        form.setValue("fatherName", animal.name ?? "");
        form.setValue("fatherBreed", animal.breed ?? "");
    };
    const handleClearFather = () => {
        setLinkedFather(null);
        form.setValue("fatherEarTag", "");
        form.setValue("fatherName", "");
        form.setValue("fatherBreed", "");
    };
    const handleSelectMother = (animal: ParentAnimal) => {
        setLinkedMother(animal);
        form.setValue("motherEarTag", animal.earTag);
        form.setValue("motherName", animal.name ?? "");
        form.setValue("motherBreed", animal.breed ?? "");
    };
    const handleClearMother = () => {
        setLinkedMother(null);
        form.setValue("motherEarTag", "");
        form.setValue("motherName", "");
        form.setValue("motherBreed", "");
    };
```

- [ ] **Step 4: Clear linked state on form reset**

Replace the existing reset effect (lines 58–63):

```tsx
    useEffect(() => {
        if (resetSteps) {
            setStep(1);
            setResetSteps(false);
        }
    }, [resetSteps, setResetSteps]);
```

with:

```tsx
    useEffect(() => {
        if (resetSteps) {
            setStep(1);
            setLinkedFather(null);
            setLinkedMother(null);
            setResetSteps(false);
        }
    }, [resetSteps, setResetSteps]);
```

- [ ] **Step 5: Render the father picker above the father fields**

In the step-2 block, find the father `SectionHead` (line 223):

```tsx
                                <SectionHead icon={Mars} title="Informações do Pai" sub="Opcional — deixe em branco se não souber" accentBg="bg-[#e0ecff]" />
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4 mb-6">
```

Insert the picker between the `SectionHead` and the `<div className="grid ...">`:

```tsx
                                <SectionHead icon={Mars} title="Informações do Pai" sub="Opcional — deixe em branco se não souber" accentBg="bg-[#e0ecff]" />
                                <BovineParentPicker
                                    sex="macho"
                                    linked={linkedFather}
                                    onSelect={handleSelectFather}
                                    onClear={handleClearFather}
                                />
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4 mb-6">
```

- [ ] **Step 6: Render the mother picker above the mother fields**

In the same block, find the mother `SectionHead` (line 247):

```tsx
                                <SectionHead icon={Venus} title="Informações da Mãe" sub="Opcional — deixe em branco se não souber" accentBg="bg-[#fce8f3]" />
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4">
```

Insert the picker between them:

```tsx
                                <SectionHead icon={Venus} title="Informações da Mãe" sub="Opcional — deixe em branco se não souber" accentBg="bg-[#fce8f3]" />
                                <BovineParentPicker
                                    sex="fêmea"
                                    linked={linkedMother}
                                    onSelect={handleSelectMother}
                                    onClear={handleClearMother}
                                />
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4">
```

- [ ] **Step 7: Type-check the integration**

Run: `npm run build`
Expected: Build completes with no TypeScript errors.

- [ ] **Step 8: Manual verification in the dev server**

Run: `npm run dev`, then in the browser:

1. Go to the dashboard, open "Adicionar Novo Animal", advance to step 2 ("Genealogia").
2. **Precondition:** ensure your herd has at least one `macho` and one `fêmea` animal (register them first if needed).
3. Click **"Buscar animal do rebanho…"** under "Informações do Pai".
   - Expected: popover opens with a search box and a list of **male** animals only.
4. Type part of an ear tag or name.
   - Expected: list narrows (server-side, ~400ms debounce); "Nenhum animal encontrado." shows when there are no matches.
5. Select an animal.
   - Expected: popover closes; the three "Pai" fields (Brinco/Nome/Raça) fill with that animal's values; a **"🔗 Vinculado: #<tag> <name>"** chip replaces the trigger button.
6. Manually edit one of the three "Pai" fields.
   - Expected: edit is accepted; chip remains visible.
7. Click the **×** on the chip.
   - Expected: chip disappears, trigger button returns, and all three "Pai" fields are empty.
8. Repeat steps 3–7 for **"Informações da Mãe"**, confirming its picker lists **female** animals only.
9. Without linking anything, type freely into the parent fields and submit the form.
   - Expected: animal saves normally (free-text path unaffected).
10. Link a father, fill the rest of the form, submit successfully.
    - Expected: success toast; form resets; on returning to step 2 the chips are gone and pickers show the default trigger button (confirms reset clears linked state).

- [ ] **Step 9: Commit**

```bash
git add src/components/add-animal-form.tsx
git commit -m "feat: integrate parent picker into add-animal form step 2"
```

---

## Self-Review

**Spec coverage:**
- Copy-only model, no migration → Global Constraints + Task 2 uses `form.setValue` on existing fields only. ✅
- Picker coexists with editable free-text fields → Task 2 keeps the existing `FormField` inputs; picker inserted above. ✅
- Sex filtering (father=macho, mother=fêmea), all statuses → Task 1 sends `sex` param, no status param; Task 2 passes `sex="macho"`/`"fêmea"`. ✅
- Reuse `GET /api/bovinos`, debounced, limit 50 → Task 1 Step 1. ✅
- Combobox via Popover + Command → Task 1. ✅
- Overwrite all 3 on select; clearable "Vinculado" chip; fields stay editable → Task 2 Steps 3, 5, 6 + Task 1 chip branch. ✅
- Add form only; detail-page editor untouched → Global Constraints; Task 2 touches only `add-animal-form.tsx`. ✅
- Reset behavior → Task 2 Step 4. ✅

**Placeholder scan:** No TBD/TODO/"handle edge cases" — all steps contain full code or exact commands. ✅

**Type consistency:** `ParentAnimal` (`{ earTag: string; name: string | null; breed: string | null }`) is defined in Task 1 and imported/used identically in Task 2. Handler names `handleSelectFather`/`handleClearFather`/`handleSelectMother`/`handleClearMother` defined in Step 3 match the props passed in Steps 5–6. Picker prop names `sex`/`linked`/`onSelect`/`onClear` match the `BovineParentPickerProps` interface. ✅

**Note on `--radix-popover-trigger-width`:** the existing `PopoverContent` defaults to `w-72`; Task 1 overrides it to match the trigger width. If the popover renders too narrow/wide during manual verification, this is the single line to adjust (`src/components/ui/bovine-parent-picker.tsx`, `PopoverContent className`).
