import React from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  ShieldCheck,
  ShieldAlert,
  Award,
  GraduationCap,
  Calendar,
  CheckCircle2,
  Download,
  Share2,
  ArrowLeft,
  Lock,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { DownloadCertificateButton } from "@/components/domain/download-certificate-button";

export const dynamic = "force-dynamic";

interface LearnerCertificateVerifyPageProps {
  params: {
    id: string;
  };
}

export default async function LearnerCertificateVerifyPage({
  params,
}: LearnerCertificateVerifyPageProps) {
  const certificateIdentifier = params.id;

  // 1. Enforce Authentication
  const cookieStore = cookies();
  const sessionToken = cookieStore.get("ngta_session")?.value;

  if (!sessionToken) {
    redirect(`/auth/login?redirect=/app/certificates/${encodeURIComponent(certificateIdentifier)}`);
  }

  const payload = verifyToken(sessionToken);
  if (!payload?.userId) {
    redirect(`/auth/login?redirect=/app/certificates/${encodeURIComponent(certificateIdentifier)}`);
  }

  // 2. Query Certificate by either certificateNumber or Prisma id
  const certificate = await prisma.certificate.findFirst({
    where: {
      OR: [
        { id: certificateIdentifier },
        { certificateNumber: certificateIdentifier },
      ],
    },
    include: {
      course: true,
      user: true,
      template: true,
    },
  });

  // Handle Certificate Not Found
  if (!certificate) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 text-left py-8">
        <Link href="/app/certificates">
          <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Back to My Certificates
          </Button>
        </Link>
        <Card className="p-8 text-center space-y-4 border-surface-border bg-white shadow-card">
          <div className="mx-auto w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
            <Award className="w-6 h-6" />
          </div>
          <h2 className="font-heading text-xl font-bold text-slate-900">Certificate Not Found</h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            The requested certificate record (<span className="font-mono font-bold text-slate-700">{certificateIdentifier}</span>) could not be located in the credential registry.
          </p>
          <div className="pt-2">
            <Link href="/app/certificates">
              <Button variant="outline" size="sm">
                View My Accreditations
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  // 3. Enforce Server-Side Ownership Check
  const userRoles = payload.roles || [];
  const isPrivileged = userRoles.includes("ADMIN") || userRoles.includes("SUPER_ADMIN");
  const isOwner = certificate.userId === payload.userId;

  if (!isOwner && !isPrivileged) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 text-left py-8">
        <Link href="/app/certificates">
          <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Back to My Certificates
          </Button>
        </Link>
        <Card className="p-8 text-center space-y-4 border-amber-200 bg-amber-50/50 shadow-card">
          <div className="mx-auto w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center text-amber-700">
            <Lock className="w-6 h-6" />
          </div>
          <Badge variant="warning" size="md">
            AUTHORIZATION RESTRICTION
          </Badge>
          <h2 className="font-heading text-xl font-bold text-slate-900">
            Access Denied
          </h2>
          <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
            You do not have authorization to view this credential record inside your learner portal. This certificate is registered to another learner account.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <Link href="/app/certificates">
              <Button variant="primary" size="sm">
                Return to My Certificates
              </Button>
            </Link>
            <Link href={`/verify-certificate/${certificate.certificateNumber}`} target="_blank">
              <Button variant="outline" size="sm">
                Open Public Record
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const formattedDate = new Date(certificate.issuedAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="space-y-6 max-w-5xl mx-auto text-left pb-12">
      {/* Top Breadcrumb & Return Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link href="/app/certificates">
          <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Back to My Certificates
          </Button>
        </Link>

        <div className="flex items-center gap-2">
          <Badge variant={certificate.isRevoked ? "danger" : "success"} size="sm">
            {certificate.isRevoked ? "Revoked" : "Officially Verified"}
          </Badge>
          <span className="font-mono text-xs font-bold text-slate-500">
            {certificate.certificateNumber}
          </span>
        </div>
      </div>

      {/* Main Verification Card Container */}
      <div className="bg-white border border-surface-border rounded-2xl p-6 sm:p-10 shadow-card text-center relative overflow-hidden">
        {/* Verification Status Header */}
        {certificate.isRevoked ? (
          <div className="inline-flex items-center gap-2 rounded-full bg-rose-50 border border-rose-200 px-4 py-2 text-xs font-bold text-rose-700 shadow-subtle mb-6">
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            <span>CREDENTIAL REVOKED • NEXTGEN TESTING ACADEMY</span>
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-4 py-2 text-xs font-bold text-emerald-700 shadow-subtle mb-6">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>OFFICIALLY VERIFIED CREDENTIAL • NEXTGEN TESTING ACADEMY</span>
          </div>
        )}

        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Credential Verification Record
        </h1>
        <p className="text-xs text-slate-500 mt-1 flex items-center justify-center gap-2">
          <span>Certificate Serial Number:</span>
          <span className="font-mono font-bold text-slate-800">{certificate.certificateNumber}</span>
          <Badge variant={certificate.isRevoked ? "danger" : "success"} size="sm">
            {certificate.isRevoked ? "REVOKED" : "ISSUED"}
          </Badge>
        </p>

        {/* Revocation Notice Box */}
        {certificate.isRevoked && (
          <div className="max-w-2xl mx-auto mt-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-left">
            <div className="flex items-center gap-2 font-bold text-sm text-rose-800">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              <span>Official Revocation Notice</span>
            </div>
            <p className="text-xs text-rose-700 mt-1">
              This certificate was officially revoked on{" "}
              <span className="font-semibold">
                {certificate.revokedAt
                  ? new Date(certificate.revokedAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
                  : "record date"}
              </span>
              .
            </p>
            {certificate.revokedReason && (
              <p className="text-xs text-rose-800 font-medium mt-1">
                Reason: {certificate.revokedReason}
              </p>
            )}
          </div>
        )}

        {/* Certificate Display Card */}
        <div className={`mt-8 rounded-2xl border-4 ${certificate.isRevoked ? "border-rose-400" : "border-brand-500"} bg-white p-6 sm:p-10 shadow-xl text-slate-900 relative overflow-hidden text-center`}>
          {/* Subtle watermark seal */}
          <div className="absolute inset-0 flex items-center justify-center opacity-5 pointer-events-none">
            <GraduationCap className="w-80 h-80 text-brand-900" />
          </div>

          {/* Prominent watermark if revoked */}
          {certificate.isRevoked && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
              <span className="font-heading text-2xl sm:text-4xl font-black text-rose-600/30 rotate-[-15deg] border-4 border-dashed border-rose-500/40 px-6 py-3 rounded-2xl select-none tracking-widest uppercase">
                *** CERTIFICATE REVOKED ***
              </span>
            </div>
          )}

          <div className={`relative border-2 border-double ${certificate.isRevoked ? "border-rose-200 bg-rose-50/20" : "border-brand-200 bg-slate-50/40"} p-6 sm:p-8 rounded-xl`}>
            <div className="flex flex-col items-center gap-2">
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${certificate.isRevoked ? "bg-rose-600" : "bg-brand-600"} text-white shadow-subtle`}>
                <GraduationCap className="h-7 w-7" />
              </div>
              <span className="font-heading text-sm font-extrabold uppercase tracking-widest text-brand-700">
                NextGen Testing Academy
              </span>
              <span className="text-[11px] font-semibold tracking-widest text-slate-500 uppercase">
                Certificate of Technical Mastery & SDET Excellence
              </span>
            </div>

            <div className="my-8 space-y-2">
              <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">
                This certifies that
              </p>
              <h2 className="font-heading text-2xl sm:text-3xl font-black text-slate-900 underline decoration-brand-400 decoration-2 underline-offset-8">
                {certificate.recipientName}
              </h2>
              <p className="text-xs text-slate-600 max-w-lg mx-auto pt-3 leading-relaxed">
                has demonstrated exceptional proficiency, completed all hands-on code laboratories, and successfully passed all rigorous examinations in
              </p>
              <h3 className="font-heading text-lg sm:text-xl font-extrabold text-brand-700 pt-2">
                {certificate.courseTitle}
              </h3>
            </div>

            {/* Signatures & Issue Metadata */}
            <div className="pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-6 text-left">
              <div>
                <p className="text-xs font-bold text-slate-800 border-b border-slate-300 pb-1">
                  {certificate.template?.signatoryName || "Vikram Sharma"}
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  {certificate.template?.signatoryTitle || "Academy Director, NextGen Testing Academy"}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-xs font-bold text-slate-800 border-b border-slate-300 pb-1">
                  Issued: {formattedDate}
                </p>
                {certificate.isRevoked ? (
                  <p className="text-[10px] text-rose-600 font-bold flex items-center sm:justify-end gap-1 mt-0.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-600" /> Status: REVOKED (Invalid)
                  </p>
                ) : (
                  <p className="text-[10px] text-emerald-600 font-bold flex items-center sm:justify-end gap-1 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Digitally Signed & Verified
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <DownloadCertificateButton
            certificateNumber={certificate.certificateNumber}
            variant="primary"
            size="md"
            label="Download PDF Certificate"
          />
          <Link href="/app/certificates">
            <Button variant="outline" size="md">
              View All My Certificates
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
