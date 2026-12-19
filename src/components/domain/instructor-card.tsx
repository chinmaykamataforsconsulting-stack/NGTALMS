import React from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Star, ShieldCheck, Video, Calendar } from "lucide-react";

export interface InstructorCardProps {
  id: string;
  name: string;
  title: string;
  bio: string;
  avatarUrl?: string | null;
  rating?: number;
  totalStudents?: number;
  totalCourses?: number;
  consultationFee?: number;
}

export const InstructorCard: React.FC<InstructorCardProps> = ({
  id,
  name,
  title,
  bio,
  avatarUrl,
  rating = 4.9,
  totalStudents = 1240,
  totalCourses = 4,
  consultationFee = 1999,
}) => {
  return (
    <Card hoverable className="p-6 border-surface-border text-left flex flex-col justify-between space-y-4">
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <Avatar src={avatarUrl} name={name} size="lg" border />
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="font-heading text-base font-bold text-slate-900">{name}</h3>
              <ShieldCheck className="w-4 h-4 text-brand-600" />
            </div>
            <p className="text-xs text-brand-600 font-semibold">{title}</p>
            <div className="flex items-center gap-1 text-xs text-amber-500 font-bold mt-0.5">
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>{rating.toFixed(1)} Rating</span>
              <span className="text-slate-400 font-normal">({totalStudents}+ students)</span>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">{bio}</p>
      </div>

      <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
        <div>
          <span className="text-[10px] text-slate-400 block uppercase font-bold">1-on-1 Mentorship</span>
          <span className="font-heading text-lg font-extrabold text-slate-900">₹{consultationFee}</span>
        </div>
        <Link href={`/checkout/consultation/${id}`}>
          <Button variant="primary" size="sm" leftIcon={<Calendar className="w-3.5 h-3.5" />}>
            Book Session
          </Button>
        </Link>
      </div>
    </Card>
  );
};
