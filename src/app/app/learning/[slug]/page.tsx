import React from "react";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { ClassroomPlayerClient, LessonItem } from "./player-client";

export const dynamic = "force-dynamic";

interface ClassroomPageProps {
  params: {
    slug: string;
  };
}

export default async function ClassroomPlayerPage({ params }: ClassroomPageProps) {
  // 1. Resolve authenticated user session
  const cookieStore = cookies();
  const sessionCookie = cookieStore.get("ngta_session")?.value;
  let currentUser: { id: string; fullName: string; email: string; avatarUrl?: string | null } | null = null;

  if (sessionCookie) {
    const payload = verifyToken(sessionCookie);
    if (payload?.userId) {
      currentUser = await prisma.user.findUnique({
        where: { id: payload.userId },
        select: { id: true, fullName: true, email: true, avatarUrl: true },
      });
    }
  }

  // 2. Query Course with hierarchical Curriculum from Database
  const course = await prisma.course.findUnique({
    where: { slug: params.slug },
    include: {
      modules: {
        orderBy: { sortOrder: "asc" },
        include: {
          chapters: {
            orderBy: { sortOrder: "asc" },
            include: {
              lessons: {
                orderBy: { sortOrder: "asc" },
                include: {
                  quiz: true,
                  resources: true,
                },
              },
            },
          },
        },
      },
    },
  });

  // 3. Query Enrollment & Lesson Progress Records, Existing Certificate & Notes Count
  let enrollment = null;
  let existingCertificate = null;
  let initialNotesCount = 0;
  const progressMap: Record<string, { isCompleted: boolean; playbackPositionSec: number }> = {};

  if (currentUser && course) {
    const [enrollmentRecord, certRecord, notesCount] = await Promise.all([
      prisma.enrollment.findUnique({
        where: {
          userId_courseId: {
            userId: currentUser.id,
            courseId: course.id,
          },
        },
        include: {
          lessonProgress: true,
        },
      }),
      prisma.certificate.findFirst({
        where: {
          userId: currentUser.id,
          courseId: course.id,
        },
        select: {
          id: true,
          certificateNumber: true,
        },
      }),
      prisma.lessonNote.count({
        where: {
          userId: currentUser.id,
          courseId: course.id,
        },
      }),
    ]);

    enrollment = enrollmentRecord;
    existingCertificate = certRecord;
    initialNotesCount = notesCount;

    if (enrollment?.lessonProgress) {
      for (const p of enrollment.lessonProgress) {
        progressMap[p.lessonId] = {
          isCompleted: p.isCompleted,
          playbackPositionSec: p.playbackPositionSec,
        };
      }
    }
  }

  // 4. Flatten Course Curriculum into Linear Ordered Lesson Items
  const flattenedLessons: LessonItem[] = [];
  if (course && course.modules.length > 0) {
    for (const mod of course.modules) {
      for (const chap of mod.chapters) {
        for (const les of chap.lessons) {
          const prog = progressMap[les.id];
          flattenedLessons.push({
            id: les.id,
            moduleId: mod.id,
            moduleTitle: mod.title,
            chapterTitle: chap.title,
            title: les.title,
            duration: les.videoDurationSeconds ? `${Math.round(les.videoDurationSeconds / 60)} min` : "12 min",
            durationSeconds: les.videoDurationSeconds || 720,
            lessonType: (les.lessonType as any) || "VIDEO",
            videoUrl: les.videoUrl || undefined,
            videoSources: [{ quality: "Auto", url: les.videoUrl || "/videos/sample-lesson.mp4" }],
            subtitleUrl: "/subtitles/sample-lesson-en.vtt",
            summary: les.contentBody || "",
            codeSnippet: les.contentBody?.includes("public class") || les.contentBody?.includes("<dependency>") ? les.contentBody : undefined,
            quizId: les.quiz?.id || undefined,
            isCompleted: prog?.isCompleted || false,
            savedPlaybackPosition: prog?.playbackPositionSec || 0,
            resources: (les.resources || []).map((r) => ({
              id: r.id,
              title: r.title,
              resourceType: r.resourceType,
              fileUrl: r.fileUrl,
              fileSizeBytes: r.fileSizeBytes,
            })),
          });
        }
      }
    }
  }

  // 5. Fallback curriculum if database has no seeded modules for slug
  const fallbackLessons: LessonItem[] = [
    {
      id: "lesson-1-1",
      moduleTitle: "Module 1 • Foundations & Modern Java for Automation",
      title: "1.1: Setting Up JDK 21 & Maven Build Pipeline",
      duration: "12 min",
      durationSeconds: 720,
      lessonType: "VIDEO",
      videoUrl: "/videos/sample-lesson.mp4",
      videoSources: [{ quality: "Auto", url: "/videos/sample-lesson.mp4" }],
      subtitleUrl: "/subtitles/sample-lesson-en.vtt",
      summary:
        "Learn how to configure modern Java 21 LTS with Maven dependencies including Selenium 4.22, TestNG 7.10, and WebDriverManager for automatic binary resolution.",
      codeSnippet: `<dependency>\n    <groupId>org.seleniumhq.selenium</groupId>\n    <artifactId>selenium-java</artifactId>\n    <version>4.22.0</version>\n</dependency>`,
      isCompleted: true,
      savedPlaybackPosition: 0,
      resources: [
        {
          id: "res-pom",
          title: "Maven pom.xml with Selenium 4 & TestNG 7",
          resourceType: "CODE_ZIP",
          fileUrl: "/downloads/pom-selenium4-testng.xml",
          fileSizeBytes: 4200,
        },
      ],
    },
    {
      id: "lesson-1-2",
      moduleTitle: "Module 1 • Foundations & Modern Java for Automation",
      title: "1.2: WebDriver Architecture & Browser Initialization",
      duration: "16 min",
      durationSeconds: 980,
      lessonType: "VIDEO",
      videoUrl: "/videos/sample-lesson.mp4",
      videoSources: [{ quality: "Auto", url: "/videos/sample-lesson.mp4" }],
      subtitleUrl: "/subtitles/sample-lesson-en.vtt",
      summary:
        "Dismantle the classic singleton WebDriver pitfall and establish a robust, thread-safe parallel architecture utilizing ThreadLocal<WebDriver>.",
      codeSnippet: `public class DriverFactory {\n    private static ThreadLocal<WebDriver> driverThreadLocal = new ThreadLocal<>();\n\n    public static WebDriver getDriver() {\n        return driverThreadLocal.get();\n    }\n\n    public static void setDriver(WebDriver driver) {\n        driverThreadLocal.set(driver);\n    }\n\n    public static void quitDriver() {\n        if (driverThreadLocal.get() != null) {\n            driverThreadLocal.get().quit();\n            driverThreadLocal.remove();\n        }\n    }\n}`,
      isCompleted: false,
      savedPlaybackPosition: 0,
      resources: [
        {
          id: "res-cheatsheet",
          title: "WebDriver ThreadLocal Architecture Cheatsheet",
          resourceType: "PDF_GUIDE",
          fileUrl: "/downloads/selenium-threadlocal-cheatsheet.pdf",
          fileSizeBytes: 1800000,
        },
      ],
    },
    {
      id: "lesson-1-3",
      moduleTitle: "Module 1 • Foundations & Modern Java for Automation",
      title: "1.3: Selenium 4 Architecture & Thread Safety Quiz",
      duration: "10 min",
      durationSeconds: 600,
      lessonType: "QUIZ",
      quizId: "demo-quiz",
      summary: "Pass the module quiz with 70%+ score to test your comprehension and earn verifiable accreditation.",
      isCompleted: false,
      savedPlaybackPosition: 0,
      resources: [],
    },
  ];

  const finalLessons = flattenedLessons.length > 0 ? flattenedLessons : fallbackLessons;

  // 6. Calculate Resumed Lesson Index
  let initialIndex = 0;
  if (enrollment?.lastAccessedLessonId) {
    const idx = finalLessons.findIndex((l) => l.id === enrollment.lastAccessedLessonId);
    if (idx !== -1) initialIndex = idx;
  } else {
    // Resume at the first uncompleted lesson
    const firstUncompleted = finalLessons.findIndex((l) => !l.isCompleted);
    if (firstUncompleted !== -1) {
      initialIndex = firstUncompleted;
    }
  }

  return (
    <ClassroomPlayerClient
      courseId={course?.id}
      courseSlug={params.slug}
      courseTitle={course?.title || "Selenium with Java - AI Integrated Masterclass"}
      lessons={finalLessons}
      initialLessonIndex={initialIndex}
      initialCertificate={existingCertificate ? { id: existingCertificate.id, certificateNumber: existingCertificate.certificateNumber } : null}
      initialNotesCount={initialNotesCount}
      user={currentUser}
    />
  );
}
