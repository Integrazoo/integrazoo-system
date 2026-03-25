import { Check, DollarSign, X, Venus, Mars, Heart, Beaker } from "lucide-react";
import { Badge } from "../ui/badge";
import { cn } from "@/lib/utils";
import { Bovine } from "@/lib/models/bovine";


export const StatusBadge = ({ status }: { status: Bovine['status'] }) => {
    const statusConfig = {
        ativo: {
            label: "Ativo",
            icon: <Check className="h-3.5 w-3.5" />,
            className: "bg-green-100 text-green-800 border-green-200",
        },
        vendido: {
            label: "Vendido",
            icon: <DollarSign className="h-3.5 w-3.5" />,
            className: "bg-amber-100 text-amber-800 border-amber-200",
        },
        finalizado: {
            label: "Finalizado",
            icon: <X className="h-3.5 w-3.5" />,
            className: "bg-slate-100 text-slate-800 border-slate-200",
        },
        morto: {
            label: "Morto",
            icon: <X className="h-3.5 w-3.5" />,
            className: "bg-red-100 text-red-800 border-red-200",
        },
    };

    const config = statusConfig[status || 'ativo'];

    if (!config) return null;

    return (
        <Badge variant="outline" className={cn("flex items-center gap-1.5 w-fit text-sm font-semibold capitalize", config.className)}>
            {config.icon}
            {config.label}
        </Badge>
    );
};


export const SexBadge = ({ sex }: { sex: Bovine['sex'] }) => {
    const sexConfig = {
        macho: {
            label: "Macho",
            icon: <Mars className="h-3.5 w-3.5" />,
            className: "bg-blue-100 text-blue-800 border-blue-200",
        },
        fêmea: {
            label: "Fêmea",
            icon: <Venus className="h-3.5 w-3.5" />,
            className: "bg-pink-100 text-pink-800 border-pink-200",
        },
    };

    const config = sexConfig[sex || ''];

    if (!config) return null;

    return (
        <Badge variant="outline" className={cn("flex items-center gap-1.5 w-fit text-sm font-semibold capitalize", config.className)}>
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