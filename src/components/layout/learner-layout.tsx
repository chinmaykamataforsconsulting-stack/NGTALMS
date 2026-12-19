"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  GraduationCap,
  LayoutDashboard,
  BookOpen,
  Video,
  Users,
  Award,
  Trophy,
  Flame,
  Zap,
  Calendar,
  Settings,
  LogOut,
  Bell,
  CheckCircle2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { useToast } from "@/components/ui/toast";

import { MobileNav } from "./mobile-nav";

export const LearnerLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();

  const [currentUser, setCurrentUser] = React.useState<{
    fullName: string;
    avatarUrl?: string | null;
  } | null>(null);

  const [profile, setProfile] = React.useState<{
    totalPoints: number;
    currentStreakDays: number;
    currentRankTitle: string;
  }>({
    totalPoints: 0,
    currentStreakDays: 0,
    currentRankTitle: "Novice QA Tester",
  });

  React.useEffect(() => {
    fetch("/api/v1/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data) {
          setCurrentUser({
            fullName: data.data.fullName,
            avatarUrl: data.data.avatarUrl,
          });
          if (data.data.gamificationProfile) {
            setProfile((prev) => ({
              ...prev,
              totalPoints: data.data.gamificationProfile.totalPoints ?? prev.totalPoints,
              currentStreakDays: data.data.gamificationProfile.currentStreakDays ?? prev.currentStreakDays,
              currentRankTitle: data.data.gamificationProfile.currentRankTitle ?? prev.currentRankTitle,
            }));
          }
        }
      })
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    toast({ type: "info", title: "Logged Out", message: "You have been logged out safely" });
    router.push("/auth/login");
  };

  const navLinks = [
    { href: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/app/learning/my-courses", label: "My Courses", icon: BookOpen },
    { href: "/app/notifications", label: "Notifications", icon: Bell },
    { href: "/app/live-sessions", label: "Live Classes", icon: Video },
    { href: "/app/community", label: "Community", icon: Users },
    { href: "/app/challenges", label: "30-Day Challenge", icon: Trophy },
    { href: "/app/leaderboard", label: "Leaderboard", icon: Zap },
    { href: "/app/certificates", label: "My Certificates", icon: Award },
    { href: "/app/consultations", label: "1-on-1 Mentorship", icon: Calendar },
    { href: "/app/settings", label: "Settings & Profile", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-surface-bg flex">
      {/* Left Sidebar */}
      <aside className="w-64 bg-white border-r border-surface-border hidden lg:flex flex-col justify-between p-4 sticky top-0 h-screen shrink-0 text-left">
        <div className="space-y-6">
          {/* Logo */}
          <Link href="/app/dashboard" className="flex items-center gap-2.5 px-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white shadow-subtle">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-heading text-sm font-extrabold text-slate-900">
                NGTA <span className="text-brand-600">STUDENT</span>
              </span>
              <span className="text-[10px] text-slate-400 font-medium">Classroom Hub</span>
            </div>
          </Link>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || (item.href !== "/app/dashboard" && pathname.startsWith(item.href));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    isActive
                      ? "bg-brand-50 text-brand-700 font-bold border-l-4 border-brand-600"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? "text-brand-600" : "text-slate-400"}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer info & Logout */}
        <div className="pt-4 border-t border-surface-border space-y-2">
          <div className="p-3 bg-brand-50/50 rounded-xl border border-brand-100 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-amber-600 shrink-0">
              <Flame className="w-4 h-4 fill-current animate-bounce shrink-0" />
              <span className="whitespace-nowrap">{profile.currentStreakDays} Day Streak</span>
            </div>
            <Badge
              variant="brand"
              size="sm"
              className="shrink min-w-0 text-center leading-tight py-1 px-2 whitespace-normal break-words"
            >
              {profile.currentRankTitle}
            </Badge>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Learner Application Bar */}
        <header className="h-16 border-b border-surface-border bg-white flex items-center justify-between px-4 sm:px-6 lg:px-8 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <Link href="/" className="lg:hidden flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-white">
                <GraduationCap className="h-4 w-4" />
              </div>
            </Link>
            <span className="font-heading text-sm font-bold text-slate-800 hidden sm:inline">
              Welcome back to NextGen Academy! 🚀
            </span>
          </div>

          {/* Gamification HUD */}
          <div className="flex items-center gap-3">
            {/* Streak Counter */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 rounded-full border border-amber-200 text-amber-700 text-xs font-bold shadow-subtle">
              <Flame className="w-4 h-4 text-amber-500 fill-current" />
              <span>{profile.currentStreakDays} Days</span>
            </div>

            {/* Points XP Counter */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-brand-50 rounded-full border border-brand-200 text-brand-700 text-xs font-bold shadow-subtle">
              <Zap className="w-4 h-4 text-brand-600 fill-current" />
              <span>{profile.totalPoints} XP</span>
            </div>

            {/* Notification Bell */}
            <Link
              href="/app/notifications"
              className="p-2 rounded-full text-slate-500 hover:text-brand-600 hover:bg-brand-50 transition-colors relative"
              title="Notifications"
            >
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand-600" />
            </Link>

            {/* Profile Avatar */}
            <Link href="/app/settings" title={currentUser?.fullName || "Account Settings"}>
              <Avatar
                src={currentUser?.avatarUrl}
                name={currentUser?.fullName}
                size="sm"
                border
                className="w-8 h-8 ml-1 hover:ring-brand-600 transition-all cursor-pointer"
              />
            </Link>
          </div>
        </header>

        {/* Scrollable Stage */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-7xl mx-auto w-full">{children}</main>

        {/* Mobile Persistent Navigation */}
        <MobileNav />
      </div>
    </div>
  );
};
