import { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckSquare,
  Square,
  ChevronDown,
  ChevronUp,
  Clock,
  Map,
  Layers,
} from 'lucide-react';
import type { TicketLevelProgress, TicketLevelSpec } from '../../types';
import { COMPTIA_SEVEN_STEPS, TROUBLESHOOTING_APPROACHES } from '../../data/curriculum';
import { PktDownloadCard } from '../common/PktDownloadCard';
import { ReadAloudButton } from '../common/ReadAloudButton';
import { useLabProgress } from '../../context/LabProgressContext';

interface LeftTicketPanelProps {
  spec: TicketLevelSpec;
  progress: TicketLevelProgress;
  onOpenTopology: () => void;
}

export function LeftTicketPanel({ spec, progress, onOpenTopology }: LeftTicketPanelProps) {
  const { toggleCompTIAStepCheck, deviceMode } = useLabProgress();
  const [approachesOpen, setApproachesOpen] = useState(false);

  const priorityColors =
    spec.priority === 'P1 - Critical'
      ? 'bg-red-100 text-red-800 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-900/70'
      : 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900/70';

  const fieldGuideSpeech = `Todd Lammle Chapter 18 Field Guide for Level ${spec.levelId}. ${COMPTIA_SEVEN_STEPS.map(
    (s) => `Step ${s.step}: ${s.title}. ${s.summary}`
  ).join(' ')}`;

  return (
    <aside className="flex flex-col gap-4">
      {/* Incident Ticket Card */}
      <div className="noc-panel rounded-xl p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-sky-700 dark:text-sky-400">
              {spec.ticketNumber}
            </span>
            <span className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${priorityColors}`}>
              {spec.priority}
            </span>
          </div>
          <ReadAloudButton
            id={`ticket-card-${spec.levelId}`}
            compact
            label={`Level ${spec.levelId} Incident Ticket`}
            text={`Incident Ticket ${spec.ticketNumber}, Priority ${spec.priority}. Level ${spec.levelId}: ${spec.title}. ${spec.subtitle}. ${spec.ticketSummary} Caller: ${spec.callerName}, ${spec.callerRole}.`}
          />
        </div>

        <h1 className="mt-2 text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
          Level {spec.levelId}: {spec.title}
        </h1>
        <p className="mt-0.5 text-xs font-medium text-sky-700 dark:text-sky-400">
          {spec.subtitle}
        </p>

        <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          {spec.ticketSummary}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 font-medium dark:bg-slate-800">
            <Clock className="h-3 w-3" />
            {spec.estimatedMinutes}
          </span>
          <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 font-medium dark:bg-slate-800">
            <AlertCircle className="h-3 w-3 text-sky-500" />
            {spec.lammleStepsLabel}
          </span>
        </div>

        <div className="mt-3 space-y-2">
          <PktDownloadCard
            compact
            fileName={spec.pktFileName}
            localPath={spec.pktPath}
            subtitle={
              deviceMode === 'mobile'
                ? 'Optional: Open in Cisco Packet Tracer'
                : 'Open in Cisco Packet Tracer'
            }
          />
          <button
            type="button"
            onClick={onOpenTopology}
            className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Map className="h-3.5 w-3.5 text-sky-500" />
            View Baseline Topology Map (Screen 0)
          </button>
        </div>
      </div>

      {/* Todd Lammle Ch. 18 Field Guide */}
      <div className="noc-panel rounded-xl p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-700 uppercase dark:text-slate-200">
            <BookOpen className="h-3.5 w-3.5 text-sky-500" />
            Lammle Ch. 18 Field Guide
          </h2>
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[10px] text-slate-500">
              {progress.checkedSteps.length}/7
            </span>
            <ReadAloudButton
              id={`field-guide-${spec.levelId}`}
              compact
              label="Todd Lammle Chapter 18 Field Guide"
              text={fieldGuideSpeech}
            />
          </div>
        </div>
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
          Track CompTIA Network+ methodology steps as you work this ticket. Highlighted steps are this
          ticket&apos;s core focus.
        </p>

        <ul className="mt-3 space-y-1.5">
          {COMPTIA_SEVEN_STEPS.map((s) => {
            const checked = progress.checkedSteps.includes(s.step);
            const isFocus = spec.primarySteps.includes(s.step);
            return (
              <li key={s.step}>
                <button
                  type="button"
                  onClick={() => toggleCompTIAStepCheck(spec.levelId, s.step)}
                  className={`flex w-full items-start gap-2 rounded-lg border px-2.5 py-2 text-left transition ${
                    checked
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200'
                      : isFocus
                        ? 'border-sky-200 bg-sky-50/60 text-slate-900 hover:bg-sky-50 dark:border-sky-900/60 dark:bg-sky-950/25 dark:text-slate-100'
                        : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Square className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold">
                        {s.step}. {s.shortTitle}
                      </span>
                      {isFocus && (
                        <span className="rounded bg-sky-600/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-sky-700 uppercase dark:text-sky-300">
                          Focus
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                      {s.summary}
                    </p>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>

        {/* Approaches Collapsible */}
        <div className="mt-3 border-t border-slate-200 pt-3 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setApproachesOpen((v) => !v)}
              className="flex flex-1 items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              <span className="flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-amber-500" />
                3 Troubleshooting Approaches
              </span>
              {approachesOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            <ReadAloudButton
              id={`approaches-${spec.levelId}`}
              compact
              label="Three Troubleshooting Approaches"
              text={`Three Troubleshooting Approaches from Todd Lammle Chapter 18. ${TROUBLESHOOTING_APPROACHES.map(
                (a) => `${a.name}, starting at ${a.startLayer}. Best used when: ${a.bestWhen}`
              ).join(' ')}`}
            />
          </div>

          {approachesOpen && (
            <div className="mt-2.5 space-y-2">
              {TROUBLESHOOTING_APPROACHES.map((a) => (
                <div
                  key={a.name}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-[11px] dark:border-slate-800 dark:bg-slate-900/50"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-white">{a.name}</span>
                    <span className="font-mono text-[10px] text-sky-700 dark:text-sky-400">
                      {a.startLayer}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-600 dark:text-slate-400">{a.bestWhen}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
