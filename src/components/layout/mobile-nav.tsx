"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  Trophy,
  Award,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const MobileNav: React.FC = () => {
  const pathname = usePathname();

  const navItems = [
    { href: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/app/learning/my-courses", label: "Courses", icon: BookOpen },
    { href: "/app/challenges", label: "30D Habit", icon: Trophy },
    { href: "/app/community", label: "Community", icon: Users },
    { href: "/app/certificates", label: "Certificates", icon: Award },
  ];

  return (
    <nav className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-surface-border z-40 lg:hidden px-2 py-1.5 shadow-flyout">
      <div className="flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center py-1 px-2 rounded-lg text-[10px] font-semibold transition-colors min-w-[56px] select-none",
                isActive
                  ? "text-brand-600 font-bold"
                  : "text-slate-500 hover:text-slate-900"
              )}
            >
              <Icon className={cn("w-5 h-5 mb-0.5", isActive ? "text-brand-600 stroke-[2.5]" : "text-slate-400")} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
