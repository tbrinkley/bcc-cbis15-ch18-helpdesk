import { useEffect, useState } from 'react';
import {
  Award,
  ArrowRight,
  CheckCircle2,
  FileText,
  MessageSquare,
  Cpu,
  Camera,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLabProgress, type ActiveView } from '../../context/LabProgressContext';
import { TICKET_LEVELS } from '../../data/curriculum';
import { LeftTicketPanel } from './LeftTicketPanel';
import { CenterChatPanel } from './CenterChatPanel';
import { RightVerificationPanel } from './RightVerificationPanel';
import { LightboxModal } from '../common/LightboxModal';
import { ReadAloudButton } from '../common/ReadAloudButton';
import { MobileNetworkSimulator } from '../mobile/MobileNetworkSimulator';
import {
  compressImageFile,
  readRawImageDataUrl,
  uploadStudentScreenshot,
} from '../../services/storageService';
import { gradeStudentScreenshot } from '../../services/aiService';

interface TicketWorkspaceProps {
  levelId: 1 | 2 | 3 | 4 | 5;
}

type MobileTab = 'ticket' | 'chat' | 'lab' | 'verify';

export function TicketWorkspace({ levelId }: TicketWorkspaceProps) {
  const { user } = useAuth();
  const {
    record,
    referenceScreens,
    deviceMode,
    setActiveView,
    isCertificateUnlocked,
    recordTicketScreenshot,
  } = useLabProgress();

  const [lightbox, setLightbox] = useState<{ url: string; title: string; caption?: string } | null>(
    null
  );
  const [mobileTab, setMobileTab] = useState<MobileTab>('ticket');
  const [uploading, setUploading] = useState(false);
  const [scanStatus, setScanStatus] = useState('Scanning Packet Tracer screenshot...');
  const [uploadErr, setUploadErr] = useState<string | null>(null);

  useEffect(() => {
    setUploadErr(null);
    setMobileTab('ticket');
  }, [levelId]);

  useEffect(() => {
    if (deviceMode === 'desktop' && mobileTab === 'lab') {
      setMobileTab('ticket');
    }
  }, [deviceMode, mobileTab]);

  if (!record || !user) return null;

  const spec = TICKET_LEVELS.find((l) => l.levelId === levelId)!;
  const progress = record.levels[levelId];
  const screen0 = referenceScreens.find((s) => s.screenIndex === 0);

  const nextView: ActiveView =
    levelId < 5 ? (`level${levelId + 1}` as ActiveView) : 'certificate';

  const handleTicketScreenshotFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setUploadErr('Please paste or select a PNG or JPG screenshot from Cisco Packet Tracer.');
      return;
    }

    setUploadErr(null);
    setUploading(true);
    setScanStatus('Preparing screenshot for Vision OCR scan...');
    try {
      // Collect perceptual hashes from all Level 0 stations and all OTHER ticket levels
      const existingFingerprints: Array<{ label: string; hash: string }> = [];
      for (let st = 1; st <= 6; st++) {
        const fp = record.level0.stations[st]?.submission?.imageFingerprint;
        if (fp) existingFingerprints.push({ label: `Station 0.${st}`, hash: fp });
      }
      ([1, 2, 3, 4, 5] as const).forEach((lvl) => {
        if (lvl === spec.levelId) return;
        const fp = record.levels[lvl]?.screenshotSubmission?.imageFingerprint;
        if (fp) existingFingerprints.push({ label: `Level ${lvl}`, hash: fp });
      });

      const [rawDataUrl, compressed] = await Promise.all([
        readRawImageDataUrl(file),
        compressImageFile(file),
      ]);
      const grade = await gradeStudentScreenshot({
        mode: 'ticket',
        levelId: spec.levelId,
        imageDataUrl: rawDataUrl,
        fileName: file.name,
        existingFingerprints,
        onProgress: (msg) => setScanStatus(msg),
      });

      const stored = await uploadStudentScreenshot(
        user.uid,
        `level-${spec.levelId}-proof`,
        compressed,
        file
      );

      await recordTicketScreenshot(spec.levelId, {
        imageDataUrl: stored.url,
        storagePath: stored.storagePath,
        fileName: file.name,
        uploadedAt: new Date().toISOString(),
        passed: grade.passed,
        score: grade.passed ? 10 : grade.score,
        feedback: grade.feedback,
        detectedEvidence: grade.detectedEvidence,
        imageFingerprint: grade.passed ? grade.imageFingerprint : undefined,
        aiSource: grade.aiSource,
      });
    } catch (err) {
      setUploadErr(err instanceof Error ? err.message : 'Screenshot verification failed.');
    } finally {
      setUploading(false);
    }
  };

  const mobileTabs: Array<{
    id: MobileTab;
    label: string;
    icon: typeof FileText;
    badge?: string;
    done?: boolean;
  }> = [
    { id: 'ticket', label: 'Ticket', icon: FileText },
    {
      id: 'chat',
      label: 'Chat',
      icon: MessageSquare,
      badge: `${progress.interviewScore.toFixed(0)}/4`,
      done: progress.interviewScore >= 4,
    },
    ...(deviceMode === 'mobile'
      ? [{ id: 'lab' as const, label: 'Pocket Lab', icon: Cpu, done: progress.screenshotSubmission?.passed }]
      : []),
    {
      id: 'verify',
      label: spec.requiresStep7Doc ? 'Verify & Doc' : spec.requiresEscalation ? 'Verify & Esc.' : 'Verify',
      icon: Camera,
      done: progress.completed,
    },
  ];

  return (
    <div className="mx-auto max-w-[1600px] space-y-4 px-3 py-4 sm:px-5">
      {/* Celebratory Level Complete Banner */}
      {progress.completed && (
        <div className="animate-fade-slide flex flex-col items-start justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 p-4 sm:flex-row sm:items-center dark:border-emerald-800/80 dark:bg-emerald-950/35">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h2 className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
                {spec.ticketNumber} Resolved — {progress.totalLevelScore.toFixed(1)} / 18 pts · &ldquo;{spec.badgeTitle}&rdquo; Badge Unlocked!
              </h2>
              <p className="mt-0.5 text-xs text-emerald-800/90 dark:text-emerald-300/85">
                Vision Proof: {progress.screenshotScore}/10 · User Interview: {progress.interviewScore.toFixed(1)}/4 ·
                Mastery &amp; Efficiency: {progress.masteryScore.toFixed(1)}/4
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ReadAloudButton
              id={`level-complete-banner-${levelId}`}
              compact
              label={`Level ${levelId} completion summary`}
              text={`Ticket ${spec.ticketNumber} Resolved! You scored ${progress.totalLevelScore.toFixed(
                1
              )} out of 18 points and unlocked the ${spec.badgeTitle} badge. Vision Proof: ${
                progress.screenshotScore
              } of 10. User Interview: ${progress.interviewScore.toFixed(1)} of 4. Mastery: ${progress.masteryScore.toFixed(
                1
              )} of 4.`}
            />
            <button
              type="button"
              id={`advance-from-level-${levelId}-btn`}
              onClick={() => setActiveView(nextView)}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
            >
              {levelId < 5 ? (
                <>
                  Open Level {levelId + 1} Ticket
                  <ArrowRight className="h-4 w-4" />
                </>
              ) : (
                <>
                  <Award className="h-4 w-4" />
                  {isCertificateUnlocked ? 'View Completion Certificate' : 'Finish Remaining Labs'}
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Mobile Workspace Segmented Tab Bar (< lg screens) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs lg:hidden dark:border-slate-800 dark:bg-[#121a24]">
        <div
          className={`grid gap-1.5 ${
            mobileTabs.length === 4 ? 'grid-cols-4' : 'grid-cols-3'
          }`}
          role="tablist"
          aria-label="Ticket workspace panels"
        >
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active = mobileTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`mobile-tab-${tab.id}`}
                aria-selected={active}
                onClick={() => setMobileTab(tab.id)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-1.5 py-1 text-[11px] font-bold transition ${
                  active
                    ? 'bg-sky-600 text-white shadow-xs'
                    : tab.done
                      ? 'border border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800/80 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center gap-1">
                  <Icon className="h-3.5 w-3.5" />
                  {tab.done && !active && <CheckCircle2 className="h-3 w-3 text-emerald-500" />}
                </div>
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Built-In Mobile Packet Tracer Pocket Lab (shown on Mobile tab === 'lab', or above grid on desktop when Mobile Mode toggled ON) */}
      {deviceMode === 'mobile' && (
        <div className={mobileTab === 'lab' ? 'block space-y-3' : 'hidden lg:block lg:space-y-3'}>
          <MobileNetworkSimulator
            context={{ kind: 'ticket', levelId }}
            busy={uploading}
            busyLabel={scanStatus}
            onCaptureScreenshot={handleTicketScreenshotFile}
          />

          {uploadErr && (
            <div className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{uploadErr}</span>
            </div>
          )}

          {progress.screenshotSubmission && (
            <div
              className={`rounded-xl border p-3.5 text-xs ${
                progress.screenshotSubmission.passed
                  ? 'border-emerald-300 bg-emerald-50/90 text-emerald-950 dark:border-emerald-800/70 dark:bg-emerald-950/35 dark:text-emerald-200'
                  : 'border-amber-300 bg-amber-50/90 text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/35 dark:text-amber-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold">
                  {progress.screenshotSubmission.passed
                    ? 'Vision Grader: PASS (+10 pts)'
                    : 'Vision Grader: RETRY — Keep Troubleshooting'}
                </span>
                <div className="flex items-center gap-2">
                  <ReadAloudButton
                    id={`mobile-sim-vision-result-${levelId}`}
                    compact
                    label="Pocket Lab Vision Grader result"
                    text={`${
                      progress.screenshotSubmission.passed ? 'Vision Grader Passed.' : 'Vision Grader Retry needed.'
                    } ${progress.screenshotSubmission.feedback}`}
                  />
                  {(spec.requiresStep7Doc || spec.requiresEscalation) &&
                    progress.screenshotSubmission.passed && (
                      <button
                        type="button"
                        onClick={() => setMobileTab('verify')}
                        className="rounded-lg bg-sky-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-sky-700 lg:hidden"
                      >
                        {spec.requiresStep7Doc ? 'Complete Step 7 Doc →' : 'Submit Escalation →'}
                      </button>
                    )}
                </div>
              </div>
              <p className="mt-1 leading-relaxed">{progress.screenshotSubmission.feedback}</p>
            </div>
          )}
        </div>
      )}

      {/* 3-Panel Enterprise Help Desk Workspace (Responsive tabs on mobile, 3-column grid on desktop) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
        {/* Left Panel: Ticket + Lammle Field Guide */}
        <div className={`${mobileTab === 'ticket' ? 'block' : 'hidden'} lg:col-span-3 lg:block`}>
          <LeftTicketPanel
            spec={spec}
            progress={progress}
            onOpenTopology={() => {
              if (screen0) {
                setLightbox({
                  url: screen0.imageUrl,
                  title: 'Screen 0 — BCC Branch Network Baseline Topology',
                  caption: 'Reference diagram from Week 10 - Ch18_BASELINE.pkt',
                });
              }
            }}
          />
        </div>

        {/* Center Panel: Help Desk User Chat + Socratic AI Mentor */}
        <div className={`${mobileTab === 'chat' ? 'block' : 'hidden'} lg:col-span-5 lg:block`}>
          <CenterChatPanel spec={spec} progress={progress} />
        </div>

        {/* Right Panel: Vision Verification + Level 4 Docs / Level 5 Escalation */}
        <div className={`${mobileTab === 'verify' ? 'block' : 'hidden'} lg:col-span-4 lg:block`}>
          <RightVerificationPanel
            spec={spec}
            progress={progress}
            uploading={uploading}
            scanStatus={scanStatus}
            uploadErr={uploadErr}
            onSubmitScreenshotFile={handleTicketScreenshotFile}
            onUploadError={setUploadErr}
            onInspectImage={(url, title) => setLightbox({ url, title })}
            onJumpToPocketLab={deviceMode === 'mobile' ? () => setMobileTab('lab') : undefined}
          />
        </div>
      </div>

      <LightboxModal
        imageUrl={lightbox?.url || null}
        title={lightbox?.title}
        caption={lightbox?.caption}
        onClose={() => setLightbox(null)}
      />
    </div>
  );
}
