"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  GraduationCap,
  LayoutDashboard,
  Users,
  BookOpen,
  ShoppingBag,
  Tag,
  ShieldCheck,
  Award,
  Zap,
  FileText,
  Settings,
  LogOut,
  Activity,
  DollarSign,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";

export const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();

  const handleLogout = async () => {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    toast({ type: "info", title: "Logged Out", message: "Admin session ended" });
    router.push("/auth/login");
  };

  const navLinks = [
    { href: "/admin/dashboard", label: "Command Center", icon: LayoutDashboard },
    { href: "/admin/users", label: "User Governance", icon: Users },
    { href: "/admin/courses", label: "Masterclass Governance", icon: BookOpen },
    { href: "/admin/orders", label: "Orders & Revenue", icon: ShoppingBag },
    { href: "/admin/coupons", label: "Coupons & Promos", icon: Tag },
    { href: "/admin/certificates", label: "Credential Registry", icon: Award },
    { href: "/admin/audit-logs", label: "Audit & Security Logs", icon: Activity },
  ];

  return (
    <div className="min-h-screen bg-surface-bg flex">
      {/* Admin Sidebar */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 text-white hidden lg:flex flex-col justify-between p-4 sticky top-0 h-screen shrink-0 text-left">
        <div className="space-y-6">
          <Link href="/admin/dashboard" className="flex items-center gap-2.5 px-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyanAccent-500 text-slate-950 font-bold shadow-cyanGlow">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-heading text-sm font-extrabold text-white">
                NGTA <span className="text-cyanAccent-400">ADMIN</span>
              </span>
              <span className="text-[10px] text-slate-400 font-medium">Ops & Governance</span>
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
          <div className="p-3 bg-slate-800 rounded-xl text-xs space-y-1">
            <div className="flex items-center justify-between text-slate-300">
              <span className="font-bold">System Status</span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </div>
            <p className="text-[10px] text-slate-400">99.9% Uptime • Zero Faults</p>
          </div>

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
            NextGen Testing Academy Super Admin Console
          </span>

          <div className="flex items-center gap-3">
            <Badge variant="brand" size="sm">
              SUPER_ADMIN
            </Badge>
            <img
              src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100"
              alt="Admin Avatar"
              className="w-8 h-8 rounded-full border-2 border-brand-500 object-cover"
            />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">{children}</main>
      </div>
    </div>
  );
};
