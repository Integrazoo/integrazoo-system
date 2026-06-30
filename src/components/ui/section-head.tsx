import { type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface SectionHeadProps {
    icon: LucideIcon;
    title: string;
    sub?: string;
    accentBg?: string;
    /** Optional trailing control (e.g. an "Adicionar" / "Registrar" button). */
    action?: React.ReactNode;
}

export function SectionHead({ icon: Icon, title, sub, accentBg, action }: SectionHeadProps) {
    return (
        <div className="flex items-center gap-2.5 py-3 border-b border-[#f0f5f2] mb-4">
            <div className={cn("w-8 h-8 rounded-[9px] flex items-center justify-center flex-shrink-0", accentBg ?? "bg-primary-light")}>
                <Icon className="w-3.5 h-3.5 text-primary" />
            </div>
            <div className="min-w-0">
                <div className="font-bold text-sm text-foreground">{title}</div>
                {sub && <div className="text-[11.5px] text-muted-foreground mt-0.5">{sub}</div>}
            </div>
            {action && <div className="ml-auto flex shrink-0 items-center gap-2">{action}</div>}
        </div>
    );
}
