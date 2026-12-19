import React from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { CertificateList } from "@/components/domain/certificate-list";
import { EmptyState } from "@/components/ui/empty-state";
import { Award } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function LearnerCertificatesPage() {
  // 1. Resolve Authenticated Learner from Session
  const cookieStore = cookies();
  const sessionToken = cookieStore.get("ngta_session")?.value;
  let userId: string | null = null;

  if (sessionToken) {
    const payload = verifyToken(sessionToken);
    if (payload?.userId) {
      userId = payload.userId;
    }
  }

  if (!userId) {
    redirect("/auth/login?redirect=/app/certificates");
  }

  const certificates = await prisma.certificate.findMany({
    where: userId ? { userId } : {},
    orderBy: { issuedAt: "desc" },
    include: {
      course: true,
      template: true,
    },
  });

  return (
    <div className="space-y-6 text-left">
      <div>
        <Badge variant="brand" size="md" className="mb-2">
          ACCREDITATIONS
        </Badge>
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          My Earned Certificates & Accreditations
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Official verifiable credentials issued upon 100% course completion and examination success.
        </p>
      </div>

      {certificates.length === 0 ? (
        <EmptyState
          icon={<Award className="w-8 h-8" />}
          title="No Certificates Earned Yet"
          description="Complete all required lessons in an enrolled masterclass and pass the module assessment to earn your official verifiable accreditation."
          action={{
            label: "Browse My Enrolled Courses",
            onClick: () => {},
          }}
        />
      ) : (
        <CertificateList certificates={certificates.map(cert => ({ certificateNumber: cert.certificateNumber, courseTitle: cert.courseTitle, recipientName: cert.recipientName, issuedAt: cert.issuedAt, qrVerificationUrl: cert.qrVerificationUrl, isRevoked: cert.isRevoked }))} />
      )}
    </div>
  );
}
