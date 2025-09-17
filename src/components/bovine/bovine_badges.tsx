import { Bovine } from "@/lib/validators";
import { Check, DollarSign, X, Venus, Mars } from "lucide-react";
import { Badge } from "../ui/badge";
import { cn } from "@/lib/utils";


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
            className: "bg-green-100 text-green-800 border-green-200",
        },
        fêmea: {
            label: "Fêmea",
            icon: <Venus className="h-3.5 w-3.5" />,
            className: "bg-amber-100 text-amber-800 border-amber-200",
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