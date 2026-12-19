import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { CheckCircle2, ShieldCheck, Zap } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MembershipsPage() {
  const plans = await prisma.membershipPlan.findMany({
    where: { isActive: true },
    orderBy: { monthlyPrice: "asc" },
  });

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />

      <div className="bg-white border-b border-surface-border py-12 text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Badge variant="brand" size="md" className="mb-2">
            Membership Plans
          </Badge>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-slate-900">
            Unleash Your Career with VIP All-Access
          </h1>
          <p className="text-sm text-slate-500 mt-2 max-w-xl mx-auto">
            Choose the perfect plan to fast-track your path to Lead SDET with continuous learning, live workshops, and expert mentorship.
          </p>
        </div>
      </div>

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
          {plans.map((plan) => {
            const isPro = plan.tierLevel === "PRO";
            const perks = JSON.parse(plan.perks || "[]") as string[];

            return (
              <Card
                key={plan.id}
                className={`p-8 relative flex flex-col justify-between ${
                  isPro ? "border-2 border-brand-500 shadow-glow bg-white" : "border-slate-200 bg-white"
                }`}
              >
                <div>
                  {isPro && (
                    <div className="absolute -top-3 right-6">
                      <Badge variant="brand" size="md">
                        RECOMMENDED
                      </Badge>
                    </div>
                  )}

                  <h3 className="font-heading text-2xl font-bold text-slate-900">{plan.name}</h3>
                  <p className="text-xs text-slate-500 mt-1 min-h-[32px]">{plan.description}</p>

                  <div className="my-6">
                    <span className="font-heading text-4xl font-extrabold text-slate-900">
                      {formatCurrency(plan.monthlyPrice)}
                    </span>
                    <span className="text-xs text-slate-500"> / month</span>
                  </div>

                  <div className="space-y-3 pt-6 border-t border-slate-100 mb-8">
                    {perks.map((perk, idx) => (
                      <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-600">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{perk}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <Link href={`/checkout/membership/${plan.id}`} className="block">
                  <Button variant={isPro ? "glow" : "outline"} size="lg" className="w-full">
                    {plan.monthlyPrice === 0 ? "Get Started Free" : "Subscribe to Pro Plan"}
                  </Button>
                </Link>
              </Card>
            );
          })}
        </div>
      </main>

      <Footer />
    </div>
  );
}
