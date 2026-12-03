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
  Smartphone,
  Monitor,
  Type,
  FolderDown,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useSpeech } from '../../context/SpeechContext';
import { useLabProgress } from '../../context/LabProgressContext';
import { COURSE_META } from '../../data/curriculum';
import { ReadAloudButton } from '../common/ReadAloudButton';
import { PktDownloadsModal } from '../common/PktDownloadsModal';

export function AuthScreen() {
  const { signInStudent } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { largeText, toggleLargeText } = useSpeech();
  const { deviceMode, setDeviceMode } = useLabProgress();

  const [fullName, setFullName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [pktModalOpen, setPktModalOpen] = useState(false);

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
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-600 text-white shadow-xs">
              <Terminal className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold tracking-wider text-sky-700 uppercase dark:text-sky-400">
                {COURSE_META.institution}
              </p>
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {COURSE_META.courseCode}: {COURSE_META.courseTitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 md:inline-flex dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
              <HardDrive className="h-3.5 w-3.5" />
              Auto-Saved Locally · 100 Points
            </span>
            <button
              type="button"
              onClick={toggleLargeText}
              aria-pressed={largeText}
              title="Toggle larger text for low-vision readability"
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-bold transition ${
                largeText
                  ? 'border-sky-500 bg-sky-600 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <Type className="h-3.5 w-3.5" />
              <span>A+</span>
            </button>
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

      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-14">
        {/* Right column first on mobile so students see Check-In immediately! */}
        <section className="order-1 lg:order-2 lg:col-span-5">
          <div className="noc-panel rounded-2xl p-6 sm:p-8">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-600/10 text-sky-600 dark:bg-sky-400/10 dark:text-sky-400">
                  <GraduationCap className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    Student Check-In
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Enter your full name to begin or resume
                  </p>
                </div>
              </div>
              <ReadAloudButton
                id="auth-checkin-card"
                compact
                label="Student Check-In instructions"
                text="Student Check-In. Enter your full name as you want it to appear on your completion certificate. Choose Desktop Packet Tracer mode if you are on a computer with Cisco Packet Tracer, or Mobile Pocket Lab mode to complete the entire 100-point lab right on your phone or tablet. Your progress is automatically saved locally in your browser."
              />
            </div>

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleStudentSubmit} className="mt-5 space-y-5">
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
                  className="mt-2 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              {/* Device Mode Selector: Desktop Packet Tracer vs Mobile Pocket Lab */}
              <div>
                <p className="block text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-300">
                  Lab Mode (Switchable Anytime)
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    id="mode-desktop-btn"
                    onClick={() => setDeviceMode('desktop')}
                    className={`flex min-h-[56px] flex-col items-center justify-center rounded-xl border px-3 py-2 text-center transition ${
                      deviceMode === 'desktop'
                        ? 'border-sky-500 bg-sky-50 text-sky-900 ring-2 ring-sky-500/20 dark:border-sky-400 dark:bg-sky-950/50 dark:text-sky-200'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                    }`}
                  >
                    <Monitor className="h-4 w-4" />
                    <span className="mt-1 text-xs font-bold">Desktop + PT</span>
                    <span className="text-[10px] opacity-80">With .pkt files</span>
                  </button>
                  <button
                    type="button"
                    id="mode-mobile-btn"
                    onClick={() => setDeviceMode('mobile')}
                    className={`flex min-h-[56px] flex-col items-center justify-center rounded-xl border px-3 py-2 text-center transition ${
                      deviceMode === 'mobile'
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500/20 dark:border-emerald-400 dark:bg-emerald-950/50 dark:text-emerald-200'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                    }`}
                  >
                    <Smartphone className="h-4 w-4" />
                    <span className="mt-1 text-xs font-bold">Mobile Pocket Lab</span>
                    <span className="text-[10px] opacity-80">Built-in simulator</span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                id="student-start-btn"
                disabled={submitting || fullName.trim().length < 2}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-55"
              >
                {submitting ? 'Opening Service Desk...' : 'Clock In to Help Desk Shift'}
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                id="auth-open-pkt-downloads-btn"
                onClick={() => setPktModalOpen(true)}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-sky-300 bg-sky-50/70 px-4 py-2.5 text-xs font-bold text-sky-900 transition hover:border-sky-400 hover:bg-sky-100/80 dark:border-sky-800/80 dark:bg-sky-950/35 dark:text-sky-200 dark:hover:bg-sky-950/60"
              >
                <FolderDown className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                Download Optional Packet Tracer Files (.pkt / .zip)
              </button>

              <div className="rounded-xl border border-slate-200 bg-slate-50/90 p-3.5 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  Automatic Local Progress Saving
                </p>
                <p className="mt-1">
                  Your current level, station, chat transcripts, screenshots, and elapsed timer are saved locally in
                  your browser. Refreshing the page will never lose your spot.
                </p>
              </div>
            </form>
          </div>
        </section>

        {/* Left column — Course Lab Overview */}
        <section className="order-2 space-y-6 lg:order-1 lg:col-span-7">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-xs font-semibold tracking-widest text-sky-700 uppercase dark:text-sky-400">
                  CompTIA Network+ · Chapter 18 Interactive Lab (100 Points)
                </p>
                <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
                  IT Help Desk Troubleshooting Command Center
                </h1>
              </div>
              <ReadAloudButton
                id="auth-hero"
                label="Course lab overview"
                text="Barstow Community College CBIS 15, CompTIA Network Plus Chapter 18 Interactive Lab worth 100 points. IT Help Desk Troubleshooting Command Center. Use Cisco Packet Tracer on desktop, or switch to Mobile Pocket Lab on a phone or tablet, to solve five realistic Tier-1 Help Desk tickets based on Todd Lammle's Chapter 18 methodology and earn your completion certificate."
              />
            </div>
            <p className="max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Pair <strong className="font-semibold text-slate-900 dark:text-white">Cisco Packet Tracer</strong> (or
              the built-in <strong className="font-semibold text-emerald-700 dark:text-emerald-400">Mobile Pocket Lab</strong>)
              with realistic Tier-1 Help Desk incident tickets built around{' '}
              <span className="font-medium">{COURSE_META.textbookRef}</span>. Tap any speaker icon to hear boxes read
              aloud.
            </p>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="noc-panel rounded-xl p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 text-sky-600 dark:text-sky-400">
                  <Layers className="h-4 w-4 shrink-0" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Level 0 Topology Boot Camp (10 pts)
                  </h2>
                </div>
                <ReadAloudButton
                  id="auth-card-l0"
                  compact
                  label="Level 0 Topology Boot Camp"
                  text="Level 0 Topology Boot Camp, 10 points. Master all 6 devices in the healthy baseline network: Switch0, Branch Router, RADIUS and DHCP Server, Lightweight Access Point, Wireless LAN Controller 2504, and Admin PC before tackling live faults."
                />
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Master all 6 devices in <code className="font-mono text-[11px]">Ch18_BASELINE.pkt</code> (Switch0,
                Branch Router, RADIUS/DHCP, LAP-PT, WLC-2504, Admin PC) before tackling live faults.
              </p>
            </div>

            <div className="noc-panel rounded-xl p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 text-amber-600 dark:text-amber-400">
                  <Sparkles className="h-4 w-4 shrink-0" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">Socratic AI Diagnostic Mentor</h2>
                </div>
                <ReadAloudButton
                  id="auth-card-mentor"
                  compact
                  label="Socratic AI Diagnostic Mentor"
                  text="Socratic AI Diagnostic Mentor. Four progressive hint tiers with strict anti-spoiler guardrails, cooldown gates, and diagnostic output checks so you never get stuck and never skip learning."
                />
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                4 progressive hint tiers with strict anti-spoiler guardrails, cooldown gates, and diagnostic output
                checks so you never get stuck—and never skip learning.
              </p>
            </div>

            <div className="noc-panel rounded-xl p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    5 Live Help Desk Tickets (90 pts)
                  </h2>
                </div>
                <ReadAloudButton
                  id="auth-card-tickets"
                  compact
                  label="5 Live Help Desk Tickets"
                  text="Five live Help Desk tickets worth 90 points total. Solve Layer 1 link loss, undocumented VLANs, DNS overrides, DHCP gateway failure with Step 7 change documentation, and a WAN routing escalation to the District Router Group."
                />
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Solve Layer 1 link loss, undocumented VLANs, DNS overrides, DHCP gateway failure (+ Step 7 Docs), and
                a WAN routing escalation to the Router Group.
              </p>
            </div>

            <div className="noc-panel rounded-xl p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 text-sky-600 dark:text-sky-400">
                  <Award className="h-4 w-4 shrink-0" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Official BCC Completion Certificate
                  </h2>
                </div>
                <ReadAloudButton
                  id="auth-card-cert"
                  compact
                  label="Official BCC Completion Certificate"
                  text="Official Barstow Community College Completion Certificate. Includes your 100-point score breakdown, multi-session elapsed timer, Verification ID, Golden BCC Seal, faculty endorsements, and downloadable PNG certificate for Canvas."
                />
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                100-point rubric with multi-session elapsed timer, Verification ID, Golden BCC Seal, and downloadable
                PNG certificate to submit in Canvas.
              </p>
            </div>
          </div>
        </section>
      </main>
      <PktDownloadsModal open={pktModalOpen} onClose={() => setPktModalOpen(false)} />
    </div>
  );
}
