import type { StudentLabRecord } from '../types';
import { formatDurationHMS } from './sessionTimer';

function escapeCsvCell(value: string | number | undefined | null): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Exports a Canvas LMS-compatible Gradebook CSV plus CBIS 15 diagnostic audit columns.
 */
export function buildCanvasCsv(students: StudentLabRecord[]): string {
  const headers = [
    'Student',
    'ID',
    'SIS User ID',
    'SIS Login ID',
    'Section',
    'Level 0 Boot Camp (10)',
    'Level 1 Silent Workstation (18)',
    'Level 2 Mystery Wall Jack (18)',
    'Level 3 DNS Failure (18)',
    'Level 4 Vanishing Gateway (18)',
    'Level 5 Unreachable HQ (18)',
    'CBIS 15 Ch18 Lab Total (100)',
    'Total Hints Unlocked',
    'Hint Deductions (pts)',
    'Active Time (hh:mm:ss)',
    'Start Timestamp',
    'Completion Timestamp',
    'Certificate Verification ID',
  ];

  const rows = students
    .filter((s) => s.role === 'student')
    .map((s) => {
      const levels = [1, 2, 3, 4, 5] as const;
      const allHints = levels.flatMap((id) => s.levels[id]?.unlockedHints || []);
      const totalDeductions = allHints.reduce((acc, h) => acc + h.pointDeduction, 0);

      // Canvas convention: "Last, First"
      const parts = s.fullName.trim().split(/\s+/);
      const canvasName =
        parts.length > 1 ? `${parts[parts.length - 1]}, ${parts.slice(0, -1).join(' ')}` : s.fullName;

      return [
        canvasName,
        s.studentId,
        s.studentId,
        s.email,
        'CBIS-15-Barstow',
        s.level0.score.toFixed(1),
        (s.levels[1]?.totalLevelScore ?? 0).toFixed(1),
        (s.levels[2]?.totalLevelScore ?? 0).toFixed(1),
        (s.levels[3]?.totalLevelScore ?? 0).toFixed(1),
        (s.levels[4]?.totalLevelScore ?? 0).toFixed(1),
        (s.levels[5]?.totalLevelScore ?? 0).toFixed(1),
        s.totalScore.toFixed(1),
        allHints.length,
        totalDeductions.toFixed(1),
        formatDurationHMS(s.accumulatedSeconds),
        s.firstStartedAt,
        s.completedAt || 'In Progress',
        s.certificate?.verificationId || 'Not Yet Issued',
      ]
        .map(escapeCsvCell)
        .join(',');
    });

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

export function downloadCanvasCsv(students: StudentLabRecord[]) {
  const csv = buildCanvasCsv(students);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `BCC_CBIS15_Ch18_Canvas_Grades_${dateStamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
