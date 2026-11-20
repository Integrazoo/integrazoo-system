import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function capitalizeFirstLetter(string: string){
  if (!string) return '';
  return string.charAt(0).toUpperCase() + string.slice(1);
};
/** Weight in pt-BR ("444,3 kg"). Accepts the API's number or numeric string. */
export function formatKg(value: number | string, fractionDigits = 1): string {
  const n = typeof value === "string" ? parseFloat(value) : value;
  return `${n.toLocaleString("pt-BR", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  })} kg`;
}
