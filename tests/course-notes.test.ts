import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "../src/lib/prisma";
import { generateToken } from "../src/lib/auth";
import {
  GET as listNotesGET,
  POST as createNotePOST,
} from "../src/app/api/v1/learning/notes/route";
import {
  GET as getNoteGET,
  PATCH as updateNotePATCH,
  DELETE as deleteNoteDELETE,
} from "../src/app/api/v1/learning/notes/[id]/route";
import { GET as exportNotesGET } from "../src/app/api/v1/learning/notes/export/route";
import {
  generateNotesPdf,
  buildNotesPdfFilename,
  formatPdfTimestamp,
} from "../src/lib/pdf/notes-pdf";

describe("Udemy-Style Chapter-Wise Notes Management & PDF Export", () => {
  let learnerA: any;
  let learnerB: any;
  let unEnrolledLearner: any;
  let tokenA: string;
  let tokenB: string;
  let tokenUnenrolled: string;

  let testCourse: any;
  let module1: any;
  let module2: any;
  let chapter1: any;
  let chapter2: any;
  let lesson1_1: any;
  let lesson1_2: any;
  let lesson2_1: any;

  let createdNote1Id: string;
  let createdNote2Id: string;
  let createdNote3Id: string;

  beforeAll(async () => {
    const suffix = Date.now();

    // 1. Create isolated test users
    learnerA = await prisma.user.create({
      data: {
        email: `notes-learner-a-${suffix}@ngta.test`,
        fullName: "Chinmay Kamat",
        passwordHash: "hash123",
        roles: "LEARNER",
      },
    });

    learnerB = await prisma.user.create({
      data: {
        email: `notes-learner-b-${suffix}@ngta.test`,
        fullName: "Other Enrolled Learner",
        passwordHash: "hash123",
        roles: "LEARNER",
      },
    });

    unEnrolledLearner = await prisma.user.create({
      data: {
        email: `notes-unenrolled-${suffix}@ngta.test`,
        fullName: "Unenrolled User",
        passwordHash: "hash123",
        roles: "LEARNER",
      },
    });

    tokenA = generateToken({
      userId: learnerA.id,
      email: learnerA.email,
      fullName: learnerA.fullName,
      roles: ["LEARNER"],
    });
    tokenB = generateToken({
      userId: learnerB.id,
      email: learnerB.email,
      fullName: learnerB.fullName,
      roles: ["LEARNER"],
    });
    tokenUnenrolled = generateToken({
      userId: unEnrolledLearner.id,
      email: unEnrolledLearner.email,
      fullName: unEnrolledLearner.fullName,
      roles: ["LEARNER"],
    });

    // 2. Ensure category exists
    let category = await prisma.category.findFirst();
    if (!category) {
      category = await prisma.category.create({
        data: {
          slug: `notes-cat-${suffix}`,
          name: "Test Automation",
        },
      });
    }

    // 3. Create isolated course with 2 modules & 3 lessons
    testCourse = await prisma.course.create({
      data: {
        slug: `notes-test-course-${suffix}`,
        title: "Selenium with Java - AI Integrated Masterclass",
        description: "Test course for chapter-wise notes & PDF export.",
        categoryId: category.id,
        status: "PUBLISHED",
      },
    });

    module1 = await prisma.module.create({
      data: {
        courseId: testCourse.id,
        title: "Module 1: Foundations & Modern Java",
        sortOrder: 1,
      },
    });

    chapter1 = await prisma.chapter.create({
      data: {
        moduleId: module1.id,
        title: "Chapter 1: Setup & Architecture",
        sortOrder: 1,
      },
    });

    lesson1_1 = await prisma.lesson.create({
      data: {
        chapterId: chapter1.id,
        title: "Setting Up JDK 21 & Maven Build Pipeline",
        lessonType: "VIDEO",
        videoUrl: "/videos/sample-lesson.mp4",
        videoDurationSeconds: 720,
        sortOrder: 1,
      },
    });

    lesson1_2 = await prisma.lesson.create({
      data: {
        chapterId: chapter1.id,
        title: "WebDriver Architecture & ThreadLocal",
        lessonType: "VIDEO",
        videoUrl: "/videos/sample-lesson.mp4",
        videoDurationSeconds: 980,
        sortOrder: 2,
      },
    });

    module2 = await prisma.module.create({
      data: {
        courseId: testCourse.id,
        title: "Module 2: Advanced Automation Concepts",
        sortOrder: 2,
      },
    });

    chapter2 = await prisma.chapter.create({
      data: {
        moduleId: module2.id,
        title: "Chapter 2: Parallel Grid Execution",
        sortOrder: 1,
      },
    });

    lesson2_1 = await prisma.lesson.create({
      data: {
        chapterId: chapter2.id,
        title: "Dockerized Selenium Grid Setup",
        lessonType: "VIDEO",
        videoUrl: "/videos/sample-lesson.mp4",
        videoDurationSeconds: 840,
        sortOrder: 1,
      },
    });

    // 4. Enroll learnerA & learnerB (leave unEnrolledLearner unenrolled)
    await prisma.enrollment.createMany({
      data: [
        { userId: learnerA.id, courseId: testCourse.id, status: "ACTIVE" },
        { userId: learnerB.id, courseId: testCourse.id, status: "ACTIVE" },
      ],
    });
  });

  afterAll(async () => {
    // Clean up isolated test records cleanly (cascades modules, chapters, lessons, enrollments, notes)
    if (testCourse) {
      await prisma.course.delete({ where: { id: testCourse.id } }).catch(() => {});
    }
    for (const u of [learnerA, learnerB, unEnrolledLearner]) {
      if (u) await prisma.user.delete({ where: { id: u.id } }).catch(() => {});
    }
  });

  it("Scenario 16: returns empty list and zero count for a course without notes", async () => {
    const req = new NextRequest(
      `http://localhost:3000/api/v1/learning/notes?courseId=${testCourse.id}`,
      { headers: { Cookie: `ngta_session=${tokenA}` } }
    );
    const res = await listNotesGET(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.totalNotes).toBe(0);
    expect(json.data.notes).toEqual([]);
    expect(json.data.groupedByModule).toEqual([]);
  });

  it("Scenario 1 & 4: creates a note in Lecture 1.1 with captured video timestamp (02:53 = 173s)", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/learning/notes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: `ngta_session=${tokenA}`,
      },
      body: JSON.stringify({
        lessonId: lesson1_1.id,
        content: "Important concepts about configuring JDK 21 and Maven build pipeline.",
        videoTimestamp: 173,
      }),
    });
    const res = await createNotePOST(req);
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.lessonId).toBe(lesson1_1.id);
    expect(json.data.moduleId).toBe(module1.id);
    expect(json.data.courseId).toBe(testCourse.id);
    expect(json.data.lectureNumber).toBe(1);
    expect(json.data.videoTimestamp).toBe(173);
    expect(formatPdfTimestamp(json.data.videoTimestamp)).toBe("02:53");
    createdNote1Id = json.data.id;
  });

  it("deduplicates rapid accidental double-submissions for the same note", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/learning/notes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: `ngta_session=${tokenA}`,
      },
      body: JSON.stringify({
        lessonId: lesson1_1.id,
        content: "Important concepts about configuring JDK 21 and Maven build pipeline.",
        videoTimestamp: 173,
      }),
    });
    const res = await createNotePOST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.meta.deduplicated).toBe(true);
    expect(json.data.id).toBe(createdNote1Id);
  });

  it("Scenario 2: creates a note in Lecture 1.2 without timestamp when unavailable", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/learning/notes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: `ngta_session=${tokenA}`,
      },
      body: JSON.stringify({
        lessonId: lesson1_2.id,
        content: "Key Takeaway: ThreadLocal<WebDriver> isolates instances per test thread.",
        videoTimestamp: null,
      }),
    });
    const res = await createNotePOST(req);
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.data.lessonId).toBe(lesson1_2.id);
    expect(json.data.moduleId).toBe(module1.id);
    expect(json.data.lectureNumber).toBe(2);
    expect(json.data.videoTimestamp).toBeNull();
    createdNote2Id = json.data.id;
  });

  it("Scenario 3: creates note in Module 2 and verifies correct chapter-wise module grouping", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/learning/notes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: `ngta_session=${tokenA}`,
      },
      body: JSON.stringify({
        lessonId: lesson2_1.id,
        content: "Use Docker Compose to spin up Selenium Hub with Chrome and Firefox nodes.",
        videoTimestamp: 525,
      }),
    });
    const res = await createNotePOST(req);
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.data.moduleId).toBe(module2.id);
    expect(json.data.lectureNumber).toBe(3);
    createdNote3Id = json.data.id;

    // Fetch grouped by module in lecture order
    const listReq = new NextRequest(
      `http://localhost:3000/api/v1/learning/notes?courseId=${testCourse.id}&sort=lecture`,
      { headers: { Cookie: `ngta_session=${tokenA}` } }
    );
    const listRes = await listNotesGET(listReq);
    const listJson = await listRes.json();

    expect(listJson.data.totalNotes).toBe(3);
    expect(listJson.data.groupedByModule).toHaveLength(2);
    expect(listJson.data.groupedByModule[0].moduleId).toBe(module1.id);
    expect(listJson.data.groupedByModule[0].lectures).toHaveLength(2);
    expect(listJson.data.groupedByModule[1].moduleId).toBe(module2.id);
    expect(listJson.data.groupedByModule[1].lectures).toHaveLength(1);
  });

  it("Scenario 8 & 9: filters by lecture, searches text, and sorts correctly", async () => {
    // Filter by Lecture 1.2
    const filterReq = new NextRequest(
      `http://localhost:3000/api/v1/learning/notes?courseId=${testCourse.id}&lessonId=${lesson1_2.id}`,
      { headers: { Cookie: `ngta_session=${tokenA}` } }
    );
    const filterJson = await (await listNotesGET(filterReq)).json();
    expect(filterJson.data.totalNotes).toBe(1);
    expect(filterJson.data.notes[0].id).toBe(createdNote2Id);

    // Case-insensitive search
    const searchReq = new NextRequest(
      `http://localhost:3000/api/v1/learning/notes?courseId=${testCourse.id}&search=docker%20compose`,
      { headers: { Cookie: `ngta_session=${tokenA}` } }
    );
    const searchJson = await (await listNotesGET(searchReq)).json();
    expect(searchJson.data.totalNotes).toBe(1);
    expect(searchJson.data.notes[0].id).toBe(createdNote3Id);

    // Sort: recent vs oldest vs lecture
    const recentJson = await (
      await listNotesGET(
        new NextRequest(
          `http://localhost:3000/api/v1/learning/notes?courseId=${testCourse.id}&sort=recent`,
          { headers: { Cookie: `ngta_session=${tokenA}` } }
        )
      )
    ).json();
    expect(recentJson.data.notes[0].id).toBe(createdNote3Id);

    const oldestJson = await (
      await listNotesGET(
        new NextRequest(
          `http://localhost:3000/api/v1/learning/notes?courseId=${testCourse.id}&sort=oldest`,
          { headers: { Cookie: `ngta_session=${tokenA}` } }
        )
      )
    ).json();
    expect(oldestJson.data.notes[0].id).toBe(createdNote1Id);

    const lectureJson = await (
      await listNotesGET(
        new NextRequest(
          `http://localhost:3000/api/v1/learning/notes?courseId=${testCourse.id}&sort=lecture`,
          { headers: { Cookie: `ngta_session=${tokenA}` } }
        )
      )
    ).json();
    expect(lectureJson.data.notes.map((n: any) => n.lectureNumber)).toEqual([1, 2, 3]);
  });

  it("Scenario 6: edits note content and preserves course/module/lecture/timestamp association", async () => {
    const updatedText = "UPDATED: Configure JDK 21 LTS, JAVA_HOME, and Maven 3.9+ dependencies cleanly.";
    const req = new NextRequest(`http://localhost:3000/api/v1/learning/notes/${createdNote1Id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: `ngta_session=${tokenA}`,
      },
      body: JSON.stringify({ content: updatedText }),
    });
    const res = await updateNotePATCH(req, { params: { id: createdNote1Id } });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.content).toBe(updatedText);
    expect(json.data.lessonId).toBe(lesson1_1.id);
    expect(json.data.moduleId).toBe(module1.id);
    expect(json.data.videoTimestamp).toBe(173);

    // Confirm persistence via fresh DB read
    const persisted = await prisma.lessonNote.findUnique({ where: { id: createdNote1Id } });
    expect(persisted?.content).toBe(updatedText);
  });

  it("Scenario 10: notes persist across fresh session tokens (logout/login simulation)", async () => {
    const freshTokenA = generateToken({
      userId: learnerA.id,
      email: learnerA.email,
      fullName: learnerA.fullName,
      roles: ["LEARNER"],
    });
    const res = await listNotesGET(
      new NextRequest(`http://localhost:3000/api/v1/learning/notes?courseId=${testCourse.id}`, {
        headers: { Cookie: `ngta_session=${freshTokenA}` },
      })
    );
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.data.totalNotes).toBe(3);
  });

  it("Scenario 11: strictly enforces auth (401), enrollment (403), and ownership (403) across learners", async () => {
    // Unauthenticated requests -> 401
    expect(
      (await listNotesGET(new NextRequest(`http://localhost:3000/api/v1/learning/notes?courseId=${testCourse.id}`))).status
    ).toBe(401);
    expect(
      (
        await exportNotesGET(
          new NextRequest(`http://localhost:3000/api/v1/learning/notes/export?courseId=${testCourse.id}`)
        )
      ).status
    ).toBe(401);

    // Unenrolled user -> 403
    expect(
      (
        await listNotesGET(
          new NextRequest(`http://localhost:3000/api/v1/learning/notes?courseId=${testCourse.id}`, {
            headers: { Cookie: `ngta_session=${tokenUnenrolled}` },
          })
        )
      ).status
    ).toBe(403);

    // Learner B sees 0 of Learner A's notes
    const bListJson = await (
      await listNotesGET(
        new NextRequest(`http://localhost:3000/api/v1/learning/notes?courseId=${testCourse.id}`, {
          headers: { Cookie: `ngta_session=${tokenB}` },
        })
      )
    ).json();
    expect(bListJson.data.totalNotes).toBe(0);

    // Learner B cannot read, edit, or delete Learner A's note -> 403
    expect(
      (
        await getNoteGET(
          new NextRequest(`http://localhost:3000/api/v1/learning/notes/${createdNote1Id}`, {
            headers: { Cookie: `ngta_session=${tokenB}` },
          }),
          { params: { id: createdNote1Id } }
        )
      ).status
    ).toBe(403);

    expect(
      (
        await updateNotePATCH(
          new NextRequest(`http://localhost:3000/api/v1/learning/notes/${createdNote1Id}`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              Cookie: `ngta_session=${tokenB}`,
            },
            body: JSON.stringify({ content: "Malicious overwrite attempt" }),
          }),
          { params: { id: createdNote1Id } }
        )
      ).status
    ).toBe(403);

    expect(
      (
        await deleteNoteDELETE(
          new NextRequest(`http://localhost:3000/api/v1/learning/notes/${createdNote1Id}`, {
            method: "DELETE",
            headers: { Cookie: `ngta_session=${tokenB}` },
          }),
          { params: { id: createdNote1Id } }
        )
      ).status
    ).toBe(403);

    // Learner B exporting PDF only exports 0 notes (never Learner A's content)
    const bExportRes = await exportNotesGET(
      new NextRequest(
        `http://localhost:3000/api/v1/learning/notes/export?courseId=${testCourse.id}`,
        { headers: { Cookie: `ngta_session=${tokenB}` } }
      )
    );
    expect(bExportRes.status).toBe(200);
    const bPdfStr = Buffer.from(await bExportRes.arrayBuffer()).toString("binary");
    expect(bPdfStr).toContain("0 Notes");
    expect(bPdfStr).not.toContain("UPDATED: Configure JDK 21");
  });

  it("Scenario 12: exports complete course notes PDF with cover page, branding, module page breaks & accurate xref", async () => {
    const res = await exportNotesGET(
      new NextRequest(
        `http://localhost:3000/api/v1/learning/notes/export?courseId=${testCourse.id}&scope=course`,
        { headers: { Cookie: `ngta_session=${tokenA}` } }
      )
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    const disposition = res.headers.get("content-disposition") || "";
    expect(disposition).toContain("attachment; filename=");
    expect(disposition).toContain("My_Notes_Chinmay_Kamat.pdf");

    const buf = Buffer.from(await res.arrayBuffer());
    const text = buf.toString("binary");

    expect(text.startsWith("%PDF-1.4")).toBe(true);
    expect(text.trim().endsWith("%%EOF")).toBe(true);

    // Cover page + 2 modules = 3 pages minimum
    const pageCount = (text.match(/\/Type\s*\/Page\b/g) || []).length;
    expect(pageCount).toBeGreaterThanOrEqual(3);

    // Verify exact xref byte offset (match "\nxref\n" so we don't accidentally match "startxref\n")
    const xrefIdx = text.lastIndexOf("\nxref\n") + 1;
    const startXrefMarker = text.lastIndexOf("startxref\n") + "startxref\n".length;
    const recordedXref = parseInt(text.slice(startXrefMarker, text.indexOf("\n%%EOF")).trim(), 10);
    expect(xrefIdx).toBe(recordedXref);

    // Verify cover & module/lecture contents
    expect(text).toContain("NEXTGEN TESTING ACADEMY");
    expect(text).toContain("Chinmay Kamat");
    expect(text).toContain("3 Notes");
    expect(text).toContain("Module 1: Foundations & Modern Java");
    expect(text).toContain("Module 2: Advanced Automation Concepts");
    expect(text).toContain("02:53");
    expect(text).toContain("UPDATED: Configure JDK 21");
    expect(text).toContain("Docker Compose");
    expect(text).toContain("Page 2 of 3");
    expect(text).toContain("Page 3 of 3");
  });

  it("Scenario 13: exports only selected module notes when scope=module", async () => {
    const res = await exportNotesGET(
      new NextRequest(
        `http://localhost:3000/api/v1/learning/notes/export?courseId=${testCourse.id}&scope=module&moduleId=${module2.id}`,
        { headers: { Cookie: `ngta_session=${tokenA}` } }
      )
    );
    expect(res.status).toBe(200);
    const pdfStr = Buffer.from(await res.arrayBuffer()).toString("binary");
    expect(pdfStr).toContain("Module 2: Advanced Automation Concepts");
    expect(pdfStr).toContain("Docker Compose");
    expect(pdfStr).not.toContain("UPDATED: Configure JDK 21");
    expect(pdfStr).toContain("1 Note");
  });

  it("Scenario 14: exports only selected lecture notes when scope=lecture", async () => {
    const res = await exportNotesGET(
      new NextRequest(
        `http://localhost:3000/api/v1/learning/notes/export?courseId=${testCourse.id}&scope=lecture&lessonId=${lesson1_2.id}`,
        { headers: { Cookie: `ngta_session=${tokenA}` } }
      )
    );
    expect(res.status).toBe(200);
    const pdfStr = Buffer.from(await res.arrayBuffer()).toString("binary");
    expect(pdfStr).toContain("WebDriver Architecture");
    expect(pdfStr).toContain("ThreadLocal<WebDriver>");
    expect(pdfStr).not.toContain("Docker Compose");
    expect(pdfStr).not.toContain("UPDATED: Configure JDK 21");
    expect(pdfStr).toContain("1 Note");
  });

  it("Scenario 15: wraps very long notes across multiple PDF pages without clipping and keeps valid xref", () => {
    const longParagraph = Array.from(
      { length: 120 },
      (_, i) => `Point ${i + 1}: ThreadLocalWebDriverEnsuresParallelExecutionSafetyWithoutRaceConditionsInTestNGSuites.`
    ).join("\n");

    const pdf = generateNotesPdf({
      courseTitle: "Selenium with Java - AI Integrated Masterclass",
      learnerName: "Chinmay Kamat",
      exportDate: new Date("2026-12-19T10:00:00Z"),
      totalNotes: 1,
      scopeLabel: "All Course Notes",
      modules: [
        {
          moduleId: "m1",
          moduleTitle: "Module 1: Very Long Notes Wrapping Stress Test",
          lectures: [
            {
              lessonId: "l1",
              lectureNumber: 1,
              lessonTitle: "Stress Testing Multi-Page Continuation",
              notes: [
                {
                  id: "n1",
                  content: longParagraph,
                  videoTimestamp: 173,
                  createdAt: new Date("2026-12-19T10:00:00Z"),
                },
              ],
            },
          ],
        },
      ],
    });

    const text = pdf.toString("binary");
    const pageCount = (text.match(/\/Type\s*\/Page\b/g) || []).length;
    expect(pageCount).toBeGreaterThanOrEqual(4); // cover + at least 3 continuation pages
    expect(text).toContain("Continued note");
    expect(text).toContain("Point 120:");
    expect(text.trim().endsWith("%%EOF")).toBe(true);

    const xrefIdx = text.lastIndexOf("\nxref\n") + 1;
    const startXrefMarker = text.lastIndexOf("startxref\n") + "startxref\n".length;
    const recordedXref = parseInt(text.slice(startXrefMarker, text.indexOf("\n%%EOF")).trim(), 10);
    expect(xrefIdx).toBe(recordedXref);
  });

  it("Scenario 7: deletes only the selected note and preserves remaining notes", async () => {
    const delRes = await deleteNoteDELETE(
      new NextRequest(`http://localhost:3000/api/v1/learning/notes/${createdNote2Id}`, {
        method: "DELETE",
        headers: { Cookie: `ngta_session=${tokenA}` },
      }),
      { params: { id: createdNote2Id } }
    );
    expect(delRes.status).toBe(200);

    const listJson = await (
      await listNotesGET(
        new NextRequest(`http://localhost:3000/api/v1/learning/notes?courseId=${testCourse.id}`, {
          headers: { Cookie: `ngta_session=${tokenA}` },
        })
      )
    ).json();
    expect(listJson.data.totalNotes).toBe(2);
    const ids = listJson.data.notes.map((n: any) => n.id);
    expect(ids).toContain(createdNote1Id);
    expect(ids).toContain(createdNote3Id);
    expect(ids).not.toContain(createdNote2Id);
  });

  it("builds clean descriptive PDF filenames", () => {
    expect(
      buildNotesPdfFilename({
        courseTitle: "Selenium with Java - AI Integrated Masterclass",
        learnerName: "Chinmay Kamat",
        scope: "course",
      })
    ).toBe("Selenium_with_Java_AI_Integrated_Masterclass_My_Notes_Chinmay_Kamat.pdf");
  });
});
