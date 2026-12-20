import { prisma } from "@/lib/prisma";
import type { NotesPdfModuleGroup } from "@/lib/pdf/notes-pdf";

export type NotesSortOrder = "recent" | "oldest" | "lecture";

export interface NoteDTO {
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

export interface LectureNotesGroup {
  lessonId: string;
  lessonTitle: string;
  lessonType: string;
  chapterTitle: string;
  lectureNumber: number;
  moduleId: string;
  moduleTitle: string;
  sortOrder: number;
  notes: NoteDTO[];
}

export interface ModuleNotesGroup {
  moduleId: string;
  moduleTitle: string;
  moduleSortOrder: number;
  totalNotes: number;
  lectures: LectureNotesGroup[];
}

export interface CourseNotesListResult {
  courseId: string;
  courseTitle: string;
  totalNotes: number;
  notes: NoteDTO[];
  groupedByModule: ModuleNotesGroup[];
}

interface LectureMeta {
  courseId: string;
  courseTitle: string;
  moduleId: string;
  moduleTitle: string;
  moduleSortOrder: number;
  moduleRank: number;
  chapterId: string;
  chapterTitle: string;
  chapterSortOrder: number;
  lessonId: string;
  lessonTitle: string;
  lessonSortOrder: number;
  lessonType: string;
  lectureNumber: number;
  globalOrder: number;
}

export class NotesServiceError extends Error {
  status: number;
  constructor(message: string, status: number = 400) {
    super(message);
    this.name = "NotesServiceError";
    this.status = status;
  }
}

export const MAX_NOTE_CONTENT_LENGTH = 10000;

/**
 * Formats seconds into MM:SS or HH:MM:SS for display.
 */
export function formatVideoTimestamp(seconds: number | null | undefined): string | null {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) {
    return null;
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

/**
 * Normalizes optional video timestamp into integer seconds >= 0, or null when unavailable.
 */
export function normalizeVideoTimestamp(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const num = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(num) || num < 0) return null;
  // Cap at 24h defensively against bogus client numbers
  return Math.min(Math.floor(num), 86400);
}

/**
 * Verifies the user is enrolled in the course, or is an ADMIN/SUPER_ADMIN or assigned instructor.
 */
async function assertCourseAccess(userId: string, courseId: string): Promise<void> {
  const [enrollment, user, instructorLink] = await Promise.all([
    prisma.enrollment.findUnique({
      where: {
        userId_courseId: { userId, courseId },
      },
      select: { id: true, status: true },
    }),
    prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, roles: true, isActive: true },
    }),
    prisma.courseInstructor.findUnique({
      where: {
        courseId_userId: { courseId, userId },
      },
      select: { id: true },
    }),
  ]);

  if (!user || !user.isActive) {
    throw new NotesServiceError("User account inactive or not found.", 401);
  }

  const roles = user.roles.split(",").map((r) => r.trim().toUpperCase());
  const isPrivileged = roles.includes("ADMIN") || roles.includes("SUPER_ADMIN") || Boolean(instructorLink);

  if (!enrollment && !isPrivileged) {
    throw new NotesServiceError("You must be enrolled in this course to manage notes.", 403);
  }
}

/**
 * Builds deterministic curriculum metadata (module rank, lecture numbers) for every lesson in a course.
 */
export async function buildCourseLectureMap(courseId: string): Promise<{
  courseTitle: string;
  lectureMap: Map<string, LectureMeta>;
  moduleTitleMap: Map<string, { title: string; sortOrder: number; rank: number }>;
}> {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: {
      id: true,
      title: true,
      modules: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          title: true,
          sortOrder: true,
          chapters: {
            orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
            select: {
              id: true,
              title: true,
              sortOrder: true,
              lessons: {
                orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
                select: {
                  id: true,
                  title: true,
                  sortOrder: true,
                  lessonType: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!course) {
    throw new NotesServiceError("Course not found.", 404);
  }

  const lectureMap = new Map<string, LectureMeta>();
  const moduleTitleMap = new Map<string, { title: string; sortOrder: number; rank: number }>();

  let lectureNumber = 1;
  course.modules.forEach((mod, modIdx) => {
    moduleTitleMap.set(mod.id, { title: mod.title, sortOrder: mod.sortOrder, rank: modIdx });
    for (const chap of mod.chapters) {
      for (const les of chap.lessons) {
        lectureMap.set(les.id, {
          courseId: course.id,
          courseTitle: course.title,
          moduleId: mod.id,
          moduleTitle: mod.title,
          moduleSortOrder: mod.sortOrder,
          moduleRank: modIdx,
          chapterId: chap.id,
          chapterTitle: chap.title,
          chapterSortOrder: chap.sortOrder,
          lessonId: les.id,
          lessonTitle: les.title,
          lessonSortOrder: les.sortOrder,
          lessonType: les.lessonType,
          lectureNumber,
          globalOrder: lectureNumber,
        });
        lectureNumber++;
      }
    }
  });

  return { courseTitle: course.title, lectureMap, moduleTitleMap };
}

function enrichNoteRow(
  row: {
    id: string;
    userId: string;
    courseId: string;
    moduleId: string;
    lessonId: string;
    content: string;
    videoTimestamp: number | null;
    createdAt: Date;
    updatedAt: Date;
    course?: { title: string };
    module?: { title: string; sortOrder: number };
    lesson?: { title: string; sortOrder: number; lessonType: string; chapter?: { id: string; title: string; sortOrder: number } };
  },
  courseTitle: string,
  lectureMap: Map<string, LectureMeta>
): NoteDTO {
  const meta = lectureMap.get(row.lessonId);
  return {
    id: row.id,
    userId: row.userId,
    courseId: row.courseId,
    moduleId: meta?.moduleId ?? row.moduleId,
    lessonId: row.lessonId,
    content: row.content,
    videoTimestamp: row.videoTimestamp,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    courseTitle: meta?.courseTitle ?? row.course?.title ?? courseTitle,
    moduleTitle: meta?.moduleTitle ?? row.module?.title ?? "Module",
    moduleSortOrder: meta?.moduleRank ?? row.module?.sortOrder ?? 0,
    chapterId: meta?.chapterId ?? row.lesson?.chapter?.id ?? "",
    chapterTitle: meta?.chapterTitle ?? row.lesson?.chapter?.title ?? "",
    chapterSortOrder: meta?.chapterSortOrder ?? row.lesson?.chapter?.sortOrder ?? 0,
    lectureNumber: meta?.lectureNumber ?? 1,
    lessonTitle: meta?.lessonTitle ?? row.lesson?.title ?? "Lesson",
    lessonSortOrder: meta?.lessonSortOrder ?? row.lesson?.sortOrder ?? 0,
    lessonType: meta?.lessonType ?? row.lesson?.lessonType ?? "VIDEO",
  };
}

/**
 * Groups notes into Module -> Lecture hierarchy respecting the requested sort mode.
 */
export function groupNotesByModule(notes: NoteDTO[], sort: NotesSortOrder = "lecture"): ModuleNotesGroup[] {
  const moduleMap = new Map<
    string,
    {
      moduleId: string;
      moduleTitle: string;
      moduleSortOrder: number;
      lecturesMap: Map<string, LectureNotesGroup>;
      latestCreatedMs: number;
      earliestCreatedMs: number;
    }
  >();

  for (const note of notes) {
    const createdMs = new Date(note.createdAt).getTime();
    let modEntry = moduleMap.get(note.moduleId);
    if (!modEntry) {
      modEntry = {
        moduleId: note.moduleId,
        moduleTitle: note.moduleTitle,
        moduleSortOrder: note.moduleSortOrder,
        lecturesMap: new Map(),
        latestCreatedMs: createdMs,
        earliestCreatedMs: createdMs,
      };
      moduleMap.set(note.moduleId, modEntry);
    } else {
      modEntry.latestCreatedMs = Math.max(modEntry.latestCreatedMs, createdMs);
      modEntry.earliestCreatedMs = Math.min(modEntry.earliestCreatedMs, createdMs);
    }

    let lecEntry = modEntry.lecturesMap.get(note.lessonId);
    if (!lecEntry) {
      lecEntry = {
        lessonId: note.lessonId,
        lessonTitle: note.lessonTitle,
        lessonType: note.lessonType,
        chapterTitle: note.chapterTitle,
        lectureNumber: note.lectureNumber,
        moduleId: note.moduleId,
        moduleTitle: note.moduleTitle,
        sortOrder: note.lectureNumber,
        notes: [],
      };
      modEntry.lecturesMap.set(note.lessonId, lecEntry);
    }

    lecEntry.notes.push(note);
  }

  const moduleEntries = Array.from(moduleMap.values());

  // Sort modules
  if (sort === "recent") {
    moduleEntries.sort((a, b) => b.latestCreatedMs - a.latestCreatedMs || a.moduleSortOrder - b.moduleSortOrder);
  } else if (sort === "oldest") {
    moduleEntries.sort((a, b) => a.earliestCreatedMs - b.earliestCreatedMs || a.moduleSortOrder - b.moduleSortOrder);
  } else {
    moduleEntries.sort((a, b) => a.moduleSortOrder - b.moduleSortOrder);
  }

  return moduleEntries.map((mod) => {
    const lectures = Array.from(mod.lecturesMap.values());

    // Sort notes inside each lecture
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

    // Sort lectures inside module
    if (sort === "recent") {
      lectures.sort((a, b) => {
        const latestA = a.notes[0] ? new Date(a.notes[0].createdAt).getTime() : 0;
        const latestB = b.notes[0] ? new Date(b.notes[0].createdAt).getTime() : 0;
        return latestB - latestA || a.lectureNumber - b.lectureNumber;
      });
    } else if (sort === "oldest") {
      lectures.sort((a, b) => {
        const earliestA = a.notes[0] ? new Date(a.notes[0].createdAt).getTime() : 0;
        const earliestB = b.notes[0] ? new Date(b.notes[0].createdAt).getTime() : 0;
        return earliestA - earliestB || a.lectureNumber - b.lectureNumber;
      });
    } else {
      lectures.sort((a, b) => a.lectureNumber - b.lectureNumber);
    }

    return {
      moduleId: mod.moduleId,
      moduleTitle: mod.moduleTitle,
      moduleSortOrder: mod.moduleSortOrder,
      totalNotes: lectures.reduce((sum, l) => sum + l.notes.length, 0),
      lectures,
    };
  });
}

export class NotesService {
  /**
   * Lists the authenticated learner's notes for a course, with search, module/lecture filter, and sort.
   */
  static async listNotesForCourse(params: {
    userId: string;
    courseId: string;
    moduleId?: string | null;
    lessonId?: string | null;
    search?: string | null;
    sort?: NotesSortOrder;
  }): Promise<CourseNotesListResult> {
    const { userId, courseId, moduleId, lessonId, search, sort = "recent" } = params;

    await assertCourseAccess(userId, courseId);

    const { courseTitle, lectureMap } = await buildCourseLectureMap(courseId);

    const whereClause: {
      userId: string;
      courseId: string;
      moduleId?: string;
      lessonId?: string;
    } = {
      userId,
      courseId,
    };

    if (moduleId && moduleId !== "all") {
      whereClause.moduleId = moduleId;
    }
    if (lessonId && lessonId !== "all") {
      whereClause.lessonId = lessonId;
    }

    const rows = await prisma.lessonNote.findMany({
      where: whereClause,
      orderBy: [{ createdAt: sort === "oldest" ? "asc" : "desc" }],
      include: {
        course: { select: { title: true } },
        module: { select: { title: true, sortOrder: true } },
        lesson: {
          select: {
            title: true,
            sortOrder: true,
            lessonType: true,
            chapter: { select: { id: true, title: true, sortOrder: true } },
          },
        },
      },
    });

    let enriched = rows.map((r) => enrichNoteRow(r, courseTitle, lectureMap));

    // Case-insensitive search across note content, lecture title, module title, chapter title, and formatted timestamp
    const cleanSearch = search?.trim().toLowerCase();
    if (cleanSearch) {
      enriched = enriched.filter((n) => {
        const tsLabel = formatVideoTimestamp(n.videoTimestamp)?.toLowerCase() ?? "";
        return (
          n.content.toLowerCase().includes(cleanSearch) ||
          n.lessonTitle.toLowerCase().includes(cleanSearch) ||
          n.moduleTitle.toLowerCase().includes(cleanSearch) ||
          n.chapterTitle.toLowerCase().includes(cleanSearch) ||
          tsLabel.includes(cleanSearch)
        );
      });
    }

    // Apply flat list sorting
    if (sort === "recent") {
      enriched.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else if (sort === "oldest") {
      enriched.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    } else {
      enriched.sort((a, b) => {
        if (a.lectureNumber !== b.lectureNumber) return a.lectureNumber - b.lectureNumber;
        const tsA = a.videoTimestamp ?? Number.MAX_SAFE_INTEGER;
        const tsB = b.videoTimestamp ?? Number.MAX_SAFE_INTEGER;
        if (tsA !== tsB) return tsA - tsB;
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      });
    }

    const groupedByModule = groupNotesByModule(enriched, sort);

    return {
      courseId,
      courseTitle,
      totalNotes: enriched.length,
      notes: enriched,
      groupedByModule,
    };
  }

  /**
   * Creates a new note linked authoritatively to the lesson's module and course.
   * Deduplicates rapid accidental double-submissions (identical content + timestamp within 5s).
   */
  static async createNote(params: {
    userId: string;
    lessonId: string;
    content: string;
    videoTimestamp?: unknown;
  }): Promise<{ note: NoteDTO; deduplicated: boolean }> {
    const trimmedContent = typeof params.content === "string" ? params.content.trim() : "";
    if (!trimmedContent) {
      throw new NotesServiceError("Note content cannot be empty.", 400);
    }
    if (trimmedContent.length > MAX_NOTE_CONTENT_LENGTH) {
      throw new NotesServiceError(`Note content must not exceed ${MAX_NOTE_CONTENT_LENGTH} characters.`, 400);
    }

    const lesson = await prisma.lesson.findUnique({
      where: { id: params.lessonId },
      include: {
        chapter: {
          include: {
            module: {
              include: {
                course: { select: { id: true, title: true } },
              },
            },
          },
        },
      },
    });

    if (!lesson) {
      throw new NotesServiceError("Lesson not found.", 404);
    }

    const courseId = lesson.chapter.module.course.id;
    const moduleId = lesson.chapter.module.id;

    await assertCourseAccess(params.userId, courseId);

    const normalizedTimestamp = normalizeVideoTimestamp(params.videoTimestamp);

    // Prevent accidental rapid duplicate submissions within a 5-second window
    const duplicateWindow = new Date(Date.now() - 5000);
    const existingRecent = await prisma.lessonNote.findFirst({
      where: {
        userId: params.userId,
        lessonId: lesson.id,
        content: trimmedContent,
        videoTimestamp: normalizedTimestamp,
        createdAt: { gte: duplicateWindow },
      },
      include: {
        course: { select: { title: true } },
        module: { select: { title: true, sortOrder: true } },
        lesson: {
          select: {
            title: true,
            sortOrder: true,
            lessonType: true,
            chapter: { select: { id: true, title: true, sortOrder: true } },
          },
        },
      },
    });

    const { courseTitle, lectureMap } = await buildCourseLectureMap(courseId);

    if (existingRecent) {
      return {
        note: enrichNoteRow(existingRecent, courseTitle, lectureMap),
        deduplicated: true,
      };
    }

    const created = await prisma.lessonNote.create({
      data: {
        userId: params.userId,
        courseId,
        moduleId,
        lessonId: lesson.id,
        content: trimmedContent,
        videoTimestamp: normalizedTimestamp,
      },
      include: {
        course: { select: { title: true } },
        module: { select: { title: true, sortOrder: true } },
        lesson: {
          select: {
            title: true,
            sortOrder: true,
            lessonType: true,
            chapter: { select: { id: true, title: true, sortOrder: true } },
          },
        },
      },
    });

    return {
      note: enrichNoteRow(created, courseTitle, lectureMap),
      deduplicated: false,
    };
  }

  /**
   * Reads a single note with strict ownership verification (404 if missing, 403 if another user's note).
   */
  static async getNoteById(params: { userId: string; noteId: string }): Promise<NoteDTO> {
    const note = await prisma.lessonNote.findUnique({
      where: { id: params.noteId },
      include: {
        course: { select: { title: true } },
        module: { select: { title: true, sortOrder: true } },
        lesson: {
          select: {
            title: true,
            sortOrder: true,
            lessonType: true,
            chapter: { select: { id: true, title: true, sortOrder: true } },
          },
        },
      },
    });

    if (!note) {
      throw new NotesServiceError("Note not found.", 404);
    }

    if (note.userId !== params.userId) {
      throw new NotesServiceError("Forbidden: You do not have permission to access this note.", 403);
    }

    const { courseTitle, lectureMap } = await buildCourseLectureMap(note.courseId);
    return enrichNoteRow(note, courseTitle, lectureMap);
  }

  /**
   * Updates only the content (and updatedAt) of a note belonging to the authenticated user.
   */
  static async updateNote(params: { userId: string; noteId: string; content: string }): Promise<NoteDTO> {
    const trimmedContent = typeof params.content === "string" ? params.content.trim() : "";
    if (!trimmedContent) {
      throw new NotesServiceError("Note content cannot be empty.", 400);
    }
    if (trimmedContent.length > MAX_NOTE_CONTENT_LENGTH) {
      throw new NotesServiceError(`Note content must not exceed ${MAX_NOTE_CONTENT_LENGTH} characters.`, 400);
    }

    const existing = await prisma.lessonNote.findUnique({
      where: { id: params.noteId },
      select: { id: true, userId: true, courseId: true },
    });

    if (!existing) {
      throw new NotesServiceError("Note not found.", 404);
    }

    if (existing.userId !== params.userId) {
      throw new NotesServiceError("Forbidden: You do not have permission to edit this note.", 403);
    }

    const updated = await prisma.lessonNote.update({
      where: { id: params.noteId },
      data: {
        content: trimmedContent,
      },
      include: {
        course: { select: { title: true } },
        module: { select: { title: true, sortOrder: true } },
        lesson: {
          select: {
            title: true,
            sortOrder: true,
            lessonType: true,
            chapter: { select: { id: true, title: true, sortOrder: true } },
          },
        },
      },
    });

    const { courseTitle, lectureMap } = await buildCourseLectureMap(existing.courseId);
    return enrichNoteRow(updated, courseTitle, lectureMap);
  }

  /**
   * Deletes a single note belonging strictly to the authenticated user.
   */
  static async deleteNote(params: { userId: string; noteId: string }): Promise<{ deletedId: string }> {
    const existing = await prisma.lessonNote.findUnique({
      where: { id: params.noteId },
      select: { id: true, userId: true },
    });

    if (!existing) {
      throw new NotesServiceError("Note not found.", 404);
    }

    if (existing.userId !== params.userId) {
      throw new NotesServiceError("Forbidden: You do not have permission to delete this note.", 403);
    }

    await prisma.lessonNote.delete({
      where: { id: params.noteId },
    });

    return { deletedId: params.noteId };
  }

  /**
   * Prepares hierarchical, lecture-ordered note groups for PDF export.
   * Always enforces authenticated user ownership and supports course, module, or lecture scopes.
   */
  static async getNotesForPdfExport(params: {
    userId: string;
    courseId: string;
    scope: "course" | "module" | "lecture";
    moduleId?: string | null;
    lessonId?: string | null;
  }): Promise<{
    courseTitle: string;
    learnerName: string;
    totalNotes: number;
    scopeLabel: string;
    scopeName?: string;
    modules: NotesPdfModuleGroup[];
  }> {
    const { userId, courseId, scope, moduleId, lessonId } = params;

    await assertCourseAccess(userId, courseId);

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { fullName: true },
    });

    if (!user) {
      throw new NotesServiceError("User not found.", 404);
    }

    const { courseTitle, lectureMap, moduleTitleMap } = await buildCourseLectureMap(courseId);

    let filterModuleId: string | undefined;
    let filterLessonId: string | undefined;
    let scopeLabel = "All Course Notes";
    let scopeName: string | undefined;

    if (scope === "module") {
      if (!moduleId) {
        throw new NotesServiceError("moduleId is required for module export scope.", 400);
      }
      const modInfo = moduleTitleMap.get(moduleId);
      if (!modInfo) {
        throw new NotesServiceError("Selected module does not belong to this course.", 404);
      }
      filterModuleId = moduleId;
      scopeLabel = `Module: ${modInfo.title}`;
      scopeName = modInfo.title;
    } else if (scope === "lecture") {
      if (!lessonId) {
        throw new NotesServiceError("lessonId is required for lecture export scope.", 400);
      }
      const lecInfo = lectureMap.get(lessonId);
      if (!lecInfo) {
        throw new NotesServiceError("Selected lecture does not belong to this course.", 404);
      }
      filterLessonId = lessonId;
      scopeLabel = `Lecture ${lecInfo.lectureNumber}: ${lecInfo.lessonTitle}`;
      scopeName = `Lecture_${lecInfo.lectureNumber}`;
    }

    const listResult = await this.listNotesForCourse({
      userId,
      courseId,
      moduleId: filterModuleId,
      lessonId: filterLessonId,
      sort: "lecture",
    });

    const modules: NotesPdfModuleGroup[] = listResult.groupedByModule.map((mod) => ({
      moduleId: mod.moduleId,
      moduleTitle: mod.moduleTitle,
      lectures: mod.lectures.map((lec) => ({
        lessonId: lec.lessonId,
        lectureNumber: lec.lectureNumber,
        lessonTitle: lec.lessonTitle,
        chapterTitle: lec.chapterTitle || undefined,
        notes: lec.notes.map((n) => ({
          id: n.id,
          content: n.content,
          videoTimestamp: n.videoTimestamp,
          createdAt: n.createdAt,
          updatedAt: n.updatedAt,
        })),
      })),
    }));

    return {
      courseTitle,
      learnerName: user.fullName,
      totalNotes: listResult.totalNotes,
      scopeLabel,
      scopeName,
      modules,
    };
  }
}
