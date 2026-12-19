import { describe, it, expect } from "vitest";
import { CourseAuthoringService } from "../src/lib/services/course-authoring.service";
import { prisma } from "../src/lib/prisma";

describe("Instructor Course Builder & Authoring Lifecycle", () => {
  it("should create a new draft masterclass with default module and lesson", async () => {
    // 1. Resolve or create instructor
    let instructor = await prisma.user.findFirst({
      where: { email: "instructor@nextgentestingacademy.com" },
    });

    if (!instructor) {
      instructor = await prisma.user.create({
        data: {
          email: "instructor.test@nextgentestingacademy.com",
          fullName: "Test Instructor",
          passwordHash: "hash123",
          roles: "INSTRUCTOR",
        },
      });
    }

    let category = await prisma.category.findFirst();
    if (!category) {
      category = await prisma.category.create({
        data: {
          name: "Test Automation Track",
          slug: "test-automation-track",
        },
      });
    }

    // 2. Create Course Draft
    const newCourse = await CourseAuthoringService.createCourse({
      instructorUserId: instructor.id,
      title: "Playwright Automation Testing Bootcamp",
      description: "Complete hands-on end-to-end framework architecture with TypeScript.",
      categoryId: category.id,
      price: 5999,
      discountPrice: 1999,
      durationHours: 25,
      difficultyLevel: "INTERMEDIATE",
    });

    expect(newCourse).toBeDefined();
    expect(newCourse.status).toBe("DRAFT");
    expect(newCourse.title).toBe("Playwright Automation Testing Bootcamp");

    // 3. Add Additional Module
    const newModule = await CourseAuthoringService.addModule({
      courseId: newCourse.id,
      instructorUserId: instructor.id,
      title: "Module 2: Advanced Locators & Page Object Model",
    });

    expect(newModule).toBeDefined();
    expect(newModule.title).toContain("Module 2");

    // 4. Validate Course Completeness
    const validation = await CourseAuthoringService.validateCourse(newCourse.id, instructor.id);
    expect(validation).toBeDefined();
    expect(validation.isValid).toBe(true);
    expect(validation.totalModules).toBeGreaterThanOrEqual(2);

    // 5. Publish Course to Storefront
    const published = await CourseAuthoringService.publishCourse(newCourse.id, instructor.id);
    expect(published.success).toBe(true);
    expect(published.course.status).toBe("PUBLISHED");
  });

  it("should prevent unauthorized users from modifying another instructor's course (IDOR prevention)", async () => {
    let attacker = await prisma.user.findFirst({
      where: { email: "learner@nextgentestingacademy.com" },
    });

    if (!attacker) {
      attacker = await prisma.user.create({
        data: {
          email: "attacker@nextgentestingacademy.com",
          fullName: "Attacker User",
          passwordHash: "hash123",
          roles: "LEARNER",
        },
      });
    }

    const course = await prisma.course.findFirst({
      where: { status: "PUBLISHED" },
    });

    if (course && attacker) {
      await expect(
        CourseAuthoringService.addModule({
          courseId: course.id,
          instructorUserId: attacker.id,
          title: "Malicious Module Injection",
        })
      ).rejects.toThrow(/Unauthorized/);
    }
  });
});
