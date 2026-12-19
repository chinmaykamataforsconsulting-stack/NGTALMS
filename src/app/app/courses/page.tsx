import React from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { CourseCard } from "@/components/domain/course-card";
import { CourseFilterSidebar } from "@/components/domain/course-filter-sidebar";
import { EmptyState } from "@/components/ui/empty-state";
import { BookOpen } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

interface LearnerCoursesPageProps {
  searchParams: {
    category?: string;
    level?: string;
    q?: string;
    sort?: string;
  };
}

export default async function LearnerCoursesPage({ searchParams }: LearnerCoursesPageProps) {
  const cookieStore = cookies();
  const sessionToken = cookieStore.get("ngta_session")?.value;
  const payload = sessionToken ? verifyToken(sessionToken) : null;
  if (!payload?.userId) {
    redirect("/auth/login?redirect=/app/courses");
  }
  const categoryFilter = searchParams.category;
  const levelFilter = searchParams.level;
  const searchQuery = searchParams.q;
  const sortOption = searchParams.sort || "recommended";

  const whereClause: any = { status: "PUBLISHED" };
  if (categoryFilter) {
    whereClause.category = { slug: categoryFilter };
  }
  if (levelFilter) {
    whereClause.difficultyLevel = levelFilter;
  }
  if (searchQuery) {
    whereClause.OR = [
      { title: { contains: searchQuery } },
      { description: { contains: searchQuery } },
      { subtitle: { contains: searchQuery } },
    ];
  }

  let orderByClause: any = { createdAt: "desc" };
  if (sortOption === "newest") {
    orderByClause = { createdAt: "desc" };
  } else if (sortOption === "price-low") {
    orderByClause = { price: "asc" };
  } else if (sortOption === "price-high") {
    orderByClause = { price: "desc" };
  } else if (sortOption === "recommended") {
    orderByClause = { isFeatured: "desc" };
  }

  const courses = await prisma.course.findMany({
    where: whereClause,
    orderBy: orderByClause,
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

  const categories = await prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
  });

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Catalog Header Banner inside Learner Shell */}
      <div className="bg-white border border-surface-border rounded-2xl p-6 sm:p-8 shadow-subtle text-left space-y-6">
        <div>
          <Badge variant="brand" size="md" className="mb-2">
            COURSE DIRECTORY
          </Badge>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Enterprise SDET & QA Masterclasses
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Production-grade test automation frameworks, continuous testing, performance engineering, and AI test generation.
          </p>
        </div>

        {/* Interactive Search & Multi-Dimensional Filters pointing to /app/courses */}
        <CourseFilterSidebar
          categories={categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug }))}
          totalCoursesCount={courses.length}
          basePath="/app/courses"
        />
      </div>

      {/* Courses Grid Stage */}
      <div className="w-full text-left">
        {courses.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="w-8 h-8" />}
            title="No Masterclasses Found"
            description="No courses match your current search query or filter combination. Try adjusting your parameters or resetting filters."
            action={{
              label: "Reset All Filters",
              href: "/app/courses",
            }}
          />
        ) : (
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
        )}
      </div>
    </div>
  );
}
