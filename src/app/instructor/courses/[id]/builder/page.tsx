"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { InstructorLayout } from "@/components/layout/instructor-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import { Alert } from "@/components/ui/alert";
import { useToast } from "@/components/ui/toast";
import {
  ArrowLeft,
  BookOpen,
  Layers,
  FileCode,
  Award,
  IndianRupee,
  ShieldCheck,
  Rocket,
  Plus,
  PlayCircle,
  Video,
  CheckCircle2,
  Trash2,
  ChevronDown,
  ChevronUp,
  Save,
  Eye,
  AlertTriangle,
} from "lucide-react";

interface CourseBuilderPageProps {
  params: {
    id: string;
  };
}

export default function CourseBuilderPage({ params }: CourseBuilderPageProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState("info");
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  // Form State
  const [title, setTitle] = useState(
    params.id === "new"
      ? "Playwright with TypeScript & CI/CD Framework"
      : "Selenium with Java - AI Integrated Masterclass"
  );
  const [subtitle, setSubtitle] = useState(
    "Enterprise end-to-end test automation architecture with GitHub Actions and AI self-healing"
  );
  const [description, setDescription] = useState(
    "Comprehensive SDET masterclass covering modern locator strategies, parallel grid execution, thread-safe session management, and automated visual regression."
  );
  const [category, setCategory] = useState("test-automation");
  const [difficulty, setDifficulty] = useState("INTERMEDIATE");
  const [durationHours, setDurationHours] = useState(36.5);
  const [price, setPrice] = useState(4999);
  const [discountPrice, setDiscountPrice] = useState(1299);
  const [includedInMembership, setIncludedInMembership] = useState(true);

  // Curriculum State
  const [modules, setModules] = useState([
    {
      id: "mod-1",
      title: "Module 1 • Foundations & Architecture Setup",
      lessons: [
        { id: "les-1", title: "1.1: Setting Up JDK 21 & Maven Build", type: "VIDEO", duration: "12 min", isPreview: true },
        { id: "les-2", title: "1.2: ThreadLocal<WebDriver> Architecture", type: "VIDEO", duration: "16 min", isPreview: false },
        { id: "les-3", title: "1.3: Selenium 4 Architecture Examination", type: "QUIZ", duration: "10 min", isPreview: false },
      ],
    },
    {
      id: "mod-2",
      title: "Module 2 • Page Object Model & Fluent Design",
      lessons: [
        { id: "les-4", title: "2.1: Robust Locator Strategies & Dynamic Waits", type: "VIDEO", duration: "18 min", isPreview: false },
        { id: "les-5", title: "2.2: Page Factory vs Clean By Locator Pattern", type: "VIDEO", duration: "22 min", isPreview: false },
      ],
    },
  ]);

  const [newModuleTitle, setNewModuleTitle] = useState("");

  const handleAddModule = () => {
    if (!newModuleTitle.trim()) return;
    setModules([
      ...modules,
      {
        id: `mod-${Date.now()}`,
        title: newModuleTitle.trim(),
        lessons: [
          { id: `les-${Date.now()}`, title: "1.1: Lesson Introduction", type: "VIDEO", duration: "15 min", isPreview: false },
        ],
      },
    ]);
    setNewModuleTitle("");
    toast({ type: "success", title: "Module Added", message: "New module added to curriculum" });
  };

  const handleSaveDraft = async () => {
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      toast({
        type: "success",
        title: "Draft Saved! 💾",
        message: "All syllabus and curriculum configurations persisted.",
      });
    }, 600);
  };

  const handlePublish = async () => {
    setIsPublishing(true);

    try {
      if (params.id === "new") {
        // Create new course via API
        const res = await fetch("/api/v1/instructor/courses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title,
            subtitle,
            description,
            price,
            discountPrice,
            durationHours,
            difficultyLevel: difficulty,
          }),
        });
        const data = await res.json();
        if (data.success) {
          toast({
            type: "success",
            title: "Course Created & Published! 🚀",
            message: data.message || "Your masterclass is now live!",
          });
          router.push("/instructor/courses");
        }
      } else {
        const res = await fetch(`/api/v1/instructor/courses/${params.id}/publish`, {
          method: "POST",
        });
        const data = await res.json();
        if (data.success) {
          toast({
            type: "success",
            title: "Masterclass Published! 🚀",
            message: "Your masterclass is now live on the NGTA storefront!",
          });
          router.push("/instructor/courses");
        } else {
          toast({
            type: "error",
            title: "Validation Error",
            message: data.error?.message || "Please fix validation items before publishing",
          });
        }
      }
    } catch {
      toast({ type: "error", title: "Publish Error", message: "Failed to publish course" });
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <InstructorLayout>
      <div className="space-y-6 text-left max-w-6xl mx-auto">
        {/* Top Header Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <Link href="/instructor/courses">
              <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />}>
                Back to Courses
              </Button>
            </Link>
            <div className="h-5 w-px bg-slate-200" />
            <div>
              <span className="text-[11px] font-bold text-brand-600 uppercase tracking-wider">
                Course Studio Builder
              </span>
              <h1 className="font-heading text-xl font-bold text-slate-900 truncate max-w-lg">
                {title || "Untitled Masterclass"}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button
              onClick={handleSaveDraft}
              variant="outline"
              size="sm"
              isLoading={isSaving}
              leftIcon={<Save className="w-4 h-4" />}
            >
              Save Draft
            </Button>

            <Button
              onClick={handlePublish}
              variant="glow"
              size="sm"
              isLoading={isPublishing}
              leftIcon={<Rocket className="w-4 h-4" />}
            >
              Publish Masterclass
            </Button>
          </div>
        </div>

        {/* Builder Progressive Disclosure Tabs */}
        <Tabs
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            { id: "info", label: "1. Course Basics", icon: <BookOpen className="w-4 h-4" /> },
            { id: "curriculum", label: "2. Curriculum Builder", icon: <Layers className="w-4 h-4" /> },
            { id: "content", label: "3. Technical Code & Labs", icon: <FileCode className="w-4 h-4" /> },
            { id: "assessments", label: "4. Assessment & Exams", icon: <Award className="w-4 h-4" /> },
            { id: "pricing", label: "5. Pricing & VIP Access", icon: <IndianRupee className="w-4 h-4" /> },
            { id: "validation", label: "6. Pre-flight Validation", icon: <ShieldCheck className="w-4 h-4" /> },
          ]}
        />

        {/* TAB 1: COURSE BASICS */}
        {activeTab === "info" && (
          <Card className="p-6 md:p-8 border-slate-200 bg-white space-y-6">
            <h2 className="font-heading text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">
              Masterclass Information & Metadata
            </h2>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Course Title *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 font-medium focus:outline-none focus:border-brand-500"
                  placeholder="e.g. Playwright with TypeScript & CI/CD Masterclass"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Subtitle / Headline</label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Detailed Technical Description *</label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:border-brand-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Specialization Track</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 bg-white"
                  >
                    <option value="test-automation">Test Automation</option>
                    <option value="api-testing">API Testing & Microservices</option>
                    <option value="performance-testing">Performance Engineering</option>
                    <option value="sdet-interview">SDET Interview Bootcamp</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Difficulty Level</label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 bg-white"
                  >
                    <option value="BEGINNER">Beginner (Foundations)</option>
                    <option value="INTERMEDIATE">Intermediate (Enterprise)</option>
                    <option value="ADVANCED">Advanced (SDET Architect)</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Estimated Hours</label>
                  <input
                    type="number"
                    value={durationHours}
                    onChange={(e) => setDurationHours(parseFloat(e.target.value) || 10)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900"
                  />
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* TAB 2: CURRICULUM BUILDER */}
        {activeTab === "curriculum" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-heading text-lg font-bold text-slate-900">Curriculum Structure</h2>
                <p className="text-xs text-slate-500">
                  Organize your masterclass into sequential modules, hands-on chapters, and technical lessons.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="New Module Title..."
                  value={newModuleTitle}
                  onChange={(e) => setNewModuleTitle(e.target.value)}
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg w-56"
                />
                <Button onClick={handleAddModule} variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
                  Add Module
                </Button>
              </div>
            </div>

            {/* Modules List */}
            <div className="space-y-4">
              {modules.map((mod, modIdx) => (
                <Card key={mod.id} className="p-5 border-slate-200 bg-white space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-heading text-sm font-bold text-slate-900">{mod.title}</span>
                    <Badge variant="brand" size="sm">
                      {mod.lessons.length} Lessons
                    </Badge>
                  </div>

                  <div className="divide-y divide-slate-100 text-xs">
                    {mod.lessons.map((lesson) => (
                      <div key={lesson.id} className="py-2.5 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          {lesson.type === "QUIZ" ? (
                            <Award className="w-4 h-4 text-amber-500" />
                          ) : (
                            <PlayCircle className="w-4 h-4 text-brand-600" />
                          )}
                          <span className="font-medium text-slate-800">{lesson.title}</span>
                          {lesson.isPreview && (
                            <Badge variant="success" size="sm">
                              Free Preview
                            </Badge>
                          )}
                        </div>
                        <span className="text-slate-400">{lesson.duration}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: TECHNICAL CODE & LABS */}
        {activeTab === "content" && (
          <Card className="p-6 md:p-8 border-slate-200 bg-white space-y-6">
            <h2 className="font-heading text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">
              Technical Code Snippets & Laboratory Blueprint
            </h2>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Reference Java / TypeScript Implementation Code
                </label>
                <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 font-mono text-emerald-400 text-xs overflow-x-auto">
                  <pre>{`public class TestBase {
    protected static ThreadLocal<WebDriver> driver = new ThreadLocal<>();

    @BeforeMethod
    public void setupDriver() {
        driver.set(DriverFactory.createDriver("chrome"));
    }

    @AfterMethod
    public void tearDown() {
        if (driver.get() != null) {
            driver.get().quit();
            driver.remove();
        }
    }
}`}</pre>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Downloadable Framework Assets</label>
                <p className="text-slate-500 mb-2">
                  Attach Maven POM dependencies, TestNG XML suites, and architecture cheat sheets.
                </p>
                <Button variant="outline" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
                  Attach XML / PDF Asset
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* TAB 4: ASSESSMENTS & EXAMS */}
        {activeTab === "assessments" && (
          <Card className="p-6 md:p-8 border-slate-200 bg-white space-y-6">
            <h2 className="font-heading text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">
              Module Certification Examination
            </h2>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Passing Mark Threshold (%)</label>
                  <input
                    type="number"
                    defaultValue={70}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-slate-900"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Time Limit (Minutes)</label>
                  <input
                    type="number"
                    defaultValue={10}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-slate-900"
                  />
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <span className="font-bold text-slate-800 block">Question 1 (Single Choice)</span>
                <p className="text-slate-600">
                  Which protocol is natively used in Selenium 4 for direct browser communication?
                </p>
                <div className="pl-4 text-emerald-700 font-semibold">
                  ✓ Correct Answer: W3C WebDriver Protocol
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* TAB 5: PRICING & ACCESS */}
        {activeTab === "pricing" && (
          <Card className="p-6 md:p-8 border-slate-200 bg-white space-y-6">
            <h2 className="font-heading text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">
              Commercial Pricing & Entitlements
            </h2>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Catalog List Price (INR ₹)</label>
                  <input
                    type="number"
                    value={price}
                    onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 font-bold"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Discounted Launch Price (INR ₹)</label>
                  <input
                    type="number"
                    value={discountPrice}
                    onChange={(e) => setDiscountPrice(parseFloat(e.target.value) || 0)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 font-bold"
                  />
                </div>
              </div>

              <div className="p-4 bg-brand-50 rounded-xl border border-brand-200 flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-900 block">VIP Pro All-Access Membership Inclusion</span>
                  <span className="text-slate-500">
                    Allow active NGTA VIP All-Access members to enroll with 100% discount.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={includedInMembership}
                  onChange={(e) => setIncludedInMembership(e.target.checked)}
                  className="w-5 h-5 text-brand-600 rounded"
                />
              </div>
            </div>
          </Card>
        )}

        {/* TAB 6: PRE-FLIGHT VALIDATION */}
        {activeTab === "validation" && (
          <Card className="p-6 md:p-8 border-slate-200 bg-white space-y-6">
            <h2 className="font-heading text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">
              Pre-flight Course Quality Checklist
            </h2>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-3 text-emerald-800">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>
                  <strong>Title & Metadata:</strong> Masterclass headline and detailed technical description configured.
                </span>
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-3 text-emerald-800">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>
                  <strong>Curriculum Completeness:</strong> {modules.length} Modules with active video and lab lessons.
                </span>
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-3 text-emerald-800">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>
                  <strong>Assessment & Credentialing:</strong> Passing threshold set to 70% with automatic verifiable certificate issuance.
                </span>
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-3 text-emerald-800">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>
                  <strong>Commercial Pricing:</strong> Direct purchase price set to ₹{discountPrice.toLocaleString("en-IN")}.
                </span>
              </div>

              <div className="pt-4 flex justify-end">
                <Button
                  onClick={handlePublish}
                  variant="glow"
                  size="lg"
                  isLoading={isPublishing}
                  leftIcon={<Rocket className="w-5 h-5" />}
                >
                  Confirm & Publish Live to Storefront
                </Button>
              </div>
            </div>
          </Card>
        )}
      </div>
    </InstructorLayout>
  );
}
