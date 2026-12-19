import React from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Star, Video, Code2, Terminal } from "lucide-react";
import { formatCurrency, formatDuration } from "@/lib/utils";

export interface CourseCardProps {
  id: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  categoryName: string;
  difficultyLevel: string;
  durationHours: number;
  totalLessons: number;
  price: number;
  discountPrice?: number | null;
  thumbnailUrl?: string | null;
  rating?: number;
  reviewCount?: number;
}

export const CourseCard: React.FC<CourseCardProps> = ({
  id,
  slug,
  title,
  subtitle,
  categoryName,
  difficultyLevel,
  durationHours,
  totalLessons,
  price,
  discountPrice,
  thumbnailUrl,
  rating = 4.9,
  reviewCount = 340,
}) => {
  return (
    <Card hoverable className="flex flex-col overflow-hidden p-0 text-left border-surface-border">
      {/* Thumbnail Banner */}
      <div className="relative aspect-video w-full bg-slate-900 overflow-hidden">
        {thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={title}
            className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-tr from-brand-900 to-slate-800 text-white">
            <Terminal className="w-10 h-10 text-cyanAccent-400" />
          </div>
        )}
        <div className="absolute top-3 left-3">
          <Badge variant="brand" size="sm">
            {categoryName}
          </Badge>
        </div>
      </div>

      {/* Body Content */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <div className="flex items-center gap-1 font-bold text-amber-500">
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>{rating.toFixed(1)}</span>
              <span className="text-slate-400 font-normal">({reviewCount}+)</span>
            </div>
            <span className="uppercase text-[10px] font-bold tracking-wider text-slate-400">
              {difficultyLevel.replace("_", " ")}
            </span>
          </div>

          <h3 className="font-heading text-base font-bold text-slate-900 line-clamp-2 leading-snug">
            {title}
          </h3>

          {subtitle && (
            <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>

        {/* Metadata Strip */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <Video className="w-3.5 h-3.5 text-brand-600" />
            <span>{formatDuration(durationHours)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Code2 className="w-3.5 h-3.5 text-cyanAccent-600" />
            <span>{totalLessons} Lessons</span>
          </div>
        </div>

        {/* Price & Action */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
          <div>
            <span className="font-heading text-lg font-extrabold text-slate-900">
              {formatCurrency(discountPrice || price)}
            </span>
            {discountPrice && (
              <span className="text-xs text-slate-400 line-through ml-2">
                {formatCurrency(price)}
              </span>
            )}
          </div>
          <Link href={`/courses/${slug}`}>
            <Button variant="primary" size="sm">
              Enroll Now
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  );
};
