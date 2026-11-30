import { useState } from 'react';
import { Award, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useLabProgress, type ActiveView } from '../../context/LabProgressContext';
import { TICKET_LEVELS } from '../../data/curriculum';
import { LeftTicketPanel } from './LeftTicketPanel';
import { CenterChatPanel } from './CenterChatPanel';
import { RightVerificationPanel } from './RightVerificationPanel';
import { LightboxModal } from '../common/LightboxModal';

interface TicketWorkspaceProps {
  levelId: 1 | 2 | 3 | 4 | 5;
}

export function TicketWorkspace({ levelId }: TicketWorkspaceProps) {
  const { record, referenceScreens, setActiveView, isCertificateUnlocked } = useLabProgress();
  const [lightbox, setLightbox] = useState<{ url: string; title: string; caption?: string } | null>(
    null
  );

  if (!record) return null;

  const spec = TICKET_LEVELS.find((l) => l.levelId === levelId)!;
  const progress = record.levels[levelId];
  const screen0 = referenceScreens.find((s) => s.screenIndex === 0);

  const nextView: ActiveView =
    levelId < 5 ? (`level${levelId + 1}` as ActiveView) : 'certificate';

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

          <button
            type="button"
            id={`advance-from-level-${levelId}-btn`}
            onClick={() => setActiveView(nextView)}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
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
      )}

      {/* 3-Panel Enterprise Help Desk Workspace */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
        {/* Left Panel: Ticket + Lammle Field Guide */}
        <div className="lg:col-span-3">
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
        <div className="lg:col-span-5">
          <CenterChatPanel spec={spec} progress={progress} />
        </div>

        {/* Right Panel: Vision Verification + Level 4 Docs / Level 5 Escalation */}
        <div className="lg:col-span-4">
          <RightVerificationPanel
            spec={spec}
            progress={progress}
            onInspectImage={(url, title) => setLightbox({ url, title })}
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
