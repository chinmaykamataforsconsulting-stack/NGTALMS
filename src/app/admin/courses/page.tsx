"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { AdminLayout } from "@/components/layout/admin-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { BookOpen, CheckCircle2, XCircle, Archive, Eye, Edit3, Rocket } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface AdminCourse {
  id: string;
  title: string;
  slug: string;
  difficultyLevel: string;
  price: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  createdAt: string;
  category?: { name: string };
  instructors: { user: { fullName: string } }[];
  enrollments: any[];
}

export default function AdminCoursesGovernancePage() {
  const { toast } = useToast();
  const [courses, setCourses] = useState<AdminCourse[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchCourses = async () => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/v1/admin/courses");
      const data = await res.json();
      if (data.success) {
        setCourses(data.data);
      }
    } catch {
      toast({ type: "error", title: "Error", message: "Failed to fetch courses" });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  const handleStatusChange = async (courseId: string, newStatus: "PUBLISHED" | "DRAFT" | "ARCHIVED") => {
    try {
      const res = await fetch("/api/v1/admin/courses", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId, status: newStatus }),
      });

      const data = await res.json();
      if (data.success) {
        toast({
          type: "success",
          title: "Status Updated! 📚",
          message: data.message || `Course updated to ${newStatus}`,
        });
        fetchCourses();
      } else {
        toast({ type: "error", title: "Action Failed", message: data.error?.message });
      }
    } catch {
      toast({ type: "error", title: "Error", message: "Failed to update course status" });
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6 text-left">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Masterclass Catalog & Governance
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Review instructor curriculum submissions, approve syllabi for live publication, and manage catalog lifecycle.
          </p>
        </div>

        <Card className="p-0 overflow-hidden border-slate-200 bg-white shadow-subtle">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="p-3.5 px-5">Masterclass</th>
                  <th className="p-3.5">Specialization Track</th>
                  <th className="p-3.5">Instructor</th>
                  <th className="p-3.5">Pricing</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Enrollments</th>
                  <th className="p-3.5 text-right px-5">Governance Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">
                      Loading masterclass registry...
                    </td>
                  </tr>
                ) : courses.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">
                      No courses found in database.
                    </td>
                  </tr>
                ) : (
                  courses.map((course) => {
                    const isPublished = course.status === "PUBLISHED";
                    const isDraft = course.status === "DRAFT";

                    return (
                      <tr key={course.id} className="hover:bg-slate-50/70">
                        <td className="p-3.5 px-5">
                          <div className="font-bold text-slate-900 line-clamp-1">{course.title}</div>
                          <div className="text-[11px] text-slate-400">{course.difficultyLevel}</div>
                        </td>

                        <td className="p-3.5 text-slate-600">{course.category?.name || "Test Automation"}</td>

                        <td className="p-3.5 font-medium text-slate-800">
                          {course.instructors?.[0]?.user?.fullName || "Vikram Sharma"}
                        </td>

                        <td className="p-3.5 font-bold text-slate-900">{formatCurrency(course.price)}</td>

                        <td className="p-3.5">
                          <Badge variant={isPublished ? "success" : isDraft ? "warning" : "neutral"} size="sm">
                            {course.status}
                          </Badge>
                        </td>

                        <td className="p-3.5 font-semibold text-brand-700">{course.enrollments?.length || 0}</td>

                        <td className="p-3.5 text-right px-5">
                          <div className="flex items-center justify-end gap-2">
                            <Link href={`/courses/${course.slug}`}>
                              <Button variant="ghost" size="sm" leftIcon={<Eye className="w-3.5 h-3.5" />}>
                                View
                              </Button>
                            </Link>

                            {isPublished ? (
                              <Button
                                onClick={() => handleStatusChange(course.id, "DRAFT")}
                                variant="outline"
                                size="sm"
                                className="border-amber-200 text-amber-700 hover:bg-amber-50"
                              >
                                Unpublish
                              </Button>
                            ) : (
                              <Button
                                onClick={() => handleStatusChange(course.id, "PUBLISHED")}
                                variant="primary"
                                size="sm"
                                leftIcon={<Rocket className="w-3.5 h-3.5" />}
                              >
                                Approve & Publish
                              </Button>
                            )}

                            <Button
                              onClick={() => handleStatusChange(course.id, "ARCHIVED")}
                              variant="ghost"
                              size="sm"
                              className="text-slate-400 hover:text-red-600"
                            >
                              Archive
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </AdminLayout>
  );
}
