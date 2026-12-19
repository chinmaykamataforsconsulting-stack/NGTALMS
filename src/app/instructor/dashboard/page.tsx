import React from "react";
import Link from "next/link";
import { InstructorLayout } from "@/components/layout/instructor-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Users, Star, Award, BookOpen, Clock, ArrowRight, CheckCircle2, PlayCircle } from "lucide-react";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function InstructorDashboard() {
  const courses = await prisma.course.findMany({
    include: {
      category: true,
      enrollments: true,
      modules: true,
    },
  });

  return (
    <InstructorLayout>
      <div className="space-y-8 text-left">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Instructor Studio Overview
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Manage your published courses, student grading queue, and upcoming live coaching webinars.
            </p>
          </div>
          <Link href="/courses">
            <Button variant="primary" size="sm">
              Create New Masterclass
            </Button>
          </Link>
        </div>

        {/* Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="p-5 border-slate-200 bg-white space-y-2">
            <div className="text-xs text-slate-500 font-semibold flex items-center justify-between">
              <span>Active Students</span>
              <Users className="w-4 h-4 text-brand-600" />
            </div>
            <div className="font-heading text-2xl font-black text-slate-900">1,240</div>
            <div className="text-[11px] text-emerald-600 font-bold">+18% this month</div>
          </Card>

          <Card className="p-5 border-slate-200 bg-white space-y-2">
            <div className="text-xs text-slate-500 font-semibold flex items-center justify-between">
              <span>Average Student Rating</span>
              <Star className="w-4 h-4 text-amber-500" />
            </div>
            <div className="font-heading text-2xl font-black text-slate-900">4.92 / 5.0</div>
            <div className="text-[11px] text-slate-400">420 Verified Reviews</div>
          </Card>

          <Card className="p-5 border-slate-200 bg-white space-y-2">
            <div className="text-xs text-slate-500 font-semibold flex items-center justify-between">
              <span>Pending Submissions</span>
              <CheckCircle2 className="w-4 h-4 text-cyanAccent-600" />
            </div>
            <div className="font-heading text-2xl font-black text-slate-900">4 Tasks</div>
            <div className="text-[11px] text-slate-400">Average review SLA: 24h</div>
          </Card>

          <Card className="p-5 border-slate-200 bg-white space-y-2">
            <div className="text-xs text-slate-500 font-semibold flex items-center justify-between">
              <span>Graduated SDETs</span>
              <Award className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="font-heading text-2xl font-black text-slate-900">318</div>
            <div className="text-[11px] text-emerald-600 font-bold">Certificates Issued</div>
          </Card>
        </div>

        {/* Taught Courses List */}
        <Card className="p-6 border-slate-200 bg-white space-y-4">
          <h3 className="font-heading text-base font-bold text-slate-900">My Masterclasses & Curricula</h3>
          <div className="divide-y divide-slate-100">
            {courses.map((course) => (
              <div key={course.id} className="py-4 flex items-center justify-between text-xs">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-brand-50 rounded-xl text-brand-600">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">{course.title}</h4>
                    <p className="text-slate-500">
                      {course.modules.length} Modules • {course.difficultyLevel} • {course.status}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Badge variant="success" size="sm">
                    {course.status}
                  </Badge>
                  <Link href={`/courses/${course.slug}`}>
                    <Button variant="outline" size="sm">
                      View Syllabus
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </InstructorLayout>
  );
}
