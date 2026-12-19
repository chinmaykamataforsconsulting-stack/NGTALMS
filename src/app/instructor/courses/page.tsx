import React from "react";
import Link from "next/link";
import { InstructorLayout } from "@/components/layout/instructor-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Plus, Sparkles, Edit3, Eye, CheckCircle2, AlertCircle, Clock, ChevronRight } from "lucide-react";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function InstructorCoursesPage() {
  const courses = await prisma.course.findMany({
    include: {
      category: true,
      modules: {
        include: {
          chapters: {
            include: { lessons: true },
          },
        },
      },
      enrollments: true,
    },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <InstructorLayout>
      <div className="space-y-8 text-left">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Masterclass Curriculum Studio
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Create, configure, and publish technical automation syllabi, hands-on lab environments, and certification exams.
            </p>
          </div>

          <Link href="/instructor/courses/new/builder">
            <Button variant="glow" size="md" leftIcon={<Plus className="w-4 h-4" />}>
              Create New Masterclass
            </Button>
          </Link>
        </div>

        {/* Masterclass Table / Grid */}
        <div className="space-y-4">
          {courses.map((course) => {
            let totalLessons = 0;
            for (const mod of course.modules) {
              for (const chap of mod.chapters) {
                totalLessons += chap.lessons.length;
              }
            }

            const isPublished = course.status === "PUBLISHED";

            return (
              <Card
                key={course.id}
                className="p-6 border-slate-200 bg-white hover:border-brand-300 transition-all shadow-subtle hover:shadow-card flex flex-col md:flex-row md:items-center justify-between gap-6"
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`p-3.5 rounded-2xl shrink-0 ${
                      isPublished ? "bg-brand-50 text-brand-600" : "bg-amber-50 text-amber-600"
                    }`}
                  >
                    <BookOpen className="w-6 h-6" />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <Badge variant={isPublished ? "success" : "warning"} size="sm">
                        {course.status}
                      </Badge>
                      <span className="text-xs text-slate-400 font-medium">
                        {course.category?.name || "Test Automation"} • {course.difficultyLevel}
                      </span>
                    </div>

                    <h3 className="font-heading text-base sm:text-lg font-bold text-slate-900">
                      {course.title}
                    </h3>

                    <p className="text-xs text-slate-500 line-clamp-1 max-w-2xl">
                      {course.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
                      <span className="font-semibold text-slate-700">
                        {course.modules.length} Modules
                      </span>
                      <span>•</span>
                      <span>{totalLessons} Lessons</span>
                      <span>•</span>
                      <span>{course.enrollments.length} Active Learners</span>
                      <span>•</span>
                      <span className="font-mono font-bold text-brand-700">₹{course.price.toLocaleString("en-IN")}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-end md:self-center">
                  <Link href={`/courses/${course.slug}`}>
                    <Button variant="ghost" size="sm" leftIcon={<Eye className="w-4 h-4" />}>
                      Preview
                    </Button>
                  </Link>

                  <Link href={`/instructor/courses/${course.id}/builder`}>
                    <Button
                      variant={isPublished ? "outline" : "primary"}
                      size="sm"
                      leftIcon={<Edit3 className="w-4 h-4" />}
                      rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
                    >
                      {isPublished ? "Edit Syllabus" : "Continue Builder"}
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </InstructorLayout>
  );
}
