import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generatePasswordResetToken, recordSecurityAudit } from "@/lib/auth";
import { sendTransactionalEmail } from "@/lib/mock-adapters";

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json(
        { success: false, error: { message: "Email address is required" } },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    // To prevent account enumeration, always return success to the client
    if (user) {
      const resetToken = generatePasswordResetToken(user.id, user.email);
      const resetUrl = `http://localhost:3000/auth/reset-password?token=${resetToken}`;

      await sendTransactionalEmail(
        user.email,
        "Reset Your NGTA LMS Password",
        `<p>Hello ${user.fullName},</p><p>We received a request to reset your password. Click the link below to set a new password (valid for 1 hour):</p><p><a href="${resetUrl}">${resetUrl}</a></p>`
      );

      await recordSecurityAudit({
        userId: user.id,
        action: "PASSWORD_RESET_REQUESTED",
        entity: "User",
        actor: "ANONYMOUS",
        metadata: { email: user.email },
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        message: "If an account with that email exists, password reset instructions have been sent.",
      },
    });
  } catch (error: any) {
    console.error("Forgot password error:", error);
    return NextResponse.json(
      { success: false, error: { message: "Failed to process password reset request" } },
      { status: 500 }
    );
  }
}
