"use client";

import React, { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Trophy, CheckCircle2, Circle, Flame, Award } from "lucide-react";
import { useToast } from "@/components/ui/toast";

export default function ChallengesPage() {
  const { toast } = useToast();

  const [tasks, setTasks] = useState([
    { day: 1, title: "Install JDK 21 and configure environment variables", done: true },
    { day: 2, title: "Write your first WebDriver script opening Chrome", done: true },
    { day: 3, title: "Master XPath and CSS locator strategies", done: true },
    { day: 4, title: "Implement explicit dynamic wait mechanisms", done: true },
    { day: 5, title: "Handle dropdowns, alerts, and multiple tabs", done: true },
    { day: 10, title: "Build Page Object Model base class", done: true },
    { day: 15, title: "Integrate TestNG data providers & parallel execution", done: false },
    { day: 20, title: "Implement ExtentReports with automated screenshots", done: false },
    { day: 25, title: "Run tests inside Dockerized Selenium Grid", done: false },
    { day: 30, title: "Deploy full CI/CD pipeline in GitHub Actions", done: false },
  ]);

  const completedCount = tasks.filter((t) => t.done).length;
  const progressPercent = (completedCount / tasks.length) * 100;

  const toggleTask = (day: number) => {
    setTasks(
      tasks.map((t) => {
        if (t.day === day) {
          const nextState = !t.done;
          if (nextState) {
            toast({
              type: "success",
              title: `Day ${day} Milestone Complete! 🔥`,
              message: "Earned +50 XP and extended your daily streak!",
            });
          }
          return { ...t, done: nextState };
        }
        return t;
      })
    );
  };

  return (
    <div className="space-y-6 text-left max-w-4xl mx-auto">
        <div>
          <Badge variant="brand" size="md" className="mb-2">
            HABIT ACCELERATOR
          </Badge>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            30-Day Selenium Automation Challenge
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Complete one high-impact automation task every day to build unstoppable SDET habits and earn the Automation Champion trophy.
          </p>
        </div>

        {/* Progress Banner */}
        <Card className="p-6 bg-gradient-to-r from-brand-900 via-brand-800 to-slate-900 text-white border-0 shadow-glow space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy className="w-6 h-6 text-amber-400" />
              <h3 className="font-heading text-lg font-bold">Your Challenge Progress</h3>
            </div>
            <span className="font-bold text-cyanAccent-400 text-sm">{Math.round(progressPercent)}% Completed</span>
          </div>

          <Progress value={progressPercent} variant="cyan" size="md" />

          <div className="flex justify-between items-center text-xs text-slate-300 pt-2 border-t border-brand-800">
            <span>{completedCount} of 10 Milestones Achieved</span>
            <span className="text-amber-300 font-bold">+500 XP Bounty upon completion</span>
          </div>
        </Card>

        {/* Task List */}
        <div className="space-y-3">
          <h3 className="font-heading text-base font-bold text-slate-900">Milestone Roadmap</h3>
          <div className="space-y-2">
            {tasks.map((task) => (
              <Card
                key={task.day}
                onClick={() => toggleTask(task.day)}
                hoverable
                className={`p-4 border transition-colors flex items-center justify-between ${
                  task.done ? "border-emerald-200 bg-emerald-50/40" : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-center gap-3.5">
                  {task.done ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  ) : (
                    <Circle className="w-5 h-5 text-slate-300 shrink-0" />
                  )}
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-brand-600">
                      Day {task.day}
                    </span>
                    <h4 className={`text-xs font-semibold ${task.done ? "text-slate-500 line-through" : "text-slate-900"}`}>
                      {task.title}
                    </h4>
                  </div>
                </div>

                <Badge variant={task.done ? "success" : "neutral"} size="sm">
                  {task.done ? "Completed ✓" : "Pending (+50 XP)"}
                </Badge>
              </Card>
            ))}
          </div>
        </div>
      </div>
  );
}
