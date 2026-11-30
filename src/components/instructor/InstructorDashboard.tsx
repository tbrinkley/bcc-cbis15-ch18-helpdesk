import { useEffect, useMemo, useState } from 'react';
import {
  Users,
  Wand2,
  BarChart3,
  Download,
  Search,
  Eye,
  Award,
  Clock,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { subscribeAllStudents } from '../../services/storageService';
import { downloadCanvasCsv } from '../../services/csvExport';
import { formatDurationHMS } from '../../services/sessionTimer';
import type { StudentLabRecord } from '../../types';
import { SetupWizardTab } from './SetupWizardTab';
import { HintAnalyticsTab } from './HintAnalyticsTab';
import { StudentDetailModal } from './StudentDetailModal';

export function InstructorDashboard() {
  const [activeTab, setActiveTab] = useState<'students' | 'wizard' | 'analytics'>('students');
  const [students, setStudents] = useState<StudentLabRecord[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'in-progress'>('all');
  const [inspectStudent, setInspectStudent] = useState<StudentLabRecord | null>(null);

  useEffect(() => {
    const unsub = subscribeAllStudents((records) => {
      setStudents(records);
    });
    return unsub;
  }, []);

  const studentRows = useMemo(() => {
    return students
      .filter((s) => s.role === 'student')
      .filter((s) => {
        if (statusFilter === 'completed') return Boolean(s.certificate);
        if (statusFilter === 'in-progress') return !s.certificate;
        return true;
      })
      .filter((s) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
          s.fullName.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q) ||
          s.studentId.toLowerCase().includes(q) ||
          (s.certificate?.verificationId || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.totalScore - a.totalScore);
  }, [students, search, statusFilter]);

  const allStudentsOnly = useMemo(() => students.filter((s) => s.role === 'student'), [students]);
  const completedCount = allStudentsOnly.filter((s) => Boolean(s.certificate)).length;
  const avgScore = allStudentsOnly.length
    ? allStudentsOnly.reduce((sum, s) => sum + s.totalScore, 0) / allStudentsOnly.length
    : 0;
  const avgSeconds = allStudentsOnly.length
    ? allStudentsOnly.reduce((sum, s) => sum + s.accumulatedSeconds, 0) / allStudentsOnly.length
    : 0;

  return (
    <div className="mx-auto max-w-[1500px] space-y-6 px-4 py-6 sm:px-6">
      {/* Header + Export Canvas CSV */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="flex items-center gap-1.5 font-mono text-xs font-bold tracking-wider text-amber-600 uppercase dark:text-amber-400">
            <ShieldCheck className="h-4 w-4" />
            Instructor Admin Mode · CBIS 15
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Barstow Community College — Chapter 18 Command Dashboard
          </h1>
        </div>

        <button
          type="button"
          id="export-canvas-csv-btn"
          onClick={() => downloadCanvasCsv(students)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
        >
          <Download className="h-4 w-4" />
          Export Canvas Gradebook CSV
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="noc-panel rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Enrolled Lab Students</p>
          <p className="mt-1.5 font-mono text-2xl font-extrabold text-slate-900 dark:text-white">
            {allStudentsOnly.length}
          </p>
        </div>
        <div className="noc-panel rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Certificates Issued</p>
          <p className="mt-1.5 flex items-baseline gap-2 font-mono text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {completedCount}
            <span className="text-xs font-medium text-slate-500">
              ({allStudentsOnly.length ? Math.round((completedCount / allStudentsOnly.length) * 100) : 0}%)
            </span>
          </p>
        </div>
        <div className="noc-panel rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Cohort Average Score</p>
          <p className="mt-1.5 font-mono text-2xl font-extrabold text-sky-600 dark:text-sky-400">
            {avgScore.toFixed(1)}
            <span className="text-xs font-medium text-slate-500"> / 100</span>
          </p>
        </div>
        <div className="noc-panel rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Avg Active Lab Time</p>
          <p className="mt-1.5 inline-flex items-center gap-1.5 font-mono text-2xl font-extrabold text-slate-900 dark:text-white">
            <Clock className="h-5 w-5 text-sky-500" />
            {formatDurationHMS(avgSeconds)}
          </p>
        </div>
      </div>

      {/* Instructor Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        <button
          type="button"
          id="inst-tab-students"
          onClick={() => setActiveTab('students')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
            activeTab === 'students'
              ? 'bg-sky-600 text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <Users className="h-4 w-4" />
          Live Student Progress &amp; Scores
        </button>

        <button
          type="button"
          id="inst-tab-wizard"
          onClick={() => setActiveTab('wizard')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
            activeTab === 'wizard'
              ? 'bg-sky-600 text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <Wand2 className="h-4 w-4" />
          Instructor Setup Wizard (Screens 0–6)
        </button>

        <button
          type="button"
          id="inst-tab-analytics"
          onClick={() => setActiveTab('analytics')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
            activeTab === 'analytics'
              ? 'bg-sky-600 text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          Hint-Tier Usage Analytics
        </button>
      </div>

      {/* Active Tab Content */}
      {activeTab === 'wizard' && <SetupWizardTab />}
      {activeTab === 'analytics' && <HintAnalyticsTab students={students} />}

      {activeTab === 'students' && (
        <div className="noc-panel overflow-hidden rounded-2xl">
          {/* Search & Filter Controls */}
          <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
            <div className="relative max-w-md flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student name, ID, email, or Verification ID..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {(['all', 'completed', 'in-progress'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setStatusFilter(f)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                    statusFilter === f
                      ? 'bg-slate-900 text-white dark:bg-sky-600'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Live Roster Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 dark:bg-slate-900/70 dark:text-slate-300">
                <tr>
                  <th className="px-4 py-3 font-bold">Student</th>
                  <th className="px-2 py-3 text-center font-bold">L0 (/10)</th>
                  <th className="px-2 py-3 text-center font-bold">L1</th>
                  <th className="px-2 py-3 text-center font-bold">L2</th>
                  <th className="px-2 py-3 text-center font-bold">L3</th>
                  <th className="px-2 py-3 text-center font-bold">L4</th>
                  <th className="px-2 py-3 text-center font-bold">L5</th>
                  <th className="px-3 py-3 text-right font-bold">Total (/100)</th>
                  <th className="px-3 py-3 text-center font-bold">Hints</th>
                  <th className="px-3 py-3 text-right font-bold">Time</th>
                  <th className="px-3 py-3 font-bold">Certificate ID</th>
                  <th className="px-4 py-3 text-right font-bold">Audit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {studentRows.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="px-4 py-8 text-center text-slate-500">
                      No matching students found.
                    </td>
                  </tr>
                ) : (
                  studentRows.map((stu) => {
                    const hintsTotal = ([1, 2, 3, 4, 5] as const).reduce(
                      (s, id) => s + (stu.levels[id]?.unlockedHints.length || 0),
                      0
                    );
                    return (
                      <tr
                        key={stu.userId}
                        className="transition hover:bg-slate-50/90 dark:hover:bg-slate-900/40"
                      >
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900 dark:text-white">{stu.fullName}</div>
                          <div className="font-mono text-[10px] text-slate-500">
                            {stu.studentId} · {stu.email}
                          </div>
                        </td>
                        <td className="px-2 py-3 text-center font-mono">
                          <span
                            className={
                              stu.level0.completed
                                ? 'font-bold text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-500'
                            }
                          >
                            {stu.level0.score.toFixed(1)}
                          </span>
                        </td>
                        {([1, 2, 3, 4, 5] as const).map((lvlId) => {
                          const lvl = stu.levels[lvlId];
                          return (
                            <td key={lvlId} className="px-2 py-3 text-center font-mono">
                              <span
                                className={
                                  lvl?.completed
                                    ? 'font-bold text-slate-900 dark:text-white'
                                    : 'text-slate-400'
                                }
                              >
                                {(lvl?.totalLevelScore ?? 0).toFixed(1)}
                              </span>
                            </td>
                          );
                        })}
                        <td className="px-3 py-3 text-right font-mono text-sm font-extrabold text-sky-700 dark:text-sky-400">
                          {stu.totalScore.toFixed(1)}
                        </td>
                        <td className="px-3 py-3 text-center font-mono text-slate-600 dark:text-slate-300">
                          {hintsTotal}
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-slate-600 dark:text-slate-300">
                          {formatDurationHMS(stu.accumulatedSeconds)}
                        </td>
                        <td className="px-3 py-3">
                          {stu.certificate ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                              <Award className="h-3 w-3" />
                              {stu.certificate.verificationId}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                              <CheckCircle2 className="h-3 w-3 opacity-40" />
                              In Progress
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setInspectStudent(stu)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:border-sky-400 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-sky-500 dark:hover:text-sky-300"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Inspect
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <StudentDetailModal student={inspectStudent} onClose={() => setInspectStudent(null)} />
    </div>
  );
}
