import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ShieldCheck, ShieldAlert, Award, GraduationCap, Calendar, CheckCircle2, Download, Share2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { DownloadCertificateButton } from "@/components/domain/download-certificate-button";

export const dynamic = "force-dynamic";

interface VerifyPageProps {
  params: {
    id: string;
  };
}

export default async function VerifyCertificatePage({ params }: VerifyPageProps) {
  const certificateId = params.id;

  let certificate = await prisma.certificate.findFirst({
    where: {
      OR: [
        { id: certificateId },
        { certificateNumber: certificateId },
      ],
    },
    include: {
      course: true,
      user: true,
      template: true,
    },
  });

  // Fallback demo data for demo preview verification link only
  if (!certificate) {
    if (certificateId === "NGTA-2026-31239") {
      certificate = {
        id: "demo-cert-31239",
        certificateNumber: "NGTA-2026-31239",
        userId: "demo-user",
        courseId: "demo-course",
        templateId: "demo-template",
        recipientName: "Aarav Patel",
        courseTitle: "Selenium with Java - AI Integrated Masterclass",
        issuedAt: new Date("2026-09-25T09:32:58.189Z"),
        isRevoked: false,
        revokedReason: null,
        revokedAt: null,
        qrVerificationUrl: `http://localhost:3000/verify-certificate/NGTA-2026-31239`,
        pdfDownloadUrl: null,
        createdAt: new Date("2026-09-25T09:32:58.189Z"),
        course: {
          title: "Selenium with Java - AI Integrated Masterclass",
          difficultyLevel: "INTERMEDIATE",
          durationHours: 36.5,
        } as any,
        user: {
          fullName: "Aarav Patel",
          email: "learner@nextgentestingacademy.com",
        } as any,
        template: {
          signatoryName: "Vikram Sharma",
          signatoryTitle: "Academy Director, NextGen Testing Academy",
        } as any,
      };
    } else if (certificateId === "NGTA-2026-8841" || certificateId === "demo-cert-id") {
      certificate = {
        id: "demo-cert-id",
        certificateNumber: "NGTA-2026-8841",
        userId: "demo-user",
        courseId: "demo-course",
        templateId: "demo-template",
        recipientName: "Aarav Patel",
        courseTitle: "Selenium with Java - AI Integrated Masterclass",
        issuedAt: new Date("2026-08-20T00:00:00.000Z"),
        isRevoked: true,
        revokedReason: "Academic integrity violation during proctored evaluation",
        revokedAt: new Date("2026-08-25T14:30:00.000Z"),
        qrVerificationUrl: `http://localhost:3000/verify-certificate/NGTA-2026-8841`,
        pdfDownloadUrl: null,
        createdAt: new Date("2026-08-20T00:00:00.000Z"),
        course: {
          title: "Selenium with Java - AI Integrated Masterclass",
          difficultyLevel: "INTERMEDIATE",
          durationHours: 36.5,
        } as any,
        user: {
          fullName: "Aarav Patel",
          email: "learner@nextgentestingacademy.com",
        } as any,
        template: {
          signatoryName: "Vikram Sharma",
          signatoryTitle: "Academy Director, NextGen Testing Academy",
        } as any,
      };
    } else {
      notFound();
    }
  }

  const isRevoked = Boolean(certificate.isRevoked);

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full text-center">
        {/* Verification Status Header */}
        {isRevoked ? (
          <div className="inline-flex items-center gap-2 rounded-full bg-rose-50 border border-rose-200 px-4 py-2 text-xs font-bold text-rose-700 shadow-subtle mb-6">
            <ShieldAlert className="w-5 h-5 text-rose-600" />
            <span>CREDENTIAL REVOKED • NEXTGEN TESTING ACADEMY</span>
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-4 py-2 text-xs font-bold text-emerald-700 shadow-subtle mb-6">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <span>OFFICIALLY VERIFIED CREDENTIAL • NEXTGEN TESTING ACADEMY</span>
          </div>
        )}

        <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Credential Verification Record
        </h1>
        <p className="text-xs text-slate-500 mt-2 flex items-center justify-center gap-2">
          <span>Certificate Serial Number:</span>
          <span className="font-mono font-bold text-slate-800">{certificate.certificateNumber}</span>
          <Badge variant={isRevoked ? "danger" : "success"} size="sm">
            {isRevoked ? "REVOKED" : "ISSUED"}
          </Badge>
        </p>

        {/* Revocation Warning Box */}
        {isRevoked && (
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
        <div className={`mt-8 rounded-2xl border-4 ${isRevoked ? "border-rose-400" : "border-brand-500"} bg-white p-8 md:p-12 shadow-2xl text-slate-900 relative overflow-hidden`}>
          {/* Subtle watermark background seal */}
          <div className="absolute inset-0 flex items-center justify-center opacity-5 pointer-events-none">
            <GraduationCap className="w-96 h-96 text-brand-900" />
          </div>

          {/* Prominent watermark if revoked */}
          {isRevoked && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
              <span className="font-heading text-3xl sm:text-5xl font-black text-rose-600/30 rotate-[-15deg] border-4 border-dashed border-rose-500/40 px-6 py-3 rounded-2xl select-none tracking-widest uppercase">
                *** CERTIFICATE REVOKED ***
              </span>
            </div>
          )}

          <div className={`relative border-2 border-double ${isRevoked ? "border-rose-200 bg-rose-50/20" : "border-brand-200 bg-slate-50/40"} p-8 rounded-xl`}>
            <div className="flex flex-col items-center gap-2">
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${isRevoked ? "bg-rose-600" : "bg-brand-600"} text-white shadow-subtle`}>
                <GraduationCap className="h-7 w-7" />
              </div>
              <span className="font-heading text-sm font-extrabold uppercase tracking-widest text-brand-700">
                NextGen Testing Academy
              </span>
              <span className="text-[11px] font-semibold tracking-widest text-slate-500 uppercase">
                Certificate of Technical Mastery & SDET Excellence
              </span>
            </div>

            <div className="my-8">
              <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">This certifies that</p>
              <h2 className="font-heading text-3xl sm:text-4xl font-black text-slate-900 my-2 underline decoration-brand-400 decoration-2 underline-offset-8">
                {certificate.recipientName}
              </h2>
              <p className="text-xs text-slate-600 max-w-lg mx-auto mt-4 leading-relaxed">
                has demonstrated exceptional proficiency, completed all hands-on code laboratories, and successfully passed all rigorous examinations in
              </p>
              <h3 className="font-heading text-xl sm:text-2xl font-extrabold text-brand-700 mt-3">
                {certificate.courseTitle}
              </h3>
            </div>

            {/* Footer signatures */}
            <div className="pt-8 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-6 text-left">
              <div>
                <p className="text-xs font-bold text-slate-800 border-b border-slate-300 pb-1">
                  {certificate.template?.signatoryName || "Vikram Sharma"}
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  {certificate.template?.signatoryTitle || "Academy Director, NGTA"}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-xs font-bold text-slate-800 border-b border-slate-300 pb-1">
                  Issued: {new Date(certificate.issuedAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
                </p>
                {isRevoked ? (
                  <p className="text-[10px] text-rose-600 font-bold flex items-center sm:justify-end gap-1 mt-0.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-600" /> Status: REVOKED (Invalid)
                  </p>
                ) : (
                  <p className="text-[10px] text-emerald-600 font-bold flex items-center sm:justify-end gap-1 mt-0.5">
                    <CheckCircle2 className="w-3 h-3" /> Digitally Signed & Verified
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <DownloadCertificateButton
            certificateNumber={certificate.certificateNumber}
            variant="primary"
            size="md"
            isPublic={true}
            label="Download PDF Certificate"
          />
          <Button variant="outline" size="md" leftIcon={<Share2 className="w-4 h-4" />}>
            Add to LinkedIn Profile
          </Button>
        </div>
      </main>

      <Footer />
    </div>
  );
}
