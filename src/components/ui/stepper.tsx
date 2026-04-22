import { Fragment } from "react";
import { Check, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type StepperStep = {
    id: number;
    label: string;
    sub?: string;
    icon: LucideIcon;
};

interface StepperProps {
    steps: StepperStep[];
    current: number;
}

export function Stepper({ steps, current }: StepperProps) {
    return (
        <div className="flex items-center">
            {steps.map((step, idx) => {
                const done   = current > step.id;
                const active = current === step.id;
                return (
                    <Fragment key={step.id}>
                        <div className="flex flex-col items-center gap-2 min-w-[100px] relative z-10">
                            <div
                                className={cn(
                                    "w-11 h-11 rounded-full border-2 flex items-center justify-center transition-all duration-300",
                                    done   && "border-primary bg-primary",
                                    active && "border-primary bg-white",
                                    !done && !active && "border-[#d4ebe1] bg-[#f3f8f6]",
                                )}
                                style={active ? { boxShadow: "0 0 0 5px rgba(0,135,84,.12)" } : undefined}
                            >
                                {done
                                    ? <Check className="w-[18px] h-[18px] text-white" />
                                    : <step.icon className={cn("w-[18px] h-[18px]", active ? "text-primary" : "text-[#a8bfb8]")} />
                                }
                            </div>
                            <div className="text-center">
                                <div className={cn(
                                    "text-[12.5px] transition-colors",
                                    active || done ? "font-bold text-primary" : "font-medium text-[#a8bfb8]",
                                )}>
                                    {step.label}
                                </div>
                                <div className={cn("text-[11px] mt-0.5 font-normal", active ? "text-[#6b9f89]" : "text-[#c5d8d0]")}>
                                    {step.sub}
                                </div>
                            </div>
                        </div>
                        {idx < steps.length - 1 && (
                            <div className="flex-1 h-0.5 mx-1.5 mb-7 bg-[#e4ebe8] rounded-full overflow-hidden relative">
                                <div className={cn(
                                    "absolute top-0 left-0 h-full rounded-full bg-primary transition-[width] duration-500 ease-out",
                                    current > step.id ? "w-full" : "w-0",
                                )} />
                            </div>
                        )}
                    </Fragment>
                );
            })}
        </div>
    );
}
