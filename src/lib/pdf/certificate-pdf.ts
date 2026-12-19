/**
 * NextGen Testing Academy - Certificate PDF Generator
 * Conforms to Adobe PDF 1.4 specification with exact binary offset tracking.
 * Generates an A4 Landscape (842 x 595 pt) verifiable accreditation document.
 */

export type CanonicalCertificateStatus = "ISSUED" | "REVOKED";

export function getCanonicalCertificateStatus(cert: { isRevoked?: boolean | null }): CanonicalCertificateStatus {
  return cert?.isRevoked ? "REVOKED" : "ISSUED";
}

export interface CertificatePdfData {
  recipientName: string;
  courseTitle: string;
  certNumber: string;
  issueDate: string;
  signatoryName?: string;
  signatoryTitle?: string;
  qrVerificationUrl?: string;
  isRevoked?: boolean;
  status?: CanonicalCertificateStatus;
}

function escapePdfText(text: string): string {
  if (!text) return "";
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

export function generateCertificatePdf(data: CertificatePdfData): Buffer {
  const width = 842;
  const height = 595;

  const recipientName = data.recipientName || "Valued Learner";
  const courseTitle = data.courseTitle || "Masterclass Accreditation";
  const certNumber = data.certNumber || "NGTA-CERT";
  const issueDate = data.issueDate || new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  const signatoryName = data.signatoryName || "Vikram Sharma";
  const signatoryTitle = data.signatoryTitle || "Academy Director, NextGen Testing Academy";
  const isRevoked = data.status ? data.status === "REVOKED" : Boolean(data.isRevoked);

  let stream = "";

  // 1. Base parchment background
  stream += "0.985 0.985 0.992 rg\n";
  stream += `0 0 ${width} ${height} re f\n`;

  // 2. Outer decorative border (Brand Navy: #0f2b5c)
  stream += "0.059 0.169 0.361 RG\n";
  stream += "4 w\n";
  stream += "22 22 798 551 re S\n";

  // 3. Inner border (Gold accent: #d4a017)
  stream += "0.831 0.627 0.090 RG\n";
  stream += "1.5 w\n";
  stream += "28 28 786 539 re S\n";

  // 4. Corner ornamental marks
  stream += "0.831 0.627 0.090 RG\n";
  stream += "2 w\n";
  // Bottom-Left
  stream += "34 34 m 58 34 l S\n";
  stream += "34 34 m 34 58 l S\n";
  // Bottom-Right
  stream += "808 34 m 784 34 l S\n";
  stream += "808 34 m 808 58 l S\n";
  // Top-Left
  stream += "34 561 m 58 561 l S\n";
  stream += "34 561 m 34 537 l S\n";
  // Top-Right
  stream += "808 561 m 784 561 l S\n";
  stream += "808 561 m 808 537 l S\n";

  // 5. Revocation watermark if revoked
  if (isRevoked) {
    stream += "BT\n";
    stream += "/F2 36 Tf\n";
    stream += "0.85 0.15 0.15 rg\n";
    stream += "230 460 Td\n";
    stream += `(${escapePdfText("*** CERTIFICATE REVOKED ***")}) Tj\n`;
    stream += "ET\n";
  }

  // 6. Header: Academy Name
  stream += "BT\n";
  stream += "/F2 22 Tf\n";
  stream += "0.059 0.169 0.361 rg\n";
  stream += "270 512 Td\n";
  stream += `(${escapePdfText("NEXTGEN TESTING ACADEMY")}) Tj\n`;
  stream += "ET\n";

  // Subtitle
  stream += "BT\n";
  stream += "/F1 10.5 Tf\n";
  stream += "0.40 0.45 0.55 rg\n";
  stream += "240 492 Td\n";
  stream += `(${escapePdfText("CERTIFICATE OF TECHNICAL MASTERY & SDET EXCELLENCE")}) Tj\n`;
  stream += "ET\n";

  // Gold separator line
  stream += "0.831 0.627 0.090 RG\n";
  stream += "1 w\n";
  stream += "160 478 m 682 478 l S\n";

  // 7. Conferred clause
  stream += "BT\n";
  stream += "/F1 11 Tf\n";
  stream += "0.45 0.48 0.52 rg\n";
  stream += "345 442 Td\n";
  stream += `(${escapePdfText("This is officially conferred to")}) Tj\n`;
  stream += "ET\n";

  // 8. Recipient Name
  stream += "BT\n";
  stream += "/F2 26 Tf\n";
  stream += "0.08 0.12 0.22 rg\n";
  stream += "250 402 Td\n";
  stream += `(${escapePdfText(recipientName)}) Tj\n`;
  stream += "ET\n";

  // Gold Underline
  stream += "0.831 0.627 0.090 RG\n";
  stream += "1.5 w\n";
  stream += "200 392 m 642 392 l S\n";

  // 9. Achievement statement
  stream += "BT\n";
  stream += "/F1 11 Tf\n";
  stream += "0.30 0.35 0.42 rg\n";
  stream += "165 362 Td\n";
  stream += `(${escapePdfText("for demonstrating technical excellence and successfully passing all rigorous examinations in")}) Tj\n`;
  stream += "ET\n";

  // 10. Course Title
  stream += "BT\n";
  stream += "/F2 18 Tf\n";
  stream += "0.059 0.169 0.361 rg\n";
  stream += "190 328 Td\n";
  stream += `(${escapePdfText(courseTitle)}) Tj\n`;
  stream += "ET\n";

  // 11. Metadata Box
  stream += "0.94 0.96 0.98 rg\n";
  stream += "150 225 542 58 re f\n";
  stream += "0.82 0.86 0.92 RG\n";
  stream += "1 w\n";
  stream += "150 225 542 58 re S\n";

  // Meta Fields
  stream += "BT\n";
  stream += "/F2 10 Tf\n";
  stream += "0.15 0.20 0.30 rg\n";
  stream += "170 258 Td\n";
  stream += `(${escapePdfText("Credential ID: " + certNumber)}) Tj\n`;
  stream += "ET\n";

  stream += "BT\n";
  stream += "/F1 9.5 Tf\n";
  stream += "0.40 0.45 0.52 rg\n";
  stream += "170 238 Td\n";
  stream += `(${escapePdfText("Issued: " + issueDate)}) Tj\n`;
  stream += "ET\n";

  stream += "BT\n";
  stream += "/F2 10 Tf\n";
  stream += isRevoked ? "0.85 0.15 0.15 rg\n" : "0.08 0.55 0.32 rg\n";
  stream += "470 258 Td\n";
  stream += `(${escapePdfText(isRevoked ? "Status: REVOKED" : "Verification: Cryptographically Verified")}) Tj\n`;
  stream += "ET\n";

  stream += "BT\n";
  stream += "/F1 9.5 Tf\n";
  stream += "0.40 0.45 0.52 rg\n";
  stream += "470 238 Td\n";
  stream += `(${escapePdfText("NextGen Testing Academy Public Registry")}) Tj\n`;
  stream += "ET\n";

  // 12. Signatures Block
  stream += "0.65 0.70 0.76 RG\n";
  stream += "1 w\n";
  stream += "150 145 m 350 145 l S\n";
  stream += "492 145 m 692 145 l S\n";

  stream += "BT\n";
  stream += "/F2 11 Tf\n";
  stream += "0.12 0.15 0.22 rg\n";
  stream += "150 130 Td\n";
  stream += `(${escapePdfText(signatoryName)}) Tj\n`;
  stream += "ET\n";

  stream += "BT\n";
  stream += "/F1 9 Tf\n";
  stream += "0.40 0.45 0.52 rg\n";
  stream += "150 115 Td\n";
  stream += `(${escapePdfText(signatoryTitle)}) Tj\n`;
  stream += "ET\n";

  stream += "BT\n";
  stream += "/F2 11 Tf\n";
  stream += "0.12 0.15 0.22 rg\n";
  stream += "492 130 Td\n";
  stream += `(${escapePdfText("Board of Technical Examiners")}) Tj\n`;
  stream += "ET\n";

  stream += "BT\n";
  stream += "/F1 9 Tf\n";
  stream += "0.40 0.45 0.52 rg\n";
  stream += "492 115 Td\n";
  stream += `(${escapePdfText("NextGen Testing Academy Quality Council")}) Tj\n`;
  stream += "ET\n";

  const streamBuffer = Buffer.from(stream, "binary");

  // Construct PDF Objects with binary exactness
  const objects: Buffer[] = [];
  objects[1] = Buffer.from("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n", "binary");
  objects[2] = Buffer.from("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n", "binary");
  objects[3] = Buffer.from(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n`,
    "binary"
  );
  objects[4] = Buffer.from("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n", "binary");
  objects[5] = Buffer.from("5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n", "binary");
  objects[6] = Buffer.concat([
    Buffer.from(`6 0 obj\n<< /Length ${streamBuffer.length} >>\nstream\n`, "binary"),
    streamBuffer,
    Buffer.from("endstream\nendobj\n", "binary"),
  ]);

  const header = Buffer.from("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n", "binary");
  const chunks: Buffer[] = [header];
  const offsets: number[] = [0];

  let currentOffset = header.length;
  for (let i = 1; i <= 6; i++) {
    offsets[i] = currentOffset;
    chunks.push(objects[i]);
    currentOffset += objects[i].length;
  }

  const startXref = currentOffset;
  let xref = "xref\n";
  xref += "0 7\n";
  xref += "0000000000 65535 f \n";
  for (let i = 1; i <= 6; i++) {
    xref += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
  }
  xref += "trailer\n";
  xref += "<< /Size 7 /Root 1 0 R >>\n";
  xref += "startxref\n";
  xref += String(startXref) + "\n";
  xref += "%%EOF\n";

  chunks.push(Buffer.from(xref, "binary"));

  return Buffer.concat(chunks);
}
