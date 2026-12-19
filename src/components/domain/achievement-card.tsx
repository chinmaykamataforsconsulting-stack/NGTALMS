import React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Award, Zap, Flame, Trophy, Lock } from "lucide-react";

export interface AchievementCardProps {
  title: string;
  description: string;
  points: number;
  iconName?: string;
  isUnlocked: boolean;
  unlockedAt?: string | Date;
}

export const AchievementCard: React.FC<AchievementCardProps> = ({
  title,
  description,
  points,
  iconName,
  isUnlocked,
  unlockedAt,
}) => {
  return (
    <Card
      className={`p-5 text-left border transition-all ${
        isUnlocked
          ? "border-brand-200 bg-white shadow-subtle"
          : "border-slate-200 bg-slate-50/60 opacity-70"
      }`}
    >
      <div className="flex items-start gap-4">
        <div
          className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
            isUnlocked
              ? "bg-gradient-to-tr from-brand-600 to-cyanAccent-500 text-white shadow-glow"
              : "bg-slate-200 text-slate-400"
          }`}
        >
          {isUnlocked ? <Trophy className="w-6 h-6" /> : <Lock className="w-5 h-5" />}
        </div>

        <div className="flex-1 space-y-1">
          <div className="flex items-center justify-between">
            <h4 className="font-heading text-sm font-bold text-slate-900">{title}</h4>
            <Badge variant={isUnlocked ? "brand" : "neutral"} size="sm">
              +{points} XP
            </Badge>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">{description}</p>
          {isUnlocked && unlockedAt && (
            <span className="text-[10px] text-emerald-600 font-bold block pt-1">
              Unlocked on {new Date(unlockedAt).toLocaleDateString()}
            </span>
          )}
        </div>
      </div>
    </Card>
  );
};
