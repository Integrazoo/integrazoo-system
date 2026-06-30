"use client";

import { cn } from "@/lib/utils";

interface StatPillProps {
  label: string;
  value: number;
  colorVariant: "green" | "amber" | "red" | "slate" | "default";
  active: boolean;
  onClick: () => void;
}

const variants = {
  green: {
    active: "bg-primary text-primary-foreground border-primary",
    inactive: "bg-primary-light text-primary border-primary/25 hover:bg-primary-light/70",
  },
  amber: {
    active: "bg-[#f1b42f] text-white border-[#f1b42f]",
    inactive: "bg-[#fef3d0] text-[#a07000] border-[#f5d87e] hover:bg-[#fdedb8]",
  },
  red: {
    active: "bg-[#d63c3c] text-white border-[#d63c3c]",
    inactive: "bg-[#ffe5e5] text-[#c53030] border-[#ffc5c5] hover:bg-[#ffd0d0]",
  },
  slate: {
    active: "bg-[#475569] text-white border-[#475569]",
    inactive: "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200",
  },
  default: {
    active: "bg-ink text-white border-ink",
    inactive: "bg-muted/50 text-ink border-border hover:bg-muted",
  },
};

export function StatPill({ label, value, colorVariant, active, onClick }: StatPillProps) {
  const v = variants[colorVariant];
  return (
    <button
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-semibold text-sm transition-all duration-150 cursor-pointer",
        active ? v.active : v.inactive,
      )}
    >
      <span className="text-[15px] font-extrabold tabular-nums leading-none">{value}</span>
      <span className="text-[11px] font-semibold uppercase tracking-wide opacity-80">{label}</span>
    </button>
  );
}
