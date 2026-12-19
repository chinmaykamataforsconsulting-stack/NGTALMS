import React from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, Video, Users, ArrowRight } from "lucide-react";

export interface LiveSessionCardProps {
  id: string;
  title: string;
  description: string;
  instructorName: string;
  scheduledAt: string | Date;
  durationMinutes: number;
  sessionType: string;
  meetingUrl?: string | null;
  attendeesCount?: number;
  maxAttendees?: number;
}

export const LiveSessionCard: React.FC<LiveSessionCardProps> = ({
  id,
  title,
  description,
  instructorName,
  scheduledAt,
  durationMinutes,
  sessionType,
  meetingUrl,
  attendeesCount = 84,
  maxAttendees = 250,
}) => {
  const dateObj = new Date(scheduledAt);
  const formattedDate = dateObj.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const formattedTime = dateObj.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <Card hoverable className="p-6 border-surface-border text-left space-y-4 bg-white flex flex-col justify-between">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Badge variant={sessionType === "WEBINAR" ? "cyan" : "brand"} size="sm">
            {sessionType}
          </Badge>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold">
            <Users className="w-3.5 h-3.5 text-slate-400" />
            <span>{attendeesCount}/{maxAttendees} Registered</span>
          </div>
        </div>

        <h3 className="font-heading text-base font-bold text-slate-900 line-clamp-2">{title}</h3>
        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{description}</p>
      </div>

      <div className="space-y-4 pt-3 border-t border-slate-100">
        <div className="flex items-center justify-between text-xs text-slate-600">
          <div className="flex items-center gap-1.5 font-medium">
            <Calendar className="w-3.5 h-3.5 text-brand-600" />
            <span>{formattedDate} at {formattedTime}</span>
          </div>
          <div className="flex items-center gap-1 text-slate-400">
            <Clock className="w-3.5 h-3.5" />
            <span>{durationMinutes} min</span>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-700">Host: {instructorName}</span>
          <Link href={`/checkout/workshop/${id}`}>
            <Button variant="primary" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
              Reserve Seat
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  );
};
