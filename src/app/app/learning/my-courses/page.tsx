import React from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty-state";
import { PlayCircle, BookOpen, Clock, Code2, ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { formatDuration } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MyCoursesPage() {
  const cookieStore = cookies();
  const sessionToken = cookieStore.get("ngta_session")?.value;
  let userId: string | null = null;

  if (sessionToken) {
    const payload = verifyToken(sessionToken);
    if (payload) userId = payload.userId;
  }

  // Query enrolled courses for user or fallback to sample learner
  let user = null;
  if (userId) {
    user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        enrollments: {
          include: {
            lessonProgress: true,
            course: {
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
            },
          },
        },
      },
    });
  }

  if (!userId || !user) {
    redirect("/auth/login?redirect=/app/learning/my-courses");
  }

  const enrollments = user?.enrollments || [];

  return (
    <div className="space-y-6 text-left max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Badge variant="brand" size="md" className="mb-2">
              MY CLASSROOM
            </Badge>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              My Enrolled Masterclasses
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Resume active lessons, review completed modules, and download project source code repositories.
            </p>
          </div>

          <Link href="/app/courses">
            <Button variant="outline" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
              Explore More Courses
            </Button>
          </Link>
        </div>

        {enrollments.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="w-8 h-8" />}
            title="No Enrolled Masterclasses Yet"
            description="You are not enrolled in any courses. Browse our directory of high-impact SDET courses to start learning."
            action={{
              label: "Browse Course Catalog",
              href: "/app/courses",
            }}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {enrollments.map((enr) => {
              const course = enr.course;
              const totalLessons = course.modules.reduce(
                (acc, m) => acc + m.chapters.reduce((cAcc, c) => cAcc + c.lessons.length, 0),
                0
              );
              const completedLessonsCount = enr.lessonProgress
                ? enr.lessonProgress.filter((p) => p.isCompleted).length
                : 0;
              const progressPercentage = totalLessons > 0
                ? Math.round((completedLessonsCount / totalLessons) * 100)
                : Math.round(enr.completionPercentage || 0);

              return (
                <Card
                  key={course.id}
                  className="p-0 overflow-hidden border-surface-border bg-white shadow-card flex flex-col justify-between"
                >
                  <div>
                    <div className="relative aspect-video w-full bg-slate-900 overflow-hidden">
                      {course.thumbnailUrl ? (
                        <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-slate-800 text-slate-400">
                          <Code2 className="w-10 h-10 text-cyanAccent-400" />
                        </div>
                      )}
                      <div className="absolute top-3 left-3">
                        <Badge variant="brand" size="sm">
                          {course.category.name}
                        </Badge>
                      </div>
                    </div>

                    <div className="p-5 space-y-4">
                      <h3 className="font-heading text-base font-bold text-slate-900 line-clamp-2">
                        {course.title}
                      </h3>

                      <div className="flex items-center gap-4 text-xs text-slate-500 font-medium">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>{formatDuration(course.durationHours)}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Code2 className="w-3.5 h-3.5 text-slate-400" />
                          <span>{totalLessons} Lessons</span>
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-1">
                        <div className="flex justify-between text-xs text-slate-600 font-semibold">
                          <span>Overall Progress</span>
                          <span>{progressPercentage}%</span>
                        </div>
                        <Progress value={progressPercentage} variant="brand" size="sm" />
                      </div>
                    </div>
                  </div>

                  <div className="p-5 pt-0">
                    <Link href={`/app/learning/${course.slug}`} className="block">
                      <Button variant="glow" size="md" className="w-full font-bold" leftIcon={<PlayCircle className="w-4 h-4" />}>
                        Continue Learning
                      </Button>
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
  );
}
