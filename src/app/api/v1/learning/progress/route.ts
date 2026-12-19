import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { GamificationService } from "@/lib/services/gamification.service";
import { CourseCompletionService } from "@/lib/services/course-completion.service";
import { CertificateService } from "@/lib/services/certificate.service";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    // 1. Enforce Authentication
    const sessionCookie = req.cookies.get("ngta_session")?.value;
    const authHeader = req.headers.get("authorization");
    const token = sessionCookie || (authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : null);

    if (!token) {
      return NextResponse.json(
        { success: false, error: { message: "Authentication required" } },
        { status: 401 }
      );
    }

    const payload = verifyToken(token);
    if (!payload?.userId) {
      return NextResponse.json(
        { success: false, error: { message: "Invalid or expired session token" } },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { lessonId, playbackPositionSec, durationSec, ended } = body;

    if (!lessonId || playbackPositionSec === undefined) {
      return NextResponse.json(
        { success: false, error: { message: "lessonId and playbackPositionSec are required" } },
        { status: 400 }
      );
    }

    // 2. Fetch Lesson and Parent Course
    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
      include: {
        chapter: {
          include: {
            module: {
              include: {
                course: true,
              },
            },
          },
        },
      },
    });

    if (!lesson) {
      return NextResponse.json(
        { success: false, error: { message: "Lesson not found" } },
        { status: 404 }
      );
    }

    const courseId = lesson.chapter.module.course.id;

    // 3. Verify Active Enrollment for User
    let enrollment = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId: payload.userId,
          courseId,
        },
      },
    });

    if (!enrollment) {
      // Check if user is an ADMIN or auto-enroll for demonstration if allowed
      const user = await prisma.user.findUnique({ where: { id: payload.userId } });
      if (user?.roles.includes("ADMIN") || user?.roles.includes("SUPER_ADMIN")) {
        enrollment = await prisma.enrollment.create({
          data: {
            userId: payload.userId,
            courseId,
            enrollmentType: "ADMIN_GRANT",
            status: "ACTIVE",
          },
        });
      } else {
        return NextResponse.json(
          { success: false, error: { message: "Active enrollment required to save progress" } },
          { status: 403 }
        );
      }
    }

    // 4. Server-Side Progress & Duration Validation
    const cleanPosition = Math.max(0, Math.floor(Number(playbackPositionSec) || 0));
    const authoritativeDuration = lesson.videoDurationSeconds > 0
      ? lesson.videoDurationSeconds
      : Math.max(1, Math.floor(Number(durationSec) || 1));

    // Cap playback position at video duration
    const boundedPosition = Math.min(cleanPosition, authoritativeDuration);

    // 90% threshold rule or video ended event
    const watchRatio = authoritativeDuration > 0 ? boundedPosition / authoritativeDuration : 0;
    const meetsThreshold = watchRatio >= 0.9 || Boolean(ended);

    // 5. Query Existing Progress (Replaying a completed lesson must NOT un-complete it)
    const existingProgress = await prisma.lessonProgress.findUnique({
      where: {
        enrollmentId_lessonId: {
          enrollmentId: enrollment.id,
          lessonId,
        },
      },
    });

    const wasCompleted = existingProgress?.isCompleted || false;
    const isCompleted = wasCompleted || meetsThreshold;

    // 6. Persist LessonProgress Record
    const progressRecord = await prisma.lessonProgress.upsert({
      where: {
        enrollmentId_lessonId: {
          enrollmentId: enrollment.id,
          lessonId,
        },
      },
      update: {
        playbackPositionSec: boundedPosition,
        timeSpentSec: Math.max(existingProgress?.timeSpentSec || 0, boundedPosition),
        isCompleted,
        completedAt: isCompleted ? (existingProgress?.completedAt || new Date()) : null,
      },
      create: {
        enrollmentId: enrollment.id,
        lessonId,
        playbackPositionSec: boundedPosition,
        timeSpentSec: boundedPosition,
        isCompleted,
        completedAt: isCompleted ? new Date() : null,
      },
    });

    // 7. Award XP Idempotently if newly completed
    let xpAwarded = false;
    if (!wasCompleted && isCompleted) {
      await GamificationService.awardXP({
        userId: payload.userId,
        activityType: "LESSON_COMPLETE",
        points: 25,
        description: `Completed lesson: ${lesson.title}`,
        entityId: lesson.id,
      });
      xpAwarded = true;
    }

    // 8. Update Last Accessed Lesson on Enrollment
    await prisma.enrollment.update({
      where: { id: enrollment.id },
      data: {
        lastAccessedLessonId: lessonId,
      },
    });

    // 9. Authoritatively Recalculate Course Progress
    const completionStatus = await CourseCompletionService.evaluate(payload.userId, courseId);

    // 10. Check Certificate Eligibility & Issue Idempotently if Course is 100% Completed
    let certificateInfo = null;
    if (completionStatus.isComplete) {
      const eligibility = await CertificateService.evaluateEligibility(payload.userId, courseId);
      if (eligibility.isEligible) {
        const certRecord = await CertificateService.issueCertificate(payload.userId, courseId);
        certificateInfo = {
          id: certRecord.id,
          certificateNumber: certRecord.certificateNumber,
        };
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        lessonId,
        isCompleted: progressRecord.isCompleted,
        playbackPositionSec: progressRecord.playbackPositionSec,
        xpAwarded,
        courseProgress: completionStatus,
        certificate: certificateInfo,
      },
    });
  } catch (error: any) {
    console.error("Save learning progress error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to save learning progress" } },
      { status: 500 }
    );
  }
}
