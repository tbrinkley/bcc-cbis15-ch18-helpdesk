import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Download,
  Loader2,
  Copy,
  Check,
  Clock,
  Calendar,
  Sparkles,
  ShieldCheck,
  RefreshCw,
  Lock,
  ArrowLeft,
  Eye,
} from 'lucide-react';
import { useLabProgress } from '../../context/LabProgressContext';
import { COMPTIA_SEVEN_STEPS, COURSE_META, TICKET_LEVELS } from '../../data/curriculum';
import { downloadCertificatePng } from '../../services/certificatePngRenderer';
import {
  formatDateOnly,
  formatDateTimeReadable,
  formatDurationHMS,
} from '../../services/sessionTimer';
import type { CertificateRecord } from '../../types';
import { ReadAloudButton } from '../common/ReadAloudButton';

/**
 * Ornate Baroque Gold-Foil Corner Filigree Ornament (mirrored cleanly into all 4 corners).
 */
function OrnateCornerFlourish({ corner }: { corner: 'tl' | 'tr' | 'bl' | 'br' }) {
  const transformMap = {
    tl: '',
    tr: 'scale(-1, 1)',
    bl: 'scale(1, -1)',
    br: 'scale(-1, -1)',
  };
  const positionMap = {
    tl: 'top-2.5 left-2.5',
    tr: 'top-2.5 right-2.5',
    bl: 'bottom-2.5 left-2.5',
    br: 'bottom-2.5 right-2.5',
  };

  return (
    <svg
      viewBox="0 0 84 84"
      className={`pointer-events-none absolute ${positionMap[corner]} z-10 h-14 w-14 sm:h-16 sm:w-16`}
      style={{ transform: transformMap[corner] }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`cornerGold-${corner}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#92400e" />
          <stop offset="35%" stopColor="#d97706" />
          <stop offset="65%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#854d0e" />
        </linearGradient>
      </defs>
      {/* Double stepped frame corner */}
      <path
        d="M 4,76 L 4,14 C 4,8 8,4 14,4 L 76,4"
        fill="none"
        stroke={`url(#cornerGold-${corner})`}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M 10,64 L 10,16 C 10,12 12,10 16,10 L 64,10"
        fill="none"
        stroke="#b45309"
        strokeWidth="1"
        strokeOpacity="0.7"
      />
      {/* Sweeping baroque scroll curls */}
      <path
        d="M 14,14 C 24,14 34,20 34,30 C 34,36 28,39 24,35 C 21,32 23,27 27,27"
        fill="none"
        stroke={`url(#cornerGold-${corner})`}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M 14,14 C 14,24 20,34 30,34"
        fill="none"
        stroke={`url(#cornerGold-${corner})`}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M 38,10 C 46,10 50,18 44,23 C 40,26 35,23 36,19"
        fill="none"
        stroke="#b45309"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <path
        d="M 10,38 C 10,46 18,50 23,44 C 26,40 23,35 19,36"
        fill="none"
        stroke="#b45309"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      {/* Corner rosette jewel */}
      <polygon
        points="15,8 19,15 15,22 11,15"
        fill="#f59e0b"
        stroke="#78350f"
        strokeWidth="0.9"
        transform="rotate(-45 15 15)"
      />
      <circle cx="15" cy="15" r="2.2" fill="#fef08a" />
      {/* Tapered corner accent dots */}
      <circle cx="56" cy="10" r="1.7" fill="#d97706" />
      <circle cx="10" cy="56" r="1.7" fill="#d97706" />
      <circle cx="38" cy="38" r="1.4" fill="#b45309" opacity="0.65" />
    </svg>
  );
}

/**
 * Classical Gold-Leaf Horizontal Section Divider with Center Star Rosette.
 */
function OrnamentalDivider() {
  return (
    <div className="flex items-center justify-center gap-3 py-1" aria-hidden="true">
      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-amber-600/60 to-amber-700/80" />
      <svg viewBox="0 0 96 20" className="h-4 w-20 shrink-0">
        <path
          d="M 4,10 C 18,10 24,4 34,10 C 24,16 18,10 4,10 Z"
          fill="#d97706"
          fillOpacity="0.45"
          stroke="#92400e"
          strokeWidth="0.9"
        />
        <path
          d="M 92,10 C 78,10 72,4 62,10 C 72,16 78,10 92,10 Z"
          fill="#d97706"
          fillOpacity="0.45"
          stroke="#92400e"
          strokeWidth="0.9"
        />
        <polygon
          points="48,2 51,7.5 57,10 51,12.5 48,18 45,12.5 39,10 45,7.5"
          fill="#f59e0b"
          stroke="#78350f"
          strokeWidth="0.9"
        />
        <circle cx="48" cy="10" r="1.8" fill="#fef9c3" />
      </svg>
      <div className="h-px flex-1 bg-gradient-to-l from-transparent via-amber-600/60 to-amber-700/80" />
    </div>
  );
}

/**
 * Flowing, Wavy Fountain-Pen Cursive Signature rendered on an organic SVG Bezier wave path
 * with calligraphic under-flourish tails for authentic hand-signed elegance.
 */
function WavyCursiveSignature({
  name,
  variant,
}: {
  name: string;
  variant: 'wesley' | 'timothy';
}) {
  const pathId = `sig-wave-${variant}`;
  const inkId = `sig-ink-${variant}`;

  // Distinct hand-crafted wavy baselines & sweeping fountain-pen flourishes per instructor
  const wavePath =
    variant === 'wesley'
      ? 'M 14,62 C 74,34 134,76 196,44 C 248,22 292,62 332,40'
      : 'M 12,48 C 72,76 136,28 198,60 C 252,78 292,32 334,48';

  const flourishPrimary =
    variant === 'wesley'
      ? 'M 32,77 C 98,58 176,90 256,65 C 282,57 306,52 320,58 C 327,61 322,68 313,66'
      : 'M 26,74 C 94,91 174,56 258,74 C 286,80 308,68 322,58 C 328,53 320,48 312,53';

  const flourishAccent =
    variant === 'wesley'
      ? 'M 72,83 C 134,72 198,89 250,75'
      : 'M 60,84 C 130,89 198,69 256,80';

  return (
    <svg
      viewBox="0 0 348 100"
      className="h-22 w-64 overflow-visible sm:h-24 sm:w-76"
      role="img"
      aria-label={`Cursive signature of ${name}`}
    >
      <defs>
        <path id={pathId} d={wavePath} fill="none" />
        <linearGradient id={inkId} x1="0%" y1="0%" x2="100%" y2="25%">
          <stop offset="0%" stopColor="#0b1a3c" />
          <stop offset="45%" stopColor="#1d3b72" />
          <stop offset="80%" stopColor="#152550" />
          <stop offset="100%" stopColor="#0c1733" />
        </linearGradient>
      </defs>

      {/* Flowing calligraphic cursive name along an organic wavy fountain-pen path */}
      <text
        fill={`url(#${inkId})`}
        stroke="#152550"
        strokeWidth="0.4"
        fontSize="49"
        letterSpacing="0.6"
        style={{
          fontFamily: "'Great Vibes', 'Pinyon Script', 'Brush Script MT', cursive",
          filter: 'drop-shadow(0 1px 0.9px rgba(15, 23, 42, 0.18))',
        }}
      >
        <textPath href={`#${pathId}`} startOffset="50%" textAnchor="middle">
          {name}
        </textPath>
      </text>

      {/* Expressive wavy fountain-pen under-flourish with calligraphic loop */}
      <path
        d={flourishPrimary}
        fill="none"
        stroke={`url(#${inkId})`}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeOpacity="0.86"
      />
      <path
        d={flourishAccent}
        fill="none"
        stroke="#1d3b72"
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeOpacity="0.58"
      />
    </svg>
  );
}

/**
 * Ceremonial Golden Barstow Community College Seal with Pleated Royal Navy & Gold Award Ribbons.
 */
function GoldenBccSeal() {
  const points: string[] = [];
  const teeth = 36;
  const cx = 120;
  const cy = 104;
  for (let i = 0; i < teeth * 2; i++) {
    const angle = (i * Math.PI) / teeth - Math.PI / 2;
    const radius = i % 2 === 0 ? 94 : 86;
    const x = cx + radius * Math.cos(angle);
    const y = cy + radius * Math.sin(angle);
    points.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }

  return (
    <div
      className="flex flex-col items-center justify-center"
      aria-label="Official Golden Barstow Community College Seal"
    >
      <svg
        viewBox="0 0 240 248"
        className="h-44 w-44 drop-shadow-lg sm:h-48 sm:w-48"
        role="img"
        aria-label="Barstow Community College Golden Seal"
      >
        <defs>
          <linearGradient id="bccGoldOuter" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="26%" stopColor="#f59e0b" />
            <stop offset="54%" stopColor="#fde047" />
            <stop offset="80%" stopColor="#b45309" />
            <stop offset="100%" stopColor="#eab308" />
          </linearGradient>
          <radialGradient id="bccGoldFace" cx="38%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fefce8" />
            <stop offset="42%" stopColor="#facc15" />
            <stop offset="82%" stopColor="#ca8a04" />
            <stop offset="100%" stopColor="#78350f" />
          </radialGradient>
          <linearGradient id="bccGoldInnerRing" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#92400e" />
            <stop offset="50%" stopColor="#fef08a" />
            <stop offset="100%" stopColor="#78350f" />
          </linearGradient>
          <linearGradient id="bccRibbonLeft" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1e3a8a" />
            <stop offset="55%" stopColor="#0f1f48" />
            <stop offset="100%" stopColor="#071226" />
          </linearGradient>
          <linearGradient id="bccRibbonRight" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1e3a8a" />
            <stop offset="55%" stopColor="#0f1f48" />
            <stop offset="100%" stopColor="#071226" />
          </linearGradient>
          <path id="bccTopArc" d="M 58,104 A 62,62 0 1,1 182,104" />
          <path id="bccBottomArc" d="M 51,104 A 69,69 0 0,0 189,104" />
        </defs>

        {/* Cascading Royal Navy & Gold-Trimmed Silk Swallowtail Ribbons */}
        <g>
          {/* Left Ribbon */}
          <polygon
            points="84,162 114,174 88,242 74,226 52,235"
            fill="url(#bccRibbonLeft)"
            stroke="#d97706"
            strokeWidth="1.5"
          />
          <line x1="87" y1="170" x2="62" y2="230" stroke="#fde047" strokeWidth="1.2" strokeOpacity="0.85" />
          <line x1="106" y1="176" x2="82" y2="233" stroke="#fde047" strokeWidth="1.2" strokeOpacity="0.85" />

          {/* Right Ribbon */}
          <polygon
            points="156,162 126,174 152,242 166,226 188,235"
            fill="url(#bccRibbonRight)"
            stroke="#d97706"
            strokeWidth="1.5"
          />
          <line x1="153" y1="170" x2="178" y2="230" stroke="#fde047" strokeWidth="1.2" strokeOpacity="0.85" />
          <line x1="134" y1="176" x2="158" y2="233" stroke="#fde047" strokeWidth="1.2" strokeOpacity="0.85" />
        </g>

        {/* Gold foil scalloped 36-tooth outer medallion */}
        <polygon
          points={points.join(' ')}
          fill="url(#bccGoldOuter)"
          stroke="#78350f"
          strokeWidth="1.7"
        />

        {/* Inner raised circular coin */}
        <circle cx="120" cy="104" r="80" fill="url(#bccGoldFace)" stroke="#854d0e" strokeWidth="2.3" />
        <circle
          cx="120"
          cy="104"
          r="75"
          fill="none"
          stroke="#fef9c3"
          strokeWidth="1.3"
          strokeDasharray="3 2.5"
        />

        {/* Inner crest ring */}
        <circle
          cx="120"
          cy="104"
          r="53"
          fill="#fef3c7"
          fillOpacity="0.3"
          stroke="url(#bccGoldInnerRing)"
          strokeWidth="2.2"
        />
        <circle cx="120" cy="104" r="48.5" fill="none" stroke="#854d0e" strokeWidth="0.9" />

        {/* Subtle golden laurel accents framing inner crest */}
        <path
          d="M 80,122 C 74,106 76,90 86,78 M 160,122 C 166,106 164,90 154,78"
          fill="none"
          stroke="#92400e"
          strokeWidth="1.15"
          strokeDasharray="2.5 2.5"
          strokeOpacity="0.65"
        />

        {/* Circular curved college text */}
        <text
          fill="#451a03"
          fontSize="9.8"
          fontWeight="800"
          letterSpacing="1.35"
          fontFamily="Cinzel, Georgia, serif"
        >
          <textPath href="#bccTopArc" startOffset="50%" textAnchor="middle">
            BARSTOW COMMUNITY COLLEGE
          </textPath>
        </text>
        <text
          fill="#451a03"
          fontSize="8.6"
          fontWeight="800"
          letterSpacing="1.5"
          fontFamily="Cinzel, Georgia, serif"
        >
          <textPath href="#bccBottomArc" startOffset="50%" textAnchor="middle">
            • CALIFORNIA • EXCELLENCE •
          </textPath>
        </text>

        {/* Side stars */}
        <text x="56" y="108" textAnchor="middle" fill="#78350f" fontSize="10.5">
          ★
        </text>
        <text x="184" y="108" textAnchor="middle" fill="#78350f" fontSize="10.5">
          ★
        </text>

        {/* Top crown stars */}
        <text x="120" y="75" textAnchor="middle" fill="#78350f" fontSize="9.5" letterSpacing="3">
          ★ ★ ★
        </text>

        {/* Embossed BCC Center Monogram */}
        <text
          x="120"
          y="112"
          textAnchor="middle"
          fill="#451a03"
          fontSize="33"
          fontWeight="900"
          letterSpacing="2.2"
          fontFamily="Cinzel, Georgia, 'Times New Roman', serif"
        >
          BCC
        </text>

        {/* Official CBIS 15 Gold-Bordered Banner Ribbon */}
        <rect
          x="83"
          y="120"
          width="74"
          height="19"
          rx="9.5"
          fill="#0a162c"
          stroke="#fef08a"
          strokeWidth="1.5"
        />
        <text
          x="120"
          y="132.8"
          textAnchor="middle"
          fill="#fde047"
          fontSize="9.5"
          fontWeight="800"
          letterSpacing="1.5"
          fontFamily="JetBrains Mono, monospace"
        >
          CBIS 15
        </text>
      </svg>
    </div>
  );
}

export interface CompletionCertificateProps {
  previewCert?: CertificateRecord;
  previewName?: string;
  onPreviewNameChange?: (name: string) => void;
  onExitPreview?: () => void;
}

export function CompletionCertificate({
  previewCert,
  previewName,
  onPreviewNameChange,
  onExitPreview,
}: CompletionCertificateProps = {}) {
  const { record, setActiveView, regenerateCertificateFeedback } = useLabProgress();
  const [copied, setCopied] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [downloadingPng, setDownloadingPng] = useState(false);
  const [downloadedPng, setDownloadedPng] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const isPreview = Boolean(previewCert);
  if (!isPreview && !record) return null;

  const cert = previewCert ?? record?.certificate;

  if (!cert && record) {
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

  if (!cert) return null;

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

  const handleDownloadPng = async () => {
    setDownloadingPng(true);
    setDownloadError(null);
    try {
      await downloadCertificatePng(cert);
      setDownloadedPng(true);
      setTimeout(() => setDownloadedPng(false), 2600);
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : 'Unable to generate PNG certificate. Please try again.'
      );
    } finally {
      setDownloadingPng(false);
    }
  };

  const awardSpeech = `Barstow Community College Official Academic Credential. Certificate of Network Troubleshooting Mastery. Awarded to ${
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
    <div className="mx-auto max-w-5xl space-y-5 px-3 py-6 sm:px-6">
      {/* Instructor Preview Mode Banner */}
      {isPreview && (
        <div
          id="instructor-preview-banner"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/70 bg-amber-50/95 px-4 py-3 text-amber-950 shadow-xs dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-100"
        >
          <div className="flex items-center gap-2.5 text-xs">
            <Eye className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
            <div>
              <p className="font-bold">Instructor Certificate Preview Mode</p>
              <p className="text-[11px] opacity-85">
                Verification ID is locked to <strong className="font-mono">SAMPLE-PREVIEW-ONLY</strong> (not valid for
                Canvas student submission).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onPreviewNameChange && (
              <label className="flex items-center gap-1.5 text-xs font-semibold">
                <span>Test Name:</span>
                <input
                  id="preview-student-name-input"
                  type="text"
                  value={previewName ?? ''}
                  onChange={(e) => onPreviewNameChange(e.target.value)}
                  placeholder="Jordan Martinez"
                  className="w-44 rounded-lg border border-amber-400/80 bg-white px-2.5 py-1 text-xs font-medium text-slate-900 focus:border-sky-500 focus:outline-none dark:border-amber-600/60 dark:bg-slate-900 dark:text-white"
                />
              </label>
            )}
            {onExitPreview && (
              <button
                type="button"
                id="exit-certificate-preview-btn"
                onClick={onExitPreview}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/60 bg-white px-3 py-1 text-xs font-semibold text-amber-950 transition hover:bg-amber-100 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-slate-800"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Exit Preview
              </button>
            )}
          </div>
        </div>
      )}

      {/* Certificate Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#121a24]">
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
          {!isPreview && (
            <button
              type="button"
              onClick={handleRegenerate}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh AI Review
            </button>
          )}
          <button
            type="button"
            id="download-certificate-png-btn"
            onClick={handleDownloadPng}
            disabled={downloadingPng}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-sky-700 disabled:cursor-wait disabled:opacity-70"
          >
            {downloadingPng ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : downloadedPng ? (
              <Check className="h-3.5 w-3.5 text-emerald-200" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            {downloadingPng
              ? 'Generating PNG...'
              : downloadedPng
                ? 'PNG Downloaded!'
                : 'Download Certificate (PNG)'}
          </button>
        </div>
      </div>

      {downloadError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-200"
        >
          {downloadError}
        </div>
      )}

      {/* Official Ornate Academic Diploma Sheet */}
      <article className="cert-diploma-outer rounded-[22px] p-[5px] text-slate-900">
        {/* Deep Royal Navy Inner Frame Rim */}
        <div className="overflow-hidden rounded-[18px] border-[3px] border-[#0a162c] bg-[#0a162c]">
          {/* Top Regal Institutional Masthead */}
          <div className="cert-masthead-royal relative border-b-[3px] border-amber-400/90 px-6 py-7 text-white sm:px-10">
            {/* Subtle top gold micro-trim */}
            <div
              className="pointer-events-none absolute inset-x-6 top-2.5 h-px bg-gradient-to-r from-transparent via-amber-300/60 to-transparent"
              aria-hidden="true"
            />
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-4">
                <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-amber-400/70 bg-gradient-to-br from-amber-400/20 via-amber-500/10 to-slate-900 text-amber-300 shadow-inner">
                  <Award className="h-8 w-8" />
                </div>
                <div>
                  <p className="font-diploma-display text-[11px] font-bold tracking-[0.26em] text-amber-300 uppercase sm:text-xs">
                    {COURSE_META.institution} · California · Official Academic Credential
                  </p>
                  <h1 className="font-diploma-display mt-1 text-xl font-extrabold tracking-wide text-amber-50 sm:text-[26px] sm:leading-tight">
                    Certificate of Network Troubleshooting Mastery
                  </h1>
                  <p className="font-diploma-serif mt-0.5 text-sm italic tracking-wide text-amber-200/85 sm:text-base">
                    CompTIA Network+ Chapter 18 Methodology &amp; Cisco Packet Tracer Practicum
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                {/* Gold-rimmed Score Crest Plaque */}
                <div className="min-w-[164px] rounded-xl border border-amber-400/65 bg-slate-950/65 px-4 py-2.5 text-left shadow-inner sm:text-right">
                  <p className="font-diploma-display whitespace-nowrap text-[10px] font-bold tracking-[0.16em] text-amber-300/90 uppercase">
                    Final Verified Score
                  </p>
                  <p className="whitespace-nowrap font-mono text-3xl font-extrabold text-amber-300">
                    {cert.finalScore.toFixed(1)}
                    <span className="text-sm font-semibold text-amber-100/70"> / 100</span>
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

          {/* Warm Ivory Guilloché Parchment Diploma Body */}
          <div className="cert-parchment-surface relative p-4 sm:p-7">
            {/* Inner Double Gold-and-Navy Ornamental Border Frame */}
            <div className="relative rounded-xl border-2 border-amber-700/45 px-7 py-10 sm:px-12 sm:py-11">
              <div
                className="pointer-events-none absolute inset-[5px] rounded-[9px] border border-[#0f2447]/25"
                aria-hidden="true"
              />

              {/* 4 Ornate Baroque Corner Flourishes */}
              <OrnateCornerFlourish corner="tl" />
              <OrnateCornerFlourish corner="tr" />
              <OrnateCornerFlourish corner="bl" />
              <OrnateCornerFlourish corner="br" />

              {/* Faint Centered Collegiate Watermark Crest */}
              <svg
                viewBox="0 0 260 260"
                className="pointer-events-none absolute top-1/2 left-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 opacity-[0.045]"
                aria-hidden="true"
              >
                <circle cx="130" cy="130" r="118" fill="none" stroke="#78350f" strokeWidth="4" strokeDasharray="8 4" />
                <circle cx="130" cy="130" r="96" fill="none" stroke="#0f172a" strokeWidth="2.5" />
                <text
                  x="130"
                  y="148"
                  textAnchor="middle"
                  fontSize="66"
                  fontWeight="800"
                  fill="#78350f"
                  fontFamily="Cinzel, Georgia, serif"
                >
                  BCC
                </text>
              </svg>

              {/* Main Diploma Inner Stack */}
              <div className="relative z-10 space-y-6">
                {/* Ceremonial Proclamation & Anti-Fraud Animated Student Nameplate */}
                <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                  <div className="min-w-0 flex-1 text-center lg:text-left">
                    <p className="font-diploma-serif text-base font-semibold italic tracking-wide text-amber-900/90 sm:text-lg">
                      This Official Credential Is Proudly Conferred Upon
                    </p>

                    <div
                      id="cert-anti-fraud-nameplate"
                      className="cert-security-inset mt-2.5 px-6 py-4"
                    >
                      <div className="cert-security-scanlines" aria-hidden="true" />
                      {/* Tiny ornamental corner accents inside the inset nameplate */}
                      <span
                        className="pointer-events-none absolute top-2 left-2.5 text-[10px] text-amber-700/50"
                        aria-hidden="true"
                      >
                        ❖
                      </span>
                      <span
                        className="pointer-events-none absolute top-2 right-2.5 text-[10px] text-amber-700/50"
                        aria-hidden="true"
                      >
                        ❖
                      </span>
                      <p className="cert-security-name relative z-10 text-3xl font-black tracking-tight sm:text-5xl">
                        {cert.studentName}
                      </p>
                      <p className="relative z-10 mt-1.5 flex flex-wrap items-center justify-center gap-2 font-mono text-[10px] font-semibold tracking-widest text-slate-600/90 uppercase lg:justify-start">
                        <span>BCC ANTI-FRAUD VERIFIED NAMEPLATE</span>
                        <span>·</span>
                        <span>{cert.verificationId}</span>
                      </p>
                    </div>

                    <p className="font-diploma-serif mt-3 text-base leading-relaxed text-slate-700 sm:text-[17px]">
                      In recognition of distinguished hands-on diagnostic mastery in{' '}
                      <strong className="font-semibold text-[#0c1d3d]">{cert.courseName}</strong> at{' '}
                      <strong className="font-semibold text-[#0c1d3d]">{COURSE_META.institution}</strong>.
                    </p>
                  </div>

                  {/* Right Parchment Credential Metadata Plaques */}
                  <div className="grid shrink-0 grid-cols-2 gap-2.5 text-xs sm:grid-cols-3 lg:w-60 lg:grid-cols-1">
                    <div className="rounded-lg border border-amber-700/30 bg-white/80 px-3.5 py-2.5 shadow-2xs">
                      <p className="flex items-center gap-1.5 font-diploma-display text-[9.5px] font-bold tracking-wider text-amber-900 uppercase">
                        <Calendar className="h-3 w-3 text-amber-700" />
                        Date Conferred
                      </p>
                      <p className="mt-0.5 font-diploma-serif text-base font-bold text-slate-900">
                        {formatDateOnly(cert.completedAt)}
                      </p>
                    </div>
                    <div className="rounded-lg border border-amber-700/30 bg-white/80 px-3.5 py-2.5 shadow-2xs">
                      <p className="flex items-center gap-1.5 font-diploma-display text-[9.5px] font-bold tracking-wider text-amber-900 uppercase">
                        <Clock className="h-3 w-3 text-sky-700" />
                        Total Active Time
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-bold text-[#0c356a]">
                        {formatDurationHMS(cert.totalElapsedSeconds)}
                      </p>
                    </div>
                    <div className="col-span-2 rounded-lg border border-amber-700/30 bg-white/80 px-3.5 py-2.5 shadow-2xs sm:col-span-1">
                      <p className="font-diploma-display text-[9.5px] font-bold tracking-wider text-amber-900 uppercase">
                        Verification ID
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] font-bold text-slate-900">
                        {cert.verificationId}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Exact Start / End / Multi-Session Audit Strip */}
                <div className="grid gap-3 rounded-xl border border-amber-800/25 bg-amber-50/55 px-4 py-3 text-xs sm:grid-cols-3">
                  <div>
                    <span className="font-semibold text-amber-950/75">Lab Start Time: </span>
                    <span className="font-mono font-semibold text-slate-900">
                      {formatDateTimeReadable(cert.firstStartedAt)}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-amber-950/75">Lab End Time: </span>
                    <span className="font-mono font-semibold text-slate-900">
                      {formatDateTimeReadable(cert.completedAt)}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-amber-950/75">Elapsed Across Sessions: </span>
                    <span className="font-mono font-bold text-[#0c356a]">
                      {formatDurationHMS(cert.totalElapsedSeconds)} (hh:mm:ss)
                    </span>
                  </div>
                </div>

                <OrnamentalDivider />

                {/* Visual Checklist of all 7 CompTIA Network+ Troubleshooting Steps */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-diploma-display text-xs font-bold tracking-[0.14em] text-[#0c1d3d] uppercase">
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
                        className="flex items-start gap-2 rounded-xl border border-amber-700/25 bg-white/80 p-3 shadow-2xs"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                        <div>
                          <p className="text-xs font-bold text-[#0c1d3d]">
                            Step {step.step}: {step.shortTitle}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-snug text-slate-600">{step.masteredIn}</p>
                        </div>
                      </div>
                    ))}

                    {/* Score Summary 8th tile to keep balanced 4x2 grid */}
                    <div className="rounded-xl border-2 border-amber-600/45 bg-gradient-to-br from-amber-50/90 via-white to-sky-50/70 p-3 shadow-2xs">
                      <p className="font-diploma-display text-[11px] font-bold tracking-wider text-[#0c1d3d] uppercase">
                        100-Point Ledger
                      </p>
                      <div className="mt-1.5 grid grid-cols-[1fr_auto] gap-x-2 gap-y-0.5 font-mono text-[11px] text-slate-700">
                        <span className="whitespace-nowrap">L0 Boot Camp:</span>
                        <span className="whitespace-nowrap text-right font-bold">{cert.level0Score.toFixed(1)}/10</span>
                        {TICKET_LEVELS.map((t) => (
                          <div key={t.levelId} className="contents">
                            <span className="whitespace-nowrap">L{t.levelId} Ticket:</span>
                            <span className="whitespace-nowrap text-right font-bold">
                              {(cert.levelScores[t.levelId] ?? 0).toFixed(1)}/18
                            </span>
                          </div>
                        ))}
                        <span className="mt-1 border-t border-amber-600/35 pt-1 font-bold text-[#0c1d3d]">
                          Total:
                        </span>
                        <span className="mt-1 whitespace-nowrap border-t border-amber-600/35 pt-1 text-right font-extrabold text-amber-800">
                          {cert.finalScore.toFixed(1)}/100
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Personalized Qualitative Feedback Box */}
                <div className="rounded-xl border border-[#0f2447]/25 bg-white/85 p-5 shadow-2xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-700/20 pb-2.5">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-amber-600" />
                      <h2 className="font-diploma-display text-xs font-bold tracking-[0.12em] text-[#0c1d3d] uppercase">
                        Personalized Qualitative Performance Review
                      </h2>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full border border-amber-600/35 bg-amber-50 px-3 py-0.5 text-[11px] font-bold text-amber-900">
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

                  <p className="font-diploma-serif mt-3 text-[16.5px] leading-relaxed text-slate-800">
                    {cert.qualitativeFeedback.strengthsSummary}
                  </p>

                  <div className="mt-3.5 border-t border-amber-700/20 pt-3">
                    <p className="font-diploma-display text-[11px] font-bold tracking-wider text-[#0c1d3d] uppercase">
                      Concrete Next-Level Growth Recommendations
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {cert.qualitativeFeedback.growthTips.map((tip, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700">
                          <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#0f2447] font-mono text-[10px] font-bold text-amber-300">
                            {idx + 1}
                          </span>
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <OrnamentalDivider />

                {/* Official Faculty Wavy Cursive Signatures & Ceremonial Ribboned Golden BCC Seal */}
                <div className="pt-1">
                  <div className="mb-1 flex justify-end">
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
                      <WavyCursiveSignature name="Wesley Frogge" variant="wesley" />
                      <div className="-mt-1 h-[1.5px] w-56 bg-gradient-to-r from-transparent via-amber-800/75 to-transparent" />
                      <p className="font-diploma-display mt-2.5 text-sm font-extrabold tracking-wide text-[#0c1d3d]">
                        Wesley Frogge
                      </p>
                      <p className="font-diploma-serif text-sm font-semibold italic text-slate-600">
                        Instructor · CBIS 15 Information Networking
                      </p>
                      <p className="font-diploma-display mt-0.5 text-[10px] tracking-[0.14em] text-amber-900/75 uppercase">
                        Barstow Community College
                      </p>
                    </div>

                    {/* Center Ceremonial Ribboned Golden BCC Seal */}
                    <GoldenBccSeal />

                    {/* Right Instructor — Timothy Brinkley */}
                    <div className="flex flex-col items-center text-center">
                      <WavyCursiveSignature name="Timothy Brinkley" variant="timothy" />
                      <div className="-mt-1 h-[1.5px] w-56 bg-gradient-to-r from-transparent via-amber-800/75 to-transparent" />
                      <p className="font-diploma-display mt-2.5 text-sm font-extrabold tracking-wide text-[#0c1d3d]">
                        Timothy Brinkley
                      </p>
                      <p className="font-diploma-serif text-sm font-semibold italic text-slate-600">
                        Instructor · CBIS 15 Information Networking
                      </p>
                      <p className="font-diploma-display mt-0.5 text-[10px] tracking-[0.14em] text-amber-900/75 uppercase">
                        Barstow Community College
                      </p>
                    </div>
                  </div>
                </div>

                {/* Footer Verification Seal Line */}
                <div className="flex flex-col items-start justify-between gap-2 border-t border-amber-800/25 pt-3.5 text-[11px] text-slate-600 sm:flex-row sm:items-center">
                  <span className="font-diploma-serif text-xs font-semibold italic text-slate-700">
                    Barstow Community College · CBIS 15 (Information Networking) · Cisco Packet Tracer &amp; CompTIA
                    Network+ Chapter 18
                  </span>
                  <span className="font-mono text-[11px] font-bold text-[#0c1d3d]">
                    Verified Record: {cert.verificationId}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
