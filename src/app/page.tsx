import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CourseCard } from "@/components/domain/course-card";
import { InstructorCard } from "@/components/domain/instructor-card";
import { LiveSessionCard } from "@/components/domain/live-session-card";
import { MembershipCard } from "@/components/domain/membership-card";
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Star,
  Users,
  Award,
  Video,
  Code2,
  CheckCircle2,
  Zap,
  Flame,
  Trophy,
  Cpu,
  Terminal,
  Calendar,
  Layers,
  ChevronRight,
  HelpCircle,
  TrendingUp,
  GraduationCap,
  PlayCircle,
  ExternalLink,
  MessageSquare,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatCurrency, formatDuration } from "@/lib/utils";
import { brandConfig } from "@/lib/brand";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  // 1. Fetch featured courses from database
  const courses = await prisma.course.findMany({
    where: { status: "PUBLISHED" },
    take: 6,
    include: {
      category: true,
      instructors: {
        include: { user: true },
      },
      modules: {
        include: {
          chapters: {
            include: { lessons: true },
          },
        },
      },
    },
  });

  // 2. Fetch categories from database
  const categories = await prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
  });

  // 3. Fetch membership plans
  const membershipPlans = await prisma.membershipPlan.findMany({
    where: { isActive: true },
    orderBy: { monthlyPrice: "asc" },
  });

  const faqs = [
    {
      q: "How does NGTA LMS course access work?",
      a: "When you enroll in any NGTA Masterclass, you get immediate, lifetime access to all HD video lectures, downloadable framework source code repositories, module quizzes, and future curriculum updates.",
    },
    {
      q: "Are the certificates publicly verifiable?",
      a: "Yes! Every certificate issued upon course and assessment completion includes a unique serial verification number and a cryptographically signed QR code link that employers can verify directly at /verify-certificate/[id].",
    },
    {
      q: "What makes NGTA different from generic video courses?",
      a: "NGTA focuses strictly on enterprise-grade Test Automation & SDET architectures with hands-on practice, TestNG/Docker execution, real-world framework debugging, live weekend masterclasses, and 1-on-1 expert code reviews.",
    },
    {
      q: "Can I upgrade to VIP All-Access Membership later?",
      a: "Absolutely. You can start with individual masterclasses and upgrade to VIP Pro All-Access anytime to unlock all current and upcoming courses, private community channels, and weekly live coaching webinars.",
    },
    {
      q: "What payment methods are supported?",
      a: "We support instant UPI, Google Pay, PhonePe, Paytm, Indian Credit/Debit Cards, NetBanking, and international card payments via secure SSL encrypted checkout.",
    },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-surface-bg text-slate-900 selection:bg-brand-500 selection:text-white">
      {/* 1 & 2. ANNOUNCEMENT BAR & NAVIGATION HEADER */}
      <Navbar />

      <main className="flex-1">
        {/* =========================================================================
            3. HERO SECTION: "Learn. Practice. Assess. Get Certified. Advance."
           ========================================================================= */}
        <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28 border-b border-surface-border bg-gradient-to-b from-white via-slate-50/50 to-surface-bg">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center text-left">
              {/* Left Column: Core Value Proposition */}
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-xs font-bold shadow-subtle">
                  <Sparkles className="w-3.5 h-3.5 text-brand-600" />
                  <span>The Standard in Enterprise SDET & QA Education</span>
                </div>

                <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight leading-[1.1]">
                  Master Modern <span className="text-brand-600">SDET</span> & Test Automation.
                </h1>

                <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                  Bridge the gap between manual testing and elite test automation architecture. Master Selenium, Playwright, API Testing, Docker Grid, and Generative AI for QA with production-grade frameworks.
                </p>

                {/* Primary & Secondary CTAs */}
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <Link href="/courses">
                    <Button variant="glow" size="lg" className="w-full sm:w-auto font-bold" rightIcon={<ArrowRight className="w-4 h-4" />}>
                      Explore Courses
                    </Button>
                  </Link>
                  <Link href="/workshops">
                    <Button variant="outline" size="lg" className="w-full sm:w-auto font-semibold" leftIcon={<Video className="w-4 h-4 text-cyanAccent-600" />}>
                      View Live Training
                    </Button>
                  </Link>
                </div>

                {/* Key Pillars Checklist */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-4 text-xs font-semibold text-slate-700">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Real-world Frameworks</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Verifiable Certificates</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>1-on-1 Code Reviews</span>
                  </div>
                </div>
              </div>

              {/* Right Column: Hero Visual Product Experience */}
              <div className="lg:col-span-5 relative">
                <div className="relative mx-auto max-w-md lg:max-w-none">
                  {/* Glowing Backdrop */}
                  <div className="absolute -inset-1 bg-gradient-to-r from-brand-600 to-cyanAccent-500 rounded-2xl blur-xl opacity-30 group-hover:opacity-100 transition duration-1000" />

                  {/* Main Classroom Product Card */}
                  <Card className="relative p-6 bg-slate-900 text-white border-slate-800 shadow-flyout space-y-5 rounded-2xl">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-red-500" />
                        <div className="w-3 h-3 rounded-full bg-amber-500" />
                        <div className="w-3 h-3 rounded-full bg-emerald-500" />
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">Classroom Player v2.4</span>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Badge variant="cyan" size="sm">
                          IN PROGRESS (72%)
                        </Badge>
                        <div className="flex items-center gap-1 text-xs text-amber-400 font-bold">
                          <Flame className="w-3.5 h-3.5 fill-current" />
                          <span>12 Day Streak</span>
                        </div>
                      </div>

                      <h4 className="font-heading text-base font-bold text-white leading-snug">
                        Selenium with Java & AI Masterclass
                      </h4>

                      <Progress value={72} variant="cyan" size="sm" />

                      <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 font-mono text-xs text-cyanAccent-300 space-y-1">
                        <div className="text-slate-400">// Test Execution</div>
                        <div>WebDriver driver = DriverFactory.getDriver();</div>
                        <div className="text-emerald-400">✓ TestPassed: 42 passed in 1.4s</div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
                      <div className="flex items-center gap-1.5 text-amber-400 font-bold">
                        <Trophy className="w-4 h-4" />
                        <span>+250 XP Earned</span>
                      </div>
                      <span className="text-emerald-400 font-semibold flex items-center gap-1">
                        <ShieldCheck className="w-4 h-4" /> Verified Certificate
                      </span>
                    </div>
                  </Card>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================================
            4. TRUST & CREDIBILITY METRICS
           ========================================================================= */}
        <section className="py-10 bg-white border-b border-surface-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
              <div className="space-y-1">
                <div className="font-heading text-3xl font-black text-slate-900">10,000+</div>
                <div className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
                  Engineers Upskilled
                </div>
              </div>
              <div className="space-y-1">
                <div className="font-heading text-3xl font-black text-slate-900">4.92 / 5.0</div>
                <div className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
                  Verified Student Rating
                </div>
              </div>
              <div className="space-y-1">
                <div className="font-heading text-3xl font-black text-slate-900">94%</div>
                <div className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
                  SDET Transition Success
                </div>
              </div>
              <div className="space-y-1">
                <div className="font-heading text-3xl font-black text-slate-900">100%</div>
                <div className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
                  Verifiable Credentials
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================================
            5. FEATURED MASTERCLASSES SECTION
           ========================================================================= */}
        <section className="py-16 lg:py-24 bg-surface-bg border-b border-surface-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-left">
              <div>
                <Badge variant="brand" size="md" className="mb-2">
                  CURRICULUM STOREFRONT
                </Badge>
                <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                  Featured SDET Masterclasses
                </h2>
                <p className="text-sm text-slate-500 mt-1 max-w-xl">
                  Step-by-step, comprehensive curricula designed to take you from foundational test automation to senior architect level.
                </p>
              </div>

              <Link href="/courses">
                <Button variant="outline" size="md" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                  View All Masterclasses
                </Button>
              </Link>
            </div>

            {/* Courses Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {courses.map((course) => {
                const totalLessons = course.modules.reduce(
                  (acc, m) => acc + m.chapters.reduce((cAcc, c) => cAcc + c.lessons.length, 0),
                  0
                );

                return (
                  <CourseCard
                    key={course.id}
                    id={course.id}
                    slug={course.slug}
                    title={course.title}
                    subtitle={course.subtitle}
                    categoryName={course.category.name}
                    difficultyLevel={course.difficultyLevel}
                    durationHours={course.durationHours}
                    totalLessons={totalLessons}
                    price={course.price}
                    discountPrice={course.discountPrice}
                    thumbnailUrl={course.thumbnailUrl}
                  />
                );
              })}
            </div>
          </div>
        </section>

        {/* =========================================================================
            6. CURATED CATEGORIES SECTION
           ========================================================================= */}
        <section className="py-16 bg-white border-b border-surface-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 text-left">
            <div>
              <Badge variant="brand" size="md" className="mb-2">
                LEARNING DOMAINS
              </Badge>
              <h2 className="font-heading text-3xl font-extrabold text-slate-900 tracking-tight">
                Explore by Specialization
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Target specific technical disciplines across the modern testing ecosystem.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {categories.map((cat) => (
                <Link key={cat.id} href={`/courses?category=${cat.slug}`}>
                  <Card hoverable className="p-6 border-surface-border bg-white flex items-start gap-4 transition-all">
                    <div className="p-3.5 rounded-xl bg-brand-50 text-brand-600 shrink-0">
                      <Terminal className="w-6 h-6" />
                    </div>
                    <div className="space-y-1 flex-1">
                      <h3 className="font-heading text-base font-bold text-slate-900 flex items-center justify-between">
                        <span>{cat.name}</span>
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      </h3>
                      <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                        {cat.description || "Master industry-standard practices and real framework implementations."}
                      </p>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* =========================================================================
            7. WHY NGTA: 6 VALUE PROPOSITION PILLARS
           ========================================================================= */}
        <section className="py-16 lg:py-24 bg-surface-bg border-b border-surface-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 text-left">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <Badge variant="brand" size="md">
                THE NGTA ADVANTAGE
              </Badge>
              <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Engineered for High-Performance SDETs
              </h2>
              <p className="text-sm text-slate-500">
                Traditional tutorials teach theory. NextGen Testing Academy builds production-grade muscle memory.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              <Card className="p-6 border-surface-border bg-white space-y-3">
                <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center font-bold">
                  <Terminal className="w-5 h-5" />
                </div>
                <h3 className="font-heading text-base font-bold text-slate-900">Practical Framework Design</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Build complete end-to-end test automation frameworks using Page Object Model, ThreadLocal parallelism, and dynamic waits.
                </p>
              </Card>

              <Card className="p-6 border-surface-border bg-white space-y-3">
                <div className="w-10 h-10 rounded-xl bg-cyanAccent-50 text-cyanAccent-600 flex items-center justify-center font-bold">
                  <Cpu className="w-5 h-5" />
                </div>
                <h3 className="font-heading text-base font-bold text-slate-900">Generative AI for Testing</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Harness AI agents, LLM test generation, self-healing locators, and automated synthetic test data pipelines.
                </p>
              </Card>

              <Card className="p-6 border-surface-border bg-white space-y-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  <Layers className="w-5 h-5" />
                </div>
                <h3 className="font-heading text-base font-bold text-slate-900">Structured Pedagogical Paths</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Progress systematically through Modules, Chapters, interactive Quizzes, and peer-reviewed code assignments.
                </p>
              </Card>

              <Card className="p-6 border-surface-border bg-white space-y-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
                  <Video className="w-5 h-5" />
                </div>
                <h3 className="font-heading text-base font-bold text-slate-900">Live Weekend Bootcamps</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Join intensive live coding workshops with real-time debugging, architecture walkthroughs, and direct instructor Q&A.
                </p>
              </Card>

              <Card className="p-6 border-surface-border bg-white space-y-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                  <Award className="w-5 h-5" />
                </div>
                <h3 className="font-heading text-base font-bold text-slate-900">Verifiable Credentials</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Earn official accredited certificates with unique verification serials and direct LinkedIn profile integrations.
                </p>
              </Card>

              <Card className="p-6 border-surface-border bg-white space-y-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <Users className="w-5 h-5" />
                </div>
                <h3 className="font-heading text-base font-bold text-slate-900">SDET Mastermind Network</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Collaborate with fellow test engineers, ask framework questions, and share job openings in private channels.
                </p>
              </Card>
            </div>
          </div>
        </section>

        {/* =========================================================================
            8. HOW LEARNING WORKS (THE 7-STEP JOURNEY)
           ========================================================================= */}
        <section className="py-16 bg-white border-b border-surface-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 text-left">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <Badge variant="cyan" size="md">
                LEARNING ROADMAP
              </Badge>
              <h2 className="font-heading text-3xl font-extrabold text-slate-900 tracking-tight">
                How NextGen Learning Works
              </h2>
              <p className="text-sm text-slate-500">
                A structured, outcome-driven system designed to build real automation mastery.
              </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
              {[
                { step: "01", title: "Discover", desc: "Choose your SDET specialization" },
                { step: "02", title: "Enroll", desc: "Instant unlocked classroom access" },
                { step: "03", title: "Learn", desc: "HD lessons & architecture guides" },
                { step: "04", title: "Practice", desc: "Code-along with starter repos" },
                { step: "05", title: "Assess", desc: "Timed module exams & tasks" },
                { step: "06", title: "Complete", desc: "Achieve 100% course progress" },
                { step: "07", title: "Certified", desc: "Earn verifiable QR credential" },
              ].map((item, idx) => (
                <Card key={idx} className="p-4 text-center border-surface-border bg-slate-50/50 space-y-2">
                  <span className="font-mono text-xs font-bold text-brand-600">Step {item.step}</span>
                  <h3 className="font-heading text-sm font-bold text-slate-900">{item.title}</h3>
                  <p className="text-[11px] text-slate-500 leading-snug">{item.desc}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* =========================================================================
            9. LIVE TRAINING & BOOTCAMPS
           ========================================================================= */}
        <section className="py-16 lg:py-24 bg-surface-bg border-b border-surface-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 text-left">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <Badge variant="cyan" size="md" className="mb-2">
                  LIVE INTERACTION
                </Badge>
                <h2 className="font-heading text-3xl font-extrabold text-slate-900 tracking-tight">
                  Upcoming Live Bootcamps & Workshops
                </h2>
                <p className="text-sm text-slate-500 mt-1 max-w-xl">
                  Intensive weekend masterclasses featuring real-time code execution, live debugging, and direct instructor mentorship.
                </p>
              </div>

              <Link href="/workshops">
                <Button variant="outline" size="md" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                  Explore All Workshops
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <LiveSessionCard
                id="live-sdet-framework-bootcamp"
                title="Live SDET Enterprise Automation Bootcamp"
                description="Intensive 6-hour hands-on live coding workshop building an enterprise test automation framework with parallel Docker Grid execution."
                instructorName="Vikram Sharma"
                scheduledAt="2026-09-12T10:00:00Z"
                durationMinutes={360}
                sessionType="WORKSHOP"
                attendeesCount={42}
                maxAttendees={50}
              />

              <LiveSessionCard
                id="ai-prompt-engineering-qa"
                title="Generative AI & LLMs for Automated Test Generation"
                description="Learn how to use AI agentic tools, LLMs, and custom prompts to generate comprehensive test suites, API contracts, and self-healing locators."
                instructorName="Vikram Sharma"
                scheduledAt="2026-09-26T14:00:00Z"
                durationMinutes={240}
                sessionType="WEBINAR"
                attendeesCount={68}
                maxAttendees={75}
              />
            </div>
          </div>
        </section>

        {/* =========================================================================
            10. MEMBERSHIP & VIP ALL-ACCESS
           ========================================================================= */}
        <section className="py-16 lg:py-24 bg-white border-b border-surface-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 text-left">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <Badge variant="brand" size="md">
                VIP MEMBERSHIPS
              </Badge>
              <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Accelerate With VIP All-Access
              </h2>
              <p className="text-sm text-slate-500">
                Unlock unlimited access to every current and future masterclass, live workshop, and private mastermind community.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
              {membershipPlans.map((plan) => {
                const perks = JSON.parse(plan.perks || "[]") as string[];
                const isPro = plan.tierLevel === "PRO";

                return (
                  <MembershipCard
                    key={plan.id}
                    id={plan.id}
                    name={plan.name}
                    tier={plan.tierLevel}
                    monthlyPrice={plan.monthlyPrice}
                    annualPrice={plan.annualPrice}
                    features={perks}
                    isPopular={isPro}
                  />
                );
              })}
            </div>
          </div>
        </section>

        {/* =========================================================================
            11 & 12. COMMUNITY & GAMIFICATION HABIT ACCELERATOR
           ========================================================================= */}
        <section className="py-16 bg-surface-bg border-b border-surface-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 text-left">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
              {/* Left: Gamification & Streak HUD */}
              <div className="space-y-6">
                <Badge variant="brand" size="md">
                  HABIT ACCELERATOR
                </Badge>
                <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                  Build Daily Automation Habits & Compete on Global Ranks
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Maintain your daily streak flame, complete the 30-Day Selenium Challenge, earn experience points (XP), and unlock verified badges as you master new skills.
                </p>

                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
                    <Flame className="w-5 h-5 text-amber-500 fill-current" />
                    <span>Daily Streaks HUD</span>
                  </div>
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-brand-50 border border-brand-200 text-brand-800 text-xs font-bold">
                    <Zap className="w-5 h-5 text-brand-600" />
                    <span>XP Action Points</span>
                  </div>
                </div>

                <Link href="/app/challenges">
                  <Button variant="primary" size="md" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                    Explore 30-Day Challenge
                  </Button>
                </Link>
              </div>

              {/* Right: Community Preview Card */}
              <Card className="p-6 border-surface-border bg-white shadow-card space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-brand-600" />
                    <span className="font-heading text-sm font-bold text-slate-900">#selenium-automation Channel</span>
                  </div>
                  <Badge variant="success" size="sm">Active Community</Badge>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">Rohan Gupta (SDET Fellow)</span>
                    <span className="text-[10px] text-slate-400">10m ago</span>
                  </div>
                  <p className="text-slate-600">
                    Just resolved an issue with Chrome 128 headless DevTools protocol dynamic waits. Here is the Gist solution!
                  </p>
                  <div className="text-emerald-700 font-semibold text-[11px] pt-1">
                    ✓ Instructor Vikram Sharma verified this answer
                  </div>
                </div>

                <Link href="/app/community" className="block text-center">
                  <span className="text-xs font-bold text-brand-600 hover:text-brand-700">
                    Join 10,000+ Engineers in Community Forum →
                  </span>
                </Link>
              </Card>
            </div>
          </div>
        </section>

        {/* =========================================================================
            13. INSTRUCTOR SHOWCASE
           ========================================================================= */}
        <section className="py-16 bg-white border-b border-surface-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 text-left">
            <div>
              <Badge variant="brand" size="md" className="mb-2">
                ACADEMY FACULTY
              </Badge>
              <h2 className="font-heading text-3xl font-extrabold text-slate-900 tracking-tight">
                Learn from Industry-Leading Practitioners
              </h2>
              <p className="text-sm text-slate-500 mt-1 max-w-xl">
                Taught exclusively by senior test architects with proven track records building enterprise frameworks at scale.
              </p>
            </div>

            <div className="max-w-2xl">
              <InstructorCard
                id="instructor-vikram"
                name="Vikram Sharma"
                title="Academy Director & Principal SDET Architect"
                bio="14+ years of test engineering experience designing distributed Selenium Grids, Playwright frameworks, and performance testing pipelines for Fortune 500 tech companies."
                avatarUrl="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120"
                rating={4.9}
                totalStudents={1240}
                totalCourses={4}
                consultationFee={1999}
              />
            </div>
          </div>
        </section>

        {/* =========================================================================
            15. CERTIFICATE CREDIBILITY & VERIFICATION
           ========================================================================= */}
        <section className="py-16 lg:py-24 bg-surface-bg border-b border-surface-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 text-left">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <Badge variant="brand" size="md">
                ACCREDITATION
              </Badge>
              <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Officially Verifiable Credentials
              </h2>
              <p className="text-sm text-slate-500">
                Every certificate includes a tamper-proof verification number and direct QR code URL for recruiter validation.
              </p>
            </div>

            <div className="max-w-3xl mx-auto">
              <Card className="p-8 border-2 border-brand-200 bg-white shadow-card space-y-6 text-center">
                <div className="flex items-center justify-center gap-2 text-brand-700">
                  <GraduationCap className="w-8 h-8" />
                  <span className="font-heading text-sm font-extrabold uppercase tracking-widest">
                    NextGen Testing Academy
                  </span>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">
                    Official Certificate of SDET Competency
                  </span>
                  <h3 className="font-heading text-2xl font-black text-slate-900">
                    Selenium with Java & AI Masterclass
                  </h3>
                  <p className="text-xs text-slate-600">
                    Conferred upon demonstrating proficiency in enterprise automation frameworks and scoring $\ge 70\%$ on assessment.
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
                  <div className="text-left">
                    <span className="text-slate-400 block font-mono">Serial: NGTA-2026-88219</span>
                    <span className="font-bold text-slate-800">Director: Vikram Sharma</span>
                  </div>
                  <Link href="/verify-certificate/demo" target="_blank">
                    <Button variant="glow" size="sm" rightIcon={<ExternalLink className="w-3.5 h-3.5" />}>
                      Verify Sample Credential
                    </Button>
                  </Link>
                </div>
              </Card>
            </div>
          </div>
        </section>

        {/* =========================================================================
            16. FREQUENTLY ASKED QUESTIONS ACCORDION
           ========================================================================= */}
        <section className="py-16 bg-white border-b border-surface-border">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 text-left">
            <div className="text-center space-y-2">
              <Badge variant="neutral" size="md">
                SUPPORT & FAQ
              </Badge>
              <h2 className="font-heading text-3xl font-extrabold text-slate-900 tracking-tight">
                Frequently Asked Questions
              </h2>
              <p className="text-sm text-slate-500">
                Everything you need to know about course access, certificates, and live workshops.
              </p>
            </div>

            <div className="space-y-4">
              {faqs.map((faq, idx) => (
                <Card key={idx} className="p-5 border-surface-border bg-slate-50/40 space-y-2">
                  <h3 className="font-heading text-sm font-bold text-slate-900 flex items-center gap-2">
                    <HelpCircle className="w-4 h-4 text-brand-600 shrink-0" />
                    <span>{faq.q}</span>
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed pl-6">{faq.a}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* =========================================================================
            17. FINAL CONVERSION CALL-TO-ACTION
           ========================================================================= */}
        <section className="py-20 bg-gradient-to-r from-brand-900 via-brand-800 to-slate-900 text-white text-center">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <Badge variant="cyan" size="md" className="font-bold">
              START TODAY
            </Badge>
            <h2 className="font-heading text-3xl sm:text-5xl font-black tracking-tight text-white">
              Start Building Your Next SDET Skill.
            </h2>
            <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto leading-relaxed">
              Join thousands of quality engineers advancing their careers with NextGen Testing Academy masterclasses.
            </p>

            <div className="flex flex-col sm:flex-row justify-center gap-4 pt-4">
              <Link href="/courses">
                <Button variant="glow" size="lg" className="w-full sm:w-auto font-bold bg-cyanAccent-500 hover:bg-cyanAccent-600" rightIcon={<ArrowRight className="w-4 h-4" />}>
                  Explore Courses
                </Button>
              </Link>
              <Link href="/workshops">
                <Button variant="outline" size="lg" className="w-full sm:w-auto font-semibold border-slate-600 text-white hover:bg-slate-800">
                  View Live Training
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* 18. FOOTER */}
      <Footer />
    </div>
  );
}
