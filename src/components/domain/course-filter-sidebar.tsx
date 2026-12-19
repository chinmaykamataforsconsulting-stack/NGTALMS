"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, Filter, X, RotateCcw, Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export interface FilterCategory {
  id: string;
  name: string;
  slug: string;
}

export interface CourseFilterSidebarProps {
  categories: FilterCategory[];
  totalCoursesCount: number;
  basePath?: string;
}

export const CourseFilterSidebar: React.FC<CourseFilterSidebarProps> = ({
  categories,
  totalCoursesCount,
  basePath = "/courses",
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentCategory = searchParams.get("category") || "";
  const currentLevel = searchParams.get("level") || "";
  const currentSort = searchParams.get("sort") || "recommended";
  const currentPrice = searchParams.get("price") || "";
  const currentSearch = searchParams.get("q") || "";

  const [searchInput, setSearchInput] = useState(currentSearch);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  const applyFilter = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    router.push(`${basePath}?${params.toString()}`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applyFilter("q", searchInput.trim());
  };

  const resetAllFilters = () => {
    setSearchInput("");
    router.push(basePath);
  };

  const hasActiveFilters =
    Boolean(currentCategory) ||
    Boolean(currentLevel) ||
    Boolean(currentPrice) ||
    Boolean(currentSearch) ||
    currentSort !== "recommended";

  return (
    <div className="space-y-6 text-left">
      {/* Search Input Bar */}
      <form onSubmit={handleSearchSubmit} className="relative w-full">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search by title, topic, tool (e.g. Selenium, Docker, AI)..."
          className="w-full pl-10 pr-24 py-2.5 rounded-button border border-surface-border bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 shadow-subtle"
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                applyFilter("q", "");
              }}
              className="text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <Button type="submit" variant="primary" size="sm" className="h-7 text-[11px] px-2.5">
            Search
          </Button>
        </div>
      </form>

      {/* Filter Trigger Bar & Sort for Desktop/Mobile */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-900">
            {totalCoursesCount} Masterclass{totalCoursesCount !== 1 ? "es" : ""} Available
          </span>
          {hasActiveFilters && (
            <button
              onClick={resetAllFilters}
              className="text-[11px] font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1 ml-2 transition-colors"
            >
              <RotateCcw className="w-3 h-3" /> Reset Filters
            </button>
          )}
        </div>

        {/* Sorting Dropdown */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-slate-500 font-semibold">Sort by:</span>
          <select
            value={currentSort}
            onChange={(e) => applyFilter("sort", e.target.value)}
            className="text-xs font-semibold text-slate-800 bg-white border border-surface-border rounded-button px-2.5 py-1.5 focus:outline-none focus:border-brand-500 cursor-pointer shadow-subtle"
          >
            <option value="recommended">Recommended</option>
            <option value="newest">Newest First</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Category Pills Strip */}
      <div className="flex flex-wrap gap-1.5 pt-1">
        <button
          onClick={() => applyFilter("category", "")}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
            !currentCategory
              ? "bg-brand-600 text-white border-brand-600 shadow-subtle"
              : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
          }`}
        >
          All Specializations
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => applyFilter("category", currentCategory === cat.slug ? "" : cat.slug)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
              currentCategory === cat.slug
                ? "bg-brand-600 text-white border-brand-600 shadow-subtle"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Difficulty Level & Pricing Pills */}
      <div className="flex flex-wrap items-center gap-4 text-xs pt-1 border-t border-slate-100">
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-slate-500 text-[11px]">Level:</span>
          {["BEGINNER", "INTERMEDIATE", "ADVANCED", "ALL_LEVELS"].map((lvl) => (
            <button
              key={lvl}
              onClick={() => applyFilter("level", currentLevel === lvl ? "" : lvl)}
              className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors ${
                currentLevel === lvl
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {lvl.replace("_", " ")}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
