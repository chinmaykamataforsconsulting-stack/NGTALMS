"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { LearnerLayout } from "@/components/layout/learner-layout";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // Full-screen distraction-free classroom player and quiz routes bypass LearnerLayout
  const isFullScreenLearning =
    pathname.startsWith("/app/learning/") &&
    pathname !== "/app/learning/my-courses";

  if (isFullScreenLearning) {
    return <>{children}</>;
  }

  return <LearnerLayout>{children}</LearnerLayout>;
}
