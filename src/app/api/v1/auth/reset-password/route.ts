import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPasswordResetToken, hashPassword, recordSecurityAudit } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { token, newPassword } = await req.json();

    if (!token || !newPassword) {
      return NextResponse.json(
        { success: false, error: { message: "Reset token and new password are required" } },
        { status: 400 }
      );
    }

    if (newPassword.length < 8) {
      return NextResponse.json(
        { success: false, error: { message: "Password must be at least 8 characters long" } },
        { status: 400 }
      );
    }

    const payload = verifyPasswordResetToken(token);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: { message: "Invalid or expired password reset token" } },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: { message: "User account not found" } },
        { status: 404 }
      );
    }

    const newPasswordHash = await hashPassword(newPassword);

    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: newPasswordHash },
    });

    await recordSecurityAudit({
      userId: user.id,
      action: "PASSWORD_RESET_COMPLETED",
      entity: "User",
      actor: user.fullName,
      metadata: { email: user.email },
    });

    return NextResponse.json({
      success: true,
      data: { message: "Your password has been successfully reset. You can now log in." },
    });
  } catch (error: any) {
    console.error("Reset password error:", error);
    return NextResponse.json(
      { success: false, error: { message: "Failed to reset password" } },
      { status: 500 }
    );
  }
}
