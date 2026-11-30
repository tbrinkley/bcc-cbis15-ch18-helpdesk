import { useState } from 'react';
import {
  Terminal,
  Sun,
  Moon,
  LogOut,
  Award,
  Clock,
  Lock,
  CheckCircle2,
  ShieldCheck,
  Trophy,
  HardDrive,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useLabProgress, type ActiveView } from '../../context/LabProgressContext';
import { formatDurationHMS } from '../../services/sessionTimer';
import { getRankForScore, TICKET_LEVELS } from '../../data/curriculum';
import { ScoreBreakdownModal } from '../common/ScoreBreakdownModal';

export function TopNavBar() {
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const {
    record,
    activeView,
    setActiveView,
    liveElapsedSeconds,
    isLevelUnlocked,
    isCertificateUnlocked,
  } = useLabProgress();

  const [scoreModalOpen, setScoreModalOpen] = useState(false);

  if (!user || !record) return null;

  const rank = getRankForScore(record.totalScore);
  const completedCount =
    (record.level0.completed ? 1 : 0) +
    ([1, 2, 3, 4, 5] as const).filter((id) => record.levels[id].completed).length;
  const progressPct = Math.round((completedCount / 6) * 100);

  const navItems: Array<{
    view: ActiveView;
    shortLabel: string;
    fullTitle: string;
    unlocked: boolean;
    completed: boolean;
  }> = [
    {
      view: 'level0',
      shortLabel: 'L0 Boot Camp',
      fullTitle: 'Level 0 — Topology Boot Camp (10 pts)',
      unlocked: true,
      completed: record.level0.completed,
    },
    ...TICKET_LEVELS.map((spec) => ({
      view: `level${spec.levelId}` as ActiveView,
      shortLabel: `L${spec.levelId}`,
      fullTitle: `Level ${spec.levelId}: ${spec.title} (18 pts)`,
      unlocked: isLevelUnlocked(spec.levelId),
      completed: record.levels[spec.levelId].completed,
    })),
    {
      view: 'certificate',
      shortLabel: 'Cert',
      fullTitle: 'Completion Certificate',
      unlocked: isCertificateUnlocked,
      completed: Boolean(record.certificate),
    },
  ];

  return (
    <>
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs dark:border-slate-800 dark:bg-[#121a24]/95">
        <div className="mx-auto max-w-[1600px] px-3 sm:px-5">
          {/* Primary Row */}
          <div className="flex h-14 items-center justify-between gap-3">
            {/* Brand */}
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-600 text-white">
                <Terminal className="h-4 w-4" />
              </div>
              <div className="min-w-0 leading-tight">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-bold text-slate-900 dark:text-white">
                    BCC IT Service Desk
                  </span>
                  <span className="hidden rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 sm:inline dark:bg-slate-800 dark:text-slate-300">
                    CBIS 15 · Ch. 18
                  </span>
                </div>
                <p className="hidden truncate text-[11px] text-slate-500 md:block dark:text-slate-400">
                  {user.fullName}
                </p>
              </div>
            </div>

            {/* Center Mission Progress Rail (Desktop) */}
            <nav aria-label="Troubleshooting Levels" className="hidden items-center gap-1 xl:flex">
              {navItems.map((item) => {
                const isActive = activeView === item.view;
                return (
                  <button
                    key={item.view}
                    type="button"
                    disabled={!item.unlocked}
                    onClick={() => setActiveView(item.view)}
                    title={item.fullTitle}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                      isActive
                        ? 'bg-sky-600 text-white shadow-xs'
                        : item.completed
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70'
                          : item.unlocked
                            ? 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                            : 'cursor-not-allowed text-slate-400 opacity-60 dark:text-slate-600'
                    }`}
                  >
                    {item.completed ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    ) : !item.unlocked ? (
                      <Lock className="h-3.5 w-3.5 shrink-0" />
                    ) : item.view === 'certificate' ? (
                      <Award className="h-3.5 w-3.5 shrink-0" />
                    ) : null}
                    <span>{item.shortLabel}</span>
                  </button>
                );
              })}
            </nav>

            {/* Right HUD Controls */}
            <div className="flex items-center gap-2">
              {/* Score & XP clickable button */}
              <button
                type="button"
                id="score-hud-btn"
                onClick={() => setScoreModalOpen(true)}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-left transition hover:border-sky-400 dark:border-slate-700 dark:bg-slate-800/80 dark:hover:border-sky-600"
                title="View 100-Point Rubric & Badges"
              >
                <Trophy className="h-4 w-4 text-amber-500" />
                <div className="leading-tight">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                      {record.totalScore.toFixed(1)} / 100 pts
                    </span>
                    <span className="hidden font-mono text-[10px] font-semibold text-amber-600 sm:inline dark:text-amber-400">
                      · {record.xp} XP
                    </span>
                  </div>
                  <p className="hidden text-[10px] text-slate-500 md:block dark:text-slate-400">
                    {rank.title}
                  </p>
                </div>
              </button>

              {/* Cumulative Active Timer */}
              <div
                className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs font-semibold text-slate-700 sm:flex dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
                title="Cumulative Active Session Time saved locally across refreshes"
              >
                <Clock className="h-3.5 w-3.5 text-sky-500" />
                {formatDurationHMS(liveElapsedSeconds)}
              </div>

              {/* Saved Locally Indicator */}
              <div
                className="hidden items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50/70 px-2 py-1 text-[11px] font-medium text-emerald-700 lg:flex dark:border-emerald-900/70 dark:bg-emerald-950/30 dark:text-emerald-300"
                title="Your progress is automatically saved in this browser"
              >
                <HardDrive className="h-3.5 w-3.5" />
                <span>Saved</span>
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Toggle dark/light enterprise theme"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={signOut}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                title="Switch student (your progress remains saved locally)"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          </div>

          {/* Mobile / Tablet Navigation Strip + Overall Progress Bar */}
          <div className="flex flex-col gap-2 pb-2.5">
            <div className="flex items-center gap-1 overflow-x-auto xl:hidden">
              {navItems.map((item) => {
                const isActive = activeView === item.view;
                return (
                  <button
                    key={item.view}
                    type="button"
                    disabled={!item.unlocked}
                    onClick={() => setActiveView(item.view)}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                      isActive
                        ? 'bg-sky-600 text-white'
                        : item.completed
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : item.unlocked
                            ? 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            : 'cursor-not-allowed bg-slate-100/50 text-slate-400 opacity-60 dark:bg-slate-900 dark:text-slate-600'
                    }`}
                  >
                    {item.completed ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : !item.unlocked ? (
                      <Lock className="h-3 w-3" />
                    ) : null}
                    {item.shortLabel}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-sky-600 transition-all duration-500 dark:bg-sky-400"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <span className="shrink-0 font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {completedCount}/6 Labs ({progressPct}%)
              </span>
              {record.earnedBadges.length > 0 && (
                <button
                  type="button"
                  onClick={() => setScoreModalOpen(true)}
                  className="hidden shrink-0 items-center gap-1 text-[11px] font-semibold text-amber-600 hover:underline sm:inline-flex dark:text-amber-400"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {record.earnedBadges.length} {record.earnedBadges.length === 1 ? 'Badge' : 'Badges'}
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <ScoreBreakdownModal
        open={scoreModalOpen}
        onClose={() => setScoreModalOpen(false)}
        record={record}
        liveElapsedSeconds={liveElapsedSeconds}
      />
    </>
  );
}
