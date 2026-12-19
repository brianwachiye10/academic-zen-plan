import { format } from 'date-fns';
import { Course } from '@/types';
import {
  Exam,
  EXAM_TYPE_LABELS,
  REPORTING_MINUTES_BEFORE,
  academicYearFor,
  formatDuration,
  reportingTime,
} from '@/lib/examUtils';
import { generateQrMatrix } from '@/lib/qr';

export interface ExamSlipStudent {
  name: string;
  email?: string;
  institution?: string;
  yearOfStudy?: string;
  registrationNumber?: string;
}

interface ExamSlipOptions {
  exams: Exam[];
  courses: Course[];
  student: ExamSlipStudent;
  /** Defaults to exam-slip-<yyyy-MM-dd>.pdf */
  fileName?: string;
}

// ---------------------------------------------------------------------------
// Verification token
// ---------------------------------------------------------------------------

export interface DocketToken {
  /** e.g. "7F3A-91C2-04BD" */
  token: string;
  algorithm: 'SHA-256' | 'checksum';
  /** Text encoded in the QR code. */
  payload: string;
}

const sortExams = (exams: Exam[]): Exam[] => [...exams].sort((a, b) => a.startDate.getTime() - b.startDate.getTime());

const canonicalDocket = (student: ExamSlipStudent, exams: Exam[]): string =>
  JSON.stringify({
    candidate: student.name,
    reference: student.registrationNumber || student.email || '',
    exams: sortExams(exams).map(e => [e.id, e.title, e.startDate.toISOString(), e.endDate.toISOString(), e.venue, e.seatNumber]),
  });

/** Non-cryptographic fallback (two FNV-1a passes) for contexts without Web Crypto. */
const fallbackChecksum = (text: string): string => {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < text.length; i++) {
    h1 = Math.imul(h1 ^ text.charCodeAt(i), 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ text.charCodeAt(i), 0x85ebca6b) >>> 0;
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
};

/**
 * Integrity code for the docket: the first 12 hex characters of a SHA-256 over its contents.
 * Regenerating the docket from unchanged data gives the same code, so edits to a printout
 * can be spotted. It is a reference code, not a digital signature.
 */
export async function buildDocketToken(student: ExamSlipStudent, exams: Exam[]): Promise<DocketToken> {
  const data = canonicalDocket(student, exams);
  let hex: string;
  let algorithm: DocketToken['algorithm'] = 'SHA-256';

  try {
    const subtle = globalThis.crypto?.subtle;
    if (!subtle) throw new Error('Web Crypto unavailable');
    const digest = await subtle.digest('SHA-256', new TextEncoder().encode(data));
    hex = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  } catch {
    hex = fallbackChecksum(data);
    algorithm = 'checksum';
  }

  const code = hex.slice(0, 12).toUpperCase();
  const token = `${code.slice(0, 4)}-${code.slice(4, 8)}-${code.slice(8, 12)}`;
  const first = sortExams(exams)[0];
  return {
    token,
    algorithm,
    payload: `AHDOCKET:v1:${token};n=${exams.length};from=${format(first.startDate, 'yyyy-MM-dd')}`,
  };
}

// ---------------------------------------------------------------------------
// Drawing helpers
// ---------------------------------------------------------------------------

type RGB = [number, number, number];
const NAVY: RGB = [17, 38, 84];
const GOLD: RGB = [191, 155, 48];
const INK: RGB = [30, 41, 59];
const MUTED: RGB = [100, 116, 139];
const LIGHT: RGB = [241, 245, 249];
const RULE: RGB = [203, 213, 225];
const WHITE: RGB = [255, 255, 255];

const mix = (a: RGB, b: RGB, t: number): RGB => [
  Math.round(a[0] + (b[0] - a[0]) * t),
  Math.round(a[1] + (b[1] - a[1]) * t),
  Math.round(a[2] + (b[2] - a[2]) * t),
];

type Doc = InstanceType<typeof import('jspdf').jsPDF>;

const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN = 14;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FRAME = 5;

/** Fine interlaced waves, like the guilloche on banknotes and certificates. */
function drawGuilloche(doc: Doc, x: number, y: number, w: number, h: number): void {
  const tints = [mix(NAVY, WHITE, 0.16), mix(NAVY, WHITE, 0.1)];
  doc.setLineWidth(0.12);
  for (let k = 0; k < 9; k++) {
    doc.setDrawColor(...tints[k % 2]);
    const mid = y + h / 2;
    const amp = h * (0.2 + 0.03 * (k % 5));
    const freq = (2 * Math.PI) / (20 + k * 1.7);
    let px = x;
    let py = mid + amp * Math.sin(k * 0.7) * Math.cos(k * 0.3);
    for (let dx = 1.2; dx <= w; dx += 1.2) {
      const cx = x + dx;
      const cy = mid + amp * Math.sin(dx * freq + k * 0.7) * Math.cos(dx * 0.045 + k * 0.3);
      doc.line(px, py, cx, cy);
      px = cx;
      py = cy;
    }
  }
}

function drawFrame(doc: Doc): void {
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.7);
  doc.rect(FRAME, FRAME, PAGE_W - FRAME * 2, PAGE_H - FRAME * 2);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.25);
  doc.rect(FRAME + 1.6, FRAME + 1.6, PAGE_W - (FRAME + 1.6) * 2, PAGE_H - (FRAME + 1.6) * 2);
}

function drawSeal(doc: Doc, cx: number, cy: number): void {
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.7);
  doc.circle(cx, cy, 9);
  doc.setLineWidth(0.25);
  doc.circle(cx, cy, 7.4);
  doc.setTextColor(...GOLD);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('AH', cx, cy + 1.6, { align: 'center' });
}

function sectionHeading(doc: Doc, y: number, text: string): number {
  doc.setFillColor(...GOLD);
  doc.rect(MARGIN, y - 3.3, 1.4, 4.6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...NAVY);
  doc.text(text.toUpperCase(), MARGIN + 4, y);
  return y + 5;
}

/** Shrinks text to fit `maxW`, truncating with "..." as a last resort. */
function fitText(doc: Doc, text: string, maxW: number, size: number, min = 6.5): string {
  let s = size;
  doc.setFontSize(s);
  while (doc.getTextWidth(text) > maxW && s > min) {
    s -= 0.5;
    doc.setFontSize(s);
  }
  let out = text;
  while (doc.getTextWidth(out) > maxW && out.length > 1) out = out.slice(0, -1);
  return out === text ? text : `${out.slice(0, -2)}...`;
}

function drawQr(doc: Doc, matrix: boolean[][], x: number, y: number, size: number): void {
  const quiet = 2;
  const n = matrix.length;
  const module = size / (n + quiet * 2);
  doc.setFillColor(...WHITE);
  doc.setDrawColor(...RULE);
  doc.setLineWidth(0.2);
  doc.rect(x, y, size, size, 'FD');
  doc.setFillColor(0, 0, 0);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c]) doc.rect(x + (c + quiet) * module, y + (r + quiet) * module, module + 0.02, module + 0.02, 'F');
    }
  }
}

// ---------------------------------------------------------------------------
// Docket
// ---------------------------------------------------------------------------

const REGULATIONS: Array<{ lead: string; text: string }> = [
  {
    lead: 'Mandatory student ID',
    text: 'Present a valid student identification card at the entrance to the examination hall and keep it on your desk for the duration of the examination.',
  },
  {
    lead: 'Mobile devices prohibited',
    text: 'Mobile phones, smartwatches and all other electronic communication devices are not permitted. Switch them off and leave them outside the hall or with the invigilator before the examination begins.',
  },
  {
    lead: `${REPORTING_MINUTES_BEFORE}-minute reporting threshold`,
    text: `Report to your examination hall at least ${REPORTING_MINUTES_BEFORE} minutes before the start time. The "Report By" column shows the latest reporting time for each paper.`,
  },
  {
    lead: 'Conduct and materials',
    text: 'Follow the invigilator\'s instructions at all times and use only the materials permitted for each paper.',
  },
];

/**
 * Builds a printable examination docket (A4, portrait) for the given exams.
 * jsPDF is loaded on demand so it never weighs down the main bundle.
 */
export async function exportExamSlipToPDF({ exams, courses, student, fileName }: ExamSlipOptions): Promise<void> {
  if (exams.length === 0) throw new Error('No exams to include in the slip');

  const [{ default: jsPDF }, { default: autoTable }, docket] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
    buildDocketToken(student, exams),
  ]);

  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const sorted = sortExams(exams);
  const serial = `AH-${docket.token}`;
  const issued = new Date();
  const courseById = new Map(courses.map(c => [c.id, c]));
  const courseLabel = (exam: Exam): string => {
    const course = exam.courseId ? courseById.get(exam.courseId) : undefined;
    return course ? `${course.code} - ${course.name}` : exam.title;
  };

  // ---- Page 1 header
  const bandX = FRAME + 1.6;
  const bandW = PAGE_W - bandX * 2;
  doc.setFillColor(...NAVY);
  doc.rect(bandX, bandX, bandW, 28, 'F');
  drawGuilloche(doc, bandX, bandX, bandW, 28);
  doc.setFillColor(...GOLD);
  doc.rect(bandX, bandX + 28, bandW, 1.2, 'F');
  drawSeal(doc, 25, 21);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...GOLD);
  doc.text((student.institution || 'Academic Examinations').toUpperCase(), 39, 14.5, { charSpace: 0.6 });
  doc.setFontSize(20);
  doc.setTextColor(...WHITE);
  doc.text('EXAMINATION DOCKET', 39, 23.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Candidate admission slip and examination schedule', 39, 29.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...GOLD);
  doc.text('DOCKET NO.', PAGE_W - MARGIN - 2, 14.5, { align: 'right', charSpace: 0.5 });
  doc.setFontSize(11);
  doc.setTextColor(...WHITE);
  doc.text(serial, PAGE_W - MARGIN - 2, 21.5, { align: 'right' });

  // ---- Candidate details grid
  let y = 46;
  y = sectionHeading(doc, y, 'Candidate Details');
  y += 1;

  const yearLine = [academicYearFor(sorted[0].startDate), student.yearOfStudy].filter(Boolean).join('  |  ');
  const fields: Array<[string, string]> = [
    ['Candidate name', student.name || '-'],
    ['Registration / email', student.registrationNumber || student.email || '-'],
    ['Academic year', yearLine],
    ['Date of issuance', format(issued, 'd MMMM yyyy, h:mm a')],
    ['Institution', student.institution || '-'],
    ['Papers scheduled', `${sorted.length} (first: ${format(sorted[0].startDate, 'd MMM yyyy')})`],
  ];
  const gap = 4;
  const cellW = (CONTENT_W - gap * 2) / 3;
  const cellH = 13;
  fields.forEach(([label, value], i) => {
    const x = MARGIN + (i % 3) * (cellW + gap);
    const cy = y + Math.floor(i / 3) * (cellH + gap);
    doc.setFillColor(...LIGHT);
    doc.setDrawColor(...RULE);
    doc.setLineWidth(0.2);
    doc.roundedRect(x, cy, cellW, cellH, 1.2, 1.2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.3);
    doc.setTextColor(...MUTED);
    doc.text(label.toUpperCase(), x + 3, cy + 4.4, { charSpace: 0.3 });
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...INK);
    doc.text(fitText(doc, value, cellW - 6, 9.5), x + 3, cy + 10);
  });
  y += cellH * 2 + gap + 8;

  // ---- Schedule table
  y = sectionHeading(doc, y, 'Examination Schedule');
  autoTable(doc, {
    startY: y + 1,
    head: [['Date', 'Course', 'Examination', 'Hall / Seat', 'Time', 'Report By']],
    body: sorted.map(exam => [
      format(exam.startDate, 'EEE, d MMM yyyy'),
      courseLabel(exam),
      `${exam.title}\n${EXAM_TYPE_LABELS[exam.examType]}${typeof exam.weight === 'number' ? ` (${exam.weight}%)` : ''}`,
      `${exam.venue || 'To be announced'}${exam.seatNumber ? `\nSeat ${exam.seatNumber}` : ''}`,
      `${format(exam.startDate, 'h:mm a')} -\n${format(exam.endDate, 'h:mm a')}\n(${formatDuration(exam.startDate, exam.endDate)})`,
      format(reportingTime(exam.startDate), 'h:mm a'),
    ]),
    theme: 'grid',
    headStyles: { fillColor: NAVY, textColor: 255, fontSize: 8.5, halign: 'left' },
    styles: { fontSize: 8.3, cellPadding: 2.4, valign: 'middle', textColor: INK, lineColor: RULE, lineWidth: 0.2 },
    alternateRowStyles: { fillColor: LIGHT },
    columnStyles: {
      0: { cellWidth: 28 },
      1: { cellWidth: 38 },
      2: { cellWidth: 36 },
      3: { cellWidth: 32 },
      4: { cellWidth: 26 },
      5: { cellWidth: 22, fontStyle: 'bold', halign: 'center' },
    },
    margin: { left: MARGIN, right: MARGIN, top: 24, bottom: 22 },
  });

  y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 40) + 8;
  const ensureSpace = (needed: number) => {
    if (y + needed > PAGE_H - 22) {
      doc.addPage();
      y = 24;
    }
  };

  // ---- Permitted materials
  const withRules = sorted.filter(e => e.allowedMaterials.length > 0);
  if (withRules.length > 0) {
    ensureSpace(18);
    y = sectionHeading(doc, y, 'Permitted Materials');
    doc.setFontSize(8.5);
    withRules.forEach(exam => {
      doc.setFont('helvetica', 'normal');
      const lines = doc.splitTextToSize(exam.allowedMaterials.join('  |  '), CONTENT_W - 8) as string[];
      ensureSpace(lines.length * 4 + 7);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...INK);
      doc.text(fitText(doc, exam.title, CONTENT_W - 4, 8.5), MARGIN + 2, y + 1);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...MUTED);
      doc.text(lines, MARGIN + 6, y + 5);
      y += lines.length * 4 + 6.5;
    });
    y += 3;
  }

  // ---- Invigilator & verification
  const verifyBoxH = 46;
  const verifyNote = doc.splitTextToSize(
    'The reference code is generated on your device from the contents of this docket. Regenerating the docket from unchanged data ' +
      'gives the same code, so changes to a printout can be spotted. It is not an institutional signature and does not authenticate ' +
      'your examination card. Confirm all details with your institution.',
    CONTENT_W
  ) as string[];
  ensureSpace(6 + verifyBoxH + 5 + verifyNote.length * 3 + 8);
  y = sectionHeading(doc, y, 'Invigilator Verification');
  y += 1;
  const vTop = y;
  doc.setDrawColor(...RULE);
  doc.setLineWidth(0.2);
  doc.roundedRect(MARGIN, vTop, CONTENT_W, verifyBoxH, 1.5, 1.5, 'S');

  // Left: signature lines
  doc.setDrawColor(...MUTED);
  doc.setLineWidth(0.3);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...MUTED);
  ['Invigilator name', 'Invigilator signature', 'Date and hall stamp'].forEach((label, i) => {
    const ly = vTop + 13 + i * 13;
    doc.line(MARGIN + 6, ly, MARGIN + 104, ly);
    doc.text(label, MARGIN + 6, ly + 3.8);
  });

  // Right: QR + reference code
  const qrSize = 30;
  const qrX = MARGIN + CONTENT_W - qrSize - 14;
  drawQr(doc, generateQrMatrix(docket.payload), qrX, vTop + 3.5, qrSize);
  doc.setFont('courier', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...NAVY);
  doc.text(serial, qrX + qrSize / 2, vTop + 3.5 + qrSize + 5, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...MUTED);
  doc.text(`Integrity code (${docket.algorithm})`, qrX + qrSize / 2, vTop + 3.5 + qrSize + 8.8, { align: 'center' });

  // Explanation sits below the box so it can never collide with the signature lines.
  doc.setFontSize(6.8);
  doc.text(verifyNote, MARGIN, vTop + verifyBoxH + 5);
  y = vTop + verifyBoxH + 5 + verifyNote.length * 3 + 8;

  // ---- Candidate rules & regulations
  doc.setFontSize(8.5);
  const itemLayout = REGULATIONS.map(item => {
    doc.setFont('helvetica', 'normal');
    return { ...item, lines: doc.splitTextToSize(item.text, CONTENT_W - 18) as string[] };
  });
  const rulesH = 6 + itemLayout.reduce((sum, item) => sum + 4.8 + item.lines.length * 4 + 2.6, 0) + 7;
  ensureSpace(rulesH + 8);
  y = sectionHeading(doc, y, 'Candidate Rules & Examination Regulations');
  y += 1;
  const boxTop = y;
  doc.setFillColor(...LIGHT);
  doc.setDrawColor(...RULE);
  doc.setLineWidth(0.2);
  doc.roundedRect(MARGIN, boxTop, CONTENT_W, rulesH, 1.5, 1.5, 'FD');
  doc.setFillColor(...NAVY);
  doc.rect(MARGIN, boxTop, 1.6, rulesH, 'F');

  let ry = boxTop + 6;
  itemLayout.forEach((item, i) => {
    doc.setFillColor(...NAVY);
    doc.circle(MARGIN + 8, ry - 1.2, 2.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...WHITE);
    doc.text(String(i + 1), MARGIN + 8, ry - 0.1, { align: 'center' });

    doc.setFontSize(9);
    doc.setTextColor(...NAVY);
    doc.text(item.lead, MARGIN + 14, ry);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...INK);
    doc.text(item.lines, MARGIN + 14, ry + 4.4);
    ry += 4.8 + item.lines.length * 4 + 2.6;
  });
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.3);
  doc.setTextColor(...MUTED);
  doc.text("General guidance only. Your institution's own examination regulations take precedence.", MARGIN + 14, boxTop + rulesH - 3);
  y = boxTop + rulesH + 9;

  // ---- Frame, running header, watermark and footer on every page
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    drawFrame(doc);

    if (i > 1) {
      doc.setFillColor(...NAVY);
      doc.rect(bandX, bandX, bandW, 9, 'F');
      doc.setFillColor(...GOLD);
      doc.rect(bandX, bandX + 9, bandW, 0.8, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...WHITE);
      doc.text(`EXAMINATION DOCKET  |  ${serial}`, MARGIN, 13);
      doc.setFont('helvetica', 'normal');
      doc.text(fitText(doc, student.name || '', 70, 8), PAGE_W - MARGIN, 13, { align: 'right' });
    }

    // Diagonal watermark at very low opacity so it never hurts legibility.
    const gstate = (doc as unknown as { GState: new (o: { opacity: number }) => unknown }).GState;
    doc.saveGraphicsState();
    doc.setGState(new gstate({ opacity: 0.045 }) as never);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(58);
    doc.setTextColor(...NAVY);
    doc.text('CANDIDATE COPY', PAGE_W / 2, PAGE_H / 2 + 10, { align: 'center', angle: 35 });
    doc.restoreGraphicsState();

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...MUTED);
    doc.text(
      'Student-generated schedule summary from AcademicHub. Not an official document of your institution.',
      MARGIN,
      PAGE_H - 10
    );
    doc.text(`${serial}  |  Page ${i} of ${pages}`, PAGE_W - MARGIN, PAGE_H - 10, { align: 'right' });
  }

  doc.save(fileName ?? `exam-slip-${format(issued, 'yyyy-MM-dd')}.pdf`);
}
