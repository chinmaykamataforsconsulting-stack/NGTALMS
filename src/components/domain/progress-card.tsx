import React from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { PlayCircle, Award, CheckCircle2 } from "lucide-react";

export interface ProgressCardProps {
  courseTitle: string;
  courseSlug: string;
  categoryName: string;
  completionPercentage: number;
  completedLessons: number;
  totalLessons: number;
  currentLessonTitle?: string;
}

export const ProgressCard: React.FC<ProgressCardProps> = ({
  courseTitle,
  courseSlug,
  categoryName,
  completionPercentage,
  completedLessons,
  totalLessons,
  currentLessonTitle,
}) => {
  const isFinished = completionPercentage >= 100;

  return (
    <Card hoverable className="p-6 border-surface-border text-left space-y-4 bg-white">
      <div className="flex items-start justify-between">
        <Badge variant="brand" size="sm">
          {categoryName}
        </Badge>
        <span className="font-heading font-extrabold text-sm text-brand-600">
          {Math.round(completionPercentage)}% Complete
        </span>
      </div>

      <div className="space-y-1">
        <h3 className="font-heading text-base font-bold text-slate-900 line-clamp-1">{courseTitle}</h3>
        {currentLessonTitle && (
          <p className="text-xs text-slate-500 line-clamp-1">
            Current: <span className="font-medium text-slate-700">{currentLessonTitle}</span>
          </p>
        )}
      </div>

      <Progress
        value={completionPercentage}
        variant={isFinished ? "emerald" : "brand"}
        size="sm"
      />

      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
        <span className="text-slate-500">
          {completedLessons} of {totalLessons} Lessons
        </span>
        <Link href={`/app/learning/${courseSlug}`}>
          <Button
            variant={isFinished ? "outline" : "primary"}
            size="sm"
            leftIcon={isFinished ? <Award className="w-3.5 h-3.5" /> : <PlayCircle className="w-3.5 h-3.5" />}
          >
            {isFinished ? "Review & Certificate" : "Continue"}
          </Button>
        </Link>
      </div>
    </Card>
  );
};
