const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function seedResources() {
  const l1 = await prisma.lesson.findFirst({ where: { title: { contains: "1.1" } } });
  const l2 = await prisma.lesson.findFirst({ where: { title: { contains: "1.2" } } });

  if (l1) {
    const existing = await prisma.learningResource.findFirst({ where: { lessonId: l1.id } });
    if (!existing) {
      await prisma.learningResource.create({
        data: {
          lessonId: l1.id,
          title: "Maven pom.xml with Selenium 4 & TestNG 7",
          resourceType: "CODE_ZIP",
          fileUrl: "/downloads/pom-selenium4-testng.xml",
          fileSizeBytes: 4200,
        },
      });
      console.log("Resource for L1 created");
    }
  }

  if (l2) {
    const existing = await prisma.learningResource.findFirst({ where: { lessonId: l2.id } });
    if (!existing) {
      await prisma.learningResource.create({
        data: {
          lessonId: l2.id,
          title: "WebDriver ThreadLocal Architecture Cheatsheet",
          resourceType: "PDF_GUIDE",
          fileUrl: "/downloads/selenium-threadlocal-cheatsheet.pdf",
          fileSizeBytes: 1800000,
        },
      });
      console.log("Resource for L2 created");
    }
  }
}

seedResources().finally(() => prisma.$disconnect());
