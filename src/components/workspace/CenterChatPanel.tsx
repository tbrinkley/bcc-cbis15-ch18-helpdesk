import React, { useEffect, useRef, useState } from 'react';
import {
  MessageSquare,
  Sparkles,
  Send,
  Loader2,
  CheckCircle2,
  UserCheck,
  Lightbulb,
} from 'lucide-react';
import type { TicketLevelProgress, TicketLevelSpec } from '../../types';
import { useLabProgress } from '../../context/LabProgressContext';
import { sendHelpDeskMessage } from '../../services/aiService';
import { SocraticMentorPanel } from './SocraticMentorPanel';
import { ReadAloudButton } from '../common/ReadAloudButton';

interface CenterChatPanelProps {
  spec: TicketLevelSpec;
  progress: TicketLevelProgress;
}

export function CenterChatPanel({ spec, progress }: CenterChatPanelProps) {
  const { appendHelpDeskExchange } = useLabProgress();
  const [activeTab, setActiveTab] = useState<'caller' | 'mentor'>('caller');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActiveTab('caller');
    setInput('');
  }, [spec.levelId]);

  useEffect(() => {
    if (activeTab === 'caller' && chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [progress.helpDeskChat.length, activeTab]);

  const sendQuestion = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setInput('');
    const studentMsg = {
      id: `hd-stu-${Date.now()}`,
      sender: 'student' as const,
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    try {
      const result = await sendHelpDeskMessage(
        spec.levelId,
        [...progress.helpDeskChat, studentMsg],
        progress.discoveredClues
      );

      const userReply = {
        id: `hd-usr-${Date.now() + 1}`,
        sender: 'user' as const,
        text: result.reply,
        timestamp: new Date().toISOString(),
        meta: { cluesUnlocked: result.discoveredClues },
      };

      await appendHelpDeskExchange(
        spec.levelId,
        studentMsg,
        userReply,
        result.interviewScore,
        result.discoveredClues,
        result.interviewTip
      );
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  const latestUserMsg = [...progress.helpDeskChat].reverse().find((m) => m.sender === 'user');

  return (
    <section className="noc-panel flex min-h-[560px] flex-col overflow-hidden rounded-xl lg:min-h-[640px]">
      {/* Header Tabs + Prominent "Need a Nudge?" Mentor Launcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            id="tab-helpdesk-chat"
            onClick={() => setActiveTab('caller')}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              activeTab === 'caller'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Help Desk User: {spec.callerName}
          </button>

          <button
            type="button"
            id="tab-socratic-mentor"
            onClick={() => setActiveTab('mentor')}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
              activeTab === 'mentor'
                ? 'border-amber-500 bg-amber-600 text-white shadow-xs'
                : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-700/70 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-950/70'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Need a Nudge? AI Mentor
            {progress.unlockedHints.length > 0 && (
              <span className="rounded bg-black/15 px-1.5 py-0.5 font-mono text-[10px]">
                T{Math.max(...progress.unlockedHints.map((h) => h.tier))}
              </span>
            )}
          </button>
        </div>

        {activeTab === 'caller' && (
          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200">
              <UserCheck className="h-3.5 w-3.5 text-emerald-500" />
              {progress.interviewScore.toFixed(1)}/4.0
            </div>
            <ReadAloudButton
              id={`hd-latest-${spec.levelId}`}
              compact
              label={`Latest message from ${spec.callerName}`}
              text={`${spec.callerName}, ${spec.callerRole}, says: ${latestUserMsg?.text || spec.openingMessage}`}
            />
          </div>
        )}
      </div>

      {activeTab === 'mentor' ? (
        <div className="flex-1 overflow-y-auto p-3.5">
          <SocraticMentorPanel spec={spec} progress={progress} />
        </div>
      ) : (
        <>
          {/* Caller Info & Discovered Step 1 Clues Strip */}
          <div className="border-b border-slate-200 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-[#121a24]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-600 font-mono text-xs font-bold text-white">
                  {spec.callerInitials}
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {spec.callerName}{' '}
                    <span className="font-normal text-slate-500 dark:text-slate-400">
                      · {spec.callerRole}
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {spec.callerDepartment} · Step 1 User Interview
                  </p>
                </div>
              </div>
              <span className="hidden rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 sm:inline dark:bg-emerald-950/50 dark:text-emerald-300">
                Active Ticket Chat
              </span>
            </div>

            {progress.discoveredClues.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {progress.discoveredClues.map((clue) => (
                  <span
                    key={clue}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    {clue}
                  </span>
                ))}
              </div>
            )}

            {progress.interviewTip && (
              <p className="mt-2 flex items-center gap-1.5 text-[11px] text-sky-700 dark:text-sky-400">
                <Lightbulb className="h-3.5 w-3.5 shrink-0" />
                {progress.interviewTip}
              </p>
            )}
          </div>

          {/* Chat Transcript */}
          <div ref={chatContainerRef} className="max-h-[380px] flex-1 space-y-3 overflow-y-auto p-4">
            {progress.helpDeskChat.map((msg) => {
              const isStudent = msg.sender === 'student';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isStudent ? 'items-end' : 'items-start'}`}
                >
                  <div className="mb-1 flex items-center gap-1.5 px-1">
                    <span className="text-[10px] font-semibold text-slate-400">
                      {isStudent ? 'You (Tier-1 Tech)' : spec.callerName}
                    </span>
                    {!isStudent && (
                      <ReadAloudButton
                        id={`hd-msg-${msg.id}`}
                        compact
                        label={`Message from ${spec.callerName}`}
                        text={`${spec.callerName} says: ${msg.text}`}
                        className="!h-6 !min-w-[24px] !px-1.5"
                      />
                    )}
                  </div>
                  <div
                    className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-xs ${
                      isStudent
                        ? 'rounded-tr-xs bg-sky-600 text-white'
                        : 'rounded-tl-xs border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })}
            {sending && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-500" />
                {spec.callerName} is typing...
              </div>
            )}
          </div>

          {/* Quick Step 1 Interview Prompts */}
          <div className="border-t border-slate-200 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-900/40">
            <p className="mb-1.5 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
              Suggested Step 1 Interview Questions (click to ask or type your own)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {spec.quickInterviewPrompts.map((promptText, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={sending}
                  onClick={() => sendQuestion(promptText)}
                  className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-700 transition hover:border-sky-400 hover:bg-sky-50 hover:text-sky-800 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-sky-600 dark:hover:bg-sky-950/50 dark:hover:text-sky-300"
                >
                  {promptText}
                </button>
              ))}
            </div>
          </div>

          {/* Chat Composer */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#121a24]"
          >
            <input
              type="text"
              id="helpdesk-chat-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask ${spec.callerName} a Step 1 diagnostic question...`}
              className="flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <button
              type="submit"
              id="helpdesk-chat-send"
              disabled={!input.trim() || sending}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              Send
            </button>
          </form>
        </>
      )}
    </section>
  );
}
