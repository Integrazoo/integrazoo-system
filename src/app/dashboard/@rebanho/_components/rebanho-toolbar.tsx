"use client";

import { Search, X, Scale } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface RebanhoToolbarProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusChange: (value: string) => void;
  sexFilter: string;
  onSexChange: (value: string) => void;
  classificationFilter: string;
  onClassificationChange: (value: string) => void;
  minWeight: string;
  onMinWeightChange: (value: string) => void;
  maxWeight: string;
  onMaxWeightChange: (value: string) => void;
}

const STATUS_LABELS: Record<string, string> = {
  ativo: "Ativo",
  vendido: "Vendido",
  morto: "Morto",
  finalizado: "Finalizado",
};

const SEX_LABELS: Record<string, string> = {
  macho: "Macho",
  "fêmea": "Fêmea",
};

const CLASSIFICATION_LABELS: Record<string, string> = {
  bezerro: "Bezerro",
  novilha: "Novilha",
  vaca: "Vaca",
};

export function RebanhoToolbar({
  searchTerm,
  onSearchChange,
  statusFilter,
  onStatusChange,
  sexFilter,
  onSexChange,
  classificationFilter,
  onClassificationChange,
  minWeight,
  onMinWeightChange,
  maxWeight,
  onMaxWeightChange,
}: RebanhoToolbarProps) {
  const hasWeightFilter = minWeight !== "" || maxWeight !== "";
  const weightLabel = hasWeightFilter
    ? `Peso ${minWeight || "0"}–${maxWeight || "∞"} kg`
    : null;

  const activeFilters = [
    statusFilter !== "all" && {
      key: "status",
      label: STATUS_LABELS[statusFilter] ?? statusFilter,
      clear: () => onStatusChange("all"),
    },
    sexFilter !== "all" && {
      key: "sex",
      label: SEX_LABELS[sexFilter] ?? sexFilter,
      clear: () => onSexChange("all"),
    },
    classificationFilter !== "all" && {
      key: "classification",
      label: CLASSIFICATION_LABELS[classificationFilter] ?? classificationFilter,
      clear: () => onClassificationChange("all"),
    },
    weightLabel && {
      key: "weight",
      label: weightLabel,
      clear: () => {
        onMinWeightChange("");
        onMaxWeightChange("");
      },
    },
  ].filter(Boolean) as { key: string; label: string; clear: () => void }[];

  return (
    <div
      role="toolbar"
      aria-label="Filtros do rebanho"
      className="bg-card border border-border rounded-xl p-[14px_16px] flex flex-wrap gap-3 items-center"
    >
      {/* Search */}
      <div className="relative flex-1 min-w-48">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
        <Input
          placeholder="Buscar por brinco ou nome…"
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-8 bg-muted/40 border-border"
          aria-label="Buscar bovino"
        />
      </div>

      <div className="w-px h-7 bg-border" />

      <Select value={statusFilter} onValueChange={onStatusChange}>
        <SelectTrigger className="w-44" aria-label="Filtrar por status">
          <SelectValue placeholder="Todos os Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos os Status</SelectItem>
          <SelectItem value="ativo">Ativo</SelectItem>
          <SelectItem value="vendido">Vendido</SelectItem>
          <SelectItem value="finalizado">Finalizado</SelectItem>
          <SelectItem value="morto">Morto</SelectItem>
        </SelectContent>
      </Select>

      <Select value={sexFilter} onValueChange={onSexChange}>
        <SelectTrigger className="w-40" aria-label="Filtrar por sexo">
          <SelectValue placeholder="Todos os Sexos" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos os Sexos</SelectItem>
          <SelectItem value="macho">Macho</SelectItem>
          <SelectItem value="fêmea">Fêmea</SelectItem>
        </SelectContent>
      </Select>

      <Select value={classificationFilter} onValueChange={onClassificationChange}>
        <SelectTrigger className="w-44" aria-label="Filtrar por classificação">
          <SelectValue placeholder="Todas as Idades" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todas as Idades</SelectItem>
          <SelectItem value="bezerro">Bezerro (0–18m)</SelectItem>
          <SelectItem value="novilha">Novilha (18–36m)</SelectItem>
          <SelectItem value="vaca">Vaca (36m+)</SelectItem>
        </SelectContent>
      </Select>

      {/* Weight range */}
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              "font-normal",
              hasWeightFilter &&
                "border-primary/30 bg-primary-light text-primary hover:bg-primary-light/80 hover:text-primary-dark",
            )}
            aria-label="Filtrar por faixa de peso"
          >
            <Scale className="h-3.5 w-3.5 mr-1.5" />
            {hasWeightFilter ? weightLabel : "Faixa de peso"}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-64 p-4 space-y-3" align="start">
          <p className="text-xs font-semibold text-muted-foreground">
            Filtrar por peso atual (kg)
          </p>
          <div className="flex items-end gap-2">
            <div className="space-y-1 flex-1">
              <Label htmlFor="minWeight" className="text-xs">
                Mínimo
              </Label>
              <Input
                id="minWeight"
                type="number"
                min={0}
                inputMode="numeric"
                placeholder="0"
                value={minWeight}
                onChange={(e) => onMinWeightChange(e.target.value)}
              />
            </div>
            <span className="pb-2 text-muted-foreground">–</span>
            <div className="space-y-1 flex-1">
              <Label htmlFor="maxWeight" className="text-xs">
                Máximo
              </Label>
              <Input
                id="maxWeight"
                type="number"
                min={0}
                inputMode="numeric"
                placeholder="∞"
                value={maxWeight}
                onChange={(e) => onMaxWeightChange(e.target.value)}
              />
            </div>
          </div>
          {hasWeightFilter && (
            <Button
              variant="ghost"
              size="sm"
              className="w-full text-muted-foreground hover:text-foreground"
              onClick={() => {
                onMinWeightChange("");
                onMaxWeightChange("");
              }}
            >
              Limpar faixa de peso
            </Button>
          )}
          <p className="text-[11px] leading-snug text-muted-foreground/70">
            Considera o peso da última pesagem. Animais sem pesagem ficam de
            fora ao aplicar este filtro.
          </p>
        </PopoverContent>
      </Popover>

      {/* Active filter chips */}
      {activeFilters.length > 0 && (
        <>
          <div className="w-px h-7 bg-border" />
          <div className="flex gap-1.5 flex-wrap">
            {activeFilters.map((f) => (
              <span
                key={f.key}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-light border border-primary/30 text-primary text-xs font-semibold"
              >
                {f.label}
                <button
                  onClick={f.clear}
                  className="flex items-center text-primary opacity-70 hover:opacity-100 transition-opacity"
                  aria-label={`Remover filtro ${f.label}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
