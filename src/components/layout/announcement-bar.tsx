"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Sparkles, X, ArrowRight } from "lucide-react";

export const AnnouncementBar: React.FC = () => {
  const [isVisible, setIsVisible] = useState(true);

  if (!isVisible) return null;

  return (
    <div className="bg-gradient-to-r from-brand-900 via-brand-800 to-slate-900 text-white text-xs py-2 px-4 select-none relative z-50 border-b border-brand-800">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex-1 flex items-center justify-center gap-2 text-center text-[11px] sm:text-xs">
          <span className="flex items-center gap-1 font-bold text-cyanAccent-400">
            <Sparkles className="w-3.5 h-3.5" /> Special Launch:
          </span>
          <span className="text-slate-200">
            Get 50% instant discount on any Masterclass using code <span className="font-mono font-bold text-amber-300">NEXTGEN50</span>
          </span>
          <Link
            href="/courses"
            className="hidden md:inline-flex items-center gap-1 font-bold text-cyanAccent-300 hover:text-white underline underline-offset-2 ml-2 transition-colors"
          >
            Claim Offer <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        <button
          onClick={() => setIsVisible(false)}
          className="text-slate-400 hover:text-white p-1 rounded transition-colors ml-2"
          aria-label="Dismiss announcement"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
