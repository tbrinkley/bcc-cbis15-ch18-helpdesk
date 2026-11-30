import { Sparkles, ShieldAlert, TrendingDown, AlertTriangle } from 'lucide-react';
import type { StudentLabRecord } from '../../types';
import { TICKET_LEVELS } from '../../data/curriculum';

interface HintAnalyticsTabProps {
  students: StudentLabRecord[];
}

export function HintAnalyticsTab({ students }: HintAnalyticsTabProps) {
  const onlyStudents = students.filter((s) => s.role === 'student');

  const tierTotals: Record<1 | 2 | 3 | 4, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  let totalSpoilerTriggers = 0;
  let totalTrapTriggers = 0;

  const perLevelStats = TICKET_LEVELS.map((spec) => {
    const tierCounts: Record<1 | 2 | 3 | 4, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
    let deductionsSum = 0;
    let spoilers = 0;

    onlyStudents.forEach((stu) => {
      const lvl = stu.levels[spec.levelId];
      if (!lvl) return;
      lvl.unlockedHints.forEach((h) => {
        tierCounts[h.tier] += 1;
        tierTotals[h.tier] += 1;
        deductionsSum += h.pointDeduction;
      });
      spoilers += lvl.spoilerBlocksCount || 0;
      totalSpoilerTriggers += lvl.spoilerBlocksCount || 0;
      if (spec.levelId === 5) {
        totalTrapTriggers += lvl.level5Escalation?.localTrapTriggeredCount || 0;
      }
    });

    const totalHints = tierCounts[1] + tierCounts[2] + tierCounts[3] + tierCounts[4];
    const avgDed = onlyStudents.length ? deductionsSum / onlyStudents.length : 0;

    return {
      spec,
      tierCounts,
      totalHints,
      avgDed,
      spoilers,
    };
  });

  const maxLevelHints = Math.max(1, ...perLevelStats.map((l) => l.totalHints));

  return (
    <div className="space-y-6">
      {/* Top Tier Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { tier: 1 as const, label: 'Tier 1 — Approach Check', cost: 'Free (0 pt)', accent: 'text-sky-600 dark:text-sky-400' },
          { tier: 2 as const, label: 'Tier 2 — OSI Narrowing', cost: '-0.5 pt', accent: 'text-amber-600 dark:text-amber-400' },
          { tier: 3 as const, label: 'Tier 3 — Diagnostic Tools', cost: '-1.0 pt', accent: 'text-orange-600 dark:text-orange-400' },
          { tier: 4 as const, label: 'Tier 4 — Parameter Focus', cost: '-1.5 pts', accent: 'text-red-600 dark:text-red-400' },
        ].map((item) => (
          <div key={item.tier} className="noc-panel rounded-xl p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-600 dark:text-slate-400">{item.label}</span>
              <span className="font-mono text-[10px] text-slate-500">{item.cost}</span>
            </div>
            <p className={`mt-2 font-mono text-3xl font-extrabold ${item.accent}`}>
              {tierTotals[item.tier]}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">Total unlocks across {onlyStudents.length} students</p>
          </div>
        ))}
      </div>

      {/* Per-Level Diagnostic Bottleneck Breakdown */}
      <div className="noc-panel rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Sparkles className="h-4 w-4 text-amber-500" />
              Hint-Tier Distribution by Troubleshooting Ticket
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Identify which OSI concepts (Layer 1, VLANs, DNS, DHCP Gateway, or WAN Routing) need extra lecture review.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-xs bg-sky-500" />T1</span>
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-xs bg-amber-400" />T2</span>
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-xs bg-orange-500" />T3</span>
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-xs bg-red-500" />T4</span>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {perLevelStats.map(({ spec, tierCounts, totalHints, avgDed, spoilers }) => (
            <div key={spec.levelId} className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  Level {spec.levelId}: {spec.title}{' '}
                  <span className="font-normal text-slate-500">({spec.osiFocus})</span>
                </span>
                <div className="flex items-center gap-3 font-mono text-[11px] text-slate-500">
                  <span>{totalHints} hints</span>
                  <span>avg -{avgDed.toFixed(2)} pt</span>
                  {spoilers > 0 && (
                    <span className="text-amber-600 dark:text-amber-400">{spoilers} spoiler blocks</span>
                  )}
                </div>
              </div>

              <div className="flex h-4 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                {totalHints === 0 ? (
                  <div className="flex w-full items-center px-2 text-[10px] text-slate-400">
                    No hints unlocked yet
                  </div>
                ) : (
                  <>
                    <div
                      style={{ width: `${(tierCounts[1] / maxLevelHints) * 100}%` }}
                      className="bg-sky-500 transition-all"
                      title={`Tier 1: ${tierCounts[1]}`}
                    />
                    <div
                      style={{ width: `${(tierCounts[2] / maxLevelHints) * 100}%` }}
                      className="bg-amber-400 transition-all"
                      title={`Tier 2: ${tierCounts[2]}`}
                    />
                    <div
                      style={{ width: `${(tierCounts[3] / maxLevelHints) * 100}%` }}
                      className="bg-orange-500 transition-all"
                      title={`Tier 3: ${tierCounts[3]}`}
                    />
                    <div
                      style={{ width: `${(tierCounts[4] / maxLevelHints) * 100}%` }}
                      className="bg-red-500 transition-all"
                      title={`Tier 4: ${tierCounts[4]}`}
                    />
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Guardrail & Trap Telemetry */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="noc-panel flex items-start gap-3 rounded-xl p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-white">
              Anti-Spoiler Guardrail Interceptions: {totalSpoilerTriggers}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Count of times students asked the Socratic Mentor for direct Cisco fix commands or shortcuts—every
              attempt was redirected into a Socratic diagnostic question.
            </p>
          </div>
        </div>

        <div className="noc-panel flex items-start gap-3 rounded-xl p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-white">
              Level 5 &ldquo;Mark Solved Locally&rdquo; Coaching Moments: {totalTrapTriggers}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Students who clicked the pedagogical trap in Level 5 received immediate coaching on Tier-1 WAN escalation
              boundaries before escalating to the District Router Group.
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <TrendingDown className="h-4 w-4 text-sky-500" />
        <span>
          Click any student row in the <strong>Student Progress</strong> tab to inspect their exact Tier 3 reflections
          and Tier 4 pasted Packet Tracer outputs.
        </span>
      </div>
    </div>
  );
}
