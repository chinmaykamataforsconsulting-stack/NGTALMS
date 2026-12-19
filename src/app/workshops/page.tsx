import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Calendar, Users, Video, Clock, CheckCircle2 } from "lucide-react";

export const dynamic = "force-dynamic";

export default function WorkshopsPage() {
  const workshops = [
    {
      id: "live-sdet-framework-bootcamp",
      title: "Live SDET Enterprise Automation Bootcamp",
      instructor: "Vikram Sharma",
      date: "September 12, 2026",
      time: "10:00 AM - 4:00 PM IST",
      capacity: "50 Seats Max",
      price: "₹3,499",
      description: "Intensive 6-hour hands-on live coding workshop building an enterprise test automation framework from scratch with parallel Docker execution.",
      highlights: [
        "Live interactive code-along with step-by-step guidance",
        "Direct 1-on-1 Q&A and architecture review",
        "Lifetime access to session HD recording and starter GitHub repo",
        "Certificate of Workshop Attendance",
      ],
    },
    {
      id: "ai-prompt-engineering-qa",
      title: "Generative AI & LLMs for Automated Test Generation",
      instructor: "Vikram Sharma",
      date: "September 26, 2026",
      time: "2:00 PM - 6:00 PM IST",
      capacity: "75 Seats Max",
      price: "₹2,499",
      description: "Learn how to use AI agentic tools, LLMs, and custom prompts to generate comprehensive test suites, API contracts, and self-healing locators.",
      highlights: [
        "Master prompt engineering patterns for QA",
        "Automate API mock generation using AI agents",
        "Hands-on practice with AI self-healing test frameworks",
        "Live Q&A and project templates",
      ],
    },
  ];

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />

      <div className="bg-white border-b border-surface-border py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-left">
          <Badge variant="cyan" size="md" className="mb-2">
            Live Training & Bootcamps
          </Badge>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-slate-900">
            Live SDET & Automation Workshops
          </h1>
          <p className="text-sm text-slate-500 mt-1 max-w-2xl">
            Interactive, high-impact weekend masterclasses with direct instructor access, live debugging, and enterprise code walkthroughs.
          </p>
        </div>
      </div>

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
          {workshops.map((ws) => (
            <Card key={ws.id} className="p-6 flex flex-col justify-between border-slate-200 shadow-subtle hover:shadow-card">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Badge variant="cyan" size="sm">
                    LIVE WEBINAR
                  </Badge>
                  <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" /> {ws.capacity}
                  </span>
                </div>

                <h3 className="font-heading text-xl font-bold text-slate-900 leading-snug">
                  {ws.title}
                </h3>

                <p className="text-xs text-slate-600 leading-relaxed">{ws.description}</p>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1.5 text-xs text-slate-700 font-medium">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-brand-600 shrink-0" />
                    <span>{ws.date}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-cyanAccent-600 shrink-0" />
                    <span>{ws.time}</span>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  {ws.highlights.map((h, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-slate-600">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-6 border-t border-slate-100 mt-6 flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-400 block">Registration Fee</span>
                  <span className="font-heading text-2xl font-extrabold text-slate-900">{ws.price}</span>
                </div>
                <Link href={`/checkout/workshop/${ws.id}`}>
                  <Button variant="glow" size="md">
                    Reserve Your Seat
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </main>

      <Footer />
    </div>
  );
}
