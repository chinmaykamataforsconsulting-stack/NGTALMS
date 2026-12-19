"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { AdminLayout } from "@/components/layout/admin-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { Award, ShieldCheck, ShieldAlert, Eye, AlertTriangle, CheckCircle2 } from "lucide-react";

interface AdminCertificate {
  id: string;
  certificateNumber: string;
  recipientName: string;
  courseTitle: string;
  issuedAt: string;
  isRevoked: boolean;
  revokedReason?: string;
  user?: { email: string };
}

export default function AdminCertificatesGovernancePage() {
  const { toast } = useToast();
  const [certificates, setCertificates] = useState<AdminCertificate[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchCertificates = async () => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/v1/admin/certificates");
      const data = await res.json();
      if (data.success) {
        setCertificates(data.data);
      }
    } catch {
      toast({ type: "error", title: "Error", message: "Failed to fetch certificates" });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCertificates();
  }, []);

  const handleRevoke = async (certId: string) => {
    const reason = window.prompt("Enter reason for certificate revocation (Audit Mandatory):");
    if (!reason || !reason.trim()) return;

    try {
      const res = await fetch("/api/v1/admin/certificates", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          certificateId: certId,
          reason: reason.trim(),
        }),
      });

      const data = await res.json();
      if (data.success) {
        toast({
          type: "success",
          title: "Certificate Revoked ⚠️",
          message: "Credential marked revoked and audit entry persisted.",
        });
        fetchCertificates();
      } else {
        toast({ type: "error", title: "Action Failed", message: data.error?.message });
      }
    } catch {
      toast({ type: "error", title: "Error", message: "Failed to revoke certificate" });
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6 text-left">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Verifiable Credential Registry
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Global ledger of issued SDET certificates, public cryptographic serial identifiers, and revocation audit logs.
          </p>
        </div>

        <Card className="p-0 overflow-hidden border-slate-200 bg-white shadow-subtle">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="p-3.5 px-5">Certificate Serial ID</th>
                  <th className="p-3.5">Recipient</th>
                  <th className="p-3.5">Graduated Masterclass</th>
                  <th className="p-3.5">Issue Date</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right px-5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400">
                      Loading credential records...
                    </td>
                  </tr>
                ) : certificates.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400">
                      No issued certificates recorded in database.
                    </td>
                  </tr>
                ) : (
                  certificates.map((cert) => (
                    <tr key={cert.id} className="hover:bg-slate-50/70">
                      <td className="p-3.5 px-5 font-mono font-bold text-brand-700">{cert.certificateNumber}</td>
                      <td className="p-3.5 font-bold text-slate-900">{cert.recipientName}</td>
                      <td className="p-3.5 text-slate-600 max-w-xs truncate">{cert.courseTitle}</td>
                      <td className="p-3.5 text-slate-500">{new Date(cert.issuedAt).toLocaleDateString()}</td>
                      <td className="p-3.5">
                        <Badge variant={cert.isRevoked ? "neutral" : "success"} size="sm">
                          {cert.isRevoked ? "REVOKED" : "VERIFIED & VALID"}
                        </Badge>
                      </td>
                      <td className="p-3.5 text-right px-5">
                        <div className="flex items-center justify-end gap-2">
                          <Link href={`/verify-certificate/${cert.certificateNumber}`}>
                            <Button variant="ghost" size="sm" leftIcon={<Eye className="w-3.5 h-3.5" />}>
                              Public Verifier
                            </Button>
                          </Link>

                          {!cert.isRevoked && (
                            <Button
                              onClick={() => handleRevoke(cert.id)}
                              variant="outline"
                              size="sm"
                              className="border-red-200 text-red-600 hover:bg-red-50"
                            >
                              Revoke
                            </Button>
                          )}
                        </div>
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
