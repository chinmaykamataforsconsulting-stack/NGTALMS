"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { KeyRound, ArrowRight, ArrowLeft, CheckCircle2 } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError("Please enter your registered email address.");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const res = await fetch("/api/v1/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setIsSubmitted(true);
      } else {
        setError(data.error?.message || "Failed to process request.");
      }
    } catch {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-surface-bg text-slate-900">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-md space-y-6 text-left">
          <div className="text-center space-y-1">
            <div className="w-12 h-12 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto mb-3 shadow-subtle">
              <KeyRound className="w-6 h-6" />
            </div>
            <h1 className="font-heading text-2xl font-extrabold text-slate-900">Reset Your Password</h1>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              Enter your email address and we will send you a secure link to reset your account password.
            </p>
          </div>

          <Card className="p-6 border-surface-border bg-white shadow-card space-y-4">
            {error && <Alert variant="danger">{error}</Alert>}

            {isSubmitted ? (
              <div className="text-center space-y-4 py-2">
                <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h4 className="font-heading text-base font-bold text-slate-900">Check Your Inbox</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  If an account is associated with <span className="font-bold text-slate-700">{email}</span>, you will receive a password reset link valid for 1 hour.
                </p>
                <Link href="/auth/login" className="block pt-2">
                  <Button variant="outline" size="sm" className="w-full">
                    Return to Login
                  </Button>
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <Input
                  label="Registered Email Address"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  required
                />

                <Button type="submit" variant="primary" size="md" className="w-full font-bold" isLoading={isLoading}>
                  Send Password Reset Link
                </Button>
              </form>
            )}
          </Card>

          <div className="text-center">
            <Link
              href="/auth/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-brand-600 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Log In
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
