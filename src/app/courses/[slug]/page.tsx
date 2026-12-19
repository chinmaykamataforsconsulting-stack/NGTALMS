import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { Metadata } from "next";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { CourseCard } from "@/components/domain/course-card";
import { InstructorCard } from "@/components/domain/instructor-card";
import {
  Star,
  Video,
  Code2,
  CheckCircle2,
  ShieldCheck,
  Award,
  PlayCircle,
  FileText,
  Clock,
  ArrowRight,
  HelpCircle,
  Lock,
  Zap,
  Users,
  Terminal,
  Layers,
  XCircle,
  Check,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatCurrency, formatDuration } from "@/lib/utils";
import { verifyToken } from "@/lib/auth";
import { brandConfig } from "@/lib/brand";

export const dynamic = "force-dynamic";

interface CourseDetailPageProps {
  params: {
    slug: string;
  };
}

export async function generateMetadata({ params }: CourseDetailPageProps): Promise<Metadata> {
  const course = await prisma.course.findUnique({
    where: { slug: params.slug },
    include: { category: true },
  });

  if (!course) {
    return { title: "Course Not Found | NGTA LMS" };
  }

  return {
    title: `${course.title} | ${brandConfig.shortName}`,
    description: course.subtitle || course.description.slice(0, 160),
    openGraph: {
      title: course.title,
      description: course.subtitle || course.description.slice(0, 160),
      images: course.thumbnailUrl ? [{ url: course.thumbnailUrl }] : [],
    },
  };
}

export default async function CourseDetailPage({ params }: CourseDetailPageProps) {
  const course = await prisma.course.findUnique({
    where: { slug: params.slug },
    include: {
      category: true,
      instructors: {
        include: { user: true },
      },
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
  });

  if (!course) {
    notFound();
  }

  // 1. Evaluate User Entitlements (Logged In, Enrolled, or VIP Subscriber)
  const cookieStore = cookies();
  const sessionCookie = cookieStore.get("ngta_session")?.value;
  let isEnrolled = false;
  let hasVipAccess = false;
  let currentUserId: string | null = null;

  if (sessionCookie) {
    const payload = verifyToken(sessionCookie);
    if (payload) {
      currentUserId = payload.userId;

      // Check direct enrollment
      const enrollment = await prisma.enrollment.findUnique({
        where: {
          userId_courseId: {
            userId: currentUserId,
            courseId: course.id,
          },
        },
      });
      if (enrollment && enrollment.status === "ACTIVE") {
        isEnrolled = true;
      }

      // Check active VIP subscription
      const subscription = await prisma.userSubscription.findFirst({
        where: {
          userId: currentUserId,
          status: "ACTIVE",
        },
      });
      if (subscription) {
        hasVipAccess = true;
      }
    }
  }

  // 2. Fetch Related Courses in same or adjacent categories
  const relatedCourses = await prisma.course.findMany({
    where: {
      status: "PUBLISHED",
      id: { not: course.id },
    },
    take: 3,
    include: {
      category: true,
      modules: {
        include: {
          chapters: {
            include: { lessons: true },
          },
        },
      },
    },
  });

  const primaryInstructor = course.instructors[0]?.user;
  const learningOutcomes = JSON.parse(course.learningOutcomes || "[]") as string[];
  const prerequisites = JSON.parse(course.prerequisites || "[]") as string[];
  const targetAudience = JSON.parse(course.targetAudience || "[]") as string[];

  const totalLessons = course.modules.reduce(
    (acc, m) => acc + m.chapters.reduce((cAcc, c) => cAcc + c.lessons.length, 0),
    0
  );

  return (
    <div className="flex flex-col min-h-screen bg-surface-bg text-slate-900 selection:bg-brand-500 selection:text-white">
      <Navbar />

      {/* =========================================================================
          1. ABOVE THE FOLD: HERO BANNER & PRIMARY ENTITLEMENT
         ========================================================================= */}
      <section className="bg-slate-900 text-white py-12 lg:py-16 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 text-left items-start">
            <div className="lg:col-span-2 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="brand" size="sm">
                  {course.category.name}
                </Badge>
                <Badge variant="cyan" size="sm">
                  {course.difficultyLevel.replace("_", " ")}
                </Badge>
                <div className="flex items-center gap-1 text-xs font-bold text-amber-400 ml-2">
                  <Star className="w-3.5 h-3.5 fill-current" />
                  <span>4.92 (420+ verified reviews)</span>
                </div>
              </div>

              <h1 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-snug">
                {course.title}
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                {course.subtitle || course.description}
              </p>

              {/* Course Meta Badges */}
              <div className="flex flex-wrap items-center gap-6 pt-4 text-xs text-slate-300 border-t border-slate-800">
                <div className="flex items-center gap-1.5 font-medium">
                  <Clock className="w-4 h-4 text-cyanAccent-400" />
                  <span>{formatDuration(course.durationHours)} On-Demand HD Video</span>
                </div>
                <div className="flex items-center gap-1.5 font-medium">
                  <Code2 className="w-4 h-4 text-brand-400" />
                  <span>{totalLessons} Guided Lessons & Labs</span>
                </div>
                <div className="flex items-center gap-1.5 font-medium">
                  <Award className="w-4 h-4 text-amber-400" />
                  <span>Verifiable Accreditation</span>
                </div>
              </div>

              {primaryInstructor && (
                <div className="pt-4 flex items-center gap-3">
                  <img
                    src={primaryInstructor.avatarUrl || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100"}
                    alt={primaryInstructor.fullName}
                    className="w-10 h-10 rounded-full border-2 border-brand-500 object-cover"
                  />
                  <div>
                    <div className="text-[11px] text-slate-400">Created & Instructed by</div>
                    <div className="text-xs font-bold text-white">{primaryInstructor.fullName}</div>
                  </div>
                </div>
              )}
            </div>

            {/* =========================================================================
                2. DESKTOP STICKY PURCHASE PANEL WITH VIDEO TRAILER
               ========================================================================= */}
            <div className="lg:col-span-1">
              <Card className="p-6 bg-white text-slate-900 border-2 border-brand-500 shadow-glow sticky top-24 space-y-5">
                {/* Trailer Video Player */}
                <div className="aspect-video bg-slate-900 rounded-xl overflow-hidden relative group shadow-subtle">
                  {course.trailerVideoUrl ? (
                    <video
                      src={course.trailerVideoUrl}
                      controls
                      poster={course.thumbnailUrl || undefined}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 space-y-2 bg-slate-800">
                      <PlayCircle className="w-12 h-12 text-brand-500 group-hover:scale-110 transition-transform" />
                      <span className="text-[11px] font-semibold text-slate-300">Course Preview Trailer</span>
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <div className="flex items-baseline gap-2">
                    <span className="font-heading text-3xl font-black text-slate-900">
                      {formatCurrency(course.discountPrice || course.price)}
                    </span>
                    {course.discountPrice && (
                      <span className="text-sm text-slate-400 line-through">
                        {formatCurrency(course.price)}
                      </span>
                    )}
                    {course.discountPrice && (
                      <Badge variant="success" size="sm">
                        50% OFF
                      </Badge>
                    )}
                  </div>

                  {/* Dynamic CTA depending on entitlement */}
                  {isEnrolled || hasVipAccess ? (
                    <Link href={`/app/learning/${course.slug}`} className="block">
                      <Button variant="glow" size="lg" className="w-full font-bold" leftIcon={<PlayCircle className="w-4 h-4" />}>
                        {isEnrolled ? "Continue Learning" : "Access via VIP Membership"}
                      </Button>
                    </Link>
                  ) : (
                    <Link href={`/checkout/course/${course.id}`} className="block">
                      <Button variant="glow" size="lg" className="w-full font-bold bg-brand-600 hover:bg-brand-700">
                        Enroll in Masterclass Now
                      </Button>
                    </Link>
                  )}

                  <div className="space-y-2 text-xs text-slate-600 pt-3 border-t border-slate-100 font-medium">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Full lifetime access to all lessons & starter code</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>7-Day 100% money-back guarantee</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Award className="w-4 h-4 text-brand-600 shrink-0" />
                      <span>Verifiable Certificate upon passing quiz ($\ge 70\%$)</span>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          3. MAIN CONTENT: CURRICULUM, VALUE PROPOSITIONS & AUDIENCE FIT
         ========================================================================= */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-3 gap-12 text-left">
        <div className="lg:col-span-2 space-y-12">
          {/* Learning Outcomes ("What You Will Master") */}
          {learningOutcomes.length > 0 && (
            <div className="p-6 rounded-2xl bg-brand-50/50 border border-brand-100 space-y-4">
              <h3 className="font-heading text-lg font-bold text-slate-900 flex items-center gap-2">
                <Check className="w-5 h-5 text-brand-600" />
                <span>What You Will Master</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {learningOutcomes.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 font-medium">
                    <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Target Audience Fit & Unfit */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <Card className="p-6 border-emerald-200 bg-emerald-50/20 space-y-3">
              <h4 className="font-heading text-sm font-bold text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>This Masterclass is for:</span>
              </h4>
              <ul className="space-y-2 text-xs text-slate-700">
                <li className="flex items-start gap-2">
                  <span className="text-emerald-600 font-bold">•</span>
                  <span>Manual QA Engineers transitioning to full Automation / SDET roles</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-600 font-bold">•</span>
                  <span>Test Engineers wanting production-grade Page Object Model & Docker frameworks</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-600 font-bold">•</span>
                  <span>QA Leads seeking to integrate Generative AI test generation into pipelines</span>
                </li>
              </ul>
            </Card>

            <Card className="p-6 border-amber-200 bg-amber-50/20 space-y-3">
              <h4 className="font-heading text-sm font-bold text-amber-900 flex items-center gap-2">
                <XCircle className="w-4 h-4 text-amber-600" />
                <span>This course may NOT be suitable if:</span>
              </h4>
              <ul className="space-y-2 text-xs text-slate-700">
                <li className="flex items-start gap-2">
                  <span className="text-amber-600 font-bold">•</span>
                  <span>You have never written any code before (we recommend basic Java fundamentals first)</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-amber-600 font-bold">•</span>
                  <span>You are looking only for theoretical manual testing definitions</span>
                </li>
              </ul>
            </Card>
          </div>

          {/* Curriculum Syllabus Accordion */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-heading text-xl font-bold text-slate-900">Curriculum Syllabus</h3>
                <p className="text-xs text-slate-500 mt-1">
                  {course.modules.length} Modules • {totalLessons} Lessons • {formatDuration(course.durationHours)} Total Length
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {course.modules.map((mod, modIdx) => (
                <div key={mod.id} className="border border-surface-border rounded-xl bg-white overflow-hidden shadow-subtle">
                  <div className="p-4 bg-slate-50 border-b border-surface-border flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-brand-600">
                        Module {modIdx + 1}
                      </span>
                      <h4 className="font-heading text-sm font-bold text-slate-900">{mod.title}</h4>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {mod.chapters.map((chap) =>
                      chap.lessons.map((lesson) => (
                        <div key={lesson.id} className="p-3.5 px-4 flex items-center justify-between hover:bg-slate-50/70 transition-colors text-xs">
                          <div className="flex items-center gap-3">
                            {lesson.lessonType === "VIDEO" ? (
                              <PlayCircle className="w-4 h-4 text-brand-600 shrink-0" />
                            ) : lesson.lessonType === "QUIZ" ? (
                              <Award className="w-4 h-4 text-amber-600 shrink-0" />
                            ) : (
                              <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                            )}
                            <span className="font-medium text-slate-800">{lesson.title}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            {lesson.isFreePreview ? (
                              <Badge variant="cyan" size="sm">
                                FREE PREVIEW
                              </Badge>
                            ) : (
                              <Lock className="w-3.5 h-3.5 text-slate-400" />
                            )}
                            {lesson.videoDurationSeconds > 0 && (
                              <span className="text-slate-400 font-mono">
                                {Math.floor(lesson.videoDurationSeconds / 60)} min
                              </span>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Lead Instructor Showcase */}
          {primaryInstructor && (
            <div className="space-y-4">
              <h3 className="font-heading text-lg font-bold text-slate-900">Your Lead Instructor</h3>
              <InstructorCard
                id={primaryInstructor.id}
                name={primaryInstructor.fullName}
                title="Principal SDET Architect & Academy Director"
                bio="14+ years of test engineering experience designing distributed Selenium Grids, Playwright frameworks, and performance testing pipelines for Fortune 500 tech companies."
                avatarUrl={primaryInstructor.avatarUrl}
                rating={4.9}
                totalStudents={1240}
                totalCourses={4}
                consultationFee={1999}
              />
            </div>
          )}

          {/* Related Courses Section */}
          {relatedCourses.length > 0 && (
            <div className="space-y-6 pt-6 border-t border-slate-200">
              <h3 className="font-heading text-lg font-bold text-slate-900">You May Also Be Interested In</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {relatedCourses.map((rc) => {
                  const rcLessons = rc.modules.reduce(
                    (acc, m) => acc + m.chapters.reduce((cAcc, c) => cAcc + c.lessons.length, 0),
                    0
                  );

                  return (
                    <CourseCard
                      key={rc.id}
                      id={rc.id}
                      slug={rc.slug}
                      title={rc.title}
                      subtitle={rc.subtitle}
                      categoryName={rc.category.name}
                      difficultyLevel={rc.difficultyLevel}
                      durationHours={rc.durationHours}
                      totalLessons={rcLessons}
                      price={rc.price}
                      discountPrice={rc.discountPrice}
                      thumbnailUrl={rc.thumbnailUrl}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* =========================================================================
          4. MOBILE STICKY BOTTOM ENROLLMENT BAR
         ========================================================================= */}
      <div className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-surface-border p-3.5 px-4 z-40 lg:hidden shadow-flyout flex items-center justify-between">
        <div>
          <span className="text-[10px] text-slate-400 block font-semibold uppercase">Total Investment</span>
          <span className="font-heading text-lg font-black text-slate-900">
            {formatCurrency(course.discountPrice || course.price)}
          </span>
        </div>
        {isEnrolled || hasVipAccess ? (
          <Link href={`/app/learning/${course.slug}`}>
            <Button variant="glow" size="md" className="font-bold">
              Continue Learning
            </Button>
          </Link>
        ) : (
          <Link href={`/checkout/course/${course.id}`}>
            <Button variant="glow" size="md" className="font-bold">
              Enroll Now
            </Button>
          </Link>
        )}
      </div>

      <Footer />
    </div>
  );
}
