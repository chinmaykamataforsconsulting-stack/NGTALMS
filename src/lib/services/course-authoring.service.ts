import { prisma } from "@/lib/prisma";

export interface CreateCourseInput {
  instructorUserId: string;
  title: string;
  subtitle?: string;
  description: string;
  categoryId: string;
  difficultyLevel?: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "ALL_LEVELS";
  price: number;
  discountPrice?: number;
  durationHours?: number;
  learningOutcomes?: string[];
  prerequisites?: string[];
  targetAudience?: string[];
  thumbnailUrl?: string;
  trailerVideoUrl?: string;
}

export interface AddModuleInput {
  courseId: string;
  instructorUserId: string;
  title: string;
  description?: string;
  sortOrder?: number;
}

export interface AddLessonInput {
  chapterId: string;
  instructorUserId: string;
  title: string;
  lessonType?: "VIDEO" | "TEXT" | "QUIZ" | "PDF" | "ASSIGNMENT";
  videoUrl?: string;
  videoDurationSeconds?: number;
  contentBody?: string;
  isFreePreview?: boolean;
  sortOrder?: number;
}

export class CourseAuthoringService {
  /**
   * Generates a URL-friendly slug from title
   */
  static slugify(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  /**
   * Verifies if a user is authorized to manage a given course (Instructor or Admin).
   */
  static async verifyCourseAuthorization(courseId: string, userId: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, roles: true },
    });

    if (!user) return false;
    const roles = user.roles.split(",").map((r) => r.trim());
    if (roles.includes("SUPER_ADMIN") || roles.includes("ADMIN")) {
      return true;
    }

    const instructorCourse = await prisma.courseInstructor.findUnique({
      where: {
        courseId_userId: {
          courseId,
          userId,
        },
      },
    });

    return Boolean(instructorCourse);
  }

  /**
   * Creates a new course in DRAFT status.
   */
  static async createCourse(input: CreateCourseInput) {
    const baseSlug = this.slugify(input.title);
    const existing = await prisma.course.findUnique({ where: { slug: baseSlug } });
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    return await prisma.$transaction(async (tx) => {
      const course = await tx.course.create({
        data: {
          title: input.title.trim(),
          slug,
          subtitle: input.subtitle?.trim() || null,
          description: input.description.trim(),
          categoryId: input.categoryId,
          difficultyLevel: input.difficultyLevel || "INTERMEDIATE",
          price: input.price,
          discountPrice: input.discountPrice || null,
          durationHours: input.durationHours || 10.0,
          status: "DRAFT",
          learningOutcomes: JSON.stringify(input.learningOutcomes || []),
          prerequisites: JSON.stringify(input.prerequisites || []),
          targetAudience: JSON.stringify(input.targetAudience || []),
          thumbnailUrl: input.thumbnailUrl || null,
          trailerVideoUrl: input.trailerVideoUrl || null,
        },
      });

      // Link primary instructor
      await tx.courseInstructor.create({
        data: {
          courseId: course.id,
          userId: input.instructorUserId,
          isPrimary: true,
          revenueSharePct: 80.0,
        },
      });

      // Create initial module & chapter for convenience
      const initialModule = await tx.module.create({
        data: {
          courseId: course.id,
          title: "Module 1: Foundations & Architecture",
          sortOrder: 1,
        },
      });

      const initialChapter = await tx.chapter.create({
        data: {
          moduleId: initialModule.id,
          title: "Chapter 1: Getting Started",
          sortOrder: 1,
        },
      });

      await tx.lesson.create({
        data: {
          chapterId: initialChapter.id,
          title: "Lesson 1.1: Course Overview & Learning Objectives",
          lessonType: "VIDEO",
          sortOrder: 1,
          isFreePreview: true,
          videoDurationSeconds: 600,
        },
      });

      return course;
    });
  }

  /**
   * Adds a new Module to an existing Course.
   */
  static async addModule(input: AddModuleInput) {
    const isAuth = await this.verifyCourseAuthorization(input.courseId, input.instructorUserId);
    if (!isAuth) {
      throw new Error("Unauthorized: You do not have permission to modify this course.");
    }

    const currentCount = await prisma.module.count({
      where: { courseId: input.courseId },
    });

    const newModule = await prisma.module.create({
      data: {
        courseId: input.courseId,
        title: input.title.trim(),
        description: input.description?.trim() || null,
        sortOrder: input.sortOrder || currentCount + 1,
      },
    });

    // Create a default chapter inside the module
    await prisma.chapter.create({
      data: {
        moduleId: newModule.id,
        title: "Chapter 1: Core Concepts",
        sortOrder: 1,
      },
    });

    return newModule;
  }

  /**
   * Adds a new Lesson to a Chapter.
   */
  static async addLesson(input: AddLessonInput) {
    const chapter = await prisma.chapter.findUnique({
      where: { id: input.chapterId },
      include: { module: true },
    });

    if (!chapter) {
      throw new Error("Chapter not found.");
    }

    const isAuth = await this.verifyCourseAuthorization(chapter.module.courseId, input.instructorUserId);
    if (!isAuth) {
      throw new Error("Unauthorized: You do not have permission to add lessons to this course.");
    }

    const currentCount = await prisma.lesson.count({
      where: { chapterId: input.chapterId },
    });

    return await prisma.lesson.create({
      data: {
        chapterId: input.chapterId,
        title: input.title.trim(),
        lessonType: input.lessonType || "VIDEO",
        videoUrl: input.videoUrl || null,
        videoDurationSeconds: input.videoDurationSeconds || 0,
        contentBody: input.contentBody || null,
        isFreePreview: Boolean(input.isFreePreview),
        sortOrder: input.sortOrder || currentCount + 1,
      },
    });
  }

  /**
   * Pre-flight course validation assessing curriculum completeness and metadata.
   */
  static async validateCourse(courseId: string, instructorUserId: string) {
    const isAuth = await this.verifyCourseAuthorization(courseId, instructorUserId);
    if (!isAuth) {
      throw new Error("Unauthorized: Access denied to course validation.");
    }

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        category: true,
        instructors: true,
        modules: {
          include: {
            chapters: {
              include: { lessons: true },
            },
          },
        },
      },
    });

    if (!course) {
      throw new Error("Course not found for validation.");
    }

    const errors: string[] = [];

    if (!course.title || course.title.length < 5) {
      errors.push("Course title must be at least 5 characters long.");
    }
    if (!course.description || course.description.length < 20) {
      errors.push("Course description must be at least 20 characters long.");
    }
    if (!course.categoryId) {
      errors.push("A valid specialization category must be selected.");
    }
    if (course.price <= 0) {
      errors.push("Course pricing must be configured (greater than 0).");
    }
    if (course.modules.length === 0) {
      errors.push("Course must contain at least 1 module.");
    }

    let totalLessons = 0;
    for (const mod of course.modules) {
      for (const chap of mod.chapters) {
        totalLessons += chap.lessons.length;
      }
    }

    if (totalLessons === 0) {
      errors.push("Course must contain at least 1 lesson before publishing.");
    }

    return {
      isValid: errors.length === 0,
      errors,
      totalModules: course.modules.length,
      totalLessons,
      course,
    };
  }

  /**
   * Publishes a course after passing pre-flight validation.
   */
  static async publishCourse(courseId: string, instructorUserId: string) {
    const validation = await this.validateCourse(courseId, instructorUserId);
    if (!validation.isValid) {
      throw new Error(`Course cannot be published due to validation errors: ${validation.errors.join(", ")}`);
    }

    const updated = await prisma.course.update({
      where: { id: courseId },
      data: {
        status: "PUBLISHED",
        updatedAt: new Date(),
      },
    });

    return {
      success: true,
      course: updated,
      message: `Masterclass "${updated.title}" is now LIVE on the NGTA public storefront!`,
    };
  }
}
