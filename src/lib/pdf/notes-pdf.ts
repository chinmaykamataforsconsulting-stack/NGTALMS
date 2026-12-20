/**
 * NextGen Testing Academy - Chapter-Wise Course Notes PDF Generator
 * Pure TypeScript Adobe PDF 1.4 generator with exact binary offset tracking.
 * Generates a multi-page A4 Portrait (595 x 842 pt) study notes archive with:
 * - Branded Cover Page (vector NGTA logo, course, learner, export date, scope, note count)
 * - Clean Module Page Breaks & Lecture Headings
 * - Timestamp Badges & Metadata
 * - Accurate Word-Wrapping & Multi-Page Continuation for Long Notes (no clipping)
 * - Consistent Running Headers & Footers with "Page X of Y" numbering
 */

export interface NotesPdfNoteItem {
  id: string;
  content: string;
  videoTimestamp: number | null;
  createdAt: string | Date;
  updatedAt?: string | Date;
}

export interface NotesPdfLectureGroup {
  lessonId: string;
  lectureNumber: number;
  lessonTitle: string;
  chapterTitle?: string;
  notes: NotesPdfNoteItem[];
}

export interface NotesPdfModuleGroup {
  moduleId: string;
  moduleTitle: string;
  lectures: NotesPdfLectureGroup[];
}

export interface NotesPdfData {
  courseTitle: string;
  learnerName: string;
  exportDate: Date | string;
  totalNotes: number;
  scopeLabel?: string; // e.g., "All Course Notes", "Module: ...", "Lecture: ..."
  modules: NotesPdfModuleGroup[];
}

const PAGE_WIDTH = 595; // A4 portrait width (pt)
const PAGE_HEIGHT = 842; // A4 portrait height (pt)
const MARGIN_LEFT = 46;
const MARGIN_RIGHT = 46;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT; // 503 pt
const HEADER_BOTTOM_Y = PAGE_HEIGHT - 58; // Content starts below header line
const FOOTER_TOP_Y = 54; // Content must stay above footer line

// Brand RGB colors (0..1)
const COLOR_NAVY = "0.059 0.090 0.165"; // #0f172a
const COLOR_BRAND = "0.310 0.275 0.898"; // #4f46e5
const COLOR_BRAND_DARK = "0.263 0.220 0.792"; // #4338ca
const COLOR_BRAND_LIGHT = "0.933 0.949 1.000"; // #eef2ff
const COLOR_CYAN = "0.024 0.714 0.831"; // #06b6d4
const COLOR_SLATE_700 = "0.200 0.255 0.333"; // #334155
const COLOR_SLATE_600 = "0.278 0.333 0.412"; // #475569
const COLOR_SLATE_500 = "0.392 0.455 0.545"; // #64748b
const COLOR_SLATE_400 = "0.580 0.639 0.722"; // #94a3b8
const COLOR_SLATE_200 = "0.886 0.910 0.941"; // #e2e8f0
const COLOR_SLATE_100 = "0.945 0.961 0.976"; // #f1f5f9
const COLOR_SLATE_50 = "0.973 0.980 0.988"; // #f8fafc
const COLOR_WHITE = "1.000 1.000 1.000";

/**
 * Formats seconds into MM:SS or HH:MM:SS.
 */
export function formatPdfTimestamp(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) {
    return "No timestamp";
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
 * Formats a safe attachment filename like `Selenium_with_Java_My_Notes_Chinmay_Kamat.pdf`.
 */
export function buildNotesPdfFilename(params: {
  courseTitle: string;
  learnerName: string;
  scope?: "course" | "module" | "lecture";
  scopeName?: string;
}): string {
  const clean = (value: string, maxLen: number) =>
    value
      .normalize("NFKD")
      .replace(/[^\x00-\x7F]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, maxLen);

  const coursePart = clean(params.courseTitle || "Course", 45) || "Course";
  const learnerPart = clean(params.learnerName || "Learner", 30) || "Learner";

  if (params.scope === "module" && params.scopeName) {
    const modPart = clean(params.scopeName, 25);
    if (modPart) return `${coursePart}_${modPart}_Notes_${learnerPart}.pdf`;
  }
  if (params.scope === "lecture" && params.scopeName) {
    const lecPart = clean(params.scopeName, 25);
    if (lecPart) return `${coursePart}_${lecPart}_Notes_${learnerPart}.pdf`;
  }

  return `${coursePart}_My_Notes_${learnerPart}.pdf`;
}

/**
 * Converts common Unicode characters to WinAnsi-safe ASCII equivalents so
 * Helvetica Type1 fonts render cleanly in all PDF readers without garbling.
 */
function sanitizePdfText(raw: string): string {
  if (!raw) return "";
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\t/g, "  ")
    .replace(/[\u2018\u2019\u201A\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u2033]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u2022/g, "*")
    .replace(/\u00A0/g, " ")
    .replace(/[\u2192\u27A4\u279C]/g, "->")
    .replace(/\u2190/g, "<-")
    .replace(/\u2265/g, ">=")
    .replace(/\u2264/g, "<=")
    .replace(/\u00D7/g, "x")
    .replace(/[^\x20-\x7E\n]/g, "");
}

function escapePdfString(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

/**
 * Conservative Helvetica width estimator (pt) so wrapped lines never overflow.
 */
function estimateTextWidth(text: string, fontSize: number, bold: boolean = false): number {
  let widthUnits = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if ("ilIj1.,:;'!|".includes(ch)) widthUnits += 0.28;
    else if ("ftr()[]{}-/\\ ".includes(ch)) widthUnits += 0.34;
    else if ("mwMW@%".includes(ch)) widthUnits += 0.88;
    else if (ch >= "A" && ch <= "Z") widthUnits += bold ? 0.72 : 0.67;
    else if (ch >= "0" && ch <= "9") widthUnits += 0.56;
    else widthUnits += bold ? 0.58 : 0.53;
  }
  return widthUnits * fontSize * (bold ? 1.03 : 1.0);
}

/**
 * Wraps arbitrary text (preserving explicit newlines and breaking long unbroken tokens).
 */
function wrapText(rawText: string, maxWidthPt: number, fontSize: number, bold: boolean = false): string[] {
  const cleaned = sanitizePdfText(rawText);
  if (!cleaned) return [""];

  const paragraphs = cleaned.split("\n");
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (para.trim().length === 0) {
      lines.push("");
      continue;
    }

    // Preserve leading spaces for code/indented lines
    const leadingSpacesMatch = para.match(/^ +/);
    const leadingSpaces = leadingSpacesMatch ? leadingSpacesMatch[0] : "";
    const words = para.trim().split(/ +/);

    let current = leadingSpaces;

    for (let w = 0; w < words.length; w++) {
      const word = words[w];
      const candidate = current.trim().length === 0 ? `${current}${word}` : `${current} ${word}`;

      if (estimateTextWidth(candidate, fontSize, bold) <= maxWidthPt) {
        current = candidate;
      } else {
        if (current.trim().length > 0) {
          lines.push(current);
          current = "";
        }

        // If the single word itself is wider than maxWidthPt, hard-split it by character width
        if (estimateTextWidth(word, fontSize, bold) > maxWidthPt) {
          let chunk = "";
          for (let i = 0; i < word.length; i++) {
            const nextChunk = chunk + word[i];
            if (estimateTextWidth(nextChunk, fontSize, bold) > maxWidthPt && chunk.length > 0) {
              lines.push(chunk);
              chunk = word[i];
            } else {
              chunk = nextChunk;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }

    if (current.length > 0) {
      lines.push(current);
    }
  }

  return lines.length > 0 ? lines : [""];
}

function drawRect(x: number, y: number, w: number, h: number, fillRgb?: string, strokeRgb?: string, lineWidth = 0.75): string {
  let cmd = "";
  if (fillRgb && strokeRgb) {
    cmd += `${fillRgb} rg ${strokeRgb} RG ${lineWidth} w ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re B\n`;
  } else if (fillRgb) {
    cmd += `${fillRgb} rg ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f\n`;
  } else if (strokeRgb) {
    cmd += `${strokeRgb} RG ${lineWidth} w ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S\n`;
  }
  return cmd;
}

function drawLine(x1: number, y1: number, x2: number, y2: number, strokeRgb: string, lineWidth = 0.75): string {
  return `${strokeRgb} RG ${lineWidth} w ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S\n`;
}

function drawText(text: string, x: number, y: number, fontSize: number, rgb: string, font: "F1" | "F2" = "F1"): string {
  const safe = escapePdfString(sanitizePdfText(text));
  return `BT\n/${font} ${fontSize} Tf\n${rgb} rg\n${x.toFixed(2)} ${y.toFixed(2)} Td\n(${safe}) Tj\nET\n`;
}

/**
 * Draws a crisp vector rounded-box + graduation cap brand mark matching NGTA's LMS logo.
 */
function drawNgtaLogo(x: number, y: number, size: number): string {
  let cmd = "";
  // Outer brand square background
  cmd += drawRect(x, y, size, size, COLOR_BRAND);
  // Subtle cyan corner stripe
  cmd += drawRect(x, y, size, Math.max(2, size * 0.1), COLOR_CYAN);

  // Stylized white graduation cap (diamond top + base band)
  const cx = x + size * 0.5;
  const cy = y + size * 0.56;
  const hw = size * 0.34;
  const hh = size * 0.17;

  // Diamond mortarboard
  cmd += `${COLOR_WHITE} rg\n`;
  cmd += `${cx.toFixed(2)} ${(cy + hh).toFixed(2)} m `;
  cmd += `${(cx + hw).toFixed(2)} ${cy.toFixed(2)} l `;
  cmd += `${cx.toFixed(2)} ${(cy - hh).toFixed(2)} l `;
  cmd += `${(cx - hw).toFixed(2)} ${cy.toFixed(2)} l h f\n`;

  // Lower cap band
  const bw = size * 0.22;
  const bh = size * 0.12;
  cmd += drawRect(cx - bw, cy - hh - bh * 0.55, bw * 2, bh, COLOR_WHITE);

  // Tassel line on right side
  cmd += drawLine(cx + hw * 0.85, cy, cx + hw * 0.85, cy - hh * 1.15, COLOR_CYAN, Math.max(1, size * 0.05));

  return cmd;
}

function formatDateLabel(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return sanitizePdfText(String(value));
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function formatDateTimeLabel(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return sanitizePdfText(String(value));
  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function truncateToWidth(text: string, maxWidthPt: number, fontSize: number, bold = false): string {
  const safe = sanitizePdfText(text);
  if (estimateTextWidth(safe, fontSize, bold) <= maxWidthPt) return safe;
  let out = "";
  for (let i = 0; i < safe.length; i++) {
    if (estimateTextWidth(out + safe[i] + "...", fontSize, bold) > maxWidthPt) {
      return out.trimEnd() + "...";
    }
    out += safe[i];
  }
  return out;
}

export function generateNotesPdf(data: NotesPdfData): Buffer {
  const courseTitle = data.courseTitle || "Course Notes";
  const learnerName = data.learnerName || "Learner";
  const exportDateStr = formatDateLabel(data.exportDate);
  const scopeLabel = data.scopeLabel || "All Course Notes";
  const totalNotes = data.totalNotes ?? 0;

  // Each page stream is built independently so we can append running headers/footers with "Page X of Y"
  const pageStreams: string[] = [];

  // =========================================================================
  // 1. COVER PAGE (Page 1)
  // =========================================================================
  let cover = "";

  // Subtle tinted top header band
  cover += drawRect(0, PAGE_HEIGHT - 16, PAGE_WIDTH, 16, COLOR_BRAND);
  cover += drawRect(0, PAGE_HEIGHT - 20, PAGE_WIDTH, 4, COLOR_CYAN);

  // Soft outer frame
  cover += drawRect(28, 28, PAGE_WIDTH - 56, PAGE_HEIGHT - 68, undefined, COLOR_SLATE_200, 1);

  // Brand logo + wordmark
  cover += drawNgtaLogo(58, PAGE_HEIGHT - 122, 44);
  cover += drawText("NEXTGEN TESTING ACADEMY", 114, PAGE_HEIGHT - 96, 15, COLOR_NAVY, "F2");
  cover += drawText("ENTERPRISE SDET & AI AUTOMATION LMS", 114, PAGE_HEIGHT - 113, 8.5, COLOR_SLATE_500, "F1");

  // Horizontal accent divider
  cover += drawLine(58, PAGE_HEIGHT - 144, PAGE_WIDTH - 58, PAGE_HEIGHT - 144, COLOR_SLATE_200, 1);

  // Badge pill
  cover += drawRect(58, PAGE_HEIGHT - 228, 178, 22, COLOR_BRAND_LIGHT, COLOR_BRAND, 0.6);
  cover += drawText("PERSONAL STUDY NOTES ARCHIVE", 69, PAGE_HEIGHT - 220.5, 8.5, COLOR_BRAND_DARK, "F2");

  // Main Cover Title (wrapped course name)
  const coverCourseLines = wrapText(courseTitle, PAGE_WIDTH - 116, 26, true);
  let coverY = PAGE_HEIGHT - 274;
  for (const line of coverCourseLines.slice(0, 4)) {
    cover += drawText(line, 58, coverY, 26, COLOR_NAVY, "F2");
    coverY -= 34;
  }

  // Accent bar under title
  cover += drawRect(58, coverY + 12, 72, 4, COLOR_BRAND);
  cover += drawRect(130, coverY + 12, 28, 4, COLOR_CYAN);

  cover += drawText(
    "Structured chapter-wise lecture notes, video timestamps, and key technical takeaways.",
    58,
    coverY - 16,
    11,
    COLOR_SLATE_500,
    "F1"
  );

  // Cover Metadata Card
  const cardTopY = 330;
  const cardHeight = 148;
  const cardX = 58;
  const cardW = PAGE_WIDTH - 116;
  cover += drawRect(cardX, cardTopY - cardHeight, cardW, cardHeight, COLOR_SLATE_50, COLOR_SLATE_200, 1);
  // Left vertical brand accent on metadata card
  cover += drawRect(cardX, cardTopY - cardHeight, 4, cardHeight, COLOR_BRAND);

  const metaCol1X = cardX + 24;
  const metaCol2X = cardX + cardW / 2 + 12;

  cover += drawText("LEARNER", metaCol1X, cardTopY - 30, 8, COLOR_SLATE_400, "F2");
  cover += drawText(truncateToWidth(learnerName, 200, 13, true), metaCol1X, cardTopY - 48, 13, COLOR_NAVY, "F2");

  cover += drawText("DATE OF EXPORT", metaCol2X, cardTopY - 30, 8, COLOR_SLATE_400, "F2");
  cover += drawText(exportDateStr, metaCol2X, cardTopY - 48, 13, COLOR_NAVY, "F2");

  cover += drawLine(metaCol1X, cardTopY - 72, cardX + cardW - 24, cardTopY - 72, COLOR_SLATE_200, 0.75);

  cover += drawText("TOTAL NOTES EXPORTED", metaCol1X, cardTopY - 96, 8, COLOR_SLATE_400, "F2");
  cover += drawText(`${totalNotes} ${totalNotes === 1 ? "Note" : "Notes"}`, metaCol1X, cardTopY - 116, 15, COLOR_BRAND, "F2");

  cover += drawText("EXPORT SCOPE", metaCol2X, cardTopY - 96, 8, COLOR_SLATE_400, "F2");
  cover += drawText(truncateToWidth(scopeLabel, 205, 11, true), metaCol2X, cardTopY - 114, 11, COLOR_SLATE_700, "F2");

  // Module Summary Preview on cover if space allows
  if (data.modules.length > 0) {
    let summaryY = 148;
    cover += drawText("INCLUDED MODULES", 58, summaryY, 8.5, COLOR_SLATE_400, "F2");
    summaryY -= 16;
    const maxPreview = 4;
    for (let i = 0; i < Math.min(data.modules.length, maxPreview); i++) {
      const mod = data.modules[i];
      const modNoteCount = mod.lectures.reduce((acc, l) => acc + l.notes.length, 0);
      cover += drawText(
        `- ${truncateToWidth(mod.moduleTitle, 360, 9.5, false)} (${modNoteCount} ${modNoteCount === 1 ? "note" : "notes"})`,
        62,
        summaryY,
        9.5,
        COLOR_SLATE_600,
        "F1"
      );
      summaryY -= 14;
    }
    if (data.modules.length > maxPreview) {
      cover += drawText(`+ ${data.modules.length - maxPreview} more module(s)...`, 62, summaryY, 9, COLOR_SLATE_400, "F1");
    }
  }

  // Cover bottom footer strip
  cover += drawLine(58, 62, PAGE_WIDTH - 58, 62, COLOR_SLATE_200, 0.75);
  cover += drawText("Generated by NextGen Testing Academy LMS", 58, 45, 8.5, COLOR_SLATE_400, "F1");
  cover += drawText("Confidential Personal Study Document", PAGE_WIDTH - 210, 45, 8.5, COLOR_SLATE_400, "F1");

  pageStreams.push(cover);

  // =========================================================================
  // 2. CONTENT PAGES (Chapter-Wise Module -> Lecture -> Notes)
  // =========================================================================
  let currentContent = "";
  let cursorY = HEADER_BOTTOM_Y;

  const startNewContentPage = () => {
    if (currentContent.length > 0) {
      pageStreams.push(currentContent);
    }
    currentContent = "";
    cursorY = HEADER_BOTTOM_Y - 12;
  };

  const ensureSpace = (neededHeight: number) => {
    if (cursorY - neededHeight < FOOTER_TOP_Y) {
      startNewContentPage();
    }
  };

  // Helper to draw a Module heading banner
  const renderModuleBanner = (moduleTitle: string, noteCount: number) => {
    const titleLines = wrapText(moduleTitle, CONTENT_WIDTH - 108, 12.5, true);
    const bannerH = Math.max(34, 16 + titleLines.length * 15);
    ensureSpace(bannerH + 54); // keep module heading attached to at least first lecture/note

    const bannerY = cursorY - bannerH;
    currentContent += drawRect(MARGIN_LEFT, bannerY, CONTENT_WIDTH, bannerH, COLOR_NAVY);
    currentContent += drawRect(MARGIN_LEFT, bannerY, 4.5, bannerH, COLOR_CYAN);

    let ty = bannerY + bannerH - 18;
    for (const line of titleLines) {
      currentContent += drawText(line, MARGIN_LEFT + 14, ty, 12.5, COLOR_WHITE, "F2");
      ty -= 15;
    }

    const countText = `${noteCount} ${noteCount === 1 ? "note" : "notes"}`;
    const badgeW = Math.max(54, estimateTextWidth(countText, 8.5, true) + 16);
    currentContent += drawRect(MARGIN_LEFT + CONTENT_WIDTH - badgeW - 10, bannerY + bannerH / 2 - 9, badgeW, 18, COLOR_BRAND);
    currentContent += drawText(countText, MARGIN_LEFT + CONTENT_WIDTH - badgeW - 2, bannerY + bannerH / 2 - 3, 8.5, COLOR_WHITE, "F2");

    cursorY = bannerY - 18;
  };

  // Helper to draw a Lecture heading
  const renderLectureHeading = (lectureNumber: number, lessonTitle: string, chapterTitle?: string) => {
    const headingLabel = `Lecture ${lectureNumber}: ${lessonTitle}`;
    const headingLines = wrapText(headingLabel, CONTENT_WIDTH - 12, 11, true);
    const headingH = headingLines.length * 14 + (chapterTitle ? 13 : 0) + 10;

    // Keep-with-next: ensure room for heading + at least 48pt of a note card
    ensureSpace(headingH + 48);

    if (chapterTitle) {
      currentContent += drawText(
        truncateToWidth(chapterTitle.toUpperCase(), CONTENT_WIDTH - 12, 7.5, true),
        MARGIN_LEFT,
        cursorY,
        7.5,
        COLOR_BRAND,
        "F2"
      );
      cursorY -= 12;
    }

    for (const line of headingLines) {
      currentContent += drawText(line, MARGIN_LEFT, cursorY, 11, COLOR_NAVY, "F2");
      cursorY -= 14;
    }

    currentContent += drawLine(MARGIN_LEFT, cursorY + 4, MARGIN_LEFT + CONTENT_WIDTH, cursorY + 4, COLOR_SLATE_200, 0.75);
    cursorY -= 10;
  };

  // Helper to render a Note card, cleanly splitting across pages if a note is very long!
  const renderNoteCard = (note: NotesPdfNoteItem) => {
    const fontSize = 9.5;
    const lineHeight = 13.5;
    const cardInnerPadX = 14;
    const cardTextWidth = CONTENT_WIDTH - cardInnerPadX * 2 - 6;
    const contentLines = wrapText(note.content, cardTextWidth, fontSize, false);
    const timestampLabel = formatPdfTimestamp(note.videoTimestamp);
    const createdLabel = formatDateTimeLabel(note.createdAt);

    let lineIdx = 0;
    let isContinuation = false;

    while (lineIdx < contentLines.length) {
      const headerBandH = isContinuation ? 18 : 26;
      const bottomPad = 10;
      const minChunkLines = 1;
      const minNeeded = headerBandH + minChunkLines * lineHeight + bottomPad;

      if (cursorY - minNeeded < FOOTER_TOP_Y) {
        startNewContentPage();
      }

      const availableForLines = cursorY - FOOTER_TOP_Y - headerBandH - bottomPad;
      const maxLinesFit = Math.max(1, Math.floor(availableForLines / lineHeight));
      const remainingLines = contentLines.length - lineIdx;
      const takeLines = Math.min(remainingLines, maxLinesFit);
      const chunkLines = contentLines.slice(lineIdx, lineIdx + takeLines);

      const boxH = headerBandH + chunkLines.length * lineHeight + bottomPad;
      const boxY = cursorY - boxH;

      // Background card + border + left accent bar
      currentContent += drawRect(MARGIN_LEFT, boxY, CONTENT_WIDTH, boxH, COLOR_SLATE_50, COLOR_SLATE_200, 0.6);
      currentContent += drawRect(MARGIN_LEFT, boxY, 3.5, boxH, COLOR_BRAND);

      if (!isContinuation) {
        // Timestamp pill
        const tsText = `[ ${timestampLabel} ]`;
        const tsBadgeW = Math.max(58, estimateTextWidth(tsText, 8, true) + 12);
        const pillFill = note.videoTimestamp !== null && note.videoTimestamp !== undefined ? COLOR_BRAND_LIGHT : COLOR_SLATE_100;
        const pillStroke = note.videoTimestamp !== null && note.videoTimestamp !== undefined ? COLOR_BRAND : COLOR_SLATE_200;
        const pillTextRgb = note.videoTimestamp !== null && note.videoTimestamp !== undefined ? COLOR_BRAND_DARK : COLOR_SLATE_500;

        currentContent += drawRect(MARGIN_LEFT + cardInnerPadX, cursorY - 19, tsBadgeW, 14, pillFill, pillStroke, 0.5);
        currentContent += drawText(tsText, MARGIN_LEFT + cardInnerPadX + 6, cursorY - 14.5, 8, pillTextRgb, "F2");

        // Created date on right
        const metaText = `Saved: ${createdLabel}`;
        const metaWidth = estimateTextWidth(metaText, 7.5, false);
        currentContent += drawText(metaText, MARGIN_LEFT + CONTENT_WIDTH - cardInnerPadX - metaWidth, cursorY - 14.5, 7.5, COLOR_SLATE_400, "F1");
      } else {
        currentContent += drawText(
          `Continued note (${timestampLabel})`,
          MARGIN_LEFT + cardInnerPadX,
          cursorY - 12,
          7.5,
          COLOR_SLATE_400,
          "F2"
        );
      }

      // Render note text lines
      let textY = cursorY - headerBandH - 8;
      for (const line of chunkLines) {
        if (line.length > 0) {
          currentContent += drawText(line, MARGIN_LEFT + cardInnerPadX, textY, fontSize, COLOR_SLATE_700, "F1");
        }
        textY -= lineHeight;
      }

      lineIdx += takeLines;
      isContinuation = true;
      cursorY = boxY - 10;

      if (lineIdx < contentLines.length) {
        startNewContentPage();
      }
    }
  };

  if (data.modules.length === 0) {
    startNewContentPage();
    currentContent += drawRect(MARGIN_LEFT, cursorY - 80, CONTENT_WIDTH, 80, COLOR_SLATE_50, COLOR_SLATE_200, 0.75);
    currentContent += drawText("No notes found for the selected export scope.", MARGIN_LEFT + 20, cursorY - 42, 11, COLOR_SLATE_500, "F2");
    currentContent += drawText(
      "Start taking timestamped notes while watching lessons inside NextGen Testing Academy LMS.",
      MARGIN_LEFT + 20,
      cursorY - 60,
      9.5,
      COLOR_SLATE_400,
      "F1"
    );
  } else {
    for (let m = 0; m < data.modules.length; m++) {
      const mod = data.modules[m];
      // Start every module cleanly on a new page (including the first module after cover page)
      startNewContentPage();

      const modNoteCount = mod.lectures.reduce((acc, l) => acc + l.notes.length, 0);
      renderModuleBanner(mod.moduleTitle, modNoteCount);

      for (const lecture of mod.lectures) {
        if (lecture.notes.length === 0) continue;
        renderLectureHeading(lecture.lectureNumber, lecture.lessonTitle, lecture.chapterTitle);
        for (const note of lecture.notes) {
          renderNoteCard(note);
        }
        cursorY -= 8; // extra breathing room between lectures
      }
    }
  }

  if (currentContent.length > 0) {
    pageStreams.push(currentContent);
  }

  // =========================================================================
  // 3. STAMP CONSISTENT HEADERS & FOOTERS WITH "Page X of Y" ON CONTENT PAGES
  // =========================================================================
  const totalPages = pageStreams.length;
  for (let idx = 1; idx < totalPages; idx++) {
    const pageNum = idx + 1;
    let chrome = "";

    // Top running header
    chrome += drawLine(MARGIN_LEFT, PAGE_HEIGHT - 44, PAGE_WIDTH - MARGIN_RIGHT, PAGE_HEIGHT - 44, COLOR_SLATE_200, 0.6);
    chrome += drawNgtaLogo(MARGIN_LEFT, PAGE_HEIGHT - 38, 16);
    chrome += drawText(
      truncateToWidth(courseTitle, 360, 8.5, true),
      MARGIN_LEFT + 23,
      PAGE_HEIGHT - 33,
      8.5,
      COLOR_SLATE_700,
      "F2"
    );
    chrome += drawText("MY NOTES", PAGE_WIDTH - MARGIN_RIGHT - 48, PAGE_HEIGHT - 33, 8, COLOR_BRAND, "F2");

    // Bottom running footer
    chrome += drawLine(MARGIN_LEFT, 42, PAGE_WIDTH - MARGIN_RIGHT, 42, COLOR_SLATE_200, 0.6);
    chrome += drawText(
      `NextGen Testing Academy  |  Exported ${exportDateStr}`,
      MARGIN_LEFT,
      28,
      7.5,
      COLOR_SLATE_400,
      "F1"
    );
    const pageLabel = `Page ${pageNum} of ${totalPages}`;
    const pageLabelW = estimateTextWidth(pageLabel, 7.5, true);
    chrome += drawText(pageLabel, PAGE_WIDTH - MARGIN_RIGHT - pageLabelW, 28, 7.5, COLOR_SLATE_500, "F2");

    pageStreams[idx] = chrome + pageStreams[idx];
  }

  // =========================================================================
  // 4. ASSEMBLE PDF 1.4 BINARY WITH EXACT BYTE OFFSET XREF TABLE
  // =========================================================================
  // Object layout:
  // 1: Catalog
  // 2: Pages
  // 3: Font F1 (Helvetica)
  // 4: Font F2 (Helvetica-Bold)
  // For each page i (0..totalPages-1):
  //   pageObjNum    = 5 + i * 2
  //   contentObjNum = 6 + i * 2
  const objects: Buffer[] = [];
  const pageObjRefs: string[] = [];

  for (let i = 0; i < totalPages; i++) {
    const pageObjNum = 5 + i * 2;
    const contentObjNum = 6 + i * 2;
    pageObjRefs.push(`${pageObjNum} 0 R`);

    const streamBuffer = Buffer.from(pageStreams[i], "binary");
    objects[pageObjNum] = Buffer.from(
      `${pageObjNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjNum} 0 R >>\nendobj\n`,
      "binary"
    );
    objects[contentObjNum] = Buffer.concat([
      Buffer.from(`${contentObjNum} 0 obj\n<< /Length ${streamBuffer.length} >>\nstream\n`, "binary"),
      streamBuffer,
      Buffer.from("endstream\nendobj\n", "binary"),
    ]);
  }

  objects[1] = Buffer.from("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n", "binary");
  objects[2] = Buffer.from(`2 0 obj\n<< /Type /Pages /Kids [${pageObjRefs.join(" ")}] /Count ${totalPages} >>\nendobj\n`, "binary");
  objects[3] = Buffer.from("3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n", "binary");
  objects[4] = Buffer.from("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n", "binary");

  const maxObjNum = 4 + totalPages * 2;
  const header = Buffer.from("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n", "binary");
  const chunks: Buffer[] = [header];
  const offsets: number[] = [0];

  let currentOffset = header.length;
  for (let i = 1; i <= maxObjNum; i++) {
    offsets[i] = currentOffset;
    chunks.push(objects[i]);
    currentOffset += objects[i].length;
  }

  const startXref = currentOffset;
  let xref = "xref\n";
  xref += `0 ${maxObjNum + 1}\n`;
  xref += "0000000000 65535 f \n";
  for (let i = 1; i <= maxObjNum; i++) {
    xref += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
  }
  xref += "trailer\n";
  xref += `<< /Size ${maxObjNum + 1} /Root 1 0 R >>\n`;
  xref += "startxref\n";
  xref += `${startXref}\n`;
  xref += "%%EOF\n";

  chunks.push(Buffer.from(xref, "binary"));
  return Buffer.concat(chunks);
}
