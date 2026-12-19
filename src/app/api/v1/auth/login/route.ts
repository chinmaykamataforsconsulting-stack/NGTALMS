import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { comparePassword, generateToken, recordSecurityAudit } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: { message: "Email and password are required" } },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (!user) {
      await recordSecurityAudit({
        action: "LOGIN_FAILED",
        entity: "User",
        actor: "ANONYMOUS",
        metadata: { attemptedEmail: email.toLowerCase().trim(), reason: "USER_NOT_FOUND" },
      });

      return NextResponse.json(
        { success: false, error: { message: "Invalid email or password" } },
        { status: 401 }
      );
    }

    // Check account status
    if (!user.isActive) {
      await recordSecurityAudit({
        userId: user.id,
        action: "LOGIN_BLOCKED_SUSPENDED",
        entity: "User",
        actor: "ANONYMOUS",
        metadata: { email: user.email },
      });

      return NextResponse.json(
        {
          success: false,
          error: { message: "Your account has been suspended or deactivated. Please contact support." },
        },
        { status: 403 }
      );
    }

    const isValid = await comparePassword(password, user.passwordHash);
    if (!isValid) {
      await recordSecurityAudit({
        userId: user.id,
        action: "LOGIN_FAILED",
        entity: "User",
        actor: "ANONYMOUS",
        metadata: { email: user.email, reason: "INVALID_PASSWORD" },
      });

      return NextResponse.json(
        { success: false, error: { message: "Invalid email or password" } },
        { status: 401 }
      );
    }

    const roles = user.roles.split(",").map((r) => r.trim());
    const token = generateToken({
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      roles,
    });

    // Record login audit event
    await recordSecurityAudit({
      userId: user.id,
      action: "LOGIN_SUCCESS",
      entity: "User",
      actor: user.fullName,
      metadata: { email: user.email, roles },
    });

    // Determine target destination based on primary role
    let redirectUrl = "/app/dashboard";
    if (roles.includes("SUPER_ADMIN") || roles.includes("ADMIN")) {
      redirectUrl = "/admin/dashboard";
    } else if (roles.includes("INSTRUCTOR")) {
      redirectUrl = "/instructor/dashboard";
    }

    const response = NextResponse.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          roles,
          avatarUrl: user.avatarUrl,
        },
        redirectUrl,
      },
    });

    response.cookies.set("ngta_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: "/",
    });

    return response;
  } catch (error: any) {
    console.error("Login error:", error);
    return NextResponse.json(
      { success: false, error: { message: "Internal server error" } },
      { status: 500 }
    );
  }
}
