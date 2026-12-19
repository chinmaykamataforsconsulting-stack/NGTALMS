import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";
import { CourseCard } from "@/components/domain/course-card";
import { CourseFilterSidebar } from "@/components/domain/course-filter-sidebar";
import { EmptyState } from "@/components/ui/empty-state";
import { BookOpen } from "lucide-react";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

interface CoursesPageProps {
  searchParams: {
    category?: string;
    level?: string;
    q?: string;
    sort?: string;
  };
}

export default async function CoursesPage({ searchParams }: CoursesPageProps) {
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
    <div className="flex flex-col min-h-screen bg-surface-bg text-slate-900">
      <Navbar />

      {/* Catalog Header Banner */}
      <div className="bg-white border-b border-surface-border py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-left space-y-6">
          <div>
            <Badge variant="brand" size="md" className="mb-2">
              COURSE DIRECTORY
            </Badge>
            <h1 className="font-heading text-3xl font-extrabold text-slate-900 tracking-tight">
              Enterprise SDET & QA Masterclasses
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
              Production-grade test automation frameworks, continuous testing, performance engineering, and AI test generation.
            </p>
          </div>

          {/* Interactive Search & Multi-Dimensional Filters */}
          <CourseFilterSidebar
            categories={categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug }))}
            totalCoursesCount={courses.length}
          />
        </div>
      </div>

      {/* Courses Grid Stage */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
        {courses.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="w-8 h-8" />}
            title="No Masterclasses Found"
            description="No courses match your current search query or filter combination. Try adjusting your parameters or resetting filters."
            action={{
              label: "Reset All Filters",
              href: "/courses",
            }}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 text-left">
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
      </main>

      <Footer />
    </div>
  );
}
