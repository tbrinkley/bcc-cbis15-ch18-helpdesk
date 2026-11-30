import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Printer,
  Copy,
  Check,
  Clock,
  Calendar,
  Sparkles,
  ShieldCheck,
  RefreshCw,
  Lock,
  ArrowLeft,
} from 'lucide-react';
import { useLabProgress } from '../../context/LabProgressContext';
import { COMPTIA_SEVEN_STEPS, COURSE_META, TICKET_LEVELS } from '../../data/curriculum';
import {
  formatDateOnly,
  formatDateTimeReadable,
  formatDurationHMS,
} from '../../services/sessionTimer';
import { ReadAloudButton } from '../common/ReadAloudButton';

/**
 * Ceremonial Golden Barstow Community College Seal (print-safe vector SVG medallion).
 */
function GoldenBccSeal() {
  // Build a crisp 36-tooth gold foil scalloped sunburst rim
  const points: string[] = [];
  const teeth = 36;
  const cx = 100;
  const cy = 100;
  for (let i = 0; i < teeth * 2; i++) {
    const angle = (i * Math.PI) / teeth - Math.PI / 2;
    const radius = i % 2 === 0 ? 94 : 86;
    const x = cx + radius * Math.cos(angle);
    const y = cy + radius * Math.sin(angle);
    points.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }

  return (
    <div className="flex flex-col items-center justify-center" aria-label="Official Golden Barstow Community College Seal">
      <svg
        viewBox="0 0 200 200"
        className="h-32 w-32 drop-shadow-md sm:h-36 sm:w-36"
        role="img"
        aria-label="Barstow Community College Golden Seal"
      >
        <defs>
          <linearGradient id="bccGoldOuter" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="28%" stopColor="#f59e0b" />
            <stop offset="55%" stopColor="#fde047" />
            <stop offset="82%" stopColor="#b45309" />
            <stop offset="100%" stopColor="#eab308" />
          </linearGradient>
          <radialGradient id="bccGoldFace" cx="38%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="45%" stopColor="#facc15" />
            <stop offset="85%" stopColor="#ca8a04" />
            <stop offset="100%" stopColor="#854d0e" />
          </radialGradient>
          <linearGradient id="bccGoldInnerRing" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#92400e" />
            <stop offset="50%" stopColor="#fef08a" />
            <stop offset="100%" stopColor="#78350f" />
          </linearGradient>
          <path id="bccTopArc" d="M 38,100 A 62,62 0 1,1 162,100" />
          <path id="bccBottomArc" d="M 31,100 A 69,69 0 0,0 169,100" />
        </defs>

        {/* Gold foil scalloped outer medallion */}
        <polygon
          points={points.join(' ')}
          fill="url(#bccGoldOuter)"
          stroke="#92400e"
          strokeWidth="1.6"
        />

        {/* Inner raised circular coin */}
        <circle cx="100" cy="100" r="80" fill="url(#bccGoldFace)" stroke="#854d0e" strokeWidth="2.2" />
        <circle
          cx="100"
          cy="100"
          r="75"
          fill="none"
          stroke="#fef9c3"
          strokeWidth="1.2"
          strokeDasharray="3 2.5"
        />

        {/* Inner crest ring */}
        <circle cx="100" cy="100" r="53" fill="#fef3c7" fillOpacity="0.28" stroke="url(#bccGoldInnerRing)" strokeWidth="2" />
        <circle cx="100" cy="100" r="49" fill="none" stroke="#854d0e" strokeWidth="0.9" />

        {/* Circular curved college text */}
        <text
          fill="#451a03"
          fontSize="9.8"
          fontWeight="800"
          letterSpacing="1.35"
          fontFamily="Inter, system-ui, sans-serif"
        >
          <textPath href="#bccTopArc" startOffset="50%" textAnchor="middle">
            BARSTOW COMMUNITY COLLEGE
          </textPath>
        </text>
        <text
          fill="#451a03"
          fontSize="8.8"
          fontWeight="800"
          letterSpacing="1.6"
          fontFamily="Inter, system-ui, sans-serif"
        >
          <textPath href="#bccBottomArc" startOffset="50%" textAnchor="middle">
            • CALIFORNIA • EXCELLENCE •
          </textPath>
        </text>

        {/* Side stars */}
        <text x="36" y="104" textAnchor="middle" fill="#78350f" fontSize="10">
          ★
        </text>
        <text x="164" y="104" textAnchor="middle" fill="#78350f" fontSize="10">
          ★
        </text>

        {/* Top tiny crown stars */}
        <text x="100" y="72" textAnchor="middle" fill="#78350f" fontSize="9" letterSpacing="3">
          ★ ★ ★
        </text>

        {/* Embossed BCC Center Monogram */}
        <text
          x="100"
          y="108"
          textAnchor="middle"
          fill="#451a03"
          fontSize="33"
          fontWeight="900"
          letterSpacing="2"
          fontFamily="Georgia, 'Times New Roman', serif"
        >
          BCC
        </text>

        {/* Official CBIS 15 Gold-Bordered Banner Ribbon */}
        <rect
          x="64"
          y="116"
          width="72"
          height="18"
          rx="9"
          fill="#0f172a"
          stroke="#fef08a"
          strokeWidth="1.4"
        />
        <text
          x="100"
          y="128.5"
          textAnchor="middle"
          fill="#fde047"
          fontSize="9.5"
          fontWeight="800"
          letterSpacing="1.4"
          fontFamily="JetBrains Mono, monospace"
        >
          CBIS 15
        </text>
      </svg>
    </div>
  );
}

export function CompletionCertificate() {
  const { record, setActiveView, regenerateCertificateFeedback } = useLabProgress();
  const [copied, setCopied] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  if (!record) return null;

  const cert = record.certificate;

  if (!cert) {
    const completedTickets = ([1, 2, 3, 4, 5] as const).filter((id) => record.levels[id].completed).length;
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="noc-panel rounded-2xl p-8 text-center">
          <div className="mb-2 flex justify-end">
            <ReadAloudButton
              id="cert-locked-notice"
              compact
              label="Certificate lock status"
              text={`Certificate Locked. Finish all 6 labs first. Level 0 Topology Boot Camp is ${
                record.level0.completed ? 'Done' : 'In Progress'
              }, and you have completed ${completedTickets} of 5 troubleshooting tickets.`}
            />
          </div>
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-xl font-extrabold text-slate-900 dark:text-white">
            Certificate Locked — Finish All 6 Labs First
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Complete Level 0 Topology Boot Camp ({record.level0.completed ? 'Done' : 'In Progress'}) and all 5
            Troubleshooting Tickets ({completedTickets}/5 done) to unlock your verified Barstow Community College
            CBIS 15 Completion Certificate.
          </p>
          <button
            type="button"
            onClick={() => setActiveView(record.level0.completed ? 'level1' : 'level0')}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Return to Active Lab
          </button>
        </div>
      </div>
    );
  }

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(cert.verificationId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleRegenerate = async () => {
    setRefreshing(true);
    try {
      await regenerateCertificateFeedback();
    } finally {
      setRefreshing(false);
    }
  };

  const awardSpeech = `Barstow Community College Official Lab Credential. Certificate of Network Troubleshooting Mastery. Awarded to ${
    cert.studentName
  } for ${cert.courseName}. Final Verified Score: ${cert.finalScore.toFixed(
    1
  )} out of 100 points. Completed on ${formatDateOnly(
    cert.completedAt
  )}. Total active time across sessions: ${formatDurationHMS(
    cert.totalElapsedSeconds
  )}. Verification ID: ${cert.verificationId}.`;

  const masterySpeech = `Verified Mastery of the CompTIA Network Plus 7-Step Troubleshooting Methodology. ${COMPTIA_SEVEN_STEPS.map(
    (s) => `Step ${s.step}: ${s.shortTitle}, ${s.masteredIn}.`
  ).join(' ')} Score breakdown: Level 0 Boot Camp ${cert.level0Score.toFixed(1)} of 10. ${TICKET_LEVELS.map(
    (t) => `Level ${t.levelId} Ticket ${(cert.levelScores[t.levelId] ?? 0).toFixed(1)} of 18.`
  ).join(' ')} Grand total: ${cert.finalScore.toFixed(1)} out of 100.`;

  const feedbackSpeech = `Personalized Qualitative Performance Review. ${cert.qualitativeFeedback.headline}. ${
    cert.qualitativeFeedback.strengthsSummary
  } Concrete Next-Level Growth Tips: ${cert.qualitativeFeedback.growthTips
    .map((tip, i) => `Tip ${i + 1}: ${tip}`)
    .join(' ')}`;

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6">
      {/* Action Bar (hidden when printing) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#121a24]">
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <ShieldCheck className="h-4 w-4 text-emerald-500" />
          <span>
            Verification ID:{' '}
            <strong className="font-mono text-slate-900 dark:text-white">{cert.verificationId}</strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyId}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'ID Copied' : 'Copy Verification ID'}
          </button>
          <button
            type="button"
            onClick={handleRegenerate}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh AI Review
          </button>
          <button
            type="button"
            id="print-certificate-btn"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-sky-700"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Save PDF Certificate
          </button>
        </div>
      </div>

      {/* Printable Official Academic Certificate Sheet */}
      <article className="certificate-print-sheet overflow-hidden rounded-2xl border-2 border-amber-500/40 bg-white text-slate-900 shadow-xl">
        {/* Top Institutional Masthead */}
        <div className="border-b-4 border-amber-400 bg-slate-900 px-6 py-6 text-white sm:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-400">
                <Award className="h-7 w-7" />
              </div>
              <div>
                <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-amber-400 uppercase">
                  {COURSE_META.institution} · Official Lab Credential
                </p>
                <h1 className="mt-0.5 text-xl font-extrabold tracking-tight sm:text-2xl">
                  Certificate of Network Troubleshooting Mastery
                </h1>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <div className="text-left sm:text-right">
                <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                  Final Verified Score
                </p>
                <p className="font-mono text-3xl font-extrabold text-amber-400">
                  {cert.finalScore.toFixed(1)}
                  <span className="text-base font-medium text-slate-300"> / 100</span>
                </p>
              </div>
              <ReadAloudButton
                id="cert-award-summary"
                tone="light-on-dark"
                label="Certificate Award and Score Summary"
                text={awardSpeech}
              />
            </div>
          </div>
        </div>

        {/* Certificate Body */}
        <div className="space-y-6 p-6 sm:p-8">
          {/* Recipient + Course Banner (Anti-Fraud Animated Security Nameplate) */}
          <div className="flex flex-col justify-between gap-5 border-b border-slate-200 pb-6 lg:flex-row lg:items-center">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold tracking-widest text-slate-500 uppercase">
                Awarded To
              </p>
              <div
                id="cert-anti-fraud-nameplate"
                className="cert-security-inset mt-2 px-5 py-3.5"
              >
                <div className="cert-security-scanlines" aria-hidden="true" />
                <p className="cert-security-name relative z-10 text-3xl font-black tracking-tight sm:text-5xl">
                  {cert.studentName}
                </p>
                <p className="relative z-10 mt-1 flex flex-wrap items-center gap-2 font-mono text-[10px] font-semibold tracking-wider text-slate-600/85 uppercase">
                  <span>BCC ANTI-FRAUD VERIFIED NAMEPLATE</span>
                  <span>·</span>
                  <span>{cert.verificationId}</span>
                </p>
              </div>
              <p className="mt-2 text-sm font-medium text-slate-600">
                {cert.courseName} · {COURSE_META.institution}
              </p>
            </div>

            <div className="grid shrink-0 grid-cols-2 gap-3 text-xs sm:grid-cols-3 lg:w-56 lg:grid-cols-1">
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <p className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 uppercase">
                  <Calendar className="h-3 w-3 text-sky-600" />
                  Completion Date
                </p>
                <p className="mt-0.5 font-semibold text-slate-900">{formatDateOnly(cert.completedAt)}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <p className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 uppercase">
                  <Clock className="h-3 w-3 text-sky-600" />
                  Total Active Time
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-sky-800">
                  {formatDurationHMS(cert.totalElapsedSeconds)}
                </p>
              </div>
              <div className="col-span-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 sm:col-span-1">
                <p className="text-[10px] font-semibold text-slate-500 uppercase">
                  Verification ID
                </p>
                <p className="mt-0.5 font-mono text-[11px] font-bold text-slate-900">
                  {cert.verificationId}
                </p>
              </div>
            </div>
          </div>

          {/* Exact Start / End / Multi-Session Audit Strip */}
          <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/90 p-3.5 text-xs sm:grid-cols-3">
            <div>
              <span className="font-semibold text-slate-500">Lab Start Time: </span>
              <span className="font-mono font-semibold text-slate-900">
                {formatDateTimeReadable(cert.firstStartedAt)}
              </span>
            </div>
            <div>
              <span className="font-semibold text-slate-500">Lab End Time: </span>
              <span className="font-mono font-semibold text-slate-900">
                {formatDateTimeReadable(cert.completedAt)}
              </span>
            </div>
            <div>
              <span className="font-semibold text-slate-500">Elapsed Across Sessions: </span>
              <span className="font-mono font-bold text-sky-700">
                {formatDurationHMS(cert.totalElapsedSeconds)} (hh:mm:ss)
              </span>
            </div>
          </div>

          {/* Visual Checklist of all 7 CompTIA Network+ Troubleshooting Steps */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                Verified Mastery — CompTIA Network+ 7-Step Troubleshooting Methodology (Lammle Ch. 18)
              </h2>
              <ReadAloudButton
                id="cert-mastery-checklist"
                compact
                tone="on-paper"
                label="Verified 7-Step Methodology Mastery and Score Breakdown"
                text={masterySpeech}
              />
            </div>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {COMPTIA_SEVEN_STEPS.map((step) => (
                <div
                  key={step.step}
                  className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      Step {step.step}: {step.shortTitle}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-600">{step.masteredIn}</p>
                  </div>
                </div>
              ))}

              {/* Score Summary 8th tile to keep balanced 4x2 grid */}
              <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3">
                <p className="text-xs font-bold text-sky-900">100-Point Score Breakdown</p>
                <div className="mt-1.5 grid grid-cols-2 gap-x-2 gap-y-0.5 font-mono text-[11px] text-slate-700">
                  <span>L0 Boot Camp:</span>
                  <span className="text-right font-bold">{cert.level0Score.toFixed(1)}/10</span>
                  {TICKET_LEVELS.map((t) => (
                    <div key={t.levelId} className="contents">
                      <span>L{t.levelId} Ticket:</span>
                      <span className="text-right font-bold">
                        {(cert.levelScores[t.levelId] ?? 0).toFixed(1)}/18
                      </span>
                    </div>
                  ))}
                  <span className="mt-1 border-t border-sky-200 pt-1 font-bold text-sky-900">Total:</span>
                  <span className="mt-1 border-t border-sky-200 pt-1 text-right font-extrabold text-sky-900">
                    {cert.finalScore.toFixed(1)}/100
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Personalized Qualitative Feedback Box */}
          <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-sky-600" />
                <h2 className="text-xs font-bold tracking-wider text-sky-900 uppercase">
                  Personalized Qualitative Performance Review (Diagnostic Evaluation)
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-sky-800">
                  {cert.qualitativeFeedback.headline}
                </span>
                <ReadAloudButton
                  id="cert-qualitative-review"
                  compact
                  tone="on-paper"
                  label="Personalized Qualitative Performance Review"
                  text={feedbackSpeech}
                />
              </div>
            </div>

            <p className="mt-2.5 text-sm leading-relaxed text-slate-800">
              {cert.qualitativeFeedback.strengthsSummary}
            </p>

            <div className="mt-3.5 border-t border-sky-200/80 pt-3">
              <p className="text-xs font-bold text-slate-800">Concrete Next-Level Growth Tips:</p>
              <ul className="mt-1.5 space-y-1.5">
                {cert.qualitativeFeedback.growthTips.map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs leading-relaxed text-slate-700">
                    <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-sky-600 font-mono text-[10px] font-bold text-white">
                      {idx + 1}
                    </span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Official Faculty Signatures & Golden BCC Seal */}
          <div className="border-t border-slate-200 pt-6">
            <div className="mb-2 flex justify-end">
              <ReadAloudButton
                id="cert-faculty-endorsement"
                compact
                tone="on-paper"
                label="Official Faculty Signatures and Golden BCC Seal"
                text="Officially endorsed by Barstow Community College CBIS 15 Information Networking instructors Wesley Frogge and Timothy Brinkley, authenticated with the Golden Barstow Community College Seal."
              />
            </div>
            <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-3">
              {/* Left Instructor — Wesley Frogge */}
              <div className="flex flex-col items-center text-center">
                <p
                  className="text-2xl italic tracking-wide text-slate-800"
                  style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
                >
                  Wesley Frogge
                </p>
                <div className="mt-2 h-px w-52 bg-slate-400" />
                <p className="mt-2 text-sm font-extrabold text-slate-900">Wesley Frogge</p>
                <p className="text-xs font-medium text-slate-500">
                  Instructor · CBIS 15 Information Networking
                </p>
                <p className="text-[11px] text-slate-400">Barstow Community College</p>
              </div>

              {/* Center Golden BCC Seal */}
              <GoldenBccSeal />

              {/* Right Instructor — Timothy Brinkley */}
              <div className="flex flex-col items-center text-center">
                <p
                  className="text-2xl italic tracking-wide text-slate-800"
                  style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
                >
                  Timothy Brinkley
                </p>
                <div className="mt-2 h-px w-52 bg-slate-400" />
                <p className="mt-2 text-sm font-extrabold text-slate-900">Timothy Brinkley</p>
                <p className="text-xs font-medium text-slate-500">
                  Instructor · CBIS 15 Information Networking
                </p>
                <p className="text-[11px] text-slate-400">Barstow Community College</p>
              </div>
            </div>
          </div>

          {/* Footer Verification Line */}
          <div className="flex flex-col items-start justify-between gap-2 border-t border-slate-200 pt-3.5 text-[11px] text-slate-500 sm:flex-row sm:items-center">
            <span>
              Barstow Community College · CBIS 15 (Information Networking) · Cisco Packet Tracer &amp; CompTIA
              Network+ Ch. 18
            </span>
            <span className="font-mono font-semibold text-slate-700">
              Verified Record: {cert.verificationId}
            </span>
          </div>
        </div>
      </article>
    </div>
  );
}
