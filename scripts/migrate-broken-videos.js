/**
 * Migration Script: Fix Broken Google Cloud Storage Video URLs
 * Replaces expired 403 commondatastorage.googleapis.com sample URLs with local deterministic media asset.
 */

const fs = require("fs");
const path = require("path");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  console.log("==> Checking for broken video URLs in database...");

  const brokenLessons = await prisma.lesson.findMany({
    where: {
      videoUrl: {
        contains: "commondatastorage.googleapis.com",
      },
    },
    select: { id: true, title: true, videoUrl: true },
  });

  const brokenCourses = await prisma.course.findMany({
    where: {
      trailerVideoUrl: {
        contains: "commondatastorage.googleapis.com",
      },
    },
    select: { id: true, title: true, trailerVideoUrl: true },
  });

  if (brokenLessons.length === 0 && brokenCourses.length === 0) {
    console.log("==> No broken video URLs found. Database is clean.");
    return;
  }

  console.log(`Found ${brokenLessons.length} lesson(s) and ${brokenCourses.length} course(s) with broken URLs.`);

  // 1. Back up active database before changes
  const dbPath = path.join(process.cwd(), "prisma", "dev.db");
  if (fs.existsSync(dbPath)) {
    const backupPath = path.join(process.cwd(), "prisma", `dev.db.backup.${Date.now()}`);
    fs.copyFileSync(dbPath, backupPath);
    console.log(`==> Backed up database to: ${backupPath}`);
  }

  const replacementUrl = "/videos/sample-lesson.mp4";

  // 2. Update lessons
  for (const lesson of brokenLessons) {
    await prisma.lesson.update({
      where: { id: lesson.id },
      data: { videoUrl: replacementUrl },
    });
    console.log(`  [Lesson Updated] "${lesson.title}" -> ${replacementUrl}`);
  }

  // 3. Update courses
  for (const course of brokenCourses) {
    await prisma.course.update({
      where: { id: course.id },
      data: { trailerVideoUrl: replacementUrl },
    });
    console.log(`  [Course Updated] "${course.title}" -> ${replacementUrl}`);
  }

  console.log("==> Video URL migration completed successfully.");
}

main()
  .catch((err) => {
    console.error("Migration failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
