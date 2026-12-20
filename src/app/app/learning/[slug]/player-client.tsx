"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  PlayCircle,
  Award,
  FileText,
  Lock,
  ChevronRight,
  ChevronLeft,
  Download,
  MessageSquare,
  Bookmark,
  Sparkles,
  Zap,
  Check,
  ShieldCheck,
  RotateCcw,
  VideoOff,
  AlertCircle,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Settings,
  Subtitles,
  Loader2,
  Clock,
  Code,
  Trophy,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { useToast } from "@/components/ui/toast";
import { CourseNotesPanel } from "@/components/domain/course-notes-panel";

export interface LessonResourceItem {
  id: string;
  title: string;
  resourceType: string;
  fileUrl: string;
  fileSizeBytes?: number | null;
}

export interface LessonItem {
  id: string;
  moduleId?: string;
  moduleTitle: string;
  chapterTitle?: string;
  title: string;
  duration: string;
  durationSeconds?: number;
  lessonType: "VIDEO" | "QUIZ" | "TEXT";
  videoUrl?: string;
  videoSources?: { quality: string; url: string }[];
  subtitleUrl?: string;
  codeSnippet?: string;
  summary: string;
  quizId?: string;
  isCompleted: boolean;
  isLocked?: boolean;
  savedPlaybackPosition?: number;
  resources?: LessonResourceItem[];
}

export interface ClassroomPlayerClientProps {
  courseId?: string;
  courseSlug: string;
  courseTitle: string;
  lessons: LessonItem[];
  initialLessonIndex: number;
  initialCertificate?: { id?: string; certificateNumber: string } | null;
  initialNotesCount?: number;
  user: {
    fullName: string;
    avatarUrl?: string | null;
  } | null;
}

interface QuizQuestion {
  id: string;
  promptText: string;
  questionType: string;
  points: number;
  sortOrder: number;
  options: {
    id: string;
    optionText: string;
    sortOrder: number;
  }[];
}

interface QuizData {
  id: string;
  title: string;
  description: string | null;
  timeLimitMinutes: number;
  passingPercentage: number;
  questions: QuizQuestion[];
}

function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return "00:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

function formatFileSize(bytes?: number | null): string {
  if (!bytes) return "4.2 KB";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ClassroomPlayerClient({
  courseId,
  courseSlug,
  courseTitle,
  lessons: initialLessons,
  initialLessonIndex,
  initialCertificate,
  initialNotesCount = 0,
  user,
}: ClassroomPlayerClientProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("overview");
  const [notesCount, setNotesCount] = useState(initialNotesCount);

  const [lessons, setLessons] = useState<LessonItem[]>(initialLessons);
  const [activeLessonIndex, setActiveLessonIndex] = useState(initialLessonIndex);
  const [videoState, setVideoState] = useState<"LOADING" | "READY" | "PLAYING" | "PAUSED" | "ERROR">("LOADING");

  // Certificate & Completion State (Udemy-Inspired Popover)
  const [certificate, setCertificate] = useState<{ id?: string; certificateNumber: string } | null>(
    initialCertificate || null
  );
  const [isCertificatePopoverOpen, setIsCertificatePopoverOpen] = useState(false);
  const [isCheckingCertificate, setIsCheckingCertificate] = useState(false);
  const certificatePopoverRef = useRef<HTMLDivElement | null>(null);

  // Custom Player Controls State
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [selectedQuality, setSelectedQuality] = useState("Auto");
  const [showQualityMenu, setShowQualityMenu] = useState(false);
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [downloadingAssetId, setDownloadingAssetId] = useState<string | null>(null);

  // In-Classroom Quiz State
  const [quizData, setQuizData] = useState<QuizData | null>(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [quizTimeLeft, setQuizTimeLeft] = useState(600);
  const [isSubmittingQuiz, setIsSubmittingQuiz] = useState(false);
  const [quizResult, setQuizResult] = useState<{
    scorePercentage: number;
    isPassed: boolean;
    correctCount: number;
    totalQuestions: number;
    certificate: { certificateNumber: string; qrVerificationUrl: string } | null;
  } | null>(null);

  const videoContainerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hasRestoredPositionRef = useRef(false);
  const lastSavedPositionRef = useRef(0);
  const lastSaveCallTimeRef = useRef(0);
  const pendingSeekRef = useRef<{ lessonId: string; timestamp: number } | null>(null);

  const currentLesson = lessons[activeLessonIndex] || lessons[0];

  // Restore preferred playback speed from localStorage
  useEffect(() => {
    try {
      const savedSpeed = localStorage.getItem("ngta_player_speed");
      if (savedSpeed) {
        const parsed = parseFloat(savedSpeed);
        if ([0.75, 1, 1.25, 1.5, 1.75, 2].includes(parsed)) {
          setPlaybackSpeed(parsed);
          if (videoRef.current) {
            videoRef.current.playbackRate = parsed;
          }
        }
      }
    } catch {}
  }, []);

  // Save Progress API Caller (Debounced/Throttled)
  const saveProgressToBackend = useCallback(
    async (posSec: number, durSec: number, isEnded: boolean = false) => {
      if (!currentLesson || currentLesson.lessonType !== "VIDEO") return;
      const cleanPos = Math.max(0, Math.floor(posSec));
      const cleanDur = Math.max(1, Math.floor(durSec || currentLesson.durationSeconds || 720));

      lastSavedPositionRef.current = cleanPos;
      lastSaveCallTimeRef.current = Date.now();

      try {
        const res = await fetch("/api/v1/learning/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lessonId: currentLesson.id,
            playbackPositionSec: cleanPos,
            durationSec: cleanDur,
            ended: isEnded,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          if (data.success && data.data) {
            if (data.data.isCompleted && !currentLesson.isCompleted) {
              setLessons((prev) => {
                const next = [...prev];
                if (next[activeLessonIndex]) {
                  next[activeLessonIndex].isCompleted = true;
                }
                return next;
              });

              if (data.data.xpAwarded) {
                toast({
                  type: "success",
                  title: "Lesson Completed! 🎉",
                  message: "Progress recorded in your learner ledger (+25 XP awarded)",
                });
              }
            }

            if (data.data.certificate) {
              setCertificate(data.data.certificate);
            }
          }
        }
      } catch (err) {
        console.error("Failed to persist playback progress:", err);
      }
    },
    [currentLesson, activeLessonIndex, toast]
  );

  // Flush progress on beforeunload or visibility change
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (videoRef.current && currentLesson?.lessonType === "VIDEO") {
        const pos = videoRef.current.currentTime;
        const dur = videoRef.current.duration;
        navigator.sendBeacon?.(
          "/api/v1/learning/progress",
          JSON.stringify({
            lessonId: currentLesson.id,
            playbackPositionSec: Math.floor(pos),
            durationSec: Math.floor(dur || 720),
            ended: videoRef.current.ended,
          })
        );
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [currentLesson]);

  // Reset states when switching lessons
  useEffect(() => {
    hasRestoredPositionRef.current = false;
    setVideoState("LOADING");
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setShowSpeedMenu(false);
    setShowQualityMenu(false);
    setQuizResult(null);

    // If switched lesson is QUIZ, fetch quiz questions
    if (currentLesson?.lessonType === "QUIZ") {
      setQuizLoading(true);
      fetch(`/api/v1/quizzes/${currentLesson.quizId || "demo-quiz"}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.data) {
            setQuizData(data.data);
            setQuizTimeLeft((data.data.timeLimitMinutes || 10) * 60);
          }
        })
        .catch(() => {})
        .finally(() => setQuizLoading(false));
    }
  }, [currentLesson?.id]);

  // Quiz Timer countdown
  useEffect(() => {
    if (currentLesson?.lessonType !== "QUIZ" || quizTimeLeft <= 0 || quizResult) return;
    const interval = setInterval(() => {
      setQuizTimeLeft((t) => Math.max(0, t - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [currentLesson?.lessonType, quizTimeLeft, quizResult]);

  // Dynamic Course Progress Calculation (Database Single Source of Truth)
  const completedCount = lessons.filter((l) => l.isCompleted).length;
  const progressPercentage = lessons.length > 0 ? Math.round((completedCount / lessons.length) * 100) : 0;

  // Auto-query Certificate when course reaches 100% completion
  useEffect(() => {
    if (progressPercentage === 100 && !certificate && courseId && !isCheckingCertificate) {
      setIsCheckingCertificate(true);
      fetch(`/api/v1/learning/certificate?courseId=${courseId}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.data && data.data.certificateAvailable) {
            setCertificate({
              id: data.data.certificateId,
              certificateNumber: data.data.certificateNumber,
            });
          }
        })
        .catch((err) => {
          console.error("Failed to query certificate status:", err);
        })
        .finally(() => {
          setIsCheckingCertificate(false);
        });
    }
  }, [progressPercentage, certificate, courseId, isCheckingCertificate]);

  // Close Certificate Popover on outside click or Escape key
  useEffect(() => {
    if (!isCertificatePopoverOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        certificatePopoverRef.current &&
        !certificatePopoverRef.current.contains(event.target as Node)
      ) {
        setIsCertificatePopoverOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsCertificatePopoverOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isCertificatePopoverOpen]);

  // Video Loaded Metadata -> Safely restore playback position
  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video) return;

    setDuration(video.duration);
    setVideoState("READY");
    video.playbackRate = playbackSpeed;

    // Apply Subtitle Tracks visibility
    if (video.textTracks && video.textTracks.length > 0) {
      video.textTracks[0].mode = subtitlesEnabled ? "showing" : "disabled";
    }

    // Priority 1: Pending seek requested by clicking a saved note timestamp
    const pendingSeek = pendingSeekRef.current;
    if (pendingSeek && pendingSeek.lessonId === currentLesson.id) {
      pendingSeekRef.current = null;
      hasRestoredPositionRef.current = true;
      const canSeek = Number.isFinite(video.duration) && video.duration > 0 && video.seekable.length > 0;
      if (!canSeek) {
        toast({
          type: "info",
          title: "Seeking Not Supported",
          message: "This video source does not support seeking to a specific timestamp.",
        });
        return;
      }
      const targetTime = Math.max(0, Math.min(pendingSeek.timestamp, video.duration));
      try {
        video.currentTime = targetTime;
        setCurrentTime(targetTime);
        video.play().catch(() => {});
        videoContainerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        toast({
          type: "info",
          title: `Jumped to ${formatTime(targetTime)}`,
          message: `Resuming playback in ${currentLesson.title}`,
        });
      } catch {
        toast({
          type: "error",
          title: "Seek Failed",
          message: "Unable to seek to the requested timestamp for this video source.",
        });
      }
      return;
    }

    // Priority 2: Restore saved playback position safely only once after metadata is valid
    if (!hasRestoredPositionRef.current) {
      const savedPos = currentLesson.savedPlaybackPosition || 0;
      if (savedPos > 0 && Number.isFinite(savedPos) && savedPos < video.duration) {
        video.currentTime = savedPos;
        setCurrentTime(savedPos);
      }
      hasRestoredPositionRef.current = true;
    }
  };

  // Timeupdate handler with 5-second throttling and 90% threshold completion
  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;

    const cur = video.currentTime;
    const dur = video.duration;
    setCurrentTime(cur);

    // 90% threshold completion trigger
    if (dur > 0 && cur / dur >= 0.9 && !currentLesson.isCompleted) {
      setLessons((prev) => {
        const next = [...prev];
        if (next[activeLessonIndex]) {
          next[activeLessonIndex].isCompleted = true;
        }
        return next;
      });
      saveProgressToBackend(cur, dur, false);
    } else {
      // Throttle save every ~5 seconds of active playback
      const now = Date.now();
      if (now - lastSaveCallTimeRef.current >= 5000) {
        saveProgressToBackend(cur, dur, false);
      }
    }
  };

  // Video Control Handlers
  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      video.play().catch(() => {});
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
      saveProgressToBackend(video.currentTime, video.duration, false);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video || !duration) return;

    const targetTime = parseFloat(e.target.value);
    video.currentTime = targetTime;
    setCurrentTime(targetTime);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;

    const newVol = parseFloat(e.target.value);
    video.volume = newVol;
    setVolume(newVol);
    setIsMuted(newVol === 0);
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;

    if (isMuted) {
      video.volume = volume || 1;
      setIsMuted(false);
    } else {
      video.volume = 0;
      setIsMuted(true);
    }
  };

  const handleSpeedSelect = (speed: number) => {
    setPlaybackSpeed(speed);
    setShowSpeedMenu(false);
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
    try {
      localStorage.setItem("ngta_player_speed", speed.toString());
    } catch {}
  };

  const toggleSubtitles = () => {
    const video = videoRef.current;
    const newState = !subtitlesEnabled;
    setSubtitlesEnabled(newState);

    if (video && video.textTracks && video.textTracks.length > 0) {
      video.textTracks[0].mode = newState ? "showing" : "disabled";
    }
  };

  const toggleFullscreen = () => {
    const container = videoContainerRef.current;
    if (!container) return;

    if (!document.fullscreenElement) {
      container.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handlePrevLesson = () => {
    if (activeLessonIndex > 0) {
      if (videoRef.current && currentLesson.lessonType === "VIDEO") {
        saveProgressToBackend(videoRef.current.currentTime, videoRef.current.duration, false);
      }
      setActiveLessonIndex(activeLessonIndex - 1);
    }
  };

  const handleNextLesson = () => {
    if (activeLessonIndex < lessons.length - 1) {
      if (videoRef.current && currentLesson.lessonType === "VIDEO") {
        saveProgressToBackend(videoRef.current.currentTime, videoRef.current.duration, false);
      }
      setActiveLessonIndex(activeLessonIndex + 1);
    }
  };

  const handleRetryPlayback = () => {
    setVideoState("LOADING");
    if (videoRef.current) {
      videoRef.current.load();
    }
  };

  // Downloadable Asset Handler
  const handleDownloadAsset = async (resource: LessonResourceItem) => {
    setDownloadingAssetId(resource.id);
    try {
      const res = await fetch(`/api/v1/learning/assets/${resource.id}/download`);
      if (!res.ok) {
        throw new Error("Download request failed or unauthorized");
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = resource.title.replace(/[^a-zA-Z0-9.-]/g, "_") + (resource.fileUrl.endsWith(".xml") ? ".xml" : ".pdf");
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast({
        type: "success",
        title: "Download Started",
        message: `${resource.title} is now downloading.`,
      });
    } catch {
      toast({
        type: "error",
        title: "Download Failed",
        message: "Unable to download asset. Please verify enrollment or retry.",
      });
    } finally {
      setDownloadingAssetId(null);
    }
  };

  // Submit Quiz in Classroom
  const handleSubmitQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingQuiz(true);

    try {
      const res = await fetch(`/api/v1/quizzes/${currentLesson.quizId || "demo-quiz"}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: quizAnswers }),
      });

      const data = await res.json();
      if (data.success && data.data) {
        setQuizResult(data.data);

        if (data.data.isPassed) {
          setLessons((prev) => {
            const next = [...prev];
            if (next[activeLessonIndex]) {
              next[activeLessonIndex].isCompleted = true;
            }
            return next;
          });

          if (data.data.certificate) {
            setCertificate(data.data.certificate);
          }

          toast({
            type: "success",
            title: "Quiz Passed! 🏆",
            message: `You scored ${data.data.scorePercentage}%. Lesson marked complete (+50 XP)!`,
          });
        }
      } else {
        toast({
          type: "error",
          title: "Submission Error",
          message: data.error?.message || "Failed to evaluate examination.",
        });
      }
    } catch {
      toast({ type: "error", title: "Network Error", message: "Failed to submit examination." });
    } finally {
      setIsSubmittingQuiz(false);
    }
  };

  // Reattempt Quiz in Classroom
  const handleReattemptQuiz = () => {
    setQuizAnswers({});
    setQuizResult(null);
    setQuizTimeLeft((quizData?.timeLimitMinutes || 10) * 60);
  };

  // Capture live playback timestamp from HTML5 video player (returns null if unavailable)
  const getCurrentTimestamp = useCallback((): number | null => {
    const video = videoRef.current;
    if (!video || currentLesson.lessonType !== "VIDEO" || !currentLesson.videoUrl) {
      return null;
    }
    if (video.readyState < 1 || !Number.isFinite(video.currentTime)) {
      return null;
    }
    return Math.max(0, Math.floor(video.currentTime));
  }, [currentLesson.lessonType, currentLesson.videoUrl]);

  // Jump to saved note timestamp (switches lecture if needed and seeks video cleanly)
  const handleJumpToTimestamp = useCallback(
    (lessonId: string, timestampSeconds: number) => {
      const targetIndex = lessons.findIndex((l) => l.id === lessonId);
      if (targetIndex === -1) {
        toast({
          type: "error",
          title: "Lecture Not Found",
          message: "The associated lecture could not be found in this course.",
        });
        return;
      }

      const targetLesson = lessons[targetIndex];
      const isSameLesson = targetIndex === activeLessonIndex;

      if (targetLesson.lessonType !== "VIDEO" || !targetLesson.videoUrl) {
        if (!isSameLesson) {
          setActiveLessonIndex(targetIndex);
        }
        toast({
          type: "info",
          title: "Seeking Not Supported",
          message: "This lesson does not have a seekable video source.",
        });
        return;
      }

      if (isSameLesson) {
        const video = videoRef.current;
        if (!video) {
          pendingSeekRef.current = { lessonId, timestamp: timestampSeconds };
          return;
        }
        if (video.readyState < 1 || !Number.isFinite(video.duration) || video.duration <= 0) {
          if (videoState === "ERROR") {
            toast({
              type: "error",
              title: "Seeking Unavailable",
              message: "The video source failed to load and cannot seek right now.",
            });
            return;
          }
          pendingSeekRef.current = { lessonId, timestamp: timestampSeconds };
          return;
        }
        if (video.seekable.length === 0) {
          toast({
            type: "info",
            title: "Seeking Not Supported",
            message: "This video source does not support seeking to a specific timestamp.",
          });
          return;
        }

        const safeTarget = Math.max(0, Math.min(timestampSeconds, video.duration));
        try {
          video.currentTime = safeTarget;
          setCurrentTime(safeTarget);
          video.play().catch(() => {});
          videoContainerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
          toast({
            type: "info",
            title: `Jumped to ${formatTime(safeTarget)}`,
            message: `Resuming playback in ${targetLesson.title}`,
          });
        } catch {
          toast({
            type: "error",
            title: "Seek Failed",
            message: "Unable to seek to the saved timestamp for this video source.",
          });
        }
        return;
      }

      // Switching to a different lecture: save current progress & queue seek after loadedmetadata
      if (videoRef.current && currentLesson.lessonType === "VIDEO") {
        saveProgressToBackend(videoRef.current.currentTime, videoRef.current.duration, false);
      }
      pendingSeekRef.current = { lessonId, timestamp: timestampSeconds };
      setActiveLessonIndex(targetIndex);
    },
    [lessons, activeLessonIndex, currentLesson.lessonType, saveProgressToBackend, toast, videoState]
  );

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col selection:bg-brand-500 selection:text-white">
      {/* 1. DISTRACTION-FREE TOP CLASSROOM BAR */}
      <header className="h-16 border-b border-slate-800 bg-slate-900 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <Link href="/app/dashboard">
            <Button
              variant="ghost"
              size="sm"
              className="text-slate-300 hover:text-white hover:bg-slate-800"
              leftIcon={<ArrowLeft className="w-4 h-4" />}
            >
              Dashboard
            </Button>
          </Link>
          <div className="h-5 w-px bg-slate-800 hidden sm:block" />
          <h2 className="font-heading text-xs sm:text-sm font-bold text-slate-200 truncate max-w-xs sm:max-w-md">
            {courseTitle}
          </h2>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          {/* Dynamic Course Progress Indicator */}
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="text-xs text-slate-400 font-semibold hidden md:inline">Course Progress:</span>
            <div className="w-16 sm:w-28 md:w-32">
              <Progress value={progressPercentage} variant="cyan" size="sm" />
            </div>
            <span className="text-xs font-bold text-cyanAccent-400">{progressPercentage}%</span>
          </div>

          {/* 100% Course Completion Certificate Entry Point (Udemy-Inspired Popover) */}
          {progressPercentage === 100 && (
            <div className="relative" ref={certificatePopoverRef}>
              <button
                type="button"
                onClick={() => setIsCertificatePopoverOpen((prev) => !prev)}
                aria-label="View course certificate"
                aria-haspopup="dialog"
                aria-expanded={isCertificatePopoverOpen}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition-all border shadow-sm ${
                  certificate
                    ? "bg-gradient-to-r from-amber-500/20 via-brand-500/20 to-amber-500/20 hover:from-amber-500/30 hover:to-brand-500/30 text-amber-300 border-amber-500/40 hover:border-amber-400 shadow-amber-500/10 animate-pulse"
                    : "bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700"
                }`}
              >
                <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
                <span className="hidden sm:inline">
                  {certificate ? "Get Certificate" : "Course Completed"}
                </span>
                <span className="sm:hidden">
                  {certificate ? "Certificate" : "100%"}
                </span>
              </button>

              {/* Popover / Dropdown Card */}
              {isCertificatePopoverOpen && (
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-label="Course Completion Certificate"
                  className="absolute right-0 top-full mt-2 w-80 sm:w-96 max-w-[calc(100vw-2rem)] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl p-5 space-y-4 text-left z-50 animate-in fade-in-0 zoom-in-95 duration-150"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
                      <Award className="w-6 h-6" />
                    </div>
                    <Badge variant="success" size="sm" dot>
                      100% Complete
                    </Badge>
                  </div>

                  <div className="space-y-1">
                    <h3 className="font-heading text-base font-extrabold text-white">
                      Course Completed!
                    </h3>
                    <p className="text-xs font-medium text-slate-300">
                      Congratulations! You completed{" "}
                      <span className="text-white font-semibold">{courseTitle}</span>.
                    </p>
                  </div>

                  {certificate ? (
                    <div className="space-y-3 pt-1">
                      <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60 flex items-center justify-between text-xs">
                        <span className="text-slate-400">Credential Serial ID</span>
                        <span className="font-mono font-bold text-amber-300">
                          {certificate.certificateNumber}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Your official Certificate of SDET Mastery is ready to view and download.
                      </p>
                      <div className="flex flex-col gap-2 pt-1">
                        <Link
                          href={`/app/certificates/${certificate.id || certificate.certificateNumber}`}
                          onClick={() => setIsCertificatePopoverOpen(false)}
                          className="w-full"
                        >
                          <Button
                            variant="glow"
                            size="md"
                            className="w-full bg-gradient-to-r from-amber-500 to-brand-600 hover:from-amber-600 hover:to-brand-700 text-white font-bold"
                            rightIcon={<ArrowRight className="w-4 h-4" />}
                          >
                            Get Certificate
                          </Button>
                        </Link>
                        <Link
                          href="/app/certificates"
                          onClick={() => setIsCertificatePopoverOpen(false)}
                          className="text-center text-[11px] text-slate-400 hover:text-white transition-colors py-1"
                        >
                          View in Certificate Gallery &rarr;
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 pt-1">
                      <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60 flex items-center gap-2.5 text-xs text-amber-300">
                        <Clock className="w-4 h-4 shrink-0 text-amber-400" />
                        <span>Your certificate is being processed.</span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        You have successfully completed this course. Certificate eligibility is being finalized.
                      </p>
                      <div className="flex flex-col gap-2 pt-1">
                        <Link
                          href="/app/certificates"
                          onClick={() => setIsCertificatePopoverOpen(false)}
                          className="w-full"
                        >
                          <Button variant="outline" size="md" className="w-full text-slate-200 border-slate-700">
                            Go to My Certificates
                          </Button>
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Authenticated Learner Avatar HUD */}
          <Link href="/app/settings" title={user?.fullName || "Learner Profile"}>
            <Avatar
              src={user?.avatarUrl}
              name={user?.fullName}
              size="sm"
              border
              className="w-8 h-8 ml-1 hover:ring-brand-400 transition-all cursor-pointer"
            />
          </Link>
        </div>
      </header>

      {/* 2. MAIN CLASSROOM VIEWPORT & CURRICULUM SIDEBAR */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 text-left">
        {/* Central Stage & Interactive Tabs */}
        <div className="flex-1 flex flex-col overflow-y-auto bg-slate-950">
          {/* Main Stage Display (Video, In-Classroom Quiz, or Text) */}
          {currentLesson.lessonType === "VIDEO" ? (
            currentLesson.videoUrl ? (
              <div
                ref={videoContainerRef}
                className="w-full bg-black aspect-video max-h-[65vh] flex items-center justify-center relative overflow-hidden group select-none"
              >
                <video
                  ref={videoRef}
                  key={currentLesson.id}
                  playsInline
                  controlsList="nodownload"
                  preload="metadata"
                  onLoadStart={() => setVideoState("LOADING")}
                  onLoadedMetadata={handleLoadedMetadata}
                  onCanPlay={() => setVideoState((prev) => (prev === "LOADING" ? "READY" : prev))}
                  onPlay={() => {
                    setVideoState("PLAYING");
                    setIsPlaying(true);
                  }}
                  onPause={() => {
                    setVideoState("PAUSED");
                    setIsPlaying(false);
                  }}
                  onEnded={() => {
                    setVideoState("PAUSED");
                    setIsPlaying(false);
                    saveProgressToBackend(duration, duration, true);
                  }}
                  onTimeUpdate={handleTimeUpdate}
                  onError={() => setVideoState("ERROR")}
                  className="w-full h-full object-contain cursor-pointer"
                  onClick={togglePlay}
                >
                  <source src={currentLesson.videoUrl} type="video/mp4" />
                  {currentLesson.subtitleUrl && (
                    <track
                      kind="subtitles"
                      src={currentLesson.subtitleUrl}
                      srcLang="en"
                      label="English"
                      default={subtitlesEnabled}
                    />
                  )}
                  Your browser does not support HTML5 video.
                </video>

                {/* Loading State Overlay */}
                {videoState === "LOADING" && (
                  <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center pointer-events-none gap-2">
                    <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
                    <span className="text-xs text-slate-300">Loading lesson video...</span>
                  </div>
                )}

                {/* Playback Error Overlay */}
                {videoState === "ERROR" && (
                  <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-6 text-center space-y-3 z-20">
                    <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-400 flex items-center justify-center border border-rose-500/20">
                      <AlertCircle className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">Unable to Load Lesson Video</h4>
                      <p className="text-xs text-slate-400 mt-1 max-w-sm">
                        The media stream could not be loaded. Please check your network connection or try refreshing the player.
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleRetryPlayback}
                      leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                      className="text-white border-slate-700 hover:bg-slate-800"
                    >
                      Retry Playback
                    </Button>
                  </div>
                )}

                {/* ============================================================== */}
                {/* UDEMY-INSPIRED CUSTOM BOTTOM CONTROLS BAR (STRICTLY NO DOWNLOAD) */}
                {/* ============================================================== */}
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-3 pt-6 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10 flex flex-col gap-2">
                  {/* Scrubber / Timeline Slider */}
                  <div className="w-full flex items-center gap-2">
                    <input
                      type="range"
                      min={0}
                      max={duration || 100}
                      step={0.1}
                      value={currentTime}
                      onChange={handleSeek}
                      className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-brand-500 focus:outline-none"
                    />
                  </div>

                  {/* Bottom Controls Strip */}
                  <div className="flex items-center justify-between text-xs text-slate-200">
                    <div className="flex items-center gap-3">
                      {/* Play/Pause */}
                      <button
                        onClick={togglePlay}
                        className="p-1 hover:text-brand-400 transition-colors"
                        title={isPlaying ? "Pause (Space)" : "Play (Space)"}
                      >
                        {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-current" />}
                      </button>

                      {/* Volume & Mute */}
                      <div className="flex items-center gap-1.5 group/vol">
                        <button onClick={toggleMute} className="hover:text-brand-400 transition-colors">
                          {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                        </button>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={isMuted ? 0 : volume}
                          onChange={handleVolumeChange}
                          className="w-16 h-1 bg-slate-700 rounded appearance-none cursor-pointer accent-brand-500"
                        />
                      </div>

                      {/* Time Indicator */}
                      <span className="font-mono text-[11px] text-slate-300">
                        {formatTime(currentTime)} / {formatTime(duration)}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 relative">
                      {/* Subtitles (CC) Toggle */}
                      <button
                        onClick={toggleSubtitles}
                        className={`p-1 rounded font-bold text-[11px] transition-colors ${
                          subtitlesEnabled
                            ? "bg-brand-600 text-white px-1.5 py-0.5"
                            : "text-slate-400 hover:text-white"
                        }`}
                        title="Subtitles/Captions (CC)"
                      >
                        CC
                      </button>

                      {/* Playback Speed Menu */}
                      <div className="relative">
                        <button
                          onClick={() => setShowSpeedMenu(!showSpeedMenu)}
                          className="hover:text-brand-400 font-bold px-1 py-0.5 rounded text-[11px] transition-colors"
                          title="Playback Speed"
                        >
                          {playbackSpeed}x
                        </button>

                        {showSpeedMenu && (
                          <div className="absolute bottom-8 right-0 bg-slate-900 border border-slate-700 rounded-lg py-1 shadow-2xl z-30 min-w-[70px] text-center">
                            {[0.75, 1, 1.25, 1.5, 1.75, 2].map((s) => (
                              <button
                                key={s}
                                onClick={() => handleSpeedSelect(s)}
                                className={`w-full py-1 text-xs block hover:bg-slate-800 ${
                                  playbackSpeed === s ? "text-brand-400 font-bold" : "text-slate-300"
                                }`}
                              >
                                {s}x
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Video Quality Menu */}
                      <div className="relative">
                        <button
                          onClick={() => setShowQualityMenu(!showQualityMenu)}
                          className="hover:text-brand-400 text-slate-300 p-1 transition-colors flex items-center gap-1"
                          title="Video Quality"
                        >
                          <Settings className="w-4 h-4" />
                          <span className="text-[10px] hidden sm:inline">{selectedQuality}</span>
                        </button>

                        {showQualityMenu && (
                          <div className="absolute bottom-8 right-0 bg-slate-900 border border-slate-700 rounded-lg py-1 shadow-2xl z-30 min-w-[90px] text-center">
                            {(currentLesson.videoSources || [{ quality: "Auto", url: currentLesson.videoUrl! }]).map(
                              (src) => (
                                <button
                                  key={src.quality}
                                  onClick={() => {
                                    setSelectedQuality(src.quality);
                                    setShowQualityMenu(false);
                                  }}
                                  className={`w-full py-1 text-xs block hover:bg-slate-800 ${
                                    selectedQuality === src.quality ? "text-brand-400 font-bold" : "text-slate-300"
                                  }`}
                                >
                                  {src.quality}
                                </button>
                              )
                            )}
                          </div>
                        )}
                      </div>

                      {/* Fullscreen Toggle */}
                      <button
                        onClick={toggleFullscreen}
                        className="hover:text-brand-400 transition-colors p-1"
                        title="Fullscreen"
                      >
                        {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="w-full bg-slate-900 border-b border-slate-800 aspect-video max-h-[65vh] flex flex-col items-center justify-center text-center p-6 space-y-3">
                <div className="w-12 h-12 rounded-xl bg-slate-800 text-slate-400 flex items-center justify-center">
                  <VideoOff className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-slate-200">Video Unavailable</h3>
                <p className="text-xs text-slate-400 max-w-sm">
                  No video asset has been attached to this lesson yet. Please review the lesson guide and code laboratories below.
                </p>
              </div>
            )
          ) : currentLesson.lessonType === "QUIZ" ? (
            /* ============================================================== */
            /* IN-CLASSROOM EMBEDDED QUIZ ASSESSMENT (SAME CLASSROOM LAYOUT) */
            /* ============================================================== */
            <div className="w-full bg-slate-900/90 border-b border-slate-800 p-6 sm:p-10 space-y-6">
              {quizLoading ? (
                <div className="py-20 text-center space-y-3">
                  <Loader2 className="w-8 h-8 animate-spin text-amber-500 mx-auto" />
                  <p className="text-xs text-slate-400">Loading module examination questions...</p>
                </div>
              ) : quizResult ? (
                /* In-Classroom Quiz Result Screen */
                <Card className="p-8 border-slate-700 bg-slate-900 text-center space-y-6 shadow-2xl max-w-2xl mx-auto animate-in zoom-in-95 duration-200">
                  <div
                    className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto ${
                      quizResult.isPassed ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"
                    }`}
                  >
                    {quizResult.isPassed ? <Award className="w-10 h-10" /> : <AlertCircle className="w-10 h-10" />}
                  </div>

                  <div className="space-y-1">
                    <h2 className="font-heading text-2xl font-extrabold text-white">
                      {quizResult.isPassed ? "Congratulations! You Passed!" : "Quiz Not Passed"}
                    </h2>
                    <p className="text-xs text-slate-300">
                      You scored {quizResult.scorePercentage}% ({quizResult.correctCount} of {quizResult.totalQuestions}{" "}
                      correct). Passing mark: {quizData?.passingPercentage || 70}%.
                    </p>
                  </div>

                  {quizResult.isPassed ? (
                    <div className="space-y-4 pt-2">
                      <div className="p-4 bg-emerald-950/60 border border-emerald-800/80 rounded-xl text-left space-y-1">
                        <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Technical Assessment Completed (+50 XP)</span>
                        </div>
                        <p className="text-[11px] text-slate-300">
                          Your score has been verified and recorded in your permanent accreditation ledger.
                        </p>
                      </div>

                      {quizResult.certificate && (
                        <div className="p-4 bg-brand-950/50 border border-brand-800 rounded-xl flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2.5">
                            <ShieldCheck className="w-5 h-5 text-brand-400" />
                            <div className="text-left">
                              <span className="font-bold text-white block">Official Course Certificate Issued!</span>
                              <span className="text-[10px] font-mono text-brand-300">
                                {quizResult.certificate.certificateNumber}
                              </span>
                            </div>
                          </div>
                          <Link href="/app/certificates">
                            <Button variant="glow" size="sm">
                              View My Certificates
                            </Button>
                          </Link>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="pt-2">
                      <Button
                        onClick={handleReattemptQuiz}
                        variant="primary"
                        size="md"
                        leftIcon={<RotateCcw className="w-4 h-4" />}
                        className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold"
                      >
                        Reattempt Quiz
                      </Button>
                    </div>
                  )}
                </Card>
              ) : (
                /* In-Classroom Quiz Questions Form */
                <form onSubmit={handleSubmitQuiz} className="max-w-2xl mx-auto space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-4 gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant="warning" size="sm">
                          TECHNICAL EXAMINATION
                        </Badge>
                        <span className="text-xs text-slate-400">Passing Score: {quizData?.passingPercentage || 70}%</span>
                      </div>
                      <h2 className="font-heading text-xl font-bold text-white mt-1">
                        {quizData?.title || currentLesson.title}
                      </h2>
                    </div>

                    <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-950/60 rounded-full border border-amber-800/80 text-amber-300 text-xs font-mono font-bold self-start sm:self-auto">
                      <Clock className="w-3.5 h-3.5 text-amber-400" />
                      <span>{formatTime(quizTimeLeft)}</span>
                    </div>
                  </div>

                  <div className="space-y-6">
                    {(quizData?.questions || []).map((q, idx) => (
                      <Card key={q.id} className="p-5 bg-slate-900 border-slate-800 space-y-3">
                        <div className="flex items-start gap-3">
                          <span className="flex items-center justify-center w-6 h-6 rounded-full bg-brand-900/60 text-brand-300 text-xs font-bold shrink-0">
                            {idx + 1}
                          </span>
                          <h4 className="font-bold text-xs sm:text-sm text-slate-100">{q.promptText}</h4>
                        </div>

                        <div className="space-y-2 pl-9">
                          {q.options.map((opt) => (
                            <label
                              key={opt.id}
                              className={`flex items-center gap-3 p-3 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                                quizAnswers[q.id] === opt.id || quizAnswers[q.id] === opt.optionText
                                  ? "border-brand-500 bg-brand-950/50 text-white"
                                  : "border-slate-800 hover:bg-slate-800/50 text-slate-300"
                              }`}
                            >
                              <input
                                type="radio"
                                name={q.id}
                                checked={quizAnswers[q.id] === opt.id || quizAnswers[q.id] === opt.optionText}
                                onChange={() => setQuizAnswers({ ...quizAnswers, [q.id]: opt.optionText })}
                                className="text-brand-500 focus:ring-0"
                              />
                              <span>{opt.optionText}</span>
                            </label>
                          ))}
                        </div>
                      </Card>
                    ))}
                  </div>

                  <div className="pt-2 flex justify-end">
                    <Button
                      type="submit"
                      variant="glow"
                      size="md"
                      isLoading={isSubmittingQuiz}
                      className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold"
                    >
                      Submit Examination & Evaluate Score
                    </Button>
                  </div>
                </form>
              )}
            </div>
          ) : (
            <div className="w-full bg-slate-900 border-b border-slate-800 p-8 text-center space-y-3">
              <FileText className="w-10 h-10 text-brand-400 mx-auto" />
              <h2 className="font-heading text-lg font-bold text-white">{currentLesson.title}</h2>
              <p className="text-xs text-slate-400 max-w-lg mx-auto">{currentLesson.summary}</p>
            </div>
          )}

          {/* Lesson Header & Navigation Strip */}
          <div className="p-6 bg-slate-900 border-b border-slate-800">
            <div className="max-w-4xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-brand-400">
                  {currentLesson.moduleTitle}
                </span>
                <h1 className="font-heading text-lg sm:text-xl font-bold text-white mt-1">
                  {currentLesson.title}
                </h1>
              </div>

              {/* Lesson Switchers */}
              <div className="flex items-center gap-2">
                <Button
                  onClick={handlePrevLesson}
                  disabled={activeLessonIndex === 0}
                  variant="outline"
                  size="sm"
                  className="bg-slate-800 border-slate-700 text-slate-300 hover:text-white"
                  leftIcon={<ChevronLeft className="w-4 h-4" />}
                >
                  Previous
                </Button>
                <Button
                  onClick={handleNextLesson}
                  disabled={activeLessonIndex === lessons.length - 1}
                  variant="primary"
                  size="sm"
                  className="bg-brand-600 hover:bg-brand-700 font-bold"
                  rightIcon={<ChevronRight className="w-4 h-4" />}
                >
                  Next Lesson
                </Button>
              </div>
            </div>
          </div>

          {/* Tabbed Interactive Area */}
          <div className="p-6 max-w-4xl mx-auto w-full space-y-6">
            <Tabs
              activeTab={activeTab}
              onChange={setActiveTab}
              tabs={[
                { id: "overview", label: "Lesson Guide & Code", icon: <FileText className="w-4 h-4" /> },
                {
                  id: "resources",
                  label: "Downloadable Assets",
                  count: currentLesson.resources?.length || 2,
                  icon: <Download className="w-4 h-4" />,
                },
                { id: "qa", label: "Q&A Discussions", count: 3, icon: <MessageSquare className="w-4 h-4" /> },
                { id: "notes", label: "My Notes", count: notesCount > 0 ? notesCount : undefined, icon: <Bookmark className="w-4 h-4" /> },
              ]}
              className="border-slate-800 text-slate-400"
            />

            {/* Tab 1: Overview */}
            {activeTab === "overview" && (
              <div className="space-y-4 text-xs sm:text-sm text-slate-300 leading-relaxed bg-slate-900/60 p-6 rounded-xl border border-slate-800">
                <h3 className="font-heading text-sm font-bold text-white">Lesson Summary & Technical Blueprint</h3>
                <p>{currentLesson.summary}</p>
                {currentLesson.codeSnippet && (
                  <div className="p-4 bg-black rounded-lg border border-slate-800 font-mono text-xs text-emerald-400 overflow-x-auto">
                    <pre>{currentLesson.codeSnippet}</pre>
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: Downloadable Assets (Authenticated Secure Download) */}
            {activeTab === "resources" && (
              <div className="space-y-3">
                {currentLesson.resources && currentLesson.resources.length > 0 ? (
                  currentLesson.resources.map((res) => (
                    <Card
                      key={res.id}
                      className="p-4 bg-slate-900 border-slate-800 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-brand-900 text-brand-300 rounded-lg">
                          <Download className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="font-bold text-white">{res.title}</h4>
                          <span className="text-slate-400">
                            {res.resourceType.replace("_", " ")} • {formatFileSize(res.fileSizeBytes)}
                          </span>
                        </div>
                      </div>
                      <Button
                        onClick={() => handleDownloadAsset(res)}
                        disabled={downloadingAssetId === res.id}
                        isLoading={downloadingAssetId === res.id}
                        variant="outline"
                        size="sm"
                        className="bg-slate-800 border-slate-700 text-white hover:bg-slate-700"
                      >
                        Download
                      </Button>
                    </Card>
                  ))
                ) : (
                  <div className="p-6 text-center text-xs text-slate-400 bg-slate-900/40 rounded-xl border border-slate-800">
                    No downloadable assets attached to this lesson.
                  </div>
                )}
              </div>
            )}

            {/* Tab 3: Q&A */}
            {activeTab === "qa" && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">Pooja Nair</span>
                    <span className="text-slate-500">2 hours ago</span>
                  </div>
                  <p className="text-xs text-slate-300">
                    Will ThreadLocal prevent memory leaks if we forget to call driver.quit() in the @AfterMethod tearDown?
                  </p>
                  <div className="pl-4 border-l-2 border-brand-500 text-xs text-brand-200 bg-brand-950/40 p-2.5 rounded-r">
                    <span className="font-bold text-white block mb-0.5">Instructor Vikram Sharma:</span>
                    Always invoke <code className="font-mono text-cyanAccent-300">driverThreadLocal.remove()</code> in your teardown hook to allow the garbage collector to reclaim thread memory!
                  </div>
                </div>
              </div>
            )}

            {/* Tab 4: Udemy-Style Chapter-Wise Notes Management & PDF Export */}
            {activeTab === "notes" && (
              <CourseNotesPanel
                courseId={courseId}
                courseSlug={courseSlug}
                courseTitle={courseTitle}
                lessons={lessons}
                currentLesson={currentLesson}
                currentLessonIndex={activeLessonIndex}
                getCurrentTimestamp={getCurrentTimestamp}
                livePlaybackTime={currentTime}
                isVideoTimestampAvailable={
                  currentLesson.lessonType === "VIDEO" &&
                  Boolean(currentLesson.videoUrl) &&
                  videoState !== "ERROR" &&
                  duration > 0
                }
                onJumpToTimestamp={handleJumpToTimestamp}
                onTotalCountChange={setNotesCount}
              />
            )}
          </div>
        </div>

        {/* Right Collapsible Curriculum Sidebar */}
        <aside className="w-full lg:w-80 bg-slate-900 border-l border-slate-800 flex flex-col shrink-0 overflow-y-auto max-h-[85vh] lg:max-h-none">
          <div className="p-4 border-b border-slate-800 bg-slate-900/90 sticky top-0 z-10 flex items-center justify-between">
            <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-slate-400">
              Curriculum Lessons
            </h3>
            <span className="text-[11px] text-cyanAccent-400 font-bold">{progressPercentage}% Complete</span>
          </div>

          <div className="divide-y divide-slate-800 text-xs">
            {lessons.map((lesson, idx) => {
              const isActive = idx === activeLessonIndex;
              const isInProgress = (lesson.savedPlaybackPosition || 0) > 0 && !lesson.isCompleted;

              return (
                <div
                  key={lesson.id}
                  onClick={() => {
                    if (videoRef.current && currentLesson.lessonType === "VIDEO") {
                      saveProgressToBackend(videoRef.current.currentTime, videoRef.current.duration, false);
                    }
                    setActiveLessonIndex(idx);
                  }}
                  className={`p-3.5 flex items-center justify-between transition-colors cursor-pointer ${
                    isActive
                      ? "bg-brand-950/70 border-l-4 border-brand-500 text-white font-semibold"
                      : "bg-slate-900 hover:bg-slate-800/80 text-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {lesson.isCompleted ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : lesson.lessonType === "QUIZ" ? (
                      <Award className="w-4 h-4 text-amber-400 shrink-0" />
                    ) : isInProgress ? (
                      <PlayCircle className="w-4 h-4 text-cyanAccent-400 shrink-0" />
                    ) : isActive ? (
                      <PlayCircle className="w-4 h-4 text-cyanAccent-400 shrink-0 animate-pulse" />
                    ) : (
                      <PlayCircle className="w-4 h-4 text-slate-600 shrink-0" />
                    )}
                    <span className="line-clamp-1">{lesson.title}</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {lesson.lessonType === "QUIZ" ? (
                      <Badge variant="warning" size="sm">
                        Quiz
                      </Badge>
                    ) : (
                      <span className="text-[10px] text-slate-500">{lesson.duration}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
