import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: {
    id: string;
  };
}

export async function GET(req: NextRequest, { params }: RouteParams) {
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

    // 2. Fetch Learning Resource with parent course hierarchy
    const assetId = params.id;
    const resource = await prisma.learningResource.findUnique({
      where: { id: assetId },
      include: {
        lesson: {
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
        },
      },
    });

    if (!resource) {
      return NextResponse.json(
        { success: false, error: { message: "Learning resource not found" } },
        { status: 404 }
      );
    }

    const courseId = resource.lesson.chapter.module.course.id;

    // 3. Enforce Enrollment or Admin Authorization
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, roles: true, isActive: true },
    });

    if (!user || !user.isActive) {
      return NextResponse.json(
        { success: false, error: { message: "Account inactive or not found" } },
        { status: 401 }
      );
    }

    const isAdmin = user.roles.includes("ADMIN") || user.roles.includes("SUPER_ADMIN");
    if (!isAdmin) {
      const enrollment = await prisma.enrollment.findUnique({
        where: {
          userId_courseId: {
            userId: user.id,
            courseId,
          },
        },
      });

      if (!enrollment || enrollment.status === "SUSPENDED") {
        return NextResponse.json(
          { success: false, error: { message: "Access forbidden: Active enrollment required to download course assets" } },
          { status: 403 }
        );
      }
    }

    // 4. Resolve File from Storage / Public Directory
    let relativePath = resource.fileUrl;
    if (relativePath.startsWith("/")) {
      relativePath = relativePath.substring(1);
    }
    const absolutePath = path.join(process.cwd(), "public", relativePath);

    if (!fs.existsSync(absolutePath)) {
      return NextResponse.json(
        { success: false, error: { message: "Asset file is currently unavailable in storage" } },
        { status: 404 }
      );
    }

    const fileBuffer = fs.readFileSync(absolutePath);
    const fileName = path.basename(absolutePath);
    const ext = path.extname(absolutePath).toLowerCase();

    let contentType = "application/octet-stream";
    if (ext === ".pdf") contentType = "application/pdf";
    else if (ext === ".xml") contentType = "application/xml; charset=utf-8";
    else if (ext === ".zip") contentType = "application/zip";
    else if (ext === ".json") contentType = "application/json";

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Content-Length": fileBuffer.length.toString(),
        "Cache-Control": "private, no-cache, no-store, must-revalidate",
      },
    });
  } catch (error: any) {
    console.error("Asset download error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to download asset" } },
      { status: 500 }
    );
  }
}
