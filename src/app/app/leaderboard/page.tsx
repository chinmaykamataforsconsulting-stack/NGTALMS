import React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy, Zap, Flame, Award, Medal } from "lucide-react";

export const dynamic = "force-dynamic";

export default function LeaderboardPage() {
  const topLearners = [
    { rank: 1, name: "Rohan Gupta", xp: 3420, streak: 28, badges: 8, avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100", title: "Principal SDET Fellow" },
    { rank: 2, name: "Sneha Reddy", xp: 2980, streak: 21, badges: 7, avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100", title: "Automation Architect" },
    { rank: 3, name: "Aarav Patel (You)", xp: 1450, streak: 12, badges: 5, avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100", title: "Senior Automation Specialist" },
    { rank: 4, name: "Pooja Nair", xp: 1280, streak: 10, badges: 4, avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100", title: "SDET Engineer" },
    { rank: 5, name: "Karthik Subramanian", xp: 1100, streak: 9, badges: 4, avatar: "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=100", title: "QA Engineer" },
  ];

  return (
    <div className="space-y-8 text-left max-w-4xl mx-auto">
        <div>
          <Badge variant="brand" size="md" className="mb-2">
            GLOBAL RANKINGS
          </Badge>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Academy XP & Streaks Leaderboard
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Top performers recognized across test execution, quiz mastery, and community problem solving.
          </p>
        </div>

        {/* Podium Top 3 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end pt-6">
          {/* Rank 2 */}
          <Card className="p-6 text-center border-slate-200 bg-white order-2 md:order-1 space-y-3">
            <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-700 font-bold flex items-center justify-center mx-auto">
              #2
            </div>
            <img src={topLearners[1].avatar} alt={topLearners[1].name} className="w-16 h-16 rounded-full mx-auto border-2 border-slate-300 object-cover" />
            <h3 className="font-bold text-sm text-slate-900">{topLearners[1].name}</h3>
            <p className="text-[11px] text-slate-500">{topLearners[1].title}</p>
            <div className="font-heading text-lg font-extrabold text-brand-600">{topLearners[1].xp} XP</div>
          </Card>

          {/* Rank 1 - Champion */}
          <Card className="p-8 text-center border-2 border-amber-400 bg-amber-50/30 order-1 md:order-2 space-y-4 shadow-glow">
            <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 font-extrabold flex items-center justify-center mx-auto text-base">
              👑 #1
            </div>
            <img src={topLearners[0].avatar} alt={topLearners[0].name} className="w-20 h-20 rounded-full mx-auto border-4 border-amber-400 object-cover" />
            <h3 className="font-heading text-base font-bold text-slate-900">{topLearners[0].name}</h3>
            <p className="text-xs text-amber-800 font-semibold">{topLearners[0].title}</p>
            <div className="font-heading text-2xl font-black text-amber-600">{topLearners[0].xp} XP</div>
          </Card>

          {/* Rank 3 */}
          <Card className="p-6 text-center border-2 border-brand-300 bg-brand-50/20 order-3 md:order-3 space-y-3">
            <div className="w-10 h-10 rounded-full bg-amber-700 text-white font-bold flex items-center justify-center mx-auto text-xs">
              #3
            </div>
            <img src={topLearners[2].avatar} alt={topLearners[2].name} className="w-16 h-16 rounded-full mx-auto border-2 border-brand-400 object-cover" />
            <h3 className="font-bold text-sm text-slate-900">{topLearners[2].name}</h3>
            <p className="text-[11px] text-slate-500">{topLearners[2].title}</p>
            <div className="font-heading text-lg font-extrabold text-brand-600">{topLearners[2].xp} XP</div>
          </Card>
        </div>

        {/* Full Table */}
        <Card className="p-0 overflow-hidden border-slate-200 bg-white">
          <div className="p-4 bg-slate-50 border-b border-slate-200 font-bold text-xs text-slate-700">
            All Academy Rankings
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {topLearners.map((learner) => (
              <div key={learner.rank} className="p-4 flex items-center justify-between hover:bg-slate-50/80 transition-colors">
                <div className="flex items-center gap-4">
                  <span className="w-6 font-bold text-slate-400 text-center">#{learner.rank}</span>
                  <img src={learner.avatar} alt={learner.name} className="w-9 h-9 rounded-full object-cover border border-slate-200" />
                  <div>
                    <h4 className="font-bold text-slate-900">{learner.name}</h4>
                    <span className="text-[11px] text-slate-400">{learner.title}</span>
                  </div>
                </div>

                <div className="flex items-center gap-6">
                  <div className="flex items-center gap-1 text-amber-600 font-bold">
                    <Flame className="w-4 h-4 fill-current" />
                    <span>{learner.streak}d Streak</span>
                  </div>
                  <div className="font-heading font-extrabold text-sm text-brand-600">
                    {learner.xp} XP
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
  );
}
