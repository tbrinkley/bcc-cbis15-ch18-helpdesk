import { useState } from 'react';
import {
  X,
  Clock,
  Award,
  MessageSquare,
  Camera,
  FileText,
  ShieldAlert,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import type { StudentLabRecord } from '../../types';
import { formatDateTimeReadable, formatDurationHMS } from '../../services/sessionTimer';
import { TICKET_LEVELS } from '../../data/curriculum';
import { LightboxModal } from '../common/LightboxModal';

interface StudentDetailModalProps {
  student: StudentLabRecord | null;
  onClose: () => void;
}

export function StudentDetailModal({ student, onClose }: StudentDetailModalProps) {
  const [selectedLevel, setSelectedLevel] = useState<0 | 1 | 2 | 3 | 4 | 5>(4);
  const [lightbox, setLightbox] = useState<{ url: string; title: string } | null>(null);

  if (!student) return null;

  const activeTicket = selectedLevel > 0 ? student.levels[selectedLevel as 1 | 2 | 3 | 4 | 5] : null;
  const activeSpec =
    selectedLevel > 0 ? TICKET_LEVELS.find((t) => t.levelId === selectedLevel) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-xs sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Audit record for ${student.fullName}`}
    >
      <div
        className="noc-panel flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                {student.fullName}
              </h2>
              <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {student.studentId}
              </span>
              <span className="rounded bg-sky-100 px-2 py-0.5 font-mono text-xs font-bold text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
                {student.totalScore.toFixed(1)} / 100 pts
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {student.email} · Started {formatDateTimeReadable(student.firstStartedAt)} · Active Time:{' '}
              <strong className="font-mono">{formatDurationHMS(student.accumulatedSeconds)}</strong>
              {student.certificate && (
                <>
                  {' '}
                  · Cert ID:{' '}
                  <strong className="font-mono text-emerald-700 dark:text-emerald-400">
                    {student.certificate.verificationId}
                  </strong>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Close audit viewer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Level Selector Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-200 bg-slate-50 px-5 py-2.5 dark:border-slate-800 dark:bg-slate-900/60">
          {([0, 1, 2, 3, 4, 5] as const).map((lvl) => {
            const done = lvl === 0 ? student.level0.completed : student.levels[lvl].completed;
            const pts =
              lvl === 0
                ? `${student.level0.score}/10`
                : `${student.levels[lvl].totalLevelScore.toFixed(1)}/18`;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => setSelectedLevel(lvl)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  selectedLevel === lvl
                    ? 'bg-sky-600 text-white'
                    : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {done && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                <span>{lvl === 0 ? 'Level 0' : `Level ${lvl}`}</span>
                <span className="font-mono text-[10px] opacity-80">({pts})</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {selectedLevel === 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((stId) => {
                const st = student.level0.stations[stId];
                return (
                  <div
                    key={stId}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/50"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-sky-700 dark:text-sky-400">
                        Station 0.{stId}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          st?.completed
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {st?.completed ? 'Confirmed' : 'Pending'}
                      </span>
                    </div>
                    {st?.submission?.imageDataUrl ? (
                      <button
                        type="button"
                        onClick={() =>
                          setLightbox({
                            url: st.submission!.imageDataUrl,
                            title: `${student.fullName} — Station 0.${stId}`,
                          })
                        }
                        className="mt-2 block w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-950 dark:border-slate-700"
                      >
                        <img
                          src={st.submission.imageDataUrl}
                          alt={`Station 0.${stId}`}
                          className="h-28 w-full object-contain"
                        />
                      </button>
                    ) : (
                      <p className="mt-3 text-xs text-slate-500">No screenshot submitted yet.</p>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            activeTicket &&
            activeSpec && (
              <div className="grid gap-5 lg:grid-cols-12">
                {/* Left: Chat Transcripts & Hint Logs */}
                <div className="space-y-4 lg:col-span-7">
                  {/* Help Desk Transcript */}
                  <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                    <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-600 uppercase dark:text-slate-300">
                      <MessageSquare className="h-3.5 w-3.5 text-sky-500" />
                      Help Desk User Transcript ({activeSpec.callerName}) — Interview:{' '}
                      {activeTicket.interviewScore}/4
                    </h3>
                    <div className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1">
                      {activeTicket.helpDeskChat.map((m) => (
                        <div
                          key={m.id}
                          className={`rounded-lg p-2.5 text-xs ${
                            m.sender === 'student'
                              ? 'bg-sky-50 text-sky-950 dark:bg-sky-950/35 dark:text-sky-100'
                              : 'bg-slate-50 text-slate-700 dark:bg-slate-900/70 dark:text-slate-300'
                          }`}
                        >
                          <span className="font-bold">
                            {m.sender === 'student' ? student.fullName : activeSpec.callerName}:{' '}
                          </span>
                          {m.text}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Hint Usage & Mentor Audit */}
                  <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                    <div className="flex items-center justify-between">
                      <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-600 uppercase dark:text-slate-300">
                        <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                        Hint Usage &amp; Mentor Log ({activeTicket.unlockedHints.length} unlocked)
                      </h3>
                      <span className="font-mono text-[11px] text-amber-600 dark:text-amber-400">
                        Anti-Spoiler Triggers: {activeTicket.spoilerBlocksCount || 0}
                      </span>
                    </div>

                    {activeTicket.unlockedHints.length === 0 ? (
                      <p className="mt-2 text-xs text-slate-500">
                        Student solved this level without unlocking any Mentor hint tiers.
                      </p>
                    ) : (
                      <div className="mt-2.5 space-y-2">
                        {activeTicket.unlockedHints.map((h) => (
                          <div
                            key={h.tier}
                            className="rounded-lg border border-amber-200/70 bg-amber-50/50 p-2.5 text-xs dark:border-amber-900/50 dark:bg-amber-950/20"
                          >
                            <div className="flex items-center justify-between font-bold">
                              <span>Tier {h.tier}</span>
                              <span className="font-mono text-amber-700 dark:text-amber-400">
                                -{h.pointDeduction.toFixed(1)} pt
                              </span>
                            </div>
                            {h.studentReflection && (
                              <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                                <strong>What they tried:</strong> {h.studentReflection}
                              </p>
                            )}
                            {h.pastedDiagnosticOutput && (
                              <pre className="mt-1 overflow-x-auto rounded bg-slate-900 p-2 font-mono text-[10px] text-slate-100">
                                {h.pastedDiagnosticOutput}
                              </pre>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right: Screenshot Proof + Level 4 Docs / Level 5 Escalation */}
                <div className="space-y-4 lg:col-span-5">
                  <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                    <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-600 uppercase dark:text-slate-300">
                      <Camera className="h-3.5 w-3.5 text-sky-500" />
                      Screenshot Proof ({activeTicket.screenshotScore}/10)
                    </h3>
                    {activeTicket.screenshotSubmission ? (
                      <div className="mt-2.5 space-y-2">
                        <button
                          type="button"
                          onClick={() =>
                            setLightbox({
                              url: activeTicket.screenshotSubmission!.imageDataUrl,
                              title: `${student.fullName} — Level ${selectedLevel} Proof`,
                            })
                          }
                          className="block w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-950 dark:border-slate-700"
                        >
                          <img
                            src={activeTicket.screenshotSubmission.imageDataUrl}
                            alt={`Level ${selectedLevel} proof`}
                            className="max-h-44 w-full object-contain"
                          />
                        </button>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          {activeTicket.screenshotSubmission.feedback}
                        </p>
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-slate-500">No screenshot uploaded yet.</p>
                    )}
                  </div>

                  {/* Level 4 Step 7 Documentation Viewer */}
                  {selectedLevel === 4 && activeTicket.level4Doc && (
                    <div className="rounded-xl border border-slate-200 p-4 text-xs dark:border-slate-800">
                      <h3 className="flex items-center gap-1.5 font-bold tracking-wider text-slate-600 uppercase dark:text-slate-300">
                        <FileText className="h-3.5 w-3.5 text-amber-500" />
                        Level 4 Step 7 Documentation ({activeTicket.level4Doc.aiScore ?? '—'}/4)
                      </h3>
                      <dl className="mt-2.5 space-y-2">
                        <div>
                          <dt className="font-bold text-slate-700 dark:text-slate-200">Root Cause:</dt>
                          <dd className="text-slate-600 dark:text-slate-400">
                            {activeTicket.level4Doc.rootCause || '—'}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-bold text-slate-700 dark:text-slate-200">Exact Fix:</dt>
                          <dd className="text-slate-600 dark:text-slate-400">
                            {activeTicket.level4Doc.exactFix || '—'}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-bold text-slate-700 dark:text-slate-200">Verification:</dt>
                          <dd className="text-slate-600 dark:text-slate-400">
                            {activeTicket.level4Doc.verificationTest || '—'}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-bold text-slate-700 dark:text-slate-200">Preventive Measure:</dt>
                          <dd className="text-slate-600 dark:text-slate-400">
                            {activeTicket.level4Doc.preventiveMeasure || '—'}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  )}

                  {/* Level 5 Escalation Viewer */}
                  {selectedLevel === 5 && activeTicket.level5Escalation && (
                    <div className="rounded-xl border border-slate-200 p-4 text-xs dark:border-slate-800">
                      <div className="flex items-center justify-between">
                        <h3 className="flex items-center gap-1.5 font-bold tracking-wider text-slate-600 uppercase dark:text-slate-300">
                          <ShieldAlert className="h-3.5 w-3.5 text-red-500" />
                          Level 5 Escalation ({activeTicket.level5Escalation.aiScore ?? '—'}/4)
                        </h3>
                        <span className="font-mono text-[10px] text-amber-600 dark:text-amber-400">
                          Trap Clicks: {activeTicket.level5Escalation.localTrapTriggeredCount || 0}
                        </span>
                      </div>
                      <dl className="mt-2.5 space-y-2">
                        <div>
                          <dt className="font-bold text-slate-700 dark:text-slate-200">Summary &amp; Scope:</dt>
                          <dd className="text-slate-600 dark:text-slate-400">
                            {activeTicket.level5Escalation.problemSummary || '—'}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-bold text-slate-700 dark:text-slate-200">Findings:</dt>
                          <dd className="text-slate-600 dark:text-slate-400">
                            {activeTicket.level5Escalation.diagnosticFindings || '—'}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-bold text-slate-700 dark:text-slate-200">Verified Working:</dt>
                          <dd className="text-slate-600 dark:text-slate-400">
                            {activeTicket.level5Escalation.verifiedWorking || '—'}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-bold text-slate-700 dark:text-slate-200">Requested Action:</dt>
                          <dd className="text-slate-600 dark:text-slate-400">
                            {activeTicket.level5Escalation.requestedAction || '—'}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  )}
                </div>
              </div>
            )
          )}

          {/* Certificate Qualitative Summary if issued */}
          {student.certificate && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 text-xs dark:border-emerald-900/60 dark:bg-emerald-950/20">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-bold text-emerald-900 dark:text-emerald-300">
                  <Award className="h-4 w-4" />
                  Certificate Issued — {student.certificate.qualitativeFeedback.headline}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-slate-600 dark:text-slate-400">
                  <Clock className="h-3.5 w-3.5" />
                  {formatDurationHMS(student.certificate.totalElapsedSeconds)}
                </span>
              </div>
              <p className="mt-1.5 text-slate-700 dark:text-slate-300">
                {student.certificate.qualitativeFeedback.strengthsSummary}
              </p>
            </div>
          )}
        </div>
      </div>

      <LightboxModal
        imageUrl={lightbox?.url || null}
        title={lightbox?.title}
        onClose={() => setLightbox(null)}
      />
    </div>
  );
}
