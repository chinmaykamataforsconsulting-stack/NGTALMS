"use client";

import React, { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout/admin-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { Search, UserCheck, ShieldAlert, Filter, UserX, CheckCircle2, MoreVertical } from "lucide-react";

interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  roles: string;
  isActive: boolean;
  createdAt: string;
  enrollmentsCount: number;
  certificatesCount: number;
}

export default function AdminUsersPage() {
  const { toast } = useToast();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (roleFilter) params.set("role", roleFilter);

      const res = await fetch(`/api/v1/admin/users?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setUsers(data.data);
      }
    } catch {
      toast({ type: "error", title: "Error", message: "Failed to fetch users" });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [roleFilter]);

  const handleToggleStatus = async (userId: string, currentStatus: boolean) => {
    try {
      const res = await fetch("/api/v1/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUserId: userId,
          isActive: !currentStatus,
        }),
      });

      const data = await res.json();
      if (data.success) {
        toast({
          type: "success",
          title: currentStatus ? "User Suspended" : "User Restored",
          message: "Account access state updated & audited.",
        });
        fetchUsers();
      } else {
        toast({ type: "error", title: "Action Failed", message: data.error?.message });
      }
    } catch {
      toast({ type: "error", title: "Error", message: "Failed to update user status" });
    }
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      const res = await fetch("/api/v1/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUserId: userId,
          newRole,
        }),
      });

      const data = await res.json();
      if (data.success) {
        toast({
          type: "success",
          title: "Role Updated! 🛡️",
          message: `User assigned role "${newRole}" and recorded in audit log.`,
        });
        fetchUsers();
      } else {
        toast({
          type: "error",
          title: "Privilege Escalation Blocked",
          message: data.error?.message || "Permission denied",
        });
      }
    } catch {
      toast({ type: "error", title: "Error", message: "Failed to change user role" });
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6 text-left">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              User & Identity Governance
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Manage learner entitlements, instructor credentials, and seven-role RBAC security profiles.
            </p>
          </div>
        </div>

        {/* Filter Bar */}
        <Card className="p-4 border-slate-200 bg-white flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by user name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && fetchUsers()}
              className="w-full pl-9 pr-4 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-brand-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
            >
              <option value="">All Roles</option>
              <option value="SUPER_ADMIN">SUPER_ADMIN</option>
              <option value="ADMIN">ADMIN</option>
              <option value="INSTRUCTOR">INSTRUCTOR</option>
              <option value="CONTENT_MANAGER">CONTENT_MANAGER</option>
              <option value="SUPPORT_STAFF">SUPPORT_STAFF</option>
              <option value="LEARNER">LEARNER</option>
            </select>

            <Button onClick={fetchUsers} variant="primary" size="sm">
              Filter
            </Button>
          </div>
        </Card>

        {/* Users Table */}
        <Card className="p-0 overflow-hidden border-slate-200 bg-white shadow-subtle">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="p-3.5 px-5">User</th>
                  <th className="p-3.5">Assigned Role</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Enrollments</th>
                  <th className="p-3.5">Certificates</th>
                  <th className="p-3.5">Joined</th>
                  <th className="p-3.5 text-right px-5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">
                      Loading user directory...
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">
                      No users match the search criteria.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="p-3.5 px-5">
                        <div className="font-bold text-slate-900">{u.fullName}</div>
                        <div className="text-[11px] text-slate-400">{u.email}</div>
                      </td>

                      <td className="p-3.5">
                        <select
                          value={u.roles}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          className="px-2 py-1 text-xs border border-slate-200 rounded font-semibold text-brand-700 bg-brand-50/40"
                        >
                          <option value="LEARNER">LEARNER</option>
                          <option value="INSTRUCTOR">INSTRUCTOR</option>
                          <option value="CONTENT_MANAGER">CONTENT_MANAGER</option>
                          <option value="SUPPORT_STAFF">SUPPORT_STAFF</option>
                          <option value="ADMIN">ADMIN</option>
                          <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                        </select>
                      </td>

                      <td className="p-3.5">
                        <Badge variant={u.isActive ? "success" : "neutral"} size="sm">
                          {u.isActive ? "ACTIVE" : "SUSPENDED"}
                        </Badge>
                      </td>

                      <td className="p-3.5 font-semibold text-slate-800">{u.enrollmentsCount}</td>
                      <td className="p-3.5 font-semibold text-emerald-600">{u.certificatesCount}</td>
                      <td className="p-3.5 text-slate-400">{new Date(u.createdAt).toLocaleDateString()}</td>

                      <td className="p-3.5 text-right px-5">
                        <Button
                          onClick={() => handleToggleStatus(u.id, u.isActive)}
                          variant={u.isActive ? "outline" : "primary"}
                          size="sm"
                          className={u.isActive ? "border-red-200 text-red-600 hover:bg-red-50" : ""}
                        >
                          {u.isActive ? "Suspend" : "Restore"}
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </AdminLayout>
  );
}
