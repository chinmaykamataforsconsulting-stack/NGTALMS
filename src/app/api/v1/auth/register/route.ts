import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, generateToken } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { email, password, fullName, phoneNumber } = await req.json();

    if (!email || !password || !fullName) {
      return NextResponse.json(
        { success: false, error: { message: "Full name, email and password are required" } },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (existingUser) {
      return NextResponse.json(
        { success: false, error: { message: "An account with this email already exists" } },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase().trim(),
        passwordHash,
        fullName: fullName.trim(),
        phoneNumber: phoneNumber || null,
        roles: "LEARNER",
      },
    });

    // Initialize Gamification Profile
    await prisma.gamificationProfile.create({
      data: {
        userId: user.id,
        totalPoints: 100, // Welcome points bonus
        currentStreakDays: 1,
        longestStreakDays: 1,
        lastActivityDate: new Date().toISOString().split("T")[0],
        currentRankTitle: "Novice QA Tester",
      },
    });

    // Award welcome points transaction
    await prisma.pointTransaction.create({
      data: {
        userId: user.id,
        points: 100,
        activityType: "WELCOME_BONUS",
        description: "Welcome to NextGen Testing Academy!",
      },
    });

    const roles = ["LEARNER"];
    const token = generateToken({
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      roles,
    });

    const response = NextResponse.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          roles,
        },
      },
    });

    response.cookies.set("ngta_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
    });

    return response;
  } catch (error: any) {
    console.error("Registration error:", error);
    return NextResponse.json(
      { success: false, error: { message: "Internal server error during registration" } },
      { status: 500 }
    );
  }
}
