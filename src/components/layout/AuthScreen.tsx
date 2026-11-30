import React, { useState } from 'react';
import {
  ShieldCheck,
  Terminal,
  GraduationCap,
  Lock,
  ArrowRight,
  Sun,
  Moon,
  Sparkles,
  Award,
  Layers,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { INSTRUCTOR_PASSCODE } from '../../services/firebase';
import { COURSE_META } from '../../data/curriculum';

export function AuthScreen() {
  const { signInStudent, signInInstructor, signInDemoAccount, isLiveFirebase } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [roleTab, setRoleTab] = useState<'student' | 'instructor'>('student');

  // Student form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [studentId, setStudentId] = useState('');
  const [password, setPassword] = useState('');

  // Instructor form state
  const [instName, setInstName] = useState('');
  const [instEmail, setInstEmail] = useState('');
  const [instPasscode, setInstPasscode] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signInStudent({ fullName, email, studentId, password });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInstructorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signInInstructor({ fullName: instName, email: instEmail, passcode: instPasscode });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to verify instructor access.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 transition-colors dark:bg-[#0b1117] dark:text-slate-100">
      {/* Slim institutional bar */}
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur-xs dark:border-slate-800 dark:bg-[#121a24]/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-600 text-white shadow-xs">
              <Terminal className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold tracking-wider text-sky-700 uppercase dark:text-sky-400">
                {COURSE_META.institution}
              </p>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {COURSE_META.courseCode}: {COURSE_META.courseTitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium sm:inline-flex ${
                isLiveFirebase
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/30 dark:text-amber-300'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${isLiveFirebase ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              {isLiveFirebase ? 'Firebase Cloud Connected' : 'Local Sandbox Ready'}
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-600 transition hover:bg-slate-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-14">
        {/* Left column — Pedagogical Overview */}
        <section className="space-y-6 lg:col-span-7">
          <div className="space-y-3">
            <p className="font-mono text-xs font-semibold tracking-widest text-sky-700 uppercase dark:text-sky-400">
              CompTIA Network+ · Chapter 18 Interactive Lab
            </p>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              IT Help Desk Troubleshooting Command Center
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Pair <strong className="font-semibold text-slate-900 dark:text-white">Cisco Packet Tracer</strong> with
              realistic Tier-1 Help Desk incident tickets built around{' '}
              <span className="font-medium">{COURSE_META.textbookRef}</span>. Interview campus users, use the
              anti-spoiler Socratic AI Mentor, verify fixes with Vision grading, and earn your verified completion
              certificate.
            </p>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="noc-panel rounded-xl p-4">
              <div className="flex items-center gap-2.5 text-sky-600 dark:text-sky-400">
                <Layers className="h-4 w-4" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Level 0 Topology Boot Camp</h2>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Master all 6 devices in <code className="font-mono text-[11px]">Ch18_BASELINE.pkt</code> (Switch0,
                Branch Router, RADIUS/DHCP, LAP-PT, WLC-2504, Admin PC) before tackling live faults.
              </p>
            </div>

            <div className="noc-panel rounded-xl p-4">
              <div className="flex items-center gap-2.5 text-amber-600 dark:text-amber-400">
                <Sparkles className="h-4 w-4" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Socratic AI Diagnostic Mentor</h2>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                4 progressive hint tiers with strict anti-spoiler guardrails, cooldown gates, and diagnostic output
                checks so you never get stuck—and never skip learning.
              </p>
            </div>

            <div className="noc-panel rounded-xl p-4">
              <div className="flex items-center gap-2.5 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">5 Live Packet Tracer Tickets</h2>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Solve Layer 1 link loss, undocumented VLANs, DNS overrides, DHCP gateway failure (+ Step 7 Docs), and
                a WAN routing escalation to the Router Group.
              </p>
            </div>

            <div className="noc-panel rounded-xl p-4">
              <div className="flex items-center gap-2.5 text-sky-600 dark:text-sky-400">
                <Award className="h-4 w-4" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Verified Certificate & Canvas CSV</h2>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                100-point rubric with multi-session elapsed timer, Firestore verification ID, personalized Gemini
                qualitative review, and one-click Canvas gradebook export.
              </p>
            </div>
          </div>

          {/* Quick Preview Sandbox Buttons */}
          <div className="rounded-xl border border-slate-200/90 bg-white/75 p-4 dark:border-slate-800 dark:bg-slate-900/50">
            <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
              Quick-Launch Sandbox Profiles (Instant Evaluation)
            </p>
            <div className="mt-3 flex flex-wrap gap-2.5">
              <button
                type="button"
                id="demo-new-student-btn"
                onClick={() => signInDemoAccount('new-student')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-800 transition hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300 dark:hover:bg-sky-900/60"
              >
                <GraduationCap className="h-3.5 w-3.5" />
                Launch Student Lab (Alex Rivera)
              </button>
              <button
                type="button"
                id="demo-completed-student-btn"
                onClick={() => signInDemoAccount('completed-student')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
              >
                <Award className="h-3.5 w-3.5" />
                View Completed Student & Certificate (99/100)
              </button>
              <button
                type="button"
                id="demo-instructor-btn"
                onClick={() => signInDemoAccount('instructor')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300 dark:hover:bg-amber-900/60"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Enter Instructor Dashboard
              </button>
            </div>
          </div>
        </section>

        {/* Right column — Auth Card */}
        <section className="lg:col-span-5">
          <div className="noc-panel rounded-2xl p-6 sm:p-7">
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => {
                  setRoleTab('student');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-semibold transition ${
                  roleTab === 'student'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <GraduationCap className="h-4 w-4" />
                Student Sign-In
              </button>
              <button
                type="button"
                onClick={() => {
                  setRoleTab('instructor');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-semibold transition ${
                  roleTab === 'instructor'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <Lock className="h-4 w-4" />
                Instructor Access
              </button>
            </div>

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {roleTab === 'student' ? (
              <form onSubmit={handleStudentSubmit} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="student-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Full Name (Appears on Certificate)
                  </label>
                  <input
                    id="student-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Jordan Martinez"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label htmlFor="student-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    BCC Student Email
                  </label>
                  <input
                    id="student-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jmartinez@my.barstow.edu"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label htmlFor="student-id" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Student ID Number
                  </label>
                  <input
                    id="student-id"
                    type="text"
                    required
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="e.g., BCC904812"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>

                {isLiveFirebase && (
                  <div>
                    <label htmlFor="student-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Lab Account Password (Optional — defaults to Student ID)
                    </label>
                    <input
                      id="student-password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Leave blank to auto-derive from Student ID"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-sky-700 disabled:opacity-60"
                >
                  {submitting ? 'Signing into Service Desk...' : 'Clock In to Help Desk Shift'}
                  <ArrowRight className="h-4 w-4" />
                </button>

                <p className="text-center text-[11px] text-slate-500 dark:text-slate-400">
                  Progress, chat logs, and active lab time save automatically across sessions.
                </p>
              </form>
            ) : (
              <form onSubmit={handleInstructorSubmit} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="inst-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Instructor Name
                  </label>
                  <input
                    id="inst-name"
                    type="text"
                    required
                    value={instName}
                    onChange={(e) => setInstName(e.target.value)}
                    placeholder="Prof. Name"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label htmlFor="inst-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Faculty Email
                  </label>
                  <input
                    id="inst-email"
                    type="email"
                    required
                    value={instEmail}
                    onChange={(e) => setInstEmail(e.target.value)}
                    placeholder="instructor@barstow.edu"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label htmlFor="inst-code" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Instructor Access Code
                  </label>
                  <input
                    id="inst-code"
                    type="password"
                    required
                    value={instPasscode}
                    onChange={(e) => setInstPasscode(e.target.value)}
                    placeholder="Enter CBIS 15 faculty access code"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  {!isLiveFirebase && (
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      Sandbox default code: <code className="font-mono font-semibold">{INSTRUCTOR_PASSCODE}</code>
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-700"
                >
                  <ShieldCheck className="h-4 w-4" />
                  {submitting ? 'Verifying Faculty Role...' : 'Open Instructor Command Center'}
                </button>
              </form>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
