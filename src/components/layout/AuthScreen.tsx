import React, { useState } from 'react';
import {
  Terminal,
  GraduationCap,
  ArrowRight,
  Sun,
  Moon,
  Sparkles,
  Award,
  Layers,
  CheckCircle2,
  AlertCircle,
  HardDrive,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { COURSE_META } from '../../data/curriculum';

export function AuthScreen() {
  const { signInStudent } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [fullName, setFullName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signInStudent({ fullName });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start your lab session.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 transition-colors dark:bg-[#0b1117] dark:text-slate-100">
      {/* Institutional Top Bar */}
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
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 sm:inline-flex dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
              <HardDrive className="h-3.5 w-3.5" />
              Auto-Saved Locally · 100 Points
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

      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-16">
        {/* Left column — Course Lab Overview */}
        <section className="space-y-6 lg:col-span-7">
          <div className="space-y-3">
            <p className="font-mono text-xs font-semibold tracking-widest text-sky-700 uppercase dark:text-sky-400">
              CompTIA Network+ · Chapter 18 Interactive Lab (100 Points)
            </p>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              IT Help Desk Troubleshooting Command Center
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Pair <strong className="font-semibold text-slate-900 dark:text-white">Cisco Packet Tracer</strong> with
              realistic Tier-1 Help Desk incident tickets built around{' '}
              <span className="font-medium">{COURSE_META.textbookRef}</span>. Interview campus users, use the
              anti-spoiler Socratic AI Mentor, paste screenshots directly with{' '}
              <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-xs dark:bg-slate-800">
                Ctrl+V / ⌘V
              </code>
              , and earn your Barstow Community College completion certificate.
            </p>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="noc-panel rounded-xl p-4">
              <div className="flex items-center gap-2.5 text-sky-600 dark:text-sky-400">
                <Layers className="h-4 w-4" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Level 0 Topology Boot Camp (10 pts)
                </h2>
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
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  5 Live Packet Tracer Tickets (90 pts)
                </h2>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Solve Layer 1 link loss, undocumented VLANs, DNS overrides, DHCP gateway failure (+ Step 7 Docs), and
                a WAN routing escalation to the Router Group.
              </p>
            </div>

            <div className="noc-panel rounded-xl p-4">
              <div className="flex items-center gap-2.5 text-sky-600 dark:text-sky-400">
                <Award className="h-4 w-4" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Official BCC Completion Certificate
                </h2>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                100-point rubric with multi-session elapsed timer, Verification ID, personalized diagnostic review,
                and printable certificate to submit in Canvas.
              </p>
            </div>
          </div>
        </section>

        {/* Right column — Streamlined Full-Name-Only Student Sign-In */}
        <section className="lg:col-span-5">
          <div className="noc-panel rounded-2xl p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-600/10 text-sky-600 dark:bg-sky-400/10 dark:text-sky-400">
                <GraduationCap className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Student Check-In
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Enter your full name to begin or resume your shift
                </p>
              </div>
            </div>

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleStudentSubmit} className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="student-name"
                  className="block text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-300"
                >
                  Full Name (Appears on Your Certificate)
                </label>
                <input
                  id="student-name"
                  type="text"
                  required
                  autoFocus
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Jordan Martinez"
                  className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <button
                type="submit"
                id="student-start-btn"
                disabled={submitting || fullName.trim().length < 2}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-55"
              >
                {submitting ? 'Opening Service Desk...' : 'Clock In to Help Desk Shift'}
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="rounded-xl border border-slate-200 bg-slate-50/90 p-3.5 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  Automatic Local Progress Saving
                </p>
                <p className="mt-1">
                  Your current level, station, chat transcripts, pasted screenshots, and elapsed timer are saved
                  locally in your browser. If you refresh or close this tab, you will pick up right where you left
                  off.
                </p>
              </div>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}
