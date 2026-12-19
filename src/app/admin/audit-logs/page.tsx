import React from "react";
import { AdminLayout } from "@/components/layout/admin-layout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, Activity, Key, UserCheck, Lock } from "lucide-react";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminAuditLogsPage() {
  const auditLogs = await prisma.auditEvent.findMany({
    include: {
      actor: true,
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <AdminLayout>
      <div className="space-y-6 text-left">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Security & Governance Audit Trail
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Immutable append-only record of all operational state transitions, role modifications, and credential events.
          </p>
        </div>

        <Card className="p-0 overflow-hidden border-slate-200 bg-white shadow-subtle">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="p-3.5 px-5">Timestamp</th>
                  <th className="p-3.5">Action Event</th>
                  <th className="p-3.5">Target Entity</th>
                  <th className="p-3.5">Actor Identity</th>
                  <th className="p-3.5">IP Address</th>
                  <th className="p-3.5 text-right px-5">Metadata Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 font-mono text-[11px]">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400 font-sans">
                      No security audit events recorded yet.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="p-3.5 px-5 text-slate-500">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="p-3.5 font-bold text-brand-700">{log.action}</td>
                      <td className="p-3.5 text-slate-900">
                        {log.entityType} #{log.entityId.slice(0, 8)}
                      </td>
                      <td className="p-3.5 text-slate-600">
                        {log.actor?.fullName || log.actorUserId || "System"}
                      </td>
                      <td className="p-3.5 text-slate-500">{log.ipAddress || "127.0.0.1"}</td>
                      <td className="p-3.5 text-right px-5 text-[10px] text-slate-500 max-w-xs truncate">
                        {log.metadata || "—"}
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
