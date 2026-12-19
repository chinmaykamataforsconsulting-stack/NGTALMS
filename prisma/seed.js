const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding NGTA LMS database...');

  const passwordHash = await bcrypt.hash('NextGen@2026', 10);

  // 1. Create Users
  const admin = await prisma.user.upsert({
    where: { email: 'admin@nextgentestingacademy.com' },
    update: {},
    create: {
      email: 'admin@nextgentestingacademy.com',
      passwordHash,
      fullName: 'Super Administrator',
      phoneNumber: '+919876543210',
      roles: 'SUPER_ADMIN,ADMIN',
      bio: 'Principal Lead & Administrator at NextGen Testing Academy',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    },
  });

  const instructor = await prisma.user.upsert({
    where: { email: 'instructor@nextgentestingacademy.com' },
    update: {},
    create: {
      email: 'instructor@nextgentestingacademy.com',
      passwordHash,
      fullName: 'Vikram Sharma',
      phoneNumber: '+919876543211',
      roles: 'INSTRUCTOR',
      bio: 'Principal SDET Architect with 14+ years in Test Automation and AI Testing.',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    },
  });

  const instructor2 = await prisma.user.upsert({
    where: { email: 'priya.nair@nextgentestingacademy.com' },
    update: {},
    create: {
      email: 'priya.nair@nextgentestingacademy.com',
      passwordHash,
      fullName: 'Priya Nair',
      phoneNumber: '+919876543219',
      roles: 'INSTRUCTOR',
      bio: 'Staff QA Architect with 11+ years leading performance engineering and CI/CD testing at scale.',
      avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
    },
  });

  const learner = await prisma.user.upsert({
    where: { email: 'learner@nextgentestingacademy.com' },
    update: {},
    create: {
      email: 'learner@nextgentestingacademy.com',
      passwordHash,
      fullName: 'Aarav Patel',
      phoneNumber: '+919876543212',
      roles: 'LEARNER',
      bio: 'Aspiring Lead SDET | QA Automation Engineer',
      avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
    },
  });

  // 2. Create Categories
  const catAutomation = await prisma.category.upsert({
    where: { slug: 'test-automation' },
    update: {},
    create: {
      slug: 'test-automation',
      name: 'Test Automation & SDET',
      description: 'Master Selenium, Playwright, Cypress, and modern test automation design patterns.',
      iconName: 'Cpu',
      sortOrder: 1,
    },
  });

  const catAI = await prisma.category.upsert({
    where: { slug: 'ai-in-testing' },
    update: {},
    create: {
      slug: 'ai-in-testing',
      name: 'Generative AI for Software Testing',
      description: 'Harness LLMs, autonomous test generation, and AI self-healing test automation.',
      iconName: 'Sparkles',
      sortOrder: 2,
    },
  });

  const catPerf = await prisma.category.upsert({
    where: { slug: 'performance-testing' },
    update: {},
    create: {
      slug: 'performance-testing',
      name: 'Performance & Load Testing',
      description: 'End-to-end performance benchmarking, JMeter, Gatling, and distributed load testing.',
      iconName: 'Zap',
      sortOrder: 3,
    },
  });

  // 3. Create Featured Courses
  const seleniumCourse = await prisma.course.upsert({
    where: { slug: 'selenium-with-java-ai-masterclass' },
    update: {},
    create: {
      slug: 'selenium-with-java-ai-masterclass',
      title: 'Selenium with Java - AI Integrated Masterclass',
      subtitle: 'From Core Java to Enterprise Hybrid Frameworks with Generative AI Self-Healing',
      description: 'Become a high-caliber SDET with industry-ready Selenium 4, Page Object Model, TestNG, ExtentReports, CI/CD Jenkins, and AI-assisted locator generation.',
      categoryId: catAutomation.id,
      difficultyLevel: 'INTERMEDIATE',
      durationHours: 36.5,
      price: 4999.0,
      discountPrice: 2499.0,
      thumbnailUrl: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800',
      bannerUrl: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=1600',
      trailerVideoUrl: '/videos/sample-lesson.mp4',
      status: 'PUBLISHED',
      isFeatured: true,
      dripEnabled: false,
      prerequisites: JSON.stringify(['Basic understanding of programming fundamentals', 'Java JDK 17 installed']),
      learningOutcomes: JSON.stringify([
        'Architect robust Page Object Model frameworks from scratch',
        'Integrate Selenium Grid, Docker, and Parallel Test Execution',
        'Implement AI-powered self-healing web locators',
        'Automate CI/CD pipelines using GitHub Actions & Jenkins',
      ]),
      targetAudience: JSON.stringify(['Manual QA looking to transition into Automation', 'SDETs aiming to lead framework architecture']),
    },
  });

  // Assign instructor
  await prisma.courseInstructor.upsert({
    where: {
      courseId_userId: {
        courseId: seleniumCourse.id,
        userId: instructor.id,
      },
    },
    update: {},
    create: {
      courseId: seleniumCourse.id,
      userId: instructor.id,
      isPrimary: true,
      revenueSharePct: 70.0,
    },
  });

  // 4. Create Modules & Lessons for Selenium Course
  const mod1 = await prisma.module.create({
    data: {
      courseId: seleniumCourse.id,
      title: 'Module 1: Foundations & Modern Java for Automation',
      description: 'Core OOP, Collections, Exception Handling, and Thread-Safe Patterns.',
      sortOrder: 1,
    },
  });

  const chap1 = await prisma.chapter.create({
    data: {
      moduleId: mod1.id,
      title: 'Chapter 1: Modern Java Fundamentals',
      sortOrder: 1,
    },
  });

  const lesson1 = await prisma.lesson.create({
    data: {
      chapterId: chap1.id,
      title: 'Lesson 1.1: Setting Up JDK 21 & Maven Build Pipeline',
      lessonType: 'VIDEO',
      videoUrl: '/videos/sample-lesson.mp4',
      videoDurationSeconds: 720,
      isFreePreview: true,
      sortOrder: 1,
      contentBody: 'In this foundational lesson, we install Java Development Kit and configure our Maven pom.xml with latest Selenium 4 dependencies.',
    },
  });

  const lesson2 = await prisma.lesson.create({
    data: {
      chapterId: chap1.id,
      title: 'Lesson 1.2: WebDriver Architecture & Browser Initialization',
      lessonType: 'VIDEO',
      videoUrl: '/videos/sample-lesson.mp4',
      videoDurationSeconds: 980,
      isFreePreview: false,
      sortOrder: 2,
      contentBody: 'Explore Selenium 4 W3C compliant protocol, ChromeOptions, and thread-safe WebDriver instantiation via ThreadLocal.',
    },
  });

  // Create Downloadable Learning Resources for Lessons
  await prisma.learningResource.create({
    data: {
      lessonId: lesson1.id,
      title: 'Maven pom.xml with Selenium 4 & TestNG 7',
      resourceType: 'CODE_ZIP',
      fileUrl: '/downloads/pom-selenium4-testng.xml',
      fileSizeBytes: 4200,
    },
  });

  await prisma.learningResource.create({
    data: {
      lessonId: lesson2.id,
      title: 'WebDriver ThreadLocal Architecture Cheatsheet',
      resourceType: 'PDF_GUIDE',
      fileUrl: '/downloads/selenium-threadlocal-cheatsheet.pdf',
      fileSizeBytes: 1800000,
    },
  });

  const lesson3 = await prisma.lesson.create({
    data: {
      chapterId: chap1.id,
      title: 'Lesson 1.3: Knowledge Check - Selenium 4 Architecture Quiz',
      lessonType: 'QUIZ',
      isFreePreview: false,
      sortOrder: 3,
      contentBody: 'Comprehensive assessment covering Selenium 4 protocol, W3C standards, and WebDriver lifecycles.',
    },
  });

  // Create Quiz for Lesson 3
  const quiz = await prisma.quiz.create({
    data: {
      lessonId: lesson3.id,
      title: 'Selenium 4 Architecture & Thread Safety Quiz',
      description: 'Test your understanding of modern test automation fundamentals.',
      passingPercentage: 70,
      timeLimitMinutes: 10,
      maxAttempts: 3,
      randomizeQuestions: true,
      randomizeOptions: true,
      immediateResult: true,
    },
  });

  // Questions for Quiz
  const q1 = await prisma.question.create({
    data: {
      quizId: quiz.id,
      questionType: 'SINGLE_CHOICE',
      promptText: 'Which protocol is natively used in Selenium 4 for direct browser communication without JSON Wire Protocol encoding?',
      points: 10,
      sortOrder: 1,
      explanation: 'Selenium 4 completely adopts the W3C WebDriver Standard, removing the legacy JSON Wire Protocol proxy translation layer.',
    },
  });

  await prisma.questionOption.createMany({
    data: [
      { questionId: q1.id, optionText: 'W3C WebDriver Protocol', isCorrect: true, sortOrder: 1 },
      { questionId: q1.id, optionText: 'Legacy JSON Wire Protocol', isCorrect: false, sortOrder: 2 },
      { questionId: q1.id, optionText: 'SOAP XML API', isCorrect: false, sortOrder: 3 },
      { questionId: q1.id, optionText: 'gRPC Protobuf Stream', isCorrect: false, sortOrder: 4 },
    ],
  });

  const q2 = await prisma.question.create({
    data: {
      quizId: quiz.id,
      questionType: 'SINGLE_CHOICE',
      promptText: 'What is the recommended Java construct to ensure thread-safe WebDriver instances during parallel test execution?',
      points: 10,
      sortOrder: 2,
      explanation: 'ThreadLocal<WebDriver> isolates the driver reference to each concurrent execution thread.',
    },
  });

  await prisma.questionOption.createMany({
    data: [
      { questionId: q2.id, optionText: 'ThreadLocal<WebDriver>', isCorrect: true, sortOrder: 1 },
      { questionId: q2.id, optionText: 'Static Singleton WebDriver', isCorrect: false, sortOrder: 2 },
      { questionId: q2.id, optionText: 'Volatile Global Variable', isCorrect: false, sortOrder: 3 },
      { questionId: q2.id, optionText: 'Synchronized Block in every Test', isCorrect: false, sortOrder: 4 },
    ],
  });

  // 5. Create Badges
  await prisma.badge.upsert({
    where: { slug: 'first-step-conquered' },
    update: {},
    create: {
      slug: 'first-step-conquered',
      title: 'First Step Conquered',
      description: 'Completed your very first lesson on NGTA LMS.',
      iconUrl: '🎯',
      criteriaType: 'LESSON_COUNT_1',
      pointsReward: 50,
    },
  });

  await prisma.badge.upsert({
    where: { slug: 'quiz-master' },
    update: {},
    create: {
      slug: 'quiz-master',
      title: 'Quiz Master',
      description: 'Scored 100% on any technical assessment.',
      iconUrl: '🏆',
      criteriaType: 'PERFECT_QUIZ',
      pointsReward: 100,
    },
  });

  await prisma.badge.upsert({
    where: { slug: 'automation-champion' },
    update: {},
    create: {
      slug: 'automation-champion',
      title: 'Automation Champion',
      description: 'Successfully graduated from an enterprise automation masterclass.',
      iconUrl: '⚡',
      criteriaType: 'COURSE_COMPLETED',
      pointsReward: 250,
    },
  });

  // 6. Create Membership Plans
  await prisma.membershipPlan.upsert({
    where: { slug: 'free' },
    update: {},
    create: {
      slug: 'free',
      name: 'Free Community Tier',
      description: 'Access free preview lessons, starter guides, and public discussion channels.',
      tierLevel: 'FREE',
      monthlyPrice: 0.0,
      annualPrice: 0.0,
      perks: JSON.stringify(['Access to free trial lessons', 'Public community channel access', 'Monthly academy newsletter']),
    },
  });

  await prisma.membershipPlan.upsert({
    where: { slug: 'pro-all-access' },
    update: {},
    create: {
      slug: 'pro-all-access',
      name: 'NGTA Pro All-Access',
      description: 'Unlimited access to all foundational & advanced courses, live webinars, and VIP channels.',
      tierLevel: 'PRO',
      monthlyPrice: 1499.0,
      annualPrice: 12999.0,
      trialPeriodDays: 7,
      perks: JSON.stringify([
        'Unlimited access to all courses & future releases',
        'Live monthly SDET workshops & Q&A sessions',
        'Exclusive VIP Pro community mastermind',
        'Verified certificates for all completed masterclasses',
        'Downloadable enterprise code starter repositories',
      ]),
      includedCourseIds: JSON.stringify([seleniumCourse.id]),
    },
  });

  // 7. Create Community Channels
  await prisma.communityChannel.upsert({
    where: { slug: 'selenium-automation' },
    update: {},
    create: {
      slug: 'selenium-automation',
      name: 'Selenium Automation & Frameworks',
      description: 'Discussions on Java, TestNG, POM, Docker, and Selenium Grid architecture.',
      channelType: 'TOPIC',
    },
  });

  await prisma.communityChannel.upsert({
    where: { slug: 'general-qa' },
    update: {},
    create: {
      slug: 'general-qa',
      name: 'General QA & SDET Discussions',
      description: 'Introduce yourself, share wins, career advice, and interview tips.',
      channelType: 'TOPIC',
    },
  });

  // 8. Create 30-Day Challenge
  await prisma.challenge.upsert({
    where: { slug: '30-day-selenium-challenge' },
    update: {},
    create: {
      slug: '30-day-selenium-challenge',
      title: '30-Day Selenium Automation Challenge',
      description: 'Transform into a proficient SDET with structured daily milestones.',
      durationDays: 30,
      rewardPoints: 500,
      tasksSchema: JSON.stringify([
        { day: 1, title: 'Install JDK 21 and configure environment variables' },
        { day: 2, title: 'Write your first WebDriver script opening Chrome' },
        { day: 3, title: 'Master XPath and CSS locator strategies' },
        { day: 4, title: 'Implement explicit dynamic wait mechanisms' },
        { day: 5, title: 'Handle dropdowns, alerts, and multiple tabs' },
        { day: 10, title: 'Build Page Object Model base class' },
        { day: 15, title: 'Integrate TestNG data providers & parallel execution' },
        { day: 20, title: 'Implement ExtentReports with automated screenshots' },
        { day: 25, title: 'Run tests inside Dockerized Selenium Grid' },
        { day: 30, title: 'Deploy full CI/CD pipeline in GitHub Actions' },
      ]),
    },
  });

  // 9. Create Default Coupon
  await prisma.coupon.upsert({
    where: { code: 'NEXTGEN50' },
    update: {},
    create: {
      code: 'NEXTGEN50',
      discountType: 'PERCENTAGE',
      discountValue: 50.0,
      minOrderAmount: 999.0,
      totalUsageLimit: 1000,
      validFrom: new Date('2026-01-01'),
      validUntil: new Date('2026-12-31'),
    },
  });

  // 10. Create Certificate Template
  let certTemplate = await prisma.certificateTemplate.findFirst({
    where: { isDefault: true },
  });

  if (!certTemplate) {
    certTemplate = await prisma.certificateTemplate.create({
      data: {
        name: 'Official NGTA SDET Masterclass Certificate',
        templateHtml: `
          <div style="text-align: center; border: 12px double #4F46E5; padding: 40px; font-family: sans-serif; background: #FFFFFF;">
            <h1 style="color: #4F46E5; font-size: 32px; letter-spacing: 2px;">NEXTGEN TESTING ACADEMY</h1>
            <h3 style="color: #64748B; font-weight: normal; margin-top: -10px;">CERTIFICATE OF EXCELLENCE & COMPLETION</h3>
            <p style="font-size: 16px; margin-top: 30px;">This is proudly presented to</p>
            <h2 style="font-size: 36px; color: #0F172A; text-decoration: underline; margin: 10px 0;">{{recipientName}}</h2>
            <p style="font-size: 16px; max-width: 600px; margin: 0 auto; color: #334155;">
              for successfully mastering all modules, labs, and assessments in
            </p>
            <h3 style="font-size: 24px; color: #4338CA; margin-top: 15px;">{{courseTitle}}</h3>
            <div style="margin-top: 50px; display: flex; justify-content: space-around;">
              <div>
                <p style="font-weight: bold; border-top: 1px solid #CBD5E1; padding-top: 5px;">{{signatoryName}}</p>
                <p style="color: #64748B; font-size: 12px;">{{signatoryTitle}}</p>
              </div>
              <div>
                <p style="font-weight: bold; border-top: 1px solid #CBD5E1; padding-top: 5px;">Verified Credential ID</p>
                <p style="color: #64748B; font-size: 12px;">{{certificateNumber}}</p>
              </div>
            </div>
          </div>
        `,
        signatoryName: 'Vikram Sharma',
        signatoryTitle: 'Academy Director, NextGen Testing Academy',
        isDefault: true,
      },
    });
  }

  // 11. Create Verified & Revoked Sample Certificates for Learner (Demonstrates both states intentionally)
  // Certificate A: Active / Issued Certificate
  await prisma.certificate.upsert({
    where: { certificateNumber: 'NGTA-2026-31239' },
    update: {
      isRevoked: false,
      revokedReason: null,
      revokedAt: null,
      recipientName: 'Aarav Patel',
      courseTitle: seleniumCourse.title,
      issuedAt: new Date('2026-09-25T09:32:58.189Z'),
    },
    create: {
      certificateNumber: 'NGTA-2026-31239',
      userId: learner.id,
      courseId: seleniumCourse.id,
      templateId: certTemplate.id,
      recipientName: 'Aarav Patel',
      courseTitle: seleniumCourse.title,
      issuedAt: new Date('2026-09-25T09:32:58.189Z'),
      isRevoked: false,
      revokedReason: null,
      revokedAt: null,
      qrVerificationUrl: 'http://localhost:3000/verify-certificate/NGTA-2026-31239',
    },
  });

  // Certificate B: Deliberately Revoked Certificate (Demonstrates academic integrity revocation)
  await prisma.certificate.upsert({
    where: { certificateNumber: 'NGTA-2026-8841' },
    update: {
      isRevoked: true,
      revokedReason: 'Academic integrity violation during proctored evaluation',
      revokedAt: new Date('2026-08-25T14:30:00.000Z'),
      recipientName: 'Aarav Patel',
      courseTitle: seleniumCourse.title,
      issuedAt: new Date('2026-08-20T00:00:00.000Z'),
    },
    create: {
      certificateNumber: 'NGTA-2026-8841',
      userId: learner.id,
      courseId: seleniumCourse.id,
      templateId: certTemplate.id,
      recipientName: 'Aarav Patel',
      courseTitle: seleniumCourse.title,
      issuedAt: new Date('2026-08-20T00:00:00.000Z'),
      isRevoked: true,
      revokedReason: 'Academic integrity violation during proctored evaluation',
      revokedAt: new Date('2026-08-25T14:30:00.000Z'),
      qrVerificationUrl: 'http://localhost:3000/verify-certificate/NGTA-2026-8841',
    },
  });

  // 12. Create Instructor Availabilities & Exceptions for 1-on-1 Consultations
  const weekdays = [1, 2, 3, 4, 5]; // Mon - Fri
  for (const day of weekdays) {
    const existingAvail = await prisma.instructorAvailability.findFirst({
      where: { instructorId: instructor.id, dayOfWeek: day },
    });
    if (!existingAvail) {
      await prisma.instructorAvailability.create({
        data: {
          instructorId: instructor.id,
          dayOfWeek: day,
          startTime: '10:00',
          endTime: '18:00',
          slotDurationMinutes: 45,
          isActive: true,
        },
      });
    }
  }

  // Saturday availability for Vikram (10:00 - 14:00)
  const existingSat = await prisma.instructorAvailability.findFirst({
    where: { instructorId: instructor.id, dayOfWeek: 6 },
  });
  if (!existingSat) {
    await prisma.instructorAvailability.create({
      data: {
        instructorId: instructor.id,
        dayOfWeek: 6,
        startTime: '10:00',
        endTime: '14:00',
        slotDurationMinutes: 45,
        isActive: true,
      },
    });
  }

  // Priya Nair availability (Tuesday - Saturday: 11:00 - 17:00)
  const priyaDays = [2, 3, 4, 5, 6];
  for (const day of priyaDays) {
    const existingAvail = await prisma.instructorAvailability.findFirst({
      where: { instructorId: instructor2.id, dayOfWeek: day },
    });
    if (!existingAvail) {
      await prisma.instructorAvailability.create({
        data: {
          instructorId: instructor2.id,
          dayOfWeek: day,
          startTime: '11:00',
          endTime: '17:00',
          slotDurationMinutes: 45,
          isActive: true,
        },
      });
    }
  }

  console.log('NGTA LMS database successfully seeded with initial test data!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
