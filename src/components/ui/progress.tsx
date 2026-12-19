import React from "react";
import { cn } from "@/lib/utils";

export interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number; // 0 to 100
  size?: "sm" | "md" | "lg";
  variant?: "brand" | "cyan" | "emerald" | "amber";
  showLabel?: boolean;
}

export const Progress: React.FC<ProgressProps> = ({
  value = 0,
  size = "md",
  variant = "brand",
  showLabel = false,
  className,
  ...props
}) => {
  const clamped = Math.min(100, Math.max(0, value));

  const sizeStyles = {
    sm: "h-1.5",
    md: "h-2.5",
    lg: "h-4",
  };

  const variantStyles = {
    brand: "bg-brand-600",
    cyan: "bg-cyanAccent-500",
    emerald: "bg-emerald-500",
    amber: "bg-amber-500",
  };

  return (
    <div className={cn("w-full space-y-1", className)} {...props}>
      {showLabel && (
        <div className="flex justify-between text-xs font-semibold text-slate-700">
          <span>Progress</span>
          <span>{Math.round(clamped)}%</span>
        </div>
      )}
      <div className={cn("w-full bg-slate-100 rounded-full overflow-hidden", sizeStyles[size])}>
        <div
          className={cn("h-full transition-all duration-300 rounded-full", variantStyles[variant])}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
};
