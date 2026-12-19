"use client";

import React, { useEffect } from "react";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";

export interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  position?: "left" | "right" | "bottom";
  size?: "sm" | "md" | "lg" | "full";
  children: React.ReactNode;
}

export const Drawer: React.FC<DrawerProps> = ({
  isOpen,
  onClose,
  title,
  description,
  position = "right",
  size = "md",
  children,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const positionStyles = {
    right: "inset-y-0 right-0 h-full border-l border-surface-border",
    left: "inset-y-0 left-0 h-full border-r border-surface-border",
    bottom: "inset-x-0 bottom-0 max-h-[85vh] border-t border-surface-border rounded-t-2xl",
  };

  const sizeStyles = {
    sm: position === "bottom" ? "h-64" : "max-w-sm w-full",
    md: position === "bottom" ? "h-96" : "max-w-md w-full",
    lg: position === "bottom" ? "h-[80vh]" : "max-w-xl w-full",
    full: "w-full h-full",
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300"
        onClick={onClose}
      />
      <div
        className={cn(
          "fixed bg-white shadow-flyout flex flex-col z-10 transition-transform duration-300 ease-out text-left",
          positionStyles[position],
          sizeStyles[size]
        )}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between p-5 border-b border-surface-border shrink-0">
          <div>
            {title && <h3 className="font-heading text-base font-bold text-slate-900">{title}</h3>}
            {description && <p className="text-xs text-slate-500 mt-0.5">{description}</p>}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
};
