"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AnnouncementBar } from "./announcement-bar";
import {
  Sparkles,
  Menu,
  X,
  GraduationCap,
  ArrowRight,
  ShieldCheck,
  Search,
  BookOpen,
  Video,
  Zap,
  Users,
  Calendar,
} from "lucide-react";
import { brandConfig } from "@/lib/brand";
import { getUserInitials } from "@/lib/utils";

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  type AuthState =
    | { status: "LOADING" }
    | { status: "AUTHENTICATED"; user: { fullName: string; email: string; avatarUrl?: string } }
    | { status: "UNAUTHENTICATED" };

  const [authState, setAuthState] = useState<AuthState>({ status: "LOADING" });

  React.useEffect(() => {
    let isMounted = true;
    fetch("/api/v1/auth/me")
      .then((res) => {
        if (!res.ok) throw new Error("Unauthenticated");
        return res.json();
      })
      .then((data) => {
        if (isMounted) {
          if (data.success && data.data) {
            setAuthState({ status: "AUTHENTICATED", user: data.data });
          } else {
            setAuthState({ status: "UNAUTHENTICATED" });
          }
        }
      })
      .catch(() => {
        if (isMounted) {
          setAuthState({ status: "UNAUTHENTICATED" });
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const navLinks = [
    { href: "/courses", label: "Courses" },
    { href: "/workshops", label: "Live Workshops", badge: "Live" },
    { href: "/memberships", label: "VIP All-Access" },
    { href: "/consultations", label: "1-on-1 Mentorship" },
    { href: "/verify-certificate/demo", label: "Verify Credential", icon: ShieldCheck },
  ];

  return (
    <>
      <AnnouncementBar />

      <header className="sticky top-0 z-40 w-full border-b border-surface-border/80 bg-white/95 backdrop-blur-md transition-all shadow-subtle">
        <div className="max-w-7xl mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-tr from-brand-700 to-cyanAccent-500 text-white shadow-subtle group-hover:scale-105 transition-transform">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="flex flex-col text-left">
              <span className="font-heading text-base font-extrabold tracking-tight text-slate-900 leading-none">
                NGTA <span className="text-brand-600">LMS</span>
              </span>
              <span className="text-[10px] font-medium text-slate-500 uppercase tracking-widest leading-none mt-0.5">
                {brandConfig.name}
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center gap-6 text-xs font-semibold text-slate-600">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-1.5 transition-colors py-1 ${
                    isActive
                      ? "text-brand-600 font-bold border-b-2 border-brand-600"
                      : "hover:text-slate-900"
                  }`}
                >
                  {Icon && <Icon className="w-3.5 h-3.5 text-emerald-600" />}
                  <span>{link.label}</span>
                  {link.badge && (
                    <Badge variant="cyan" size="sm" dot>
                      {link.badge}
                    </Badge>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Action Buttons & Search */}
          <div className="hidden sm:flex items-center gap-3">
            <Link href="/courses">
              <button
                aria-label="Search masterclasses"
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-surface-border bg-slate-50 hover:bg-slate-100 text-slate-400 text-xs transition-colors"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Search courses...</span>
                <kbd className="hidden md:inline-block font-mono text-[10px] bg-white px-1.5 py-0.5 rounded border border-slate-200 text-slate-500">
                  /
                </kbd>
              </button>
            </Link>

            {authState.status === "LOADING" ? (
              <div className="w-20 h-8 rounded-lg bg-slate-100 animate-pulse hidden sm:block" />
            ) : authState.status === "AUTHENTICATED" ? (
              <Link href="/app/dashboard">
                <Button variant="outline" size="sm" className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-full bg-brand-100 text-brand-700 font-bold flex items-center justify-center text-[10px] border border-brand-500">
                    {getUserInitials(authState.user.fullName)}
                  </div>
                  <span>Dashboard</span>
                </Button>
              </Link>
            ) : (
              <Link href="/auth/login">
                <Button variant="ghost" size="sm">
                  Log In
                </Button>
              </Link>
            )}
            <Link href="/courses">
              <Button variant="primary" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                Explore Catalog
              </Button>
            </Link>
          </div>

          {/* Mobile menu trigger */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 transition-colors"
            aria-label="Toggle navigation menu"
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Menu Slide-Over */}
        {isMobileMenuOpen && (
          <div className="lg:hidden border-b border-surface-border bg-white px-5 py-6 space-y-5 shadow-flyout text-left animate-in slide-in-from-top-2">
            <nav className="flex flex-col space-y-3 font-semibold text-xs text-slate-700">
              <Link
                href="/courses"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-between py-1 hover:text-brand-600"
              >
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-brand-600" />
                  <span>Browse All Courses</span>
                </div>
              </Link>
              <Link
                href="/workshops"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-between py-1 hover:text-brand-600"
              >
                <div className="flex items-center gap-2">
                  <Video className="w-4 h-4 text-cyanAccent-600" />
                  <span>Live Bootcamps & Workshops</span>
                </div>
                <Badge variant="cyan" size="sm">Live</Badge>
              </Link>
              <Link
                href="/memberships"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-between py-1 hover:text-brand-600"
              >
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-500" />
                  <span>VIP All-Access Pass</span>
                </div>
              </Link>
              <Link
                href="/consultations"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-between py-1 hover:text-brand-600"
              >
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-emerald-600" />
                  <span>1-on-1 SDET Mentorship</span>
                </div>
              </Link>
              <Link
                href="/verify-certificate/demo"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-between py-1 hover:text-brand-600"
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Public Certificate Verification</span>
                </div>
              </Link>
            </nav>

            <div className="pt-4 border-t border-surface-border flex flex-col gap-2.5">
              {authState.status === "LOADING" ? (
                <div className="w-full h-10 rounded-lg bg-slate-100 animate-pulse" />
              ) : authState.status === "AUTHENTICATED" ? (
                <Link href="/app/dashboard" className="w-full" onClick={() => setIsMobileMenuOpen(false)}>
                  <Button variant="primary" size="md" className="w-full font-bold">
                    Go to Dashboard ({authState.user.fullName ? authState.user.fullName.split(" ")[0] : "Learner"})
                  </Button>
                </Link>
              ) : (
                <Link href="/auth/login" className="w-full" onClick={() => setIsMobileMenuOpen(false)}>
                  <Button variant="outline" size="md" className="w-full">
                    Log In to Classroom
                  </Button>
                </Link>
              )}
              <Link href="/courses" className="w-full" onClick={() => setIsMobileMenuOpen(false)}>
                <Button
                  variant={authState.status === "AUTHENTICATED" ? "outline" : "primary"}
                  size="md"
                  className="w-full font-bold"
                >
                  Explore Catalog
                </Button>
              </Link>
            </div>
          </div>
        )}
      </header>
    </>
  );
};
