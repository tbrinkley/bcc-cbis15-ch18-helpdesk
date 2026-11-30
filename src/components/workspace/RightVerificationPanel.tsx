import React, { useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Loader2,
  AlertTriangle,
  FileText,
  Send,
  ShieldAlert,
  ZoomIn,
  XCircle,
  Smartphone,
} from 'lucide-react';
import type { TicketLevelProgress, TicketLevelSpec } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useLabProgress } from '../../context/LabProgressContext';
import { ScreenshotDropPasteZone } from '../common/ScreenshotDropPasteZone';
import { ReadAloudButton } from '../common/ReadAloudButton';
import {
  gradeLevel4Documentation,
  gradeLevel5Escalation,
} from '../../services/aiService';

interface RightVerificationPanelProps {
  spec: TicketLevelSpec;
  progress: TicketLevelProgress;
  uploading: boolean;
  scanStatus: string;
  uploadErr: string | null;
  onSubmitScreenshotFile: (file: File) => void | Promise<void>;
  onUploadError: (msg: string | null) => void;
  onInspectImage: (url: string, title: string) => void;
  onJumpToPocketLab?: () => void;
}

export function RightVerificationPanel({
  spec,
  progress,
  uploading,
  scanStatus,
  uploadErr,
  onSubmitScreenshotFile,
  onUploadError,
  onInspectImage,
  onJumpToPocketLab,
}: RightVerificationPanelProps) {
  const { user } = useAuth();
  const {
    deviceMode,
    saveLevel4DocResult,
    saveLevel5EscalationResult,
    recordLevel5TrapClick,
  } = useLabProgress();

  const draftKey = user ? `bcc_cbis15_form_drafts_${user.uid}` : null;

  const readDrafts = () => {
    if (!draftKey) return {} as Record<string, string>;
    try {
      return JSON.parse(localStorage.getItem(draftKey) || '{}') as Record<string, string>;
    } catch {
      return {};
    }
  };

  // Level 4 Step 7 Change Documentation Form state (backed by local draft)
  const [rootCause, setRootCause] = useState(
    () => progress.level4Doc?.rootCause || readDrafts().l4_rootCause || ''
  );
  const [exactFix, setExactFix] = useState(
    () => progress.level4Doc?.exactFix || readDrafts().l4_exactFix || ''
  );
  const [verificationTest, setVerificationTest] = useState(
    () => progress.level4Doc?.verificationTest || readDrafts().l4_verificationTest || ''
  );
  const [preventiveMeasure, setPreventiveMeasure] = useState(
    () => progress.level4Doc?.preventiveMeasure || readDrafts().l4_preventiveMeasure || ''
  );
  const [gradingDoc, setGradingDoc] = useState(false);

  // Level 5 Escalation Form & Trap Coaching state (backed by local draft)
  const [problemSummary, setProblemSummary] = useState(
    () => progress.level5Escalation?.problemSummary || readDrafts().l5_problemSummary || ''
  );
  const [diagnosticFindings, setDiagnosticFindings] = useState(
    () => progress.level5Escalation?.diagnosticFindings || readDrafts().l5_diagnosticFindings || ''
  );
  const [verifiedWorking, setVerifiedWorking] = useState(
    () => progress.level5Escalation?.verifiedWorking || readDrafts().l5_verifiedWorking || ''
  );
  const [requestedAction, setRequestedAction] = useState(
    () => progress.level5Escalation?.requestedAction || readDrafts().l5_requestedAction || ''
  );
  const [gradingEsc, setGradingEsc] = useState(false);
  const [trapModalMessage, setTrapModalMessage] = useState<string | null>(null);

  useEffect(() => {
    setTrapModalMessage(null);
    const drafts = readDrafts();
    if (spec.levelId === 4) {
      setRootCause(progress.level4Doc?.rootCause || drafts.l4_rootCause || '');
      setExactFix(progress.level4Doc?.exactFix || drafts.l4_exactFix || '');
      setVerificationTest(progress.level4Doc?.verificationTest || drafts.l4_verificationTest || '');
      setPreventiveMeasure(progress.level4Doc?.preventiveMeasure || drafts.l4_preventiveMeasure || '');
    }
    if (spec.levelId === 5) {
      setProblemSummary(progress.level5Escalation?.problemSummary || drafts.l5_problemSummary || '');
      setDiagnosticFindings(
        progress.level5Escalation?.diagnosticFindings || drafts.l5_diagnosticFindings || ''
      );
      setVerifiedWorking(progress.level5Escalation?.verifiedWorking || drafts.l5_verifiedWorking || '');
      setRequestedAction(progress.level5Escalation?.requestedAction || drafts.l5_requestedAction || '');
    }
  }, [spec.levelId, progress.level4Doc, progress.level5Escalation]);

  // Persist form drafts continuously so refreshing mid-sentence keeps student typing
  useEffect(() => {
    if (!draftKey) return;
    try {
      const next = {
        ...readDrafts(),
        l4_rootCause: rootCause,
        l4_exactFix: exactFix,
        l4_verificationTest: verificationTest,
        l4_preventiveMeasure: preventiveMeasure,
        l5_problemSummary: problemSummary,
        l5_diagnosticFindings: diagnosticFindings,
        l5_verifiedWorking: verifiedWorking,
        l5_requestedAction: requestedAction,
      };
      localStorage.setItem(draftKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, [
    draftKey,
    rootCause,
    exactFix,
    verificationTest,
    preventiveMeasure,
    problemSummary,
    diagnosticFindings,
    verifiedWorking,
    requestedAction,
  ]);

  if (!user) return null;

  const handleSubmitLevel4Doc = async (e: React.FormEvent) => {
    e.preventDefault();
    setGradingDoc(true);
    try {
      const result = await gradeLevel4Documentation({
        rootCause,
        exactFix,
        verificationTest,
        preventiveMeasure,
      });

      await saveLevel4DocResult({
        rootCause,
        exactFix,
        verificationTest,
        preventiveMeasure,
        submittedAt: new Date().toISOString(),
        passed: result.passed,
        aiScore: result.score,
        aiFeedback: result.feedback,
        fieldFeedback: result.fieldFeedback,
      });
    } finally {
      setGradingDoc(false);
    }
  };

  const handleSubmitLevel5Escalation = async (e: React.FormEvent) => {
    e.preventDefault();
    setGradingEsc(true);
    try {
      const result = await gradeLevel5Escalation({
        problemSummary,
        diagnosticFindings,
        verifiedWorking,
        requestedAction,
      });

      await saveLevel5EscalationResult({
        problemSummary,
        diagnosticFindings,
        verifiedWorking,
        requestedAction,
        submittedAt: new Date().toISOString(),
        passed: result.passed,
        aiScore: result.score,
        aiFeedback: result.feedback,
        strengths: result.strengths,
        improvements: result.improvements,
        localTrapTriggeredCount: progress.level5Escalation?.localTrapTriggeredCount || 0,
      });
    } finally {
      setGradingEsc(false);
    }
  };

  const handleLocalTrapClick = async () => {
    await recordLevel5TrapClick();
    setTrapModalMessage(
      'Hold on! Per CompTIA Network+ Step 3 & Step 5 (Todd Lammle Ch. 18), you MUST NOT mark an enterprise WAN routing outage "Solved Locally." Branch Router has no route to District HQ (10.50.0.0/24), and Tier-1 Help Desk lacks WAN routing authorization—making unauthorized local router edits violates change control and can break campus-to-district VPNs. Instead, prove the missing route via `show ip route` or `tracert 10.50.0.10` and submit a clean Escalation Handoff to the Router Group!'
    );
  };

  const totalDeductions = progress.unlockedHints.reduce((s, h) => s + h.pointDeduction, 0);

  return (
    <aside className="flex flex-col gap-4">
      {/* Live Ticket Scoring Mini-Ledger */}
      <div className="noc-panel rounded-xl p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold tracking-wider text-slate-600 uppercase dark:text-slate-300">
            Ticket Score (18 pts)
          </h2>
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm font-extrabold text-sky-700 dark:text-sky-400">
              {progress.totalLevelScore.toFixed(1)} / 18
            </span>
            <ReadAloudButton
              id={`ticket-score-${spec.levelId}`}
              compact
              label={`Level ${spec.levelId} Ticket Score`}
              text={`Level ${spec.levelId} Ticket Score: ${progress.totalLevelScore.toFixed(
                1
              )} out of 18 points. Vision Proof: ${progress.screenshotScore} of 10. User Interview: ${progress.interviewScore.toFixed(
                1
              )} of 4. Mastery: ${progress.masteryScore.toFixed(1)} of 4.${
                totalDeductions > 0
                  ? ` Active Mentor Hint Deductions: minus ${totalDeductions.toFixed(1)} points.`
                  : ''
              }`}
            />
          </div>
        </div>
        <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-900/60">
            <p className="text-[10px] font-medium text-slate-500">Vision Proof</p>
            <p className="font-mono text-xs font-bold text-slate-900 dark:text-white">
              {progress.screenshotScore}/10
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-900/60">
            <p className="text-[10px] font-medium text-slate-500">Interview</p>
            <p className="font-mono text-xs font-bold text-slate-900 dark:text-white">
              {progress.interviewScore.toFixed(1)}/4
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-900/60">
            <p className="text-[10px] font-medium text-slate-500">Mastery</p>
            <p className="font-mono text-xs font-bold text-slate-900 dark:text-white">
              {progress.masteryScore.toFixed(1)}/4
            </p>
          </div>
        </div>
        {totalDeductions > 0 && (
          <p className="mt-2 text-center font-mono text-[10px] text-amber-600 dark:text-amber-400">
            Active Mentor Hint Deductions: -{totalDeductions.toFixed(1)} pt applied to Mastery
          </p>
        )}
      </div>

      {/* Vision Pass Check — Screenshot Verification */}
      <div className="noc-panel rounded-xl p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-700 uppercase dark:text-slate-200">
            <Camera className="h-3.5 w-3.5 text-sky-500" />
            {spec.requiresEscalation ? 'Escalation Evidence Proof' : 'Fix Verification Screenshot'}
          </h2>
          <div className="flex items-center gap-1.5">
            {progress.screenshotSubmission?.passed && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                <CheckCircle2 className="h-3 w-3" />
                +10 pts
              </span>
            )}
            <ReadAloudButton
              id={`vision-check-prompt-${spec.levelId}`}
              compact
              label={`Level ${spec.levelId} Vision Pass Check requirements`}
              text={`${
                spec.requiresEscalation ? 'Escalation Evidence Proof' : 'Fix Verification Screenshot'
              }. Vision Pass Check: ${spec.visionCheckSummary}`}
            />
          </div>
        </div>

        <p className="mt-2 rounded-lg border border-sky-200/80 bg-sky-50/70 p-2.5 text-[11px] leading-relaxed text-sky-950 dark:border-sky-900/60 dark:bg-sky-950/25 dark:text-sky-200">
          <strong className="font-bold">Vision Pass Check: </strong>
          {spec.visionCheckSummary.split(/(`[^`]+`)/g).map((part, i) =>
            part.startsWith('`') && part.endsWith('`') ? (
              <code
                key={i}
                className="rounded bg-sky-200/60 px-1 py-0.5 font-mono text-[10px] font-semibold text-sky-950 dark:bg-sky-900/70 dark:text-sky-200"
              >
                {part.slice(1, -1)}
              </code>
            ) : (
              <React.Fragment key={i}>{part}</React.Fragment>
            )
          )}
        </p>

        {deviceMode === 'mobile' && onJumpToPocketLab && (
          <button
            type="button"
            onClick={onJumpToPocketLab}
            className="mt-2.5 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-900 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
          >
            <Smartphone className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            Capture Directly from Mobile Pocket Lab
          </button>
        )}

        <div className="mt-3">
          <ScreenshotDropPasteZone
            inputId={`ticket-screenshot-upload-${spec.levelId}`}
            busy={uploading}
            busyLabel={scanStatus}
            defaultFilePrefix={`level-${spec.levelId}-proof`}
            onImageFile={onSubmitScreenshotFile}
            onError={(msg) => onUploadError(msg)}
          />
        </div>

        {uploadErr && (
          <div className="mt-2.5 flex items-start gap-1.5 rounded-lg border border-red-300 bg-red-50 p-2.5 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{uploadErr}</span>
          </div>
        )}

        {progress.screenshotSubmission && (
          <div
            className={`mt-3 rounded-xl border p-3 text-xs ${
              progress.screenshotSubmission.passed
                ? 'border-emerald-300 bg-emerald-50/75 text-emerald-950 dark:border-emerald-800/70 dark:bg-emerald-950/30 dark:text-emerald-200'
                : 'border-amber-300 bg-amber-50/75 text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/30 dark:text-amber-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold">
                {progress.screenshotSubmission.passed ? 'Vision Grader: PASS' : 'Vision Grader: RETRY'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onInspectImage(
                      progress.screenshotSubmission!.imageDataUrl,
                      `Level ${spec.levelId} Verification Proof (${progress.screenshotSubmission!.fileName})`
                    )
                  }
                  className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold underline"
                >
                  <ZoomIn className="h-3 w-3" />
                  Inspect
                </button>
                <ReadAloudButton
                  id={`vision-result-${spec.levelId}`}
                  compact
                  label={`Level ${spec.levelId} Vision Grader Result`}
                  text={`${
                    progress.screenshotSubmission.passed ? 'Vision Grader Passed.' : 'Vision Grader Retry needed.'
                  } ${progress.screenshotSubmission.feedback} ${progress.screenshotSubmission.detectedEvidence.join('. ')}`}
                />
              </div>
            </div>
            <p className="mt-1 leading-relaxed">{progress.screenshotSubmission.feedback}</p>
            {progress.screenshotSubmission.detectedEvidence.length > 0 && (
              <ul className="mt-2 space-y-1 text-[11px] opacity-90">
                {progress.screenshotSubmission.detectedEvidence.map((ev, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
                    <span>{ev}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* LEVEL 4 REQUIRED FORM: CompTIA Step 7 Change Documentation */}
      {spec.requiresStep7Doc && (
        <div className="noc-panel rounded-xl p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-700 uppercase dark:text-slate-200">
              <FileText className="h-3.5 w-3.5 text-amber-500" />
              Step 7 Change Documentation (Required)
            </h2>
            <div className="flex items-center gap-1.5">
              {progress.level4Doc?.passed && (
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                  {progress.level4Doc.aiScore}/4 pts
                </span>
              )}
              <ReadAloudButton
                id="level4-step7-form"
                compact
                label="Level 4 Step 7 Change Documentation Form instructions"
                text="Step 7 Change Documentation Required. Complete all four fields: 1. Root Cause: which device, service, and misconfigured value caused cross-subnet failure. 2. Exact Fix Applied: detail the DHCP pool setting updated, saved, and lease renewal action. 3. Verification Test: which commands confirmed full functionality, such as ipconfig gateway and cross-VLAN ping. 4. Preventive Measure: how IT will prevent DHCP scope misconfigurations in the future."
              />
            </div>
          </div>

          <form onSubmit={handleSubmitLevel4Doc} className="mt-3 space-y-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                1. Root Cause
              </label>
              <textarea
                rows={2}
                required
                value={rootCause}
                onChange={(e) => setRootCause(e.target.value)}
                placeholder="Which device, service, and misconfigured value caused cross-subnet failure?"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                2. Exact Fix Applied
              </label>
              <textarea
                rows={2}
                required
                value={exactFix}
                onChange={(e) => setExactFix(e.target.value)}
                placeholder="Detail the exact DHCP pool setting updated, saved, and lease renewal action..."
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                3. Verification Test (Step 6)
              </label>
              <textarea
                rows={2}
                required
                value={verificationTest}
                onChange={(e) => setVerificationTest(e.target.value)}
                placeholder="Which commands confirmed full functionality (ipconfig gateway & cross-VLAN ping)?"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                4. Preventive Measure
              </label>
              <textarea
                rows={2}
                required
                value={preventiveMeasure}
                onChange={(e) => setPreventiveMeasure(e.target.value)}
                placeholder="How will IT prevent DHCP scope misconfigurations in the future?"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <button
              type="submit"
              id="submit-level4-doc-btn"
              disabled={gradingDoc}
              className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-sky-700 disabled:opacity-50"
            >
              {gradingDoc ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              {gradingDoc ? 'AI Grading Step 7 Documentation...' : 'Submit Step 7 Documentation for AI Review'}
            </button>
          </form>

          {progress.level4Doc?.aiFeedback && (
            <div
              className={`mt-3 rounded-lg border p-3 text-xs ${
                progress.level4Doc.passed
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/35 dark:text-emerald-200'
                  : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/35 dark:text-amber-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold">
                  AI Documentation Grade: {progress.level4Doc.aiScore}/4.0 ({progress.level4Doc.passed ? 'PASSED' : 'REVISE'})
                </p>
                <ReadAloudButton
                  id="level4-doc-feedback"
                  compact
                  label="AI Step 7 Documentation Grade feedback"
                  text={`AI Documentation Grade: ${progress.level4Doc.aiScore} out of 4, ${
                    progress.level4Doc.passed ? 'Passed' : 'Revise'
                  }. ${progress.level4Doc.aiFeedback}`}
                />
              </div>
              <p className="mt-1 leading-relaxed">{progress.level4Doc.aiFeedback}</p>
            </div>
          )}
        </div>
      )}

      {/* LEVEL 5 REQUIRED ESCALATION + TRAP BUTTON */}
      {spec.requiresEscalation && (
        <div className="noc-panel rounded-xl p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-700 uppercase dark:text-slate-200">
              <ShieldAlert className="h-3.5 w-3.5 text-red-500" />
              Resolution Action (Tier-1 Decision)
            </h2>
            <div className="flex items-center gap-1.5">
              {progress.level5Escalation?.passed && (
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                  Escalated ({progress.level5Escalation.aiScore}/4)
                </span>
              )}
              <ReadAloudButton
                id="level5-escalation-panel"
                compact
                label="Level 5 Tier-1 Escalation instructions"
                text="Resolution Action, Tier-1 Decision. Can Tier-1 Help Desk resolve this outage locally, or must it be handed off to the District Router Group? To escalate, complete all four handoff fields: 1. Problem Summary and Scope. 2. Diagnostic Findings from show ip route or tracert. 3. Local Systems Verified Healthy. 4. Reason for Escalation and Requested Action."
              />
            </div>
          </div>

          {/* Trap Button: Mark Solved Locally */}
          <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/50">
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Can Tier-1 Help Desk resolve this outage locally, or must it be handed off to the District Router Group?
            </p>
            <button
              type="button"
              id="level5-trap-local-btn"
              onClick={handleLocalTrapClick}
              className="mt-2 flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-red-400 hover:bg-red-50 hover:text-red-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-red-800 dark:hover:bg-red-950/40 dark:hover:text-red-300"
            >
              <XCircle className="h-3.5 w-3.5" />
              Mark Solved Locally
            </button>
          </div>

          {trapModalMessage && (
            <div className="animate-fade-slide mt-3 rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-950 dark:border-red-800/80 dark:bg-red-950/40 dark:text-red-200">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 font-bold text-red-800 dark:text-red-300">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  Tier-1 Escalation Coaching Alert!
                </p>
                <ReadAloudButton
                  id="level5-trap-alert"
                  compact
                  label="Tier-1 Escalation Coaching Alert"
                  text={`Tier-1 Escalation Coaching Alert! ${trapModalMessage}`}
                />
              </div>
              <p className="mt-1.5 leading-relaxed">
                {trapModalMessage.split(/(`[^`]+`)/g).map((part, i) =>
                  part.startsWith('`') && part.endsWith('`') ? (
                    <code
                      key={i}
                      className="rounded bg-red-200/70 px-1 py-0.5 font-mono text-[10px] font-semibold dark:bg-red-900/60"
                    >
                      {part.slice(1, -1)}
                    </code>
                  ) : (
                    <React.Fragment key={i}>{part}</React.Fragment>
                  )
                )}
              </p>
            </div>
          )}

          {/* Escalate to Router Group Form */}
          <form onSubmit={handleSubmitLevel5Escalation} className="mt-3 space-y-2.5 border-t border-slate-200 pt-3 dark:border-slate-800">
            <p className="text-xs font-bold text-slate-900 dark:text-white">
              Escalate to District Router Group — Handoff Summary
            </p>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                1. Problem Summary &amp; Scope
              </label>
              <textarea
                rows={2}
                required
                value={problemSummary}
                onChange={(e) => setProblemSummary(e.target.value)}
                placeholder="Who is affected and which District HQ IP/subnet is unreachable?"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                2. Diagnostic Findings (<code className="font-mono text-[10px]">show ip route</code> /{' '}
                <code className="font-mono text-[10px]">tracert</code>)
              </label>
              <textarea
                rows={2}
                required
                value={diagnosticFindings}
                onChange={(e) => setDiagnosticFindings(e.target.value)}
                placeholder="What did Branch Router show ip route and Admin PC tracert 10.50.0.10 prove?"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                3. Local Systems Verified Healthy
              </label>
              <textarea
                rows={2}
                required
                value={verifiedWorking}
                onChange={(e) => setVerifiedWorking(e.target.value)}
                placeholder="List local devices/IPs confirmed working so Tier-2 does not repeat basic checks..."
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                4. Reason for Escalation &amp; Requested Action
              </label>
              <textarea
                rows={2}
                required
                value={requestedAction}
                onChange={(e) => setRequestedAction(e.target.value)}
                placeholder="Why is this outside Tier-1 authority and what should the Router Group provision?"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <button
              type="submit"
              id="submit-level5-escalate-btn"
              disabled={gradingEsc}
              className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
            >
              {gradingEsc ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldAlert className="h-3.5 w-3.5" />}
              {gradingEsc ? 'Grading Escalation Handoff...' : 'Escalate to Router Group'}
            </button>
          </form>

          {progress.level5Escalation?.aiFeedback && (
            <div
              className={`mt-3 rounded-lg border p-3 text-xs ${
                progress.level5Escalation.passed
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/35 dark:text-emerald-200'
                  : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/35 dark:text-amber-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold">
                  Router Group Handoff Grade: {progress.level5Escalation.aiScore}/4.0 (
                  {progress.level5Escalation.passed ? 'ACCEPTED' : 'NEEDS DETAIL'})
                </p>
                <ReadAloudButton
                  id="level5-esc-feedback"
                  compact
                  label="Router Group Handoff Grade feedback"
                  text={`Router Group Handoff Grade: ${progress.level5Escalation.aiScore} out of 4, ${
                    progress.level5Escalation.passed ? 'Accepted' : 'Needs detail'
                  }. ${progress.level5Escalation.aiFeedback}`}
                />
              </div>
              <p className="mt-1 leading-relaxed">{progress.level5Escalation.aiFeedback}</p>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
