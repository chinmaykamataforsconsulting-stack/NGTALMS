"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  Bookmark,
  Clock,
  Download,
  Search,
  Edit3,
  Trash2,
  Play,
  Loader2,
  AlertCircle,
  ChevronDown,
  BookOpen,
  Layers,
  X,
  Check,
  Filter,
  ArrowUpDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import type { LessonItem } from "@/app/app/learning/[slug]/player-client";

export type NotesSortOption = "recent" | "oldest" | "lecture";

export interface CourseNoteItem {
  id: string;
  userId: string;
  courseId: string;
  moduleId: string;
  lessonId: string;
  content: string;
  videoTimestamp: number | null;
  createdAt: string;
  updatedAt: string;
  courseTitle: string;
  moduleTitle: string;
  moduleSortOrder: number;
  chapterId: string;
  chapterTitle: string;
  chapterSortOrder: number;
  lectureNumber: number;
  lessonTitle: string;
  lessonSortOrder: number;
  lessonType: string;
}

interface LectureGroup {
  lessonId: string;
  lessonTitle: string;
  lessonType: string;
  chapterTitle: string;
  lectureNumber: number;
  moduleId: string;
  moduleTitle: string;
  sortOrder: number;
  notes: CourseNoteItem[];
}

interface ModuleGroup {
  moduleId: string;
  moduleTitle: string;
  moduleSortOrder: number;
  totalNotes: number;
  lectures: LectureGroup[];
}

export interface CourseNotesPanelProps {
  courseId?: string;
  courseSlug: string;
  courseTitle: string;
  lessons: LessonItem[];
  currentLesson: LessonItem;
  currentLessonIndex: number;
  /** Returns the current live video playback position in seconds, or null if unavailable. */
  getCurrentTimestamp: () => number | null;
  /** Live playback time from parent video element for reactive display. */
  livePlaybackTime: number;
  /** Whether the active lesson has a loadable video source with metadata. */
  isVideoTimestampAvailable: boolean;
  /** Called when learner clicks a saved timestamp to jump to that lecture & seek. */
  onJumpToTimestamp: (lessonId: string, timestampSeconds: number) => void;
  /** Called whenever total course notes count changes so tab badge updates live. */
  onTotalCountChange?: (count: number) => void;
}

function formatTimestamp(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) {
    return "00:00";
  }
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatCreatedDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function buildGroupsClientSide(notes: CourseNoteItem[], sort: NotesSortOption): ModuleGroup[] {
  const modMap = new Map<
    string,
    {
      moduleId: string;
      moduleTitle: string;
      moduleSortOrder: number;
      lecturesMap: Map<string, LectureGroup>;
      latestMs: number;
      earliestMs: number;
    }
  >();

  for (const n of notes) {
    const ms = new Date(n.createdAt).getTime();
    let mod = modMap.get(n.moduleId);
    if (!mod) {
      mod = {
        moduleId: n.moduleId,
        moduleTitle: n.moduleTitle,
        moduleSortOrder: n.moduleSortOrder,
        lecturesMap: new Map(),
        latestMs: ms,
        earliestMs: ms,
      };
      modMap.set(n.moduleId, mod);
    } else {
      mod.latestMs = Math.max(mod.latestMs, ms);
      mod.earliestMs = Math.min(mod.earliestMs, ms);
    }

    let lec = mod.lecturesMap.get(n.lessonId);
    if (!lec) {
      lec = {
        lessonId: n.lessonId,
        lessonTitle: n.lessonTitle,
        lessonType: n.lessonType,
        chapterTitle: n.chapterTitle,
        lectureNumber: n.lectureNumber,
        moduleId: n.moduleId,
        moduleTitle: n.moduleTitle,
        sortOrder: n.lectureNumber,
        notes: [],
      };
      mod.lecturesMap.set(n.lessonId, lec);
    }
    lec.notes.push(n);
  }

  const mods = Array.from(modMap.values());
  if (sort === "recent") {
    mods.sort((a, b) => b.latestMs - a.latestMs || a.moduleSortOrder - b.moduleSortOrder);
  } else if (sort === "oldest") {
    mods.sort((a, b) => a.earliestMs - b.earliestMs || a.moduleSortOrder - b.moduleSortOrder);
  } else {
    mods.sort((a, b) => a.moduleSortOrder - b.moduleSortOrder);
  }

  return mods.map((m) => {
    const lectures = Array.from(m.lecturesMap.values());
    for (const lec of lectures) {
      if (sort === "recent") {
        lec.notes.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      } else if (sort === "oldest") {
        lec.notes.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      } else {
        lec.notes.sort((a, b) => {
          const tsA = a.videoTimestamp ?? Number.MAX_SAFE_INTEGER;
          const tsB = b.videoTimestamp ?? Number.MAX_SAFE_INTEGER;
          if (tsA !== tsB) return tsA - tsB;
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        });
      }
    }

    if (sort === "recent") {
      lectures.sort((a, b) => {
        const lA = a.notes[0] ? new Date(a.notes[0].createdAt).getTime() : 0;
        const lB = b.notes[0] ? new Date(b.notes[0].createdAt).getTime() : 0;
        return lB - lA || a.lectureNumber - b.lectureNumber;
      });
    } else if (sort === "oldest") {
      lectures.sort((a, b) => {
        const eA = a.notes[0] ? new Date(a.notes[0].createdAt).getTime() : 0;
        const eB = b.notes[0] ? new Date(b.notes[0].createdAt).getTime() : 0;
        return eA - eB || a.lectureNumber - b.lectureNumber;
      });
    } else {
      lectures.sort((a, b) => a.lectureNumber - b.lectureNumber);
    }

    return {
      moduleId: m.moduleId,
      moduleTitle: m.moduleTitle,
      moduleSortOrder: m.moduleSortOrder,
      totalNotes: lectures.reduce((sum, l) => sum + l.notes.length, 0),
      lectures,
    };
  });
}

export function CourseNotesPanel({
  courseId,
  courseSlug,
  courseTitle,
  lessons,
  currentLesson,
  currentLessonIndex,
  getCurrentTimestamp,
  livePlaybackTime,
  isVideoTimestampAvailable,
  onJumpToTimestamp,
  onTotalCountChange,
}: CourseNotesPanelProps) {
  const { toast } = useToast();

  // Data state
  const [allNotes, setAllNotes] = useState<CourseNoteItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Composer state
  const [draftContent, setDraftContent] = useState("");
  const [includeTimestamp, setIncludeTimestamp] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Filter / Search / Sort state
  const [searchQuery, setSearchQuery] = useState("");
  const [lectureFilter, setLectureFilter] = useState<string>("all");
  const [sortOrder, setSortOrder] = useState<NotesSortOption>("recent");

  // Edit state
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  // Delete confirmation dialog state
  const [notePendingDelete, setNotePendingDelete] = useState<CourseNoteItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Export PDF state
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  // Reset includeTimestamp when switching lessons based on availability
  const canCaptureTimestamp = currentLesson.lessonType === "VIDEO" && isVideoTimestampAvailable;

  // Fetch all notes for current course from backend
  const fetchNotes = useCallback(async () => {
    if (!courseId && !courseSlug) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setFetchError(null);
    try {
      const qs = courseId
        ? `courseId=${encodeURIComponent(courseId)}`
        : `courseSlug=${encodeURIComponent(courseSlug)}`;
      const res = await fetch(`/api/v1/learning/notes?${qs}&sort=recent`, {
        cache: "no-store",
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Unable to load your notes.");
      }

      const fetched: CourseNoteItem[] = json.data?.notes || [];
      setAllNotes(fetched);
      onTotalCountChange?.(fetched.length);
    } catch (err: any) {
      setFetchError(err.message || "Unable to load your notes. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, [courseId, courseSlug, onTotalCountChange]);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  // Close export dropdown on outside click / Escape
  useEffect(() => {
    if (!isExportMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setIsExportMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsExportMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [isExportMenuOpen]);

  // Close delete modal on Escape
  useEffect(() => {
    if (!notePendingDelete) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isDeleting) {
        setNotePendingDelete(null);
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [notePendingDelete, isDeleting]);

  // Keep unique modules list derived from curriculum + notes for export menu
  const availableModules = useMemo(() => {
    const map = new Map<string, { moduleId: string; moduleTitle: string; noteCount: number }>();
    for (const l of lessons) {
      const mId = l.moduleId || l.moduleTitle;
      if (!map.has(mId)) {
        map.set(mId, { moduleId: mId, moduleTitle: l.moduleTitle, noteCount: 0 });
      }
    }
    for (const n of allNotes) {
      const existing = map.get(n.moduleId);
      if (existing) {
        existing.noteCount += 1;
      } else {
        map.set(n.moduleId, { moduleId: n.moduleId, moduleTitle: n.moduleTitle, noteCount: 1 });
      }
    }
    return Array.from(map.values());
  }, [lessons, allNotes]);

  // Count notes per lecture for dropdown labels
  const noteCountByLesson = useMemo(() => {
    const map = new Map<string, number>();
    for (const n of allNotes) {
      map.set(n.lessonId, (map.get(n.lessonId) || 0) + 1);
    }
    return map;
  }, [allNotes]);

  // Apply search, lecture filter, and sort
  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allNotes.filter((n) => {
      if (lectureFilter !== "all" && n.lessonId !== lectureFilter) {
        return false;
      }
      if (q) {
        const tsStr = n.videoTimestamp !== null ? formatTimestamp(n.videoTimestamp).toLowerCase() : "";
        return (
          n.content.toLowerCase().includes(q) ||
          n.lessonTitle.toLowerCase().includes(q) ||
          n.moduleTitle.toLowerCase().includes(q) ||
          n.chapterTitle.toLowerCase().includes(q) ||
          tsStr.includes(q)
        );
      }
      return true;
    });
  }, [allNotes, lectureFilter, searchQuery]);

  const groupedModules = useMemo(() => {
    return buildGroupsClientSide(filteredNotes, sortOrder);
  }, [filteredNotes, sortOrder]);

  // Create Note Handler
  const handleSaveNote = async () => {
    const trimmed = draftContent.trim();
    if (!trimmed) {
      toast({
        type: "error",
        title: "Empty Note",
        message: "Please write your note before saving.",
      });
      return;
    }

    if (isSaving) return;
    setIsSaving(true);

    try {
      const capturedTs =
        includeTimestamp && canCaptureTimestamp ? getCurrentTimestamp() : null;

      const res = await fetch("/api/v1/learning/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId: currentLesson.id,
          content: trimmed,
          videoTimestamp: capturedTs,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Failed to save note.");
      }

      const savedNote: CourseNoteItem = json.data;
      setAllNotes((prev) => {
        // Avoid duplicates if deduplicated server-side
        if (prev.some((n) => n.id === savedNote.id)) return prev;
        const next = [savedNote, ...prev];
        onTotalCountChange?.(next.length);
        return next;
      });
      setDraftContent("");

      // Clear filter if it would hide the newly created note
      if (lectureFilter !== "all" && lectureFilter !== savedNote.lessonId) {
        setLectureFilter("all");
      }

      toast({
        type: "success",
        title: "Note Saved!",
        message:
          savedNote.videoTimestamp !== null
            ? `Saved under ${savedNote.lessonTitle} at ${formatTimestamp(savedNote.videoTimestamp)}.`
            : `Saved under ${savedNote.lessonTitle}.`,
      });
    } catch (err: any) {
      toast({
        type: "error",
        title: "Save Failed",
        message: err.message || "Could not save your note. Please try again.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Start Editing
  const handleStartEdit = (note: CourseNoteItem) => {
    setEditingNoteId(note.id);
    setEditingContent(note.content);
  };

  // Submit Edit
  const handleSaveEdit = async (noteId: string) => {
    const trimmed = editingContent.trim();
    if (!trimmed) {
      toast({
        type: "error",
        title: "Empty Note",
        message: "Note content cannot be empty.",
      });
      return;
    }

    setIsUpdating(true);
    try {
      const res = await fetch(`/api/v1/learning/notes/${noteId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: trimmed }),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Failed to update note.");
      }

      const updated: CourseNoteItem = json.data;
      setAllNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
      setEditingNoteId(null);
      setEditingContent("");

      toast({
        type: "success",
        title: "Note Updated",
        message: "Your changes have been saved.",
      });
    } catch (err: any) {
      toast({
        type: "error",
        title: "Update Failed",
        message: err.message || "Unable to update note.",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  // Confirm Delete
  const handleConfirmDelete = async () => {
    if (!notePendingDelete) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/v1/learning/notes/${notePendingDelete.id}`, {
        method: "DELETE",
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Failed to delete note.");
      }

      const deletedId = notePendingDelete.id;
      setAllNotes((prev) => {
        const next = prev.filter((n) => n.id !== deletedId);
        onTotalCountChange?.(next.length);
        return next;
      });
      if (editingNoteId === deletedId) {
        setEditingNoteId(null);
        setEditingContent("");
      }
      setNotePendingDelete(null);

      toast({
        type: "success",
        title: "Note Deleted",
        message: "The selected note has been permanently removed.",
      });
    } catch (err: any) {
      toast({
        type: "error",
        title: "Delete Failed",
        message: err.message || "Unable to delete note.",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  // Export PDF Handler
  const handleExportPdf = async (
    scope: "course" | "module" | "lecture",
    targetId?: string
  ) => {
    setIsExportMenuOpen(false);
    if (isExportingPdf) return;
    setIsExportingPdf(true);

    try {
      const params = new URLSearchParams();
      if (courseId) params.set("courseId", courseId);
      else params.set("courseSlug", courseSlug);
      params.set("scope", scope);
      if (scope === "module" && targetId) params.set("moduleId", targetId);
      if (scope === "lecture" && targetId) params.set("lessonId", targetId);

      const res = await fetch(`/api/v1/learning/notes/export?${params.toString()}`);
      if (!res.ok) {
        let message = "Failed to generate PDF export.";
        try {
          const errJson = await res.json();
          if (errJson?.error?.message) message = errJson.error.message;
        } catch {}
        throw new Error(message);
      }

      const disposition = res.headers.get("Content-Disposition") || "";
      const filenameMatch = disposition.match(/filename="?([^"]+)"?/i);
      const filename = filenameMatch?.[1] || `${courseTitle.replace(/[^a-zA-Z0-9]+/g, "_")}_My_Notes.pdf`;

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast({
        type: "success",
        title: "PDF Exported!",
        message: `${filename} has been downloaded.`,
      });
    } catch (err: any) {
      toast({
        type: "error",
        title: "Export Failed",
        message: err.message || "Could not export notes PDF.",
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  const hasActiveFilters = searchQuery.trim().length > 0 || lectureFilter !== "all";
  const currentModuleId = currentLesson.moduleId || availableModules[0]?.moduleId;
  const currentModuleNoteCount = currentModuleId
    ? allNotes.filter((n) => n.moduleId === currentModuleId).length
    : 0;
  const currentLectureNoteCount = noteCountByLesson.get(currentLesson.id) || 0;

  return (
    <div className="space-y-6 text-left">
      {/* ================================================================= */}
      {/* A. NOTE CREATION COMPOSER (Udemy-Inspired)                        */}
      {/* ================================================================= */}
      <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 sm:p-5 space-y-4 shadow-subtle">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-brand-400 block">
              Currently Watching
            </span>
            <p className="text-xs sm:text-sm font-bold text-white truncate">
              Lecture {currentLessonIndex + 1}: {currentLesson.title}
            </p>
          </div>

          {/* Live Video Timestamp Capture Badge / Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            {canCaptureTimestamp ? (
              <button
                type="button"
                onClick={() => setIncludeTimestamp((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-bold border transition-all ${
                  includeTimestamp
                    ? "bg-brand-600/20 text-brand-300 border-brand-500/50 hover:bg-brand-600/30"
                    : "bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200"
                }`}
                title={
                  includeTimestamp
                    ? "Click to save note without video timestamp"
                    : "Click to attach current video timestamp"
                }
              >
                <Clock className="w-3.5 h-3.5" />
                <span>
                  {includeTimestamp
                    ? `Current Timestamp: ${formatTimestamp(livePlaybackTime)}`
                    : "Timestamp Off"}
                </span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-slate-800/80 text-slate-400 border border-slate-700/80">
                <Clock className="w-3 h-3" />
                <span>No video timestamp</span>
              </span>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <textarea
            rows={4}
            value={draftContent}
            onChange={(e) => setDraftContent(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                e.preventDefault();
                handleSaveNote();
              }
            }}
            maxLength={10000}
            className="w-full bg-slate-950/90 border border-slate-800 rounded-xl p-3.5 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500/40 resize-y transition-colors leading-relaxed"
            placeholder="Write your notes here..."
            aria-label="Write a new note"
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-[11px] text-slate-500">
              {draftContent.length > 0 ? `${draftContent.length.toLocaleString()} / 10,000 chars • ` : ""}
              Tip: Press <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">Ctrl</kbd> +{" "}
              <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">Enter</kbd> to save
            </span>

            <Button
              onClick={handleSaveNote}
              isLoading={isSaving}
              disabled={isSaving || !draftContent.trim()}
              variant="primary"
              size="sm"
              className="bg-brand-600 hover:bg-brand-700 text-white font-bold self-end sm:self-auto"
              leftIcon={<Bookmark className="w-3.5 h-3.5" />}
            >
              Save Note
            </Button>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* B. MY NOTES HEADER, SEARCH, EXPORT PDF BUTTON                     */}
      {/* ================================================================= */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h3 className="font-heading text-base font-extrabold text-white">My Notes</h3>
            <Badge
              variant="brand"
              size="sm"
              className="bg-brand-600/20 text-brand-300 border border-brand-500/30 font-bold"
            >
              {allNotes.length} {allNotes.length === 1 ? "note" : "notes"}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search Field */}
            <div className="relative flex-1 sm:flex-initial sm:w-56 min-w-[170px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notes..."
                aria-label="Search notes"
                className="w-full h-9 pl-8 pr-7 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-brand-500 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Split Export My Notes PDF Button */}
            <div className="relative flex" ref={exportMenuRef}>
              <button
                type="button"
                onClick={() => handleExportPdf("course")}
                disabled={isExportingPdf || allNotes.length === 0}
                className="h-9 inline-flex items-center gap-1.5 px-3 rounded-l-lg bg-cyanAccent-500/15 hover:bg-cyanAccent-500/25 border border-cyanAccent-500/40 text-cyanAccent-300 text-xs font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                title="Download all notes for this course as a formatted PDF"
              >
                {isExportingPdf ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>Download My Notes PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setIsExportMenuOpen((prev) => !prev)}
                disabled={isExportingPdf || allNotes.length === 0}
                aria-label="More export options"
                aria-haspopup="menu"
                aria-expanded={isExportMenuOpen}
                className="h-9 px-2 rounded-r-lg bg-cyanAccent-500/15 hover:bg-cyanAccent-500/25 border border-l-0 border-cyanAccent-500/40 text-cyanAccent-300 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {isExportMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-1.5 w-64 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl py-1.5 z-40 text-xs"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleExportPdf("course")}
                    className="w-full text-left px-3.5 py-2 hover:bg-slate-800 text-slate-200 flex items-center justify-between gap-2"
                  >
                    <span className="font-semibold">All Course Notes</span>
                    <span className="text-[10px] text-slate-400 font-mono">{allNotes.length}</span>
                  </button>

                  {currentModuleId && (
                    <button
                      type="button"
                      role="menuitem"
                      disabled={currentModuleNoteCount === 0}
                      onClick={() => handleExportPdf("module", currentModuleId)}
                      className="w-full text-left px-3.5 py-2 hover:bg-slate-800 text-slate-200 flex items-center justify-between gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <span className="truncate">Current Module Only</span>
                      <span className="text-[10px] text-slate-400 font-mono shrink-0">
                        {currentModuleNoteCount}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    role="menuitem"
                    disabled={currentLectureNoteCount === 0}
                    onClick={() => handleExportPdf("lecture", currentLesson.id)}
                    className="w-full text-left px-3.5 py-2 hover:bg-slate-800 text-slate-200 flex items-center justify-between gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <span className="truncate">Current Lecture Only</span>
                    <span className="text-[10px] text-slate-400 font-mono shrink-0">
                      {currentLectureNoteCount}
                    </span>
                  </button>

                  {availableModules.length > 1 && (
                    <>
                      <div className="my-1 border-t border-slate-800" />
                      <div className="px-3.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Export By Module
                      </div>
                      <div className="max-h-36 overflow-y-auto">
                        {availableModules.map((mod) => (
                          <button
                            key={mod.moduleId}
                            type="button"
                            role="menuitem"
                            disabled={mod.noteCount === 0}
                            onClick={() => handleExportPdf("module", mod.moduleId)}
                            className="w-full text-left px-3.5 py-1.5 hover:bg-slate-800 text-slate-300 flex items-center justify-between gap-2 disabled:opacity-35 disabled:cursor-not-allowed"
                          >
                            <span className="truncate">{mod.moduleTitle}</span>
                            <span className="text-[10px] text-slate-500 font-mono shrink-0">
                              {mod.noteCount}
                            </span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* C. Filters & Sorting Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          {/* Filter by Lecture */}
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <label htmlFor="notes-lecture-filter" className="sr-only">
              Filter by Lecture
            </label>
            <select
              id="notes-lecture-filter"
              value={lectureFilter}
              onChange={(e) => setLectureFilter(e.target.value)}
              className="w-full sm:max-w-xs h-9 rounded-lg bg-slate-900 border border-slate-800 px-2.5 text-xs text-slate-200 focus:outline-none focus:border-brand-500"
            >
              <option value="all">All Lectures ({allNotes.length})</option>
              {lessons.map((lesson, idx) => {
                const cnt = noteCountByLesson.get(lesson.id) || 0;
                return (
                  <option key={lesson.id} value={lesson.id}>
                    {idx + 1}. {lesson.title} {cnt > 0 ? `(${cnt})` : ""}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Sort Notes */}
          <div className="flex items-center gap-2 shrink-0">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <label htmlFor="notes-sort-select" className="sr-only">
              Sort Notes
            </label>
            <select
              id="notes-sort-select"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as NotesSortOption)}
              className="h-9 rounded-lg bg-slate-900 border border-slate-800 px-2.5 text-xs text-slate-200 focus:outline-none focus:border-brand-500"
            >
              <option value="recent">Sort: Most Recent</option>
              <option value="oldest">Sort: Oldest First</option>
              <option value="lecture">Sort: Lecture Order</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setLectureFilter("all");
              }}
              className="text-xs text-brand-400 hover:text-brand-300 font-semibold self-start sm:self-auto px-1 whitespace-nowrap"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* ================================================================= */}
      {/* D. CHAPTER-WISE NOTES LIST                                        */}
      {/* ================================================================= */}
      {isLoading ? (
        <div className="space-y-3" aria-label="Loading notes">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="rounded-xl bg-slate-900 border border-slate-800 p-5 space-y-3 animate-pulse"
            >
              <div className="h-4 w-48 bg-slate-800 rounded" />
              <div className="h-3 w-full bg-slate-800/80 rounded" />
              <div className="h-3 w-3/4 bg-slate-800/60 rounded" />
            </div>
          ))}
        </div>
      ) : fetchError ? (
        <div className="rounded-xl bg-rose-950/30 border border-rose-900/60 p-6 text-center space-y-3">
          <AlertCircle className="w-7 h-7 text-rose-400 mx-auto" />
          <p className="text-xs text-rose-200">{fetchError}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchNotes}
            className="border-rose-700 text-rose-200 hover:bg-rose-900/40"
          >
            Retry
          </Button>
        </div>
      ) : allNotes.length === 0 ? (
        <div className="rounded-xl bg-slate-900/50 border border-dashed border-slate-800 p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-800/80 text-slate-400 flex items-center justify-center mx-auto border border-slate-700/60">
            <Bookmark className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-slate-200 max-w-md mx-auto">
            You haven&apos;t created any notes yet. Start taking notes while watching your lessons.
          </p>
          <p className="text-xs text-slate-500">
            Notes are automatically tagged with your current lecture and video timestamp and can be exported as a PDF anytime.
          </p>
        </div>
      ) : groupedModules.length === 0 ? (
        <div className="rounded-xl bg-slate-900/50 border border-slate-800 p-8 text-center space-y-3">
          <Search className="w-7 h-7 text-slate-500 mx-auto" />
          <p className="text-sm font-semibold text-slate-300">No notes match your search or filter.</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSearchQuery("");
              setLectureFilter("all");
            }}
            className="border-slate-700 text-slate-200 hover:bg-slate-800"
          >
            Clear Filters
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedModules.map((modGroup) => (
            <section
              key={modGroup.moduleId}
              className="rounded-xl border border-slate-800/90 bg-slate-900/40 overflow-hidden"
            >
              {/* Module Heading Banner */}
              <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Layers className="w-4 h-4 text-cyanAccent-400 shrink-0" />
                  <h4 className="font-heading text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-100 truncate">
                    {modGroup.moduleTitle}
                  </h4>
                </div>
                <span className="text-[11px] font-semibold text-slate-400 shrink-0">
                  {modGroup.totalNotes} {modGroup.totalNotes === 1 ? "note" : "notes"}
                </span>
              </div>

              {/* Lectures inside Module */}
              <div className="divide-y divide-slate-800/70">
                {modGroup.lectures.map((lecGroup) => (
                  <div key={lecGroup.lessonId} className="p-4 sm:p-5 space-y-3.5">
                    {/* Lecture Heading */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5 min-w-0">
                        {lecGroup.chapterTitle && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-brand-400 block">
                            {lecGroup.chapterTitle}
                          </span>
                        )}
                        <div className="flex items-center gap-2">
                          <BookOpen className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <h5 className="font-heading text-xs sm:text-sm font-bold text-white truncate">
                            {lecGroup.lectureNumber}. {lecGroup.lessonTitle}
                          </h5>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleExportPdf("lecture", lecGroup.lessonId)}
                        disabled={isExportingPdf}
                        title={`Export notes for Lecture ${lecGroup.lectureNumber}`}
                        className="text-[11px] text-slate-400 hover:text-cyanAccent-300 inline-flex items-center gap-1 shrink-0 transition-colors"
                      >
                        <Download className="w-3 h-3" />
                        <span className="hidden sm:inline">PDF</span>
                      </button>
                    </div>

                    {/* Note Cards under this Lecture */}
                    <div className="space-y-2.5">
                      {lecGroup.notes.map((note) => {
                        const isEditing = editingNoteId === note.id;
                        const isEdited =
                          new Date(note.updatedAt).getTime() - new Date(note.createdAt).getTime() > 1500;

                        return (
                          <div
                            key={note.id}
                            className="rounded-lg bg-slate-950/80 border border-slate-800 border-l-4 border-l-brand-500 p-3.5 sm:p-4 space-y-2.5 transition-colors hover:border-slate-700"
                          >
                            {/* Card Top Meta Row */}
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                {note.videoTimestamp !== null ? (
                                  <button
                                    type="button"
                                    onClick={() => onJumpToTimestamp(note.lessonId, note.videoTimestamp!)}
                                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-brand-600/20 hover:bg-brand-600/40 text-brand-300 border border-brand-500/40 text-xs font-mono font-bold transition-colors cursor-pointer"
                                    title={`Jump to ${formatTimestamp(note.videoTimestamp)} in Lecture ${note.lectureNumber}`}
                                  >
                                    <Play className="w-2.5 h-2.5 fill-current" />
                                    <span>{formatTimestamp(note.videoTimestamp)}</span>
                                  </button>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800/80 text-slate-400 border border-slate-700/60 text-[11px] font-medium">
                                    <Clock className="w-2.5 h-2.5" />
                                    <span>No timestamp</span>
                                  </span>
                                )}

                                <span className="text-[11px] text-slate-500">
                                  {formatCreatedDateTime(note.createdAt)}
                                  {isEdited && (
                                    <span
                                      className="ml-1.5 text-slate-400 italic"
                                      title={`Last updated ${formatCreatedDateTime(note.updatedAt)}`}
                                    >
                                      (edited)
                                    </span>
                                  )}
                                </span>
                              </div>

                              {/* Edit & Delete Controls */}
                              {!isEditing && (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleStartEdit(note)}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
                                    aria-label={`Edit note from ${formatTimestamp(note.videoTimestamp)}`}
                                  >
                                    <Edit3 className="w-3 h-3" />
                                    <span>Edit</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setNotePendingDelete(note)}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-950/50 transition-colors"
                                    aria-label={`Delete note from ${formatTimestamp(note.videoTimestamp)}`}
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>Delete</span>
                                  </button>
                                </div>
                              )}
                            </div>

                            {/* Card Body or Inline Editor */}
                            {isEditing ? (
                              <div className="space-y-2.5 pt-1">
                                <textarea
                                  rows={4}
                                  value={editingContent}
                                  onChange={(e) => setEditingContent(e.target.value)}
                                  maxLength={10000}
                                  className="w-full bg-slate-900 border border-brand-500/60 rounded-lg p-3 text-xs sm:text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand-500 resize-y leading-relaxed"
                                  aria-label="Edit note content"
                                  autoFocus
                                />
                                <div className="flex items-center justify-end gap-2">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    disabled={isUpdating}
                                    onClick={() => {
                                      setEditingNoteId(null);
                                      setEditingContent("");
                                    }}
                                    className="text-slate-400 hover:text-white hover:bg-slate-800"
                                  >
                                    Cancel
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="primary"
                                    size="sm"
                                    isLoading={isUpdating}
                                    disabled={isUpdating || !editingContent.trim()}
                                    onClick={() => handleSaveEdit(note.id)}
                                    className="bg-brand-600 hover:bg-brand-700 text-white font-bold"
                                    leftIcon={<Check className="w-3.5 h-3.5" />}
                                  >
                                    Save Changes
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <p className="text-xs sm:text-sm text-slate-200 whitespace-pre-wrap break-words leading-relaxed">
                                {note.content}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* ================================================================= */}
      {/* E. DELETE CONFIRMATION DIALOG (Dark-Themed Accessible Modal)      */}
      {/* ================================================================= */}
      {notePendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-note-dialog-title"
        >
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => !isDeleting && setNotePendingDelete(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-6 space-y-4 text-left">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center shrink-0">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 id="delete-note-dialog-title" className="text-base font-bold text-white">
                    Delete Note?
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    This action cannot be undone.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setNotePendingDelete(null)}
                aria-label="Close confirmation dialog"
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-lg bg-slate-950/90 border border-slate-800 p-3 space-y-1">
              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <span className="font-semibold text-slate-300 truncate">
                  {notePendingDelete.lectureNumber}. {notePendingDelete.lessonTitle}
                </span>
                {notePendingDelete.videoTimestamp !== null && (
                  <span className="font-mono text-brand-400 shrink-0">
                    [{formatTimestamp(notePendingDelete.videoTimestamp)}]
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300 line-clamp-3 whitespace-pre-wrap">
                {notePendingDelete.content}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isDeleting}
                onClick={() => setNotePendingDelete(null)}
                className="bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700"
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                size="sm"
                isLoading={isDeleting}
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="bg-rose-600 hover:bg-rose-700 text-white font-bold"
              >
                Delete Note
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
