import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Star, CheckCircle2 } from "lucide-react";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ConsultationsPage() {
  const instructors = await prisma.user.findMany({
    where: {
      roles: {
        contains: "INSTRUCTOR",
      },
      isActive: true,
      availabilities: {
        some: {
          isActive: true,
        },
      },
    },
    orderBy: { fullName: "asc" },
  });

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />

      <div className="bg-white border-b border-surface-border py-12 text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Badge variant="cyan" size="md" className="mb-2">
            1-on-1 Mentorship
          </Badge>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-slate-900">
            Book a 1-on-1 SDET Career & Technical Consultation
          </h1>
          <p className="text-sm text-slate-500 mt-2 max-w-xl mx-auto">
            Get personalized framework code reviews, architecture guidance, and resume/interview preparation from Principal SDETs.
          </p>
        </div>
      </div>

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
          {instructors.map((inst) => (
            <Card key={inst.id} className="p-6 flex flex-col justify-between border-slate-200 shadow-subtle hover:shadow-card">
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <Avatar
                    src={inst.avatarUrl}
                    name={inst.fullName}
                    size="lg"
                    border
                    className="w-16 h-16 text-lg"
                  />
                  <div>
                    <h3 className="font-heading text-lg font-bold text-slate-900">{inst.fullName}</h3>
                    <p className="text-xs text-brand-600 font-semibold">Principal SDET & Framework Lead</p>
                    <div className="flex items-center gap-1 text-xs text-amber-500 font-bold mt-1">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <span>5.0 (120+ sessions)</span>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">{inst.bio}</p>

                <div className="space-y-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>45-Minute Private Video Consultation with Lead Mentor</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Framework Architecture Review & Custom Career Roadmap</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Free Session Recording & Written Action Plan</span>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-slate-100 mt-6 flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-400 block">Consultation Fee</span>
                  <span className="font-heading text-2xl font-extrabold text-slate-900">₹1,999</span>
                </div>
                <Link href={`/app/consultations?instructorId=${inst.id}`}>
                  <Button variant="primary" size="md">
                    Schedule Slot in LMS
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </main>

    </div>
  );
}
