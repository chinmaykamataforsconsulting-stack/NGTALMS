"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { GraduationCap, Lock, Mail, Eye, EyeOff, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { useToast } from "@/components/ui/toast";
import { brandConfig } from "@/lib/brand";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const errorParam = searchParams.get("error");
  const { toast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(
    errorParam === "session_expired"
      ? "Your session has expired. Please log in again."
      : errorParam === "unauthorized_role"
      ? "You do not have permission to access that area."
      : ""
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage("");

    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        toast({
          type: "success",
          title: "Welcome Back!",
          message: `Logged in as ${data.data.user.fullName}`,
        });

        if (redirectParam) {
          router.push(redirectParam);
        } else if (data.data.redirectUrl) {
          router.push(data.data.redirectUrl);
        } else {
          router.push("/app/dashboard");
        }
      } else {
        setErrorMessage(data.error?.message || "Invalid email or password.");
      }
    } catch {
      setErrorMessage("Failed to connect to authentication server.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="p-8 shadow-card border-surface-border bg-white text-left space-y-5">
      {errorMessage && <Alert variant="danger">{errorMessage}</Alert>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Email Address"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@company.com"
          leftElement={<Mail className="w-4 h-4 text-slate-400" />}
        />

        <div className="relative">
          <Input
            label="Password"
            type={showPassword ? "text" : "password"}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            leftElement={<Lock className="w-4 h-4 text-slate-400" />}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-8 text-slate-400 hover:text-slate-600 p-1"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        <div className="flex items-center justify-between text-xs">
          <label className="flex items-center gap-2 cursor-pointer select-none text-slate-600">
            <input type="checkbox" defaultChecked className="rounded border-slate-300 text-brand-600 focus:ring-brand-500" />
            <span>Remember me</span>
          </label>

          <Link href="/auth/forgot-password" className="font-semibold text-brand-600 hover:text-brand-700">
            Forgot password?
          </Link>
        </div>

        {/* Development Quick-Demo Switcher */}
        {process.env.NODE_ENV !== "production" && (
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 text-[11px] text-slate-600">
            <span className="font-bold text-slate-800 block uppercase tracking-wider text-[10px]">
              Dev Demo Switcher (Local Testing Only):
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setEmail("learner@nextgentestingacademy.com");
                  setPassword("NextGen@2026");
                }}
                className="px-2.5 py-1 bg-white rounded border border-slate-300 font-semibold hover:border-brand-500 hover:text-brand-600 transition-colors"
              >
                Learner
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmail("instructor@nextgentestingacademy.com");
                  setPassword("NextGen@2026");
                }}
                className="px-2.5 py-1 bg-white rounded border border-slate-300 font-semibold hover:border-brand-500 hover:text-brand-600 transition-colors"
              >
                Instructor
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmail("admin@nextgentestingacademy.com");
                  setPassword("NextGen@2026");
                }}
                className="px-2.5 py-1 bg-white rounded border border-slate-300 font-semibold hover:border-brand-500 hover:text-brand-600 transition-colors"
              >
                Super Admin
              </button>
            </div>
          </div>
        )}

        <Button type="submit" size="lg" variant="primary" isLoading={isLoading} className="w-full font-bold">
          Sign In to Account
        </Button>
      </form>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-surface-bg flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link href="/" className="inline-flex items-center gap-2.5 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-brand-700 to-cyanAccent-500 text-white shadow-subtle group-hover:scale-105 transition-transform">
            <GraduationCap className="h-6 w-6" />
          </div>
          <span className="font-heading text-xl font-extrabold tracking-tight text-slate-900">
            NGTA <span className="text-brand-600">LMS</span>
          </span>
        </Link>
        <h2 className="mt-6 font-heading text-2xl font-extrabold text-slate-900 tracking-tight">
          Log in to your account
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Or{" "}
          <Link href="/auth/register" className="font-semibold text-brand-600 hover:text-brand-700">
            create a new learner account
          </Link>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <Suspense fallback={<div className="p-8 text-center text-xs text-slate-400">Loading form...</div>}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
