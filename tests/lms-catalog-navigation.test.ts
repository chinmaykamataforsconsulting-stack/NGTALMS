import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { prisma } from "../src/lib/prisma";

describe("LMS Course Catalog Navigation & Learner Experience", () => {
  const rootDir = path.resolve(__dirname, "..");

  it("should have authenticated learner course directory at src/app/app/courses/page.tsx", () => {
    const learnerCoursesPath = path.join(rootDir, "src/app/app/courses/page.tsx");
    expect(fs.existsSync(learnerCoursesPath)).toBe(true);

    const content = fs.readFileSync(learnerCoursesPath, "utf-8");
    expect(content).toContain("CourseFilterSidebar");
    expect(content).toContain('basePath="/app/courses"');
    expect(content).toContain('href: "/app/courses"');
  });

  it("should keep public courses catalog at src/app/courses/page.tsx intact", () => {
    const publicCoursesPath = path.join(rootDir, "src/app/courses/page.tsx");
    expect(fs.existsSync(publicCoursesPath)).toBe(true);

    const content = fs.readFileSync(publicCoursesPath, "utf-8");
    expect(content).toContain("Navbar");
    expect(content).toContain("Footer");
    expect(content).toContain("CourseFilterSidebar");
  });

  it("should route Dashboard 'Browse Masterclasses' and 'Explore Catalog' to /app/courses", () => {
    const dashboardPath = path.join(rootDir, "src/app/app/dashboard/page.tsx");
    const content = fs.readFileSync(dashboardPath, "utf-8");

    // Both catalog navigation buttons must point to /app/courses
    expect(content).toContain('href="/app/courses"');
    expect(content).not.toMatch(/href="\/courses"/);
  });

  it("should route My Courses 'Explore More Courses' and empty state to /app/courses", () => {
    const myCoursesPath = path.join(rootDir, "src/app/app/learning/my-courses/page.tsx");
    const content = fs.readFileSync(myCoursesPath, "utf-8");

    expect(content).toContain('href="/app/courses"');
    expect(content).toContain('href: "/app/courses"');
    expect(content).not.toMatch(/href="\/courses"/);
    expect(content).not.toMatch(/href:\s*"\/courses"/);
  });

  it("should route Live Sessions empty state to /app/courses", () => {
    const liveSessionsPath = path.join(rootDir, "src/app/app/live-sessions/page.tsx");
    const content = fs.readFileSync(liveSessionsPath, "utf-8");

    expect(content).toContain('href: "/app/courses"');
    expect(content).not.toMatch(/href:\s*"\/courses"/);
  });

  it("should ensure CourseFilterSidebar supports basePath prop and defaults to /courses", () => {
    const filterSidebarPath = path.join(rootDir, "src/components/domain/course-filter-sidebar.tsx");
    const content = fs.readFileSync(filterSidebarPath, "utf-8");

    expect(content).toContain("basePath?: string;");
    expect(content).toContain('basePath = "/courses"');
    expect(content).toContain("${basePath}?");
  });

  it("should query published courses with categories for learner course catalog", async () => {
    const publishedCourses = await prisma.course.findMany({
      where: { status: "PUBLISHED" },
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

    expect(Array.isArray(publishedCourses)).toBe(true);
    expect(publishedCourses.length).toBeGreaterThan(0);

    const categories = await prisma.category.findMany();
    expect(Array.isArray(categories)).toBe(true);
    expect(categories.length).toBeGreaterThan(0);
  });
});
