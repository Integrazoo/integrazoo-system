import { DollarSign, X, Venus, Mars, Heart, Beaker } from "lucide-react";
import { Badge } from "../ui/badge";
import { cn } from "@/lib/utils";
import { Bovine } from "@/lib/models/bovine";


export const StatusBadge = ({ status }: { status: Bovine['status'] }) => {
    const statusConfig = {
        ativo: {
            label: "Ativo",
            className: "bg-[#d6f5e4] text-[#008754] border-[#b3e6ce]",
        },
        vendido: {
            label: "Vendido",
            className: "bg-[#fef3d0] text-[#a07000] border-[#f5d87e]",
        },
        finalizado: {
            label: "Finalizado",
            className: "bg-slate-100 text-slate-600 border-slate-200",
        },
        morto: {
            label: "Morto",
            className: "bg-[#ffe5e5] text-[#c53030] border-[#ffc5c5]",
        },
    };

    const config = statusConfig[status || 'ativo'];

    if (!config) return null;

    return (
        <Badge variant="outline" className={cn("flex items-center gap-1.5 w-fit text-xs font-bold capitalize rounded-full px-2.5 py-1", config.className)}>
            <span className="w-1.5 h-1.5 rounded-full bg-current inline-block shrink-0" />
            {config.label}
        </Badge>
    );
};


export const SexBadge = ({ sex }: { sex: Bovine['sex'] }) => {
    const sexConfig = {
        macho: {
            label: "Macho",
            icon: <Mars className="h-3 w-3" />,
            className: "bg-[#e0ecff] text-[#2563eb] border-[#bdd5fe]",
        },
        fêmea: {
            label: "Fêmea",
            icon: <Venus className="h-3 w-3" />,
            className: "bg-[#fce8f3] text-[#b5337a] border-[#f5c0de]",
        },
    };

    const config = sexConfig[sex || ''];

    if (!config) return null;

    return (
        <Badge variant="outline" className={cn("flex items-center gap-1.5 w-fit text-xs font-bold capitalize rounded-full px-2.5 py-1", config.className)}>
            {config.icon}
            {config.label}
        </Badge>
    );
};

export const BreedingBadge = ({ breeding }: { breeding?: 'monta' | 'inseminação artificial' | string | null }) => {
    const breedingConfig = {
        monta: {
            label: "Monta",
            icon: <Heart className="h-3.5 w-3.5" />,
            className: "bg-rose-100 text-rose-800 border-rose-200",
        },
        'inseminação artificial': {
            label: "IA",
            icon: <Beaker className="h-3.5 w-3.5" />,
            className: "bg-indigo-100 text-indigo-800 border-indigo-200",
        },
    };

    const config = breedingConfig[breeding as keyof typeof breedingConfig];

    if (!config) return <span className="text-muted-foreground">—</span>;

    return (
        <Badge variant="outline" className={cn("flex items-center gap-1.5 w-fit text-sm font-semibold", config.className)}>
            {config.icon}
            {config.label}
        </Badge>
    );
};

export const ReasonBadge = ({ reason }: { reason?: 'venda' | 'finalizado' | 'morte' | string }) => {
    const reasonConfig: Record<string, { label: string; className: string; icon?: React.ReactNode }> = {
        venda: {
            label: 'Venda',
            className: 'bg-amber-100 text-amber-800 border-amber-200',
            icon: <DollarSign className="h-3.5 w-3.5" />,
        },
        finalizado: {
            label: 'Finalizado',
            className: 'bg-slate-100 text-slate-800 border-slate-200',
            icon: <X className="h-3.5 w-3.5" />,
        },
        morte: {
            label: 'Morte',
            className: 'bg-red-100 text-red-800 border-red-200',
            icon: <X className="h-3.5 w-3.5" />,
        },
    };

    const config = reason ? reasonConfig[reason] || null : null;

    if (!config) return <span className="text-sm text-muted-foreground">{reason ?? 'N/A'}</span>;

    return (
        <Badge variant="outline" className={cn("flex items-center gap-1.5 w-fit text-sm font-semibold capitalize", config.className)}>
            {config.icon}
            {config.label}
        </Badge>
    );
};