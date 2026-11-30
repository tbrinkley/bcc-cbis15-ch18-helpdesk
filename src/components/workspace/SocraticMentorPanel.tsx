import React, { useEffect, useRef, useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Unlock,
  Clock,
  Send,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  Loader2,
  Terminal,
} from 'lucide-react';
import type { TicketLevelProgress, TicketLevelSpec } from '../../types';
import { useLabProgress } from '../../context/LabProgressContext';
import { sendSocraticMentorMessage } from '../../services/aiService';
import { ReadAloudButton } from '../common/ReadAloudButton';

interface SocraticMentorPanelProps {
  spec: TicketLevelSpec;
  progress: TicketLevelProgress;
}

const TIER_3_COOLDOWN_SEC = 60;
const TIER_4_COOLDOWN_SEC = 90;

export function SocraticMentorPanel({ spec, progress }: SocraticMentorPanelProps) {
  const { unlockHintTier, appendMentorExchange } = useLabProgress();

  const [nowMs, setNowMs] = useState(Date.now());
  const [tier3Reflection, setTier3Reflection] = useState('');
  const [tier4Output, setTier4Output] = useState('');
  const [question, setQuestion] = useState('');
  const [sending, setSending] = useState(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  const renderInlineCode = (text: string) =>
    text.split(/(`[^`]+`)/g).map((part, idx) =>
      part.startsWith('`') && part.endsWith('`') ? (
        <code
          key={idx}
          className="rounded bg-slate-200/80 px-1 py-0.5 font-mono text-[11px] text-sky-900 dark:bg-slate-800 dark:text-sky-300"
        >
          {part.slice(1, -1)}
        </code>
      ) : (
        <React.Fragment key={idx}>{part}</React.Fragment>
      )
    );

  // Tick every second while cooldowns are active
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [progress.mentorChat.length]);

  const studentHelpDeskTurns = progress.helpDeskChat.filter((m) => m.sender === 'student').length;
  const unlockedTierNums = progress.unlockedHints.map((h) => h.tier);
  const hasTier = (t: 1 | 2 | 3 | 4) => unlockedTierNums.includes(t);

  const tier3RemainingSec = progress.tier2UnlockedAt
    ? Math.max(0, Math.ceil((progress.tier2UnlockedAt + TIER_3_COOLDOWN_SEC * 1000 - nowMs) / 1000))
    : 0;

  const tier4RemainingSec = progress.tier3UnlockedAt
    ? Math.max(0, Math.ceil((progress.tier3UnlockedAt + TIER_4_COOLDOWN_SEC * 1000 - nowMs) / 1000))
    : 0;

  const canUnlockTier2 = hasTier(1) && !hasTier(2) && studentHelpDeskTurns >= 2;
  const canUnlockTier3 =
    hasTier(2) && !hasTier(3) && tier3RemainingSec === 0 && tier3Reflection.trim().length >= 15;
  const canUnlockTier4 =
    hasTier(3) && !hasTier(4) && tier4RemainingSec === 0 && tier4Output.trim().length >= 20;

  const totalHintDeductions = progress.unlockedHints.reduce((s, h) => s + h.pointDeduction, 0);

  const latestMentorMessage =
    [...progress.mentorChat].reverse().find((m) => m.sender !== 'student')?.text ||
    'Ask the Socratic Mentor any conceptual networking question with zero point penalty.';

  const handleUnlockTier = async (tier: 1 | 2 | 3 | 4) => {
    const costs: Record<1 | 2 | 3 | 4, number> = { 1: 0, 2: 0.5, 3: 1.0, 4: 1.5 };
    const hintTextMap: Record<1 | 2 | 3 | 4, string> = {
      1: spec.hints.tier1,
      2: spec.hints.tier2,
      3: spec.hints.tier3,
      4: spec.hints.tier4,
    };

    await unlockHintTier(spec.levelId, {
      tier,
      levelId: spec.levelId,
      unlockedAt: new Date().toISOString(),
      pointDeduction: costs[tier],
      studentReflection: tier === 3 ? tier3Reflection.trim() : undefined,
      pastedDiagnosticOutput: tier === 4 ? tier4Output.trim() : undefined,
      hintContent: hintTextMap[tier],
    });
  };

  const handleAskMentor = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setQuestion('');
    const studentMsg = {
      id: `m-stu-${Date.now()}`,
      sender: 'student' as const,
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    try {
      const result = await sendSocraticMentorMessage({
        levelId: spec.levelId,
        studentMessage: trimmed,
        unlockedTiers: unlockedTierNums,
        pastedOutput:
          progress.unlockedHints.find((h) => h.tier === 4)?.pastedDiagnosticOutput || tier4Output,
        chatHistory: [...progress.mentorChat, studentMsg],
      });

      const mentorReply = {
        id: `m-ai-${Date.now() + 1}`,
        sender: 'mentor' as const,
        text: result.reply,
        timestamp: new Date().toISOString(),
        meta: { spoilerGuardTriggered: result.spoilerGuardTriggered },
      };

      await appendMentorExchange(spec.levelId, studentMsg, mentorReply, result.spoilerGuardTriggered);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex h-full flex-col gap-3">
      {/* Anti-Spoiler Header Notice */}
      <div className="flex items-start justify-between gap-2.5 rounded-xl border border-amber-300/80 bg-amber-50/75 p-3 text-xs dark:border-amber-800/60 dark:bg-amber-950/25">
        <div className="flex items-start gap-2">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-bold text-amber-950 dark:text-amber-200">
              Anti-Spoiler Socratic Guardrail Enforced
            </p>
            <p className="mt-0.5 text-[11px] leading-snug text-amber-900/85 dark:text-amber-300/85">
              Unlock hint tiers sequentially when stuck. The AI Mentor will never output exact fix commands—only
              conceptual guidance + Socratic Packet Tracer questions.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="rounded-md bg-white/80 px-2 py-1 font-mono text-[11px] font-bold text-amber-800 dark:bg-slate-900/80 dark:text-amber-300">
            -{totalHintDeductions.toFixed(1)} pt
          </span>
          <ReadAloudButton
            id={`mentor-guardrail-${spec.levelId}`}
            compact
            label="Anti-spoiler Socratic Mentor rules"
            text={`Anti-Spoiler Socratic Guardrail Enforced. Unlock hint tiers sequentially when stuck. The AI Mentor will never output exact fix commands, only conceptual guidance and Socratic Packet Tracer questions. Current hint deductions for Level ${spec.levelId}: minus ${totalHintDeductions.toFixed(1)} points.`}
          />
        </div>
      </div>

      {/* 4 Locked Progressive Hint Tiers */}
      <div className="space-y-2">
        {/* TIER 1 */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {hasTier(1) ? (
                <Unlock className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Lock className="h-3.5 w-3.5 text-sky-500" />
              )}
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                Tier 1 — CompTIA Methodology &amp; Approach Check
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                FREE · 0 pt
              </span>
              <ReadAloudButton
                id={`mentor-t1-${spec.levelId}`}
                compact
                label="Tier 1 Hint"
                text={
                  hasTier(1)
                    ? `Tier 1 Hint unlocked. ${spec.hints.tier1}`
                    : 'Tier 1, CompTIA Methodology and Approach Check. Free, zero point cost. Click Unlock Tier 1 to reveal.'
                }
              />
            </div>
          </div>
          {hasTier(1) ? (
            <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {renderInlineCode(spec.hints.tier1)}
            </p>
          ) : (
            <button
              type="button"
              id="unlock-tier-1-btn"
              onClick={() => handleUnlockTier(1)}
              className="mt-2 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-700"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Unlock Tier 1 (Free)
            </button>
          )}
        </div>

        {/* TIER 2 */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {hasTier(2) ? (
                <Unlock className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Lock className="h-3.5 w-3.5 text-slate-400" />
              )}
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                Tier 2 — OSI Layer &amp; Scope Narrowing
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                -0.5 pt
              </span>
              <ReadAloudButton
                id={`mentor-t2-${spec.levelId}`}
                compact
                label="Tier 2 Hint"
                text={
                  hasTier(2)
                    ? `Tier 2 Hint unlocked. ${spec.hints.tier2}`
                    : `Tier 2, OSI Layer and Scope Narrowing, costs 0.5 points. Requires Tier 1 plus at least 2 chat turns with ${spec.callerName}. You have completed ${Math.min(studentHelpDeskTurns, 2)} of 2 turns.`
                }
              />
            </div>
          </div>

          {hasTier(2) ? (
            <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {renderInlineCode(spec.hints.tier2)}
            </p>
          ) : (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Requires Tier 1 + at least <strong>2 chat turns</strong> with {spec.callerName}{' '}
                <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
                  ({Math.min(studentHelpDeskTurns, 2)}/2 turns)
                </span>
              </p>
              <button
                type="button"
                id="unlock-tier-2-btn"
                disabled={!canUnlockTier2}
                onClick={() => handleUnlockTier(2)}
                className="min-h-[38px] rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-45"
              >
                Unlock Tier 2 (-0.5 pt)
              </button>
            </div>
          )}
        </div>

        {/* TIER 3 */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {hasTier(3) ? (
                <Unlock className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Lock className="h-3.5 w-3.5 text-slate-400" />
              )}
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                Tier 3 — Diagnostic Command / Tool Category
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                -1.0 pt
              </span>
              <ReadAloudButton
                id={`mentor-t3-${spec.levelId}`}
                compact
                label="Tier 3 Hint"
                text={
                  hasTier(3)
                    ? `Tier 3 Hint unlocked. ${spec.hints.tier3}`
                    : !hasTier(2)
                      ? 'Tier 3, Diagnostic Command or Tool Category, costs 1 point. Locked until you unlock Tier 2, wait 60 seconds, and describe what you tested.'
                      : `Tier 3 costs 1 point. ${tier3RemainingSec > 0 ? `Cooldown active with ${tier3RemainingSec} seconds remaining.` : 'Cooldown finished.'} Type what you already checked in Packet Tracer to unlock.`
                }
              />
            </div>
          </div>

          {hasTier(3) ? (
            <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {renderInlineCode(spec.hints.tier3)}
            </p>
          ) : !hasTier(2) ? (
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              Locked — unlock Tier 2 first (60s reflection cooldown + describe what you tried).
            </p>
          ) : (
            <div className="mt-2 space-y-2">
              {tier3RemainingSec > 0 && (
                <div className="inline-flex items-center gap-1.5 rounded-md bg-slate-200/80 px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  <Clock className="h-3.5 w-3.5 text-amber-500" />
                  60s Cooldown active: {tier3RemainingSec}s remaining — test in Packet Tracer first!
                </div>
              )}
              <input
                type="text"
                value={tier3Reflection}
                onChange={(e) => setTier3Reflection(e.target.value)}
                placeholder="Required: Type what you already checked or tested in Packet Tracer (min 15 chars)..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <button
                type="button"
                id="unlock-tier-3-btn"
                disabled={!canUnlockTier3}
                onClick={() => handleUnlockTier(3)}
                className="min-h-[38px] rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-45"
              >
                Unlock Tier 3 (-1.0 pt)
              </button>
            </div>
          )}
        </div>

        {/* TIER 4 */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {hasTier(4) ? (
                <Unlock className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Lock className="h-3.5 w-3.5 text-slate-400" />
              )}
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                Tier 4 — Specific Device &amp; Parameter Focus
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="rounded bg-red-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-red-800 dark:bg-red-950/60 dark:text-red-300">
                -1.5 pts
              </span>
              <ReadAloudButton
                id={`mentor-t4-${spec.levelId}`}
                compact
                label="Tier 4 Hint"
                text={
                  hasTier(4)
                    ? `Tier 4 Hint unlocked. ${spec.hints.tier4}`
                    : !hasTier(3)
                      ? 'Tier 4, Specific Device and Parameter Focus, costs 1.5 points. Locked until you unlock Tier 3, wait 90 seconds, and paste your show or ipconfig output.'
                      : `Tier 4 costs 1.5 points. ${tier4RemainingSec > 0 ? `Cooldown active with ${tier4RemainingSec} seconds remaining.` : 'Cooldown finished.'} Paste your Packet Tracer show or ipconfig output to unlock.`
                }
              />
            </div>
          </div>

          {hasTier(4) ? (
            <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {renderInlineCode(spec.hints.tier4)}
            </p>
          ) : !hasTier(3) ? (
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              Locked — unlock Tier 3 first (90s cooldown + paste your{' '}
              <code className="font-mono text-[10px]">show</code> or{' '}
              <code className="font-mono text-[10px]">ipconfig</code> CLI output).
            </p>
          ) : (
            <div className="mt-2 space-y-2">
              {tier4RemainingSec > 0 && (
                <div className="inline-flex items-center gap-1.5 rounded-md bg-slate-200/80 px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  <Clock className="h-3.5 w-3.5 text-amber-500" />
                  90s Cooldown active: {tier4RemainingSec}s remaining — run the diagnostic command now!
                </div>
              )}
              <textarea
                rows={2}
                value={tier4Output}
                onChange={(e) => setTier4Output(e.target.value)}
                placeholder="Required: Paste your Packet Tracer show or ipconfig output here to prove you ran the test (min 20 chars)..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-[11px] text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <button
                type="button"
                id="unlock-tier-4-btn"
                disabled={!canUnlockTier4}
                onClick={() => handleUnlockTier(4)}
                className="min-h-[38px] rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-45"
              >
                Unlock Tier 4 (-1.5 pts)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Socratic Mentor Chat */}
      <div className="flex min-h-[220px] flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/60">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-900/70">
          <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
            <Terminal className="h-3.5 w-3.5 text-amber-500" />
            Interactive Socratic Mentor Chat
          </span>
          <div className="flex items-center gap-1.5">
            <span className="hidden text-[10px] font-medium text-slate-500 sm:inline">
              No point penalty
            </span>
            <ReadAloudButton
              id={`mentor-chat-latest-${spec.levelId}`}
              compact
              label="Latest Socratic Mentor message"
              text={`Interactive Socratic Mentor Chat. Latest reply: ${latestMentorMessage}`}
            />
          </div>
        </div>

        <div ref={chatContainerRef} className="max-h-64 flex-1 space-y-2.5 overflow-y-auto p-3">
          {progress.mentorChat.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.sender === 'student' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[92%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                  m.sender === 'student'
                    ? 'bg-sky-600 text-white'
                    : m.meta?.spoilerGuardTriggered
                      ? 'border border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
                      : 'border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    {m.meta?.tier && (
                      <div className="mb-1 inline-flex items-center gap-1 rounded bg-sky-600/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-700 dark:text-sky-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Tier {m.meta.tier} Unlocked
                      </div>
                    )}
                    {m.meta?.spoilerGuardTriggered && (
                      <div className="mb-1 inline-flex items-center gap-1 rounded bg-amber-600/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-800 dark:text-amber-300">
                        <AlertTriangle className="h-3 w-3" />
                        Anti-Spoiler Guardrail Active
                      </div>
                    )}
                    <p>{m.sender === 'student' ? m.text : renderInlineCode(m.text)}</p>
                  </div>
                  {m.sender !== 'student' && (
                    <ReadAloudButton
                      id={`mentor-msg-${m.id}`}
                      compact
                      label="Mentor reply"
                      text={m.text}
                      className="h-6 min-w-[26px] px-1"
                    />
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleAskMentor}
          className="flex items-center gap-2 border-t border-slate-200 p-2.5 dark:border-slate-800"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder='Ask conceptually (e.g., "Why does ping 192.168.1.2 work when the domain name fails?")'
            className="min-h-[40px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <button
            type="submit"
            disabled={!question.trim() || sending}
            className="inline-flex min-h-[40px] items-center gap-1 rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-amber-700 disabled:opacity-50"
          >
            {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            Ask
          </button>
        </form>
      </div>
    </div>
  );
}
