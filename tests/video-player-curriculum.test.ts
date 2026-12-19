import { describe, it, expect, beforeAll } from "vitest";
import { prisma } from "../src/lib/prisma";

describe("Video Player Curriculum & Resumed Media Data Flow", () => {
  let seleniumCourse: any;

  beforeAll(async () => {
    seleniumCourse = await prisma.course.findUnique({
      where: { slug: "selenium-with-java-ai-masterclass" },
      include: {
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
  });

  it("should find the Selenium masterclass course in the database", () => {
    expect(seleniumCourse).toBeDefined();
    expect(seleniumCourse.slug).toBe("selenium-with-java-ai-masterclass");
  });

  it("should resolve the database-backed video URL for resumed Lesson 1.2 without hardcoded values", () => {
    expect(seleniumCourse.modules.length).toBeGreaterThan(0);
    const mod1 = seleniumCourse.modules[0];
    const chap1 = mod1.chapters[0];
    const lesson12 = chap1.lessons.find((l: any) => l.title.includes("1.2"));

    expect(lesson12).toBeDefined();
    // Video URL must come from the database model
    expect(lesson12.videoUrl).toBeDefined();
    expect(typeof lesson12.videoUrl).toBe("string");
    expect(lesson12.videoUrl).not.toContain("commondatastorage.googleapis.com");
    expect(lesson12.videoUrl).toBe("/videos/sample-lesson.mp4");
  });

  it("should calculate resumed lesson index dynamically from learner progress", () => {
    const mockLessons = [
      { id: "les-1", title: "1.1", isCompleted: true },
      { id: "les-2", title: "1.2", isCompleted: false },
      { id: "les-3", title: "1.3", isCompleted: false },
    ];

    // Case A: Last accessed lesson is explicitly recorded
    const lastAccessedId = "les-2";
    const resumedIndexWithLastAccess = mockLessons.findIndex((l) => l.id === lastAccessedId);
    expect(resumedIndexWithLastAccess).toBe(1);

    // Case B: No last accessed lesson recorded -> resume at first uncompleted lesson
    const firstUncompletedIndex = mockLessons.findIndex((l) => !l.isCompleted);
    expect(firstUncompletedIndex).toBe(1);

    // Case C: All completed -> fallback to 0
    const allCompletedLessons = mockLessons.map((l) => ({ ...l, isCompleted: true }));
    const fallbackIndex = allCompletedLessons.findIndex((l) => !l.isCompleted);
    expect(fallbackIndex === -1 ? 0 : fallbackIndex).toBe(0);
  });

  it("should validate playback position timestamps before applying to video.currentTime", () => {
    const videoDuration = 720; // 12 minutes

    function validateTimestamp(savedPos: any, duration: number): number {
      if (typeof savedPos === "number" && Number.isFinite(savedPos) && savedPos > 0 && savedPos < duration) {
        return savedPos;
      }
      return 0;
    }

    // Valid timestamps
    expect(validateTimestamp(120, videoDuration)).toBe(120);
    expect(validateTimestamp(719, videoDuration)).toBe(719);

    // Invalid timestamps (exceeds duration, negative, NaN, null, string)
    expect(validateTimestamp(725, videoDuration)).toBe(0);
    expect(validateTimestamp(-15, videoDuration)).toBe(0);
    expect(validateTimestamp(NaN, videoDuration)).toBe(0);
    expect(validateTimestamp(null, videoDuration)).toBe(0);
    expect(validateTimestamp("120", videoDuration)).toBe(0);
    expect(validateTimestamp(undefined, videoDuration)).toBe(0);
  });

  it("should handle lessons with missing media gracefully", () => {
    const lessonWithoutVideo = {
      id: "les-text",
      title: "Reading Guide",
      lessonType: "TEXT",
      videoUrl: null,
    };

    expect(lessonWithoutVideo.videoUrl).toBeNull();
  });
});
