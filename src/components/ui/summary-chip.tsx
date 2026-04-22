import { type LucideIcon } from "lucide-react";

interface SummaryChipProps {
    label: string;
    value?: string | null;
    icon: LucideIcon;
}

export function SummaryChip({ label, value, icon: Icon }: SummaryChipProps) {
    if (!value) return null;
    return (
        <div className="flex items-center gap-2 px-3 py-2 bg-[#f3f8f6] rounded-lg border border-[#dceee5]">
            <Icon className="w-[13px] h-[13px] text-primary flex-shrink-0" />
            <div>
                <div className="text-[10px] font-bold uppercase tracking-[.05em] text-[#7a9085]">{label}</div>
                <div className="text-[13px] font-semibold text-foreground mt-0.5">{value}</div>
            </div>
        </div>
    );
}
