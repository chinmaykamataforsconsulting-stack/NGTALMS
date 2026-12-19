import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const startTime = Date.now();
  let dbStatus = "HEALTHY";

  try {
    // Quick, non-expensive database heartbeat
    await prisma.user.count({ take: 1 });
  } catch {
    dbStatus = "UNHEALTHY";
  }

  const responseTimeMs = Date.now() - startTime;
  const isHealthy = dbStatus === "HEALTHY";

  return NextResponse.json(
    {
      status: isHealthy ? "UP" : "DEGRADED",
      timestamp: new Date().toISOString(),
      components: {
        application: "UP",
        database: dbStatus,
      },
      responseTimeMs,
    },
    { status: isHealthy ? 200 : 503 }
  );
}
