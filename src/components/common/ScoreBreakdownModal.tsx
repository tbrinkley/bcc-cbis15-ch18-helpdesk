import { X, Award, CheckCircle2, Clock } from 'lucide-react';
import type { StudentLabRecord } from '../../types';
import { getRankForScore, TICKET_LEVELS } from '../../data/curriculum';
import { formatDurationHMS } from '../../services/sessionTimer';
import { ReadAloudButton } from './ReadAloudButton';

interface ScoreBreakdownModalProps {
  open: boolean;
  onClose: () => void;
  record: StudentLabRecord;
  liveElapsedSeconds: number;
}

export function ScoreBreakdownModal({
  open,
  onClose,
  record,
  liveElapsedSeconds,
}: ScoreBreakdownModalProps) {
  if (!open) return null;

  const rank = getRankForScore(record.totalScore);

  const ledgerSpeech = `CBIS 15 100-Point Lab Rubric for ${record.fullName}. Total score: ${record.totalScore.toFixed(
    1
  )} out of 100 points. Current rank: ${rank.title}, ${record.xp} XP. Level 0 Topology Boot Camp: ${record.level0.score.toFixed(
    1
  )} out of 10 points. ${TICKET_LEVELS.map(
    (s) =>
      `Level ${s.levelId}, ${s.title}: ${record.levels[s.levelId].totalLevelScore.toFixed(1)} out of 18 points.`
  ).join(' ')} Badges earned: ${record.earnedBadges.length} of 6.`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="CBIS 15 Score Breakdown"
    >
      <div
        className="noc-panel max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <p className="text-xs font-semibold tracking-wider text-sky-600 uppercase dark:text-sky-400">
              CBIS 15 · 100-Point Lab Rubric
            </p>
            <h2 className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white">
              Performance &amp; Badge Ledger
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <ReadAloudButton
              id="score-breakdown-ledger"
              compact
              label="100-Point Performance and Badge Ledger"
              text={ledgerSpeech}
            />
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label="Close score breakdown"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/60">
            <p className="text-xs text-slate-500 dark:text-slate-400">Total Score</p>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white">
              {record.totalScore.toFixed(1)}
              <span className="text-sm font-normal text-slate-500"> / 100</span>
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/60">
            <p className="text-xs text-slate-500 dark:text-slate-400">Current Rank</p>
            <p className="mt-1 text-sm font-bold text-amber-600 dark:text-amber-400">{rank.title}</p>
            <p className="font-mono text-xs text-slate-500">{record.xp} XP</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/60">
            <p className="text-xs text-slate-500 dark:text-slate-400">Cumulative Active Time</p>
            <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-lg font-bold text-slate-900 dark:text-white">
              <Clock className="h-4 w-4 text-sky-500" />
              {formatDurationHMS(liveElapsedSeconds)}
            </p>
          </div>
        </div>

        <div className="mt-5 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-600 dark:bg-slate-800/80 dark:text-slate-300">
              <tr>
                <th className="px-3 py-2.5 font-semibold">Module / Ticket</th>
                <th className="px-2 py-2.5 text-right font-semibold">Proof (/10)</th>
                <th className="px-2 py-2.5 text-right font-semibold">Interview (/4)</th>
                <th className="px-2 py-2.5 text-right font-semibold">Mastery (/4)</th>
                <th className="px-3 py-2.5 text-right font-semibold">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              <tr className="bg-white dark:bg-slate-900/30">
                <td className="px-3 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                  Level 0 — Topology Boot Camp (6 Stations)
                </td>
                <td className="px-2 py-2.5 text-right font-mono text-slate-500" colSpan={3}>
                  {[1, 2, 3, 4, 5, 6].filter((i) => record.level0.stations[i]?.completed).length}/6 Stations
                </td>
                <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-900 dark:text-white">
                  {record.level0.score.toFixed(1)} / 10
                </td>
              </tr>
              {TICKET_LEVELS.map((spec) => {
                const lvl = record.levels[spec.levelId];
                const ded = lvl.unlockedHints.reduce((s, h) => s + h.pointDeduction, 0);
                return (
                  <tr key={spec.levelId} className="bg-white dark:bg-slate-900/30">
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5 font-medium text-slate-900 dark:text-slate-100">
                        {lvl.completed && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
                        <span>
                          L{spec.levelId}: {spec.title}
                        </span>
                      </div>
                      {ded > 0 && (
                        <span className="text-[11px] text-amber-600 dark:text-amber-400">
                          Hint deductions: -{ded.toFixed(1)} pt
                        </span>
                      )}
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono">{lvl.screenshotScore}</td>
                    <td className="px-2 py-2.5 text-right font-mono">{lvl.interviewScore.toFixed(1)}</td>
                    <td className="px-2 py-2.5 text-right font-mono">{lvl.masteryScore.toFixed(1)}</td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-900 dark:text-white">
                      {lvl.totalLevelScore.toFixed(1)} / 18
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="border-t-2 border-slate-300 bg-sky-50/80 dark:border-slate-700 dark:bg-sky-950/35">
              <tr>
                <td className="px-3 py-2.5 font-extrabold text-slate-900 dark:text-white" colSpan={4}>
                  Grand Total (Level 0: 10 pts + Levels 1–5: 5 × 18 pts = 100 Points Total)
                </td>
                <td className="px-3 py-2.5 text-right font-mono text-sm font-extrabold text-sky-700 dark:text-sky-300">
                  {record.totalScore.toFixed(1)} / 100 pts
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="mt-5">
          <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
            Earned Badges ({record.earnedBadges.length} / 6)
          </h3>
          {record.earnedBadges.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">
              Complete Level 0 Boot Camp to earn your first badge (Topology Scout)!
            </p>
          ) : (
            <div className="mt-2 flex flex-wrap gap-2">
              {record.earnedBadges.map((badge) => (
                <span
                  key={badge}
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/70 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-300"
                >
                  <Award className="h-3.5 w-3.5" />
                  {badge}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
