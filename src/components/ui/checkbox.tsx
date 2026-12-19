import React from "react";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: string;
  description?: string;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, label, description, id, checked, ...props }, ref) => {
    const checkboxId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

    return (
      <div className="flex items-start gap-2.5 text-left select-none">
        <div className="relative flex items-center justify-center mt-0.5">
          <input
            id={checkboxId}
            ref={ref}
            type="checkbox"
            checked={checked}
            className={cn(
              "peer h-4 w-4 shrink-0 rounded border border-slate-300 bg-white transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500/20 checked:border-brand-600 checked:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer appearance-none",
              className
            )}
            {...props}
          />
          <Check className="pointer-events-none absolute hidden h-3 w-3 text-white peer-checked:block" />
        </div>
        {label && (
          <label htmlFor={checkboxId} className="cursor-pointer text-xs text-slate-700">
            <span className="font-semibold block text-slate-900">{label}</span>
            {description && <span className="text-slate-500 block text-[11px] mt-0.5">{description}</span>}
          </label>
        )}
      </div>
    );
  }
);

Checkbox.displayName = "Checkbox";
