const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({ select: { id: true, email: true, fullName: true } });
  console.log("USERS:", users);

  const courses = await prisma.course.findMany({ select: { id: true, slug: true, title: true } });
  console.log("COURSES:", courses);

  const enrollments = await prisma.enrollment.findMany({
    include: {
      lessonProgress: true,
      course: { select: { title: true, slug: true } },
      user: { select: { email: true } },
    },
  });
  console.log("ENROLLMENTS:", JSON.stringify(enrollments, null, 2));

  const lessons = await prisma.lesson.findMany({
    include: {
      resources: true,
      quiz: {
        include: {
          questions: {
            include: { options: true },
          },
        },
      },
    },
  });
  console.log("LESSONS COUNT:", lessons.length);
  for (const l of lessons) {
    console.log(`Lesson: ${l.id} - ${l.title} (${l.lessonType}) - Quiz: ${l.quiz?.id} - Resources: ${l.resources.length}`);
  }
}

main().finally(() => prisma.$disconnect());
