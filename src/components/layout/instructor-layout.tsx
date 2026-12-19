"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  GraduationCap,
  LayoutDashboard,
  BookOpen,
  CheckSquare,
  Video,
  Calendar,
  Users,
  MessageSquare,
  LogOut,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";

export const InstructorLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();

  const handleLogout = async () => {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    toast({ type: "info", title: "Logged Out", message: "Instructor session ended" });
    router.push("/auth/login");
  };

  const navLinks = [
    { href: "/instructor/dashboard", label: "Studio Overview", icon: LayoutDashboard },
    { href: "/instructor/courses", label: "Curriculum Studio", icon: BookOpen },
    { href: "/workshops", label: "Live Workshops", icon: Video },
    { href: "/consultations", label: "1-on-1 Consultations", icon: Calendar },
  ];

  return (
    <div className="min-h-screen bg-surface-bg flex">
      {/* Instructor Sidebar */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 text-white hidden lg:flex flex-col justify-between p-4 sticky top-0 h-screen shrink-0 text-left">
        <div className="space-y-6">
          <Link href="/instructor/dashboard" className="flex items-center gap-2.5 px-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white shadow-glow">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-heading text-sm font-extrabold text-white">
                NGTA <span className="text-brand-400">STUDIO</span>
              </span>
              <span className="text-[10px] text-slate-400 font-medium">Instructor Workbench</span>
            </div>
          </Link>

          <nav className="space-y-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors ${
                    isActive
                      ? "bg-brand-600 text-white font-bold"
                      : "text-slate-400 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? "text-white" : "text-slate-400"}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-slate-800 space-y-2">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:bg-red-950 hover:text-red-400 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Stage */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-surface-border bg-white flex items-center justify-between px-4 sm:px-8 sticky top-0 z-30">
          <span className="font-heading text-sm font-bold text-slate-800">
            Instructor Studio • Vikram Sharma
          </span>

          <div className="flex items-center gap-3">
            <Badge variant="brand" size="sm">
              LEAD INSTRUCTOR
            </Badge>
            <img
              src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100"
              alt="Instructor Avatar"
              className="w-8 h-8 rounded-full border-2 border-brand-500 object-cover"
            />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">{children}</main>
      </div>
    </div>
  );
};
