import React from "react";
import Link from "next/link";
import { Button } from "./button";
import { LucideIcon } from "lucide-react";

export interface EmptyStateProps {
  icon: LucideIcon | React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  action?: {
    label: string;
    href?: string;
    onClick?: () => void;
  };
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: IconOrElement,
  title,
  description,
  actionLabel,
  onAction,
  action,
}) => {
  const isComponent = typeof IconOrElement === "function";

  return (
    <div className="flex flex-col items-center justify-center p-12 text-center rounded-card border-2 border-dashed border-slate-200 bg-white/60">
      <div className="flex items-center justify-center w-14 h-14 rounded-full bg-brand-50 text-brand-600 mb-4 shadow-subtle">
        {isComponent ? (
          React.createElement(IconOrElement as LucideIcon, { className: "w-7 h-7" })
        ) : (
          (IconOrElement as React.ReactNode)
        )}
      </div>
      <h4 className="font-heading text-base font-bold text-slate-900 mb-1">{title}</h4>
      <p className="text-xs text-slate-500 max-w-sm mb-6 leading-relaxed">{description}</p>
      
      {action ? (
        action.href ? (
          <Link href={action.href}>
            <Button variant="primary" size="sm">
              {action.label}
            </Button>
          </Link>
        ) : (
          <Button onClick={action.onClick} variant="primary" size="sm">
            {action.label}
          </Button>
        )
      ) : actionLabel && onAction ? (
        <Button onClick={onAction} variant="primary" size="sm">
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
};
