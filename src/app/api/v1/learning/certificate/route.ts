import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { CourseCompletionService } from "@/lib/services/course-completion.service";
import { CertificateService } from "@/lib/services/certificate.service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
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

    const { searchParams } = new URL(req.url);
    const courseId = searchParams.get("courseId");
    const courseSlug = searchParams.get("slug");

    if (!courseId && !courseSlug) {
      return NextResponse.json(
        { success: false, error: { message: "courseId or slug parameter is required" } },
        { status: 400 }
      );
    }

    // Resolve course
    const course = await prisma.course.findFirst({
      where: {
        OR: [
          courseId ? { id: courseId } : undefined,
          courseSlug ? { slug: courseSlug } : undefined,
        ].filter(Boolean) as any,
      },
      select: { id: true, title: true },
    });

    if (!course) {
      return NextResponse.json(
        { success: false, error: { message: "Course not found" } },
        { status: 404 }
      );
    }

    // 2. Query Existing Certificate (Fast path / Idempotent)
    const existingCert = await prisma.certificate.findFirst({
      where: {
        userId: payload.userId,
        courseId: course.id,
      },
      select: {
        id: true,
        certificateNumber: true,
      },
    });

    if (existingCert) {
      return NextResponse.json({
        success: true,
        data: {
          isCourseComplete: true,
          certificateAvailable: true,
          certificateId: existingCert.id,
          certificateNumber: existingCert.certificateNumber,
        },
      });
    }

    // 3. Evaluate Course Completion Status
    const completion = await CourseCompletionService.evaluate(payload.userId, course.id);

    if (!completion.isComplete) {
      return NextResponse.json({
        success: true,
        data: {
          isCourseComplete: false,
          certificateAvailable: false,
          progressPercentage: completion.progressPercentage,
        },
      });
    }

    // 4. Evaluate Eligibility & Issue Certificate Idempotently
    const eligibility = await CertificateService.evaluateEligibility(payload.userId, course.id);

    if (eligibility.isEligible) {
      const issuedCert = await CertificateService.issueCertificate(payload.userId, course.id);
      return NextResponse.json({
        success: true,
        data: {
          isCourseComplete: true,
          certificateAvailable: true,
          certificateId: issuedCert.id,
          certificateNumber: issuedCert.certificateNumber,
        },
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        isCourseComplete: true,
        certificateAvailable: false,
        reason: eligibility.reason || "Certificate eligibility verification pending.",
      },
    });
  } catch (error: any) {
    console.error("Get learning certificate status error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to retrieve certificate status" } },
      { status: 500 }
    );
  }
}
