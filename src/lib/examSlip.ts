import { format } from 'date-fns';
import { Course } from '@/types';
import {
  Exam,
  EXAM_TYPE_LABELS,
  REPORTING_MINUTES_BEFORE,
  formatDuration,
  reportingTime,
} from '@/lib/examUtils';

export interface ExamSlipStudent {
  name: string;
  email?: string;
  institution?: string;
  yearOfStudy?: string;
}

interface ExamSlipOptions {
  exams: Exam[];
  courses: Course[];
  student: ExamSlipStudent;
  /** Defaults to exam-slip-<yyyy-MM-dd>.pdf */
  fileName?: string;
}

const BRAND: [number, number, number] = [59, 130, 246];
const INK: [number, number, number] = [30, 41, 59];
const MUTED: [number, number, number] = [100, 116, 139];

/**
 * Builds a printable examination docket (A4, portrait) for the given exams.
 * jsPDF is loaded on demand so it never weighs down the main bundle.
 */
export async function exportExamSlipToPDF({ exams, courses, student, fileName }: ExamSlipOptions): Promise<void> {
  if (exams.length === 0) throw new Error('No exams to include in the slip');

  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);

  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const sorted = [...exams].sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
  const courseById = new Map(courses.map(c => [c.id, c]));
  const courseLabel = (exam: Exam): string => {
    const course = exam.courseId ? courseById.get(exam.courseId) : undefined;
    return course ? `${course.code} - ${course.name}` : exam.title;
  };

  // ---- Header band
  doc.setFillColor(...BRAND);
  doc.rect(0, 0, pageWidth, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('EXAMINATION DOCKET', margin, 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Personal exam slip - AcademicHub', margin, 21);
  doc.text(`Generated ${format(new Date(), 'd MMM yyyy, h:mm a')}`, pageWidth - margin, 21, { align: 'right' });

  // ---- Student details
  doc.setTextColor(...INK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Student Details', margin, 38);
  doc.setDrawColor(...BRAND);
  doc.setLineWidth(0.5);
  doc.line(margin, 40, pageWidth - margin, 40);

  const details: Array<[string, string]> = [
    ['Name', student.name || '-'],
    ['Email', student.email || '-'],
    ['Institution', student.institution || '-'],
    ['Year of Study', student.yearOfStudy || '-'],
    ['Exams Listed', String(sorted.length)],
    ['First Exam', format(sorted[0].startDate, 'EEE d MMM yyyy')],
  ];
  doc.setFontSize(9.5);
  details.forEach(([label, value], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = margin + col * 92;
    const y = 47 + row * 7;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...MUTED);
    doc.text(`${label}:`, x, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...INK);
    doc.text(doc.splitTextToSize(value, 62)[0] as string, x + 30, y);
  });

  // ---- Schedule table
  autoTable(doc, {
    startY: 72,
    head: [['Date', 'Course', 'Exam', 'Hall / Seat', 'Time', 'Report By']],
    body: sorted.map(exam => [
      format(exam.startDate, 'EEE, d MMM yyyy'),
      courseLabel(exam),
      `${exam.title}\n${EXAM_TYPE_LABELS[exam.examType]}${typeof exam.weight === 'number' ? ` (${exam.weight}%)` : ''}`,
      `${exam.venue || 'To be announced'}${exam.seatNumber ? `\nSeat ${exam.seatNumber}` : ''}`,
      `${format(exam.startDate, 'h:mm a')} -\n${format(exam.endDate, 'h:mm a')}\n(${formatDuration(exam.startDate, exam.endDate)})`,
      format(reportingTime(exam.startDate), 'h:mm a'),
    ]),
    theme: 'grid',
    headStyles: { fillColor: BRAND, textColor: 255, fontSize: 9, halign: 'left' },
    styles: { fontSize: 8.5, cellPadding: 2.5, valign: 'middle', textColor: INK, lineColor: [226, 232, 240] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 30 },
      1: { cellWidth: 38 },
      2: { cellWidth: 34 },
      3: { cellWidth: 32 },
      4: { cellWidth: 26 },
      5: { cellWidth: 22, fontStyle: 'bold', halign: 'center' },
    },
    margin: { left: margin, right: margin },
  });

  const afterTable = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120;
  let y = afterTable + 10;
  const pageHeight = doc.internal.pageSize.getHeight();
  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 24) {
      doc.addPage();
      y = 20;
    }
  };

  // ---- Rules & allowed materials
  const withRules = sorted.filter(e => e.allowedMaterials.length > 0);
  if (withRules.length > 0) {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...INK);
    doc.text('Exam Rules & Allowed Materials', margin, y);
    y += 6;
    doc.setFontSize(9);
    withRules.forEach(exam => {
      const lines = doc.splitTextToSize(`${exam.title}: ${exam.allowedMaterials.join(', ')}`, pageWidth - margin * 2 - 4) as string[];
      ensureSpace(lines.length * 4.5 + 2);
      doc.setFont('helvetica', 'normal');
      doc.text(lines, margin + 2, y);
      y += lines.length * 4.5 + 1.5;
    });
    y += 4;
  }

  // ---- Notice + signatures
  ensureSpace(46);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Reporting Instructions', margin, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const notice = doc.splitTextToSize(
    `Report to your examination hall at least ${REPORTING_MINUTES_BEFORE} minutes before the start time. ` +
      'Carry this slip together with your student identification, and check your institution\'s notice board for any venue or time changes.',
    pageWidth - margin * 2
  ) as string[];
  doc.text(notice, margin, y);
  y += notice.length * 4.5 + 16;

  doc.setDrawColor(...MUTED);
  doc.setLineWidth(0.3);
  doc.line(margin, y, margin + 70, y);
  doc.line(pageWidth - margin - 70, y, pageWidth - margin, y);
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED);
  doc.text('Student signature', margin, y + 5);
  doc.text('Invigilator signature', pageWidth - margin - 70, y + 5);

  // ---- Footer on every page
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(
      'Personal schedule summary generated by AcademicHub. It is not an official document of your institution.',
      margin,
      pageHeight - 10
    );
    doc.text(`Page ${i} of ${pages}`, pageWidth - margin, pageHeight - 10, { align: 'right' });
  }

  doc.save(fileName ?? `exam-slip-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
}
