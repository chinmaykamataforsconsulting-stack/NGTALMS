import React from "react";
import { cn } from "@/lib/utils";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
}

export const Card: React.FC<CardProps> = ({ className, hoverable = false, children, ...props }) => {
  return (
    <div
      className={cn(
        "rounded-card bg-surface-card border border-surface-border p-5 text-slate-900 shadow-subtle transition-all duration-200",
        hoverable && "hover:shadow-cardHover hover:border-slate-300 cursor-pointer",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};
