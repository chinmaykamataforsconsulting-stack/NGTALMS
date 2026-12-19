"use client";

import React, { useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import confetti from "canvas-confetti";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CheckCircle2, PlayCircle, ShieldCheck } from "lucide-react";

function SuccessContent() {
  const searchParams = useSearchParams();
  const orderNumber = searchParams.get("orderNumber") || "NGTA-ORD-88219";
  const title = searchParams.get("title") || "NextGen Testing Academy Masterclass";

  useEffect(() => {
    // Launch celebratory confetti
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
    });
  }, []);

  return (
    <main className="flex-1 max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16 w-full text-center">
      <div className="flex items-center justify-center w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto mb-6 shadow-glow">
        <CheckCircle2 className="w-10 h-10" />
      </div>

      <h1 className="font-heading text-3xl font-extrabold text-slate-900 tracking-tight">
        Enrollment Confirmed!
      </h1>
      <p className="text-sm text-slate-500 mt-2">
        Your payment was successful and your classroom access is immediately unlocked.
      </p>

      <Card className="mt-8 p-6 border-slate-200 bg-white text-left space-y-4 shadow-card">
        <div className="flex justify-between items-center pb-3 border-b border-slate-100 text-xs">
          <span className="text-slate-500">Order Reference</span>
          <span className="font-mono font-bold text-slate-800">{orderNumber}</span>
        </div>

        <div className="space-y-1">
          <span className="text-xs text-slate-400">Enrolled Product</span>
          <h4 className="font-heading text-base font-bold text-slate-900">{title}</h4>
        </div>

        <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>Confirmation receipt and WhatsApp orientation details have been dispatched.</span>
        </div>

        <div className="pt-4 flex flex-col sm:flex-row gap-3">
          <Link href="/app/dashboard" className="flex-1">
            <Button variant="glow" size="lg" className="w-full font-bold" leftIcon={<PlayCircle className="w-4 h-4" />}>
              Go to Learner Dashboard
            </Button>
          </Link>
          <Link href="/app/courses" className="flex-1">
            <Button variant="outline" size="lg" className="w-full">
              Browse More Courses
            </Button>
          </Link>
        </div>
      </Card>
    </main>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <Suspense fallback={<div className="flex-1 flex items-center justify-center p-12">Loading order receipt...</div>}>
        <SuccessContent />
      </Suspense>
      <Footer />
    </div>
  );
}
