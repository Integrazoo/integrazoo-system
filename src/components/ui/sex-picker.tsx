import { Mars, Venus } from "lucide-react";

interface SexPickerProps {
    value: string;
    onChange: (v: string) => void;
}

const OPTIONS = [
    { val: "macho", label: "Macho", Icon: Mars,  bg: "#e0ecff", fg: "#2563eb", border: "#bdd5fe" },
    { val: "fêmea", label: "Fêmea", Icon: Venus, bg: "#fce8f3", fg: "#b5337a", border: "#f5c0de" },
] as const;

export function SexPicker({ value, onChange }: SexPickerProps) {
    return (
        <div className="flex gap-2">
            {OPTIONS.map(o => {
                const sel = value === o.val;
                return (
                    <button
                        key={o.val}
                        type="button"
                        onClick={() => onChange(o.val)}
                        aria-pressed={sel}
                        className="flex-1 flex items-center gap-2 px-3.5 py-2.5 rounded-[10px] transition-all duration-150 cursor-pointer text-[13.5px] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                        style={{
                            border:     `2px solid ${sel ? o.border : "#e4ebe8"}`,
                            background: sel ? o.bg : "#fff",
                            color:      sel ? o.fg : "#6b857c",
                            fontWeight: sel ? 700 : 500,
                        }}
                    >
                        <o.Icon className="w-4 h-4 flex-shrink-0" style={{ color: sel ? o.fg : "#a8bfb8" }} />
                        {o.label}
                    </button>
                );
            })}
        </div>
    );
}
