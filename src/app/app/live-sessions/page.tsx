import React from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LiveSessionCard } from "@/components/domain/live-session-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Video, Calendar, ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function LearnerLiveSessionsPage() {
  const sessions = await prisma.liveSession.findMany({
    orderBy: { scheduledStart: "asc" },
    include: {
      instructor: true,
      course: true,
      attendees: true,
    },
  });

  return (
    <div className="space-y-6 text-left max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Badge variant="cyan" size="md" className="mb-2">
              LIVE BROADCASTS
            </Badge>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Live Classes & Technical Workshops
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Join live architecture reviews, framework design deep-dives, and instructor Q&A sessions.
            </p>
          </div>

          <Link href="/workshops">
            <Button variant="outline" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
              Explore Public Bootcamps
            </Button>
          </Link>
        </div>

        {sessions.length === 0 ? (
          <EmptyState
            icon={<Video className="w-8 h-8" />}
            title="No Live Sessions Scheduled"
            description="There are currently no live sessions scheduled for your cohort. New workshop dates will appear here."
            action={{
              label: "Explore Course Catalog",
              href: "/app/courses",
            }}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sessions.map((session) => (
              <LiveSessionCard
                key={session.id}
                id={session.id}
                title={session.title}
                description={session.description || "Interactive live session with lead SDET instructors."}
                sessionType={session.sessionType}
                instructorName={session.instructor.fullName}
                scheduledAt={session.scheduledStart}
                durationMinutes={90}
                maxAttendees={session.maxCapacity}
                attendeesCount={session.attendees.length}
                meetingUrl={session.meetingUrl}
              />
            ))}
          </div>
        )}
      </div>
  );
}
