import React from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  PlayCircle,
  Video,
  Trophy,
  Flame,
  Zap,
  Award,
  CheckCircle2,
  Calendar,
  Clock,
  ArrowRight,
  Sparkles,
  BookOpen,
  Check,
  Crown,
  MessageSquare,
  HelpCircle,
  TrendingUp,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { formatCurrency, formatDate, formatDuration } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function LearnerDashboard() {
  // 1. Resolve Authenticated Learner from Session
  const cookieStore = cookies();
  const sessionToken = cookieStore.get("ngta_session")?.value;
  let userId: string | null = null;

  if (sessionToken) {
    const payload = verifyToken(sessionToken);
    if (payload) {
      userId = payload.userId;
    }
  }

  // Fallback to sample learner for demonstration/testing if no active session
  let user = null;
  if (userId) {
    user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        gamificationProfile: true,
        enrollments: {
          include: {
            lessonProgress: true,
            course: {
              include: {
                category: true,
                modules: {
                  orderBy: { sortOrder: "asc" },
                  include: {
                    chapters: {
                      orderBy: { sortOrder: "asc" },
                      include: {
                        lessons: {
                          orderBy: { sortOrder: "asc" },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        certificates: {
          orderBy: { issuedAt: "desc" },
        },
        subscriptions: {
          include: { plan: true },
        },
      },
    });
  }

  if (!userId || !user) {
    redirect("/auth/login?redirect=/app/dashboard");
  }

  const primaryEnrollment = user?.enrollments[0];
  const activeCourse = primaryEnrollment?.course;

  // Calculate dynamic course progress & find next uncompleted lesson
  const allCourseLessons: any[] = [];
  if (activeCourse) {
    for (const mod of activeCourse.modules) {
      for (const chap of mod.chapters) {
        for (const les of chap.lessons) {
          allCourseLessons.push(les);
        }
      }
    }
  }

  const completedLessonIds = new Set(
    primaryEnrollment?.lessonProgress?.filter((p) => p.isCompleted).map((p) => p.lessonId) || []
  );
  const totalLessonsCount = allCourseLessons.length;
  const completedLessonsCount = allCourseLessons.filter((l) => completedLessonIds.has(l.id)).length;
  const calculatedProgress = totalLessonsCount > 0
    ? Math.round((completedLessonsCount / totalLessonsCount) * 100)
    : Math.round(primaryEnrollment?.completionPercentage || 0);

  const nextLesson = allCourseLessons.find((l) => !completedLessonIds.has(l.id));
  const nextLessonTitle = nextLesson ? nextLesson.title : (allCourseLessons[0]?.title || "Course Completed");

  // Upcoming Live Training
  const upcomingLiveSessions = await prisma.liveSession.findMany({
    where: { status: "SCHEDULED" },
    take: 2,
    orderBy: { scheduledStart: "asc" },
    include: {
      instructor: true,
    },
  });

  const gamification = user?.gamificationProfile || {
    totalPoints: 1450,
    currentStreakDays: 12,
    longestStreakDays: 15,
    currentRankTitle: "Senior Automation Specialist",
  };

  const activeSubscription = user?.subscriptions?.find((s) => s.status === "ACTIVE");

  return (
    <div className="space-y-8 text-left max-w-7xl mx-auto">
        {/* =========================================================================
            1. PERSONALIZED COMMAND HEADER
           ========================================================================= */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="brand" size="sm">
                COMMAND CENTER
              </Badge>
              <span className="text-xs text-slate-400 font-medium">Daily Goal: Complete 1 Lesson</span>
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Welcome back, {user?.fullName?.split(" ")[0] || "Learner"} 👋
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Track your course progression, daily streak habits, live workshops, and verifiable credentials.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link href="/app/courses">
              <Button variant="outline" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                Explore Catalog
              </Button>
            </Link>
            <Link href="/app/settings">
              <Button variant="ghost" size="sm">
                Account Settings
              </Button>
            </Link>
          </div>
        </div>

        {/* =========================================================================
            2. HIGHEST PRIORITY: CONTINUE LEARNING HERO CARD
           ========================================================================= */}
        {activeCourse ? (
          <Card className="p-6 bg-gradient-to-r from-brand-900 via-brand-800 to-slate-900 text-white border-0 shadow-glow relative overflow-hidden">
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
              <div className="lg:col-span-2 space-y-4">
                <div className="flex items-center gap-2">
                  <Badge variant="cyan" size="sm">
                    IN PROGRESS
                  </Badge>
                  <span className="text-xs text-brand-200">Last accessed today</span>
                </div>

                <div>
                  <span className="text-[11px] text-brand-200 uppercase tracking-wider font-semibold block">
                    {activeCourse.category.name}
                  </span>
                  <h2 className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-white mt-0.5">
                    {activeCourse.title}
                  </h2>
                </div>

                <div className="space-y-2 max-w-md">
                  <div className="flex justify-between text-xs text-brand-200 font-semibold">
                    <span>Course Progress</span>
                    <span>{calculatedProgress}% Completed</span>
                  </div>
                  <Progress value={calculatedProgress} variant="cyan" size="md" />
                </div>

                <div className="text-xs text-slate-300 flex items-center gap-2 pt-1 font-medium">
                  <PlayCircle className="w-4 h-4 text-cyanAccent-400 shrink-0" />
                  <span>Next Lesson: {nextLessonTitle}</span>
                </div>
              </div>

              <div className="lg:col-span-1 flex flex-col justify-center sm:items-end">
                <Link href={`/app/learning/${activeCourse.slug}`} className="w-full sm:w-auto">
                  <Button
                    variant="glow"
                    size="lg"
                    className="w-full sm:w-auto bg-cyanAccent-500 hover:bg-cyanAccent-600 font-bold"
                    rightIcon={<ArrowRight className="w-4 h-4" />}
                  >
                    Resume Learning
                  </Button>
                </Link>
              </div>
            </div>
          </Card>
        ) : (
          <Card className="p-8 text-center bg-white border-dashed border-2 border-brand-200 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto">
              <BookOpen className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-slate-900">No Active Enrollments Yet</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              You have not enrolled in any masterclasses yet. Explore our course catalog to start learning modern SDET test automation!
            </p>
            <Link href="/app/courses" className="inline-block pt-2">
              <Button variant="primary" size="md">
                Browse Masterclasses
              </Button>
            </Link>
          </Card>
        )}

        {/* =========================================================================
            3. CORE LEARNING WIDGET STRIP (3 COLUMNS)
           ========================================================================= */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Widget 1: Upcoming Live Workshop */}
          <Card className="p-5 border-surface-border bg-white space-y-3 shadow-card flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Badge variant="cyan" size="sm">
                  LIVE WORKSHOP
                </Badge>
                <Video className="w-4 h-4 text-cyanAccent-600" />
              </div>
              <h3 className="font-heading text-sm font-bold text-slate-900 line-clamp-2">
                Live SDET Enterprise Automation Bootcamp
              </h3>
              <div className="p-2.5 bg-slate-50 rounded-xl text-[11px] text-slate-600 space-y-1">
                <div className="flex items-center gap-1.5 font-medium">
                  <Calendar className="w-3.5 h-3.5 text-brand-600" />
                  <span>Sept 12, 2026 • 10:00 AM IST</span>
                </div>
                <div className="text-slate-500 font-medium">Instructor: Vikram Sharma</div>
              </div>
            </div>
            <Link href="/workshops" className="block pt-2">
              <Button variant="outline" size="sm" className="w-full text-xs">
                View Workshop Schedule
              </Button>
            </Link>
          </Card>

          {/* Widget 2: 30-Day Habit & Challenge */}
          <Card className="p-5 border-surface-border bg-white space-y-3 shadow-card flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Badge variant="brand" size="sm">
                  DAY 12 OF 30
                </Badge>
                <Trophy className="w-4 h-4 text-amber-500" />
              </div>
              <h3 className="font-heading text-sm font-bold text-slate-900">
                30-Day Selenium Automation Challenge
              </h3>
              <div className="p-2.5 bg-brand-50/50 rounded-xl text-[11px] text-brand-900 space-y-1">
                <span className="font-bold">Today's Milestone:</span>
                <p className="text-slate-600">Integrate TestNG DataProviders with Excel Test Data sheet</p>
              </div>
            </div>
            <Link href="/app/challenges" className="block pt-2">
              <Button variant="primary" size="sm" className="w-full text-xs">
                Mark Day 12 Complete (+50 XP)
              </Button>
            </Link>
          </Card>

          {/* Widget 3: Certificates & Accreditation Status */}
          <Card className="p-5 border-surface-border bg-white space-y-3 shadow-card flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Badge variant="success" size="sm">
                  ACCREDITATION
                </Badge>
                <Award className="w-4 h-4 text-emerald-600" />
              </div>
              <h3 className="font-heading text-sm font-bold text-slate-900">
                Verified Certificate Status
              </h3>
              <p className="text-xs text-slate-500">
                Pass your final course quiz with $\ge 70\%$ to unlock your verifiable Certificate of SDET Mastery.
              </p>
            </div>
            <Link href="/app/certificates" className="block pt-2">
              <Button variant="outline" size="sm" className="w-full text-xs">
                View My Certificates ({user?.certificates?.length || 0})
              </Button>
            </Link>
          </Card>
        </div>

        {/* =========================================================================
            4. RECENT COMMUNITY & MASTERMIND PULSE
           ========================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 p-6 border-surface-border bg-white shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-heading text-base font-bold text-slate-900">
                  Recent Mastermind Discussions
                </h3>
                <p className="text-xs text-slate-500">Active conversations in your enrolled channels</p>
              </div>
              <Link href="/app/community">
                <span className="text-xs font-bold text-brand-600 hover:text-brand-700">View All Channels &rarr;</span>
              </Link>
            </div>

            <div className="divide-y divide-slate-100">
              <div className="py-3 flex items-start justify-between gap-4">
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">How to handle dynamic Shadow DOM in Selenium 4?</span>
                    <Badge variant="brand" size="sm">#selenium</Badge>
                  </div>
                  <p className="text-slate-500 line-clamp-1">
                    Vikram Sharma replied: "Use JavascriptExecutor or the native getShadowRoot() API..."
                  </p>
                </div>
                <span className="text-[11px] text-slate-400 shrink-0">15m ago</span>
              </div>

              <div className="py-3 flex items-start justify-between gap-4">
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">Setting up parallel Dockerized Grid execution in Jenkins</span>
                    <Badge variant="cyan" size="sm">#devops</Badge>
                  </div>
                  <p className="text-slate-500 line-clamp-1">
                    Priya Nair replied: "Make sure you set shm_size: 2gb in your docker-compose.yml..."
                  </p>
                </div>
                <span className="text-[11px] text-slate-400 shrink-0">1h ago</span>
              </div>
            </div>
          </Card>

          {/* Gamification Level & XP Snapshot */}
          <Card className="p-6 border-surface-border bg-white shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-base font-bold text-slate-900">Gamification HUD</h3>
              <Zap className="w-5 h-5 text-brand-600 fill-current" />
            </div>

            <div className="p-4 bg-brand-50/50 rounded-xl space-y-2 border border-brand-100">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-600">Current Rank</span>
                <span className="font-bold text-brand-700">{gamification.currentRankTitle}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-600">Total Experience</span>
                <span className="font-bold text-slate-900">{gamification.totalPoints} XP</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-600">Daily Streak</span>
                <span className="font-bold text-amber-600">🔥 {gamification.currentStreakDays} Days</span>
              </div>
            </div>

            <Link href="/app/leaderboard" className="block">
              <Button variant="outline" size="sm" className="w-full text-xs" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                View Academy Leaderboard
              </Button>
            </Link>
          </Card>
        </div>
      </div>
  );
}
