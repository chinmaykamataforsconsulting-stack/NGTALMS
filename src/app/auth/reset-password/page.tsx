"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Lock, CheckCircle2, ArrowRight } from "lucide-react";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setError("Reset token is missing or invalid.");
      return;
    }
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const res = await fetch("/api/v1/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setIsSuccess(true);
      } else {
        setError(data.error?.message || "Failed to reset password.");
      }
    } catch {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!token) {
    return (
      <Card className="p-6 border-surface-border bg-white shadow-card text-center space-y-4">
        <Alert variant="danger">Invalid or missing password reset link.</Alert>
        <Link href="/auth/forgot-password" className="block">
          <Button variant="outline" size="sm" className="w-full">
            Request New Reset Link
          </Button>
        </Link>
      </Card>
    );
  }

  return (
    <Card className="p-6 border-surface-border bg-white shadow-card space-y-4">
      {error && <Alert variant="danger">{error}</Alert>}

      {isSuccess ? (
        <div className="text-center space-y-4 py-2">
          <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h4 className="font-heading text-base font-bold text-slate-900">Password Successfully Updated</h4>
          <p className="text-xs text-slate-500 leading-relaxed">
            Your new password has been set. You can now log into your NGTA LMS account.
          </p>
          <Link href="/auth/login" className="block pt-2">
            <Button variant="primary" size="md" className="w-full font-bold">
              Proceed to Log In
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="New Password"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Min. 8 characters"
            required
          />

          <Input
            label="Confirm New Password"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Repeat password"
            required
          />

          <Button type="submit" variant="primary" size="md" className="w-full font-bold" isLoading={isLoading}>
            Update Password
          </Button>
        </form>
      )}
    </Card>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex flex-col min-h-screen bg-surface-bg text-slate-900">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-md space-y-6 text-left">
          <div className="text-center space-y-1">
            <div className="w-12 h-12 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto mb-3 shadow-subtle">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="font-heading text-2xl font-extrabold text-slate-900">Create New Password</h1>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              Please enter and confirm your new secure account password below.
            </p>
          </div>

          <Suspense fallback={<div className="p-8 text-center text-xs text-slate-400">Loading form...</div>}>
            <ResetPasswordForm />
          </Suspense>
        </div>
      </main>

      <Footer />
    </div>
  );
}
