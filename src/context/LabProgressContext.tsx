import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import {
  loadReferenceScreens,
  loadStudentProgress,
  resetReferenceScreensToDefaults,
  saveCertificateRecord,
  saveReferenceScreen,
  saveStudentProgress,
} from '../services/storageService';
import { checkAiBackendHealth, generateCertificateFeedback } from '../services/aiService';
import { trackLabComplete, trackLabProgress } from '../services/analyticsService';
import { generateVerificationId } from '../services/sessionTimer';
import { createEmptyStudentRecord } from '../data/seedCohort';
import { DEFAULT_REFERENCE_SCREENS, TICKET_LEVELS } from '../data/curriculum';
import type {
  CertificateRecord,
  ChatMessage,
  HintUnlockRecord,
  Level4DocumentationForm,
  Level5EscalationForm,
  ReferenceScreenConfig,
  ScreenshotSubmission,
  StudentLabRecord,
} from '../types';

export type ActiveView =
  | 'level0'
  | 'level1'
  | 'level2'
  | 'level3'
  | 'level4'
  | 'level5'
  | 'certificate';

export type DeviceMode = 'desktop' | 'mobile';

const VALID_VIEWS: ActiveView[] = ['level0', 'level1', 'level2', 'level3', 'level4', 'level5', 'certificate'];
const ACTIVE_VIEW_PREFIX = 'bcc_cbis15_active_view_';
const DEVICE_MODE_KEY = 'bcc_cbis15_device_mode_v1';

interface LabProgressContextValue {
  record: StudentLabRecord | null;
  referenceScreens: ReferenceScreenConfig[];
  activeView: ActiveView;
  setActiveView: (view: ActiveView) => void;
  deviceMode: DeviceMode;
  setDeviceMode: (mode: DeviceMode) => void;
  liveElapsedSeconds: number;
  geminiLive: boolean;
  geminiModel: string;
  isLevelUnlocked: (levelId: 1 | 2 | 3 | 4 | 5) => boolean;
  isCertificateUnlocked: boolean;
  completeLevel0Station: (stationId: number, submission: ScreenshotSubmission) => Promise<void>;
  appendHelpDeskExchange: (
    levelId: 1 | 2 | 3 | 4 | 5,
    studentMsg: ChatMessage,
    userReply: ChatMessage,
    interviewScore: number,
    discoveredClues: string[],
    interviewTip: string
  ) => Promise<void>;
  appendMentorExchange: (
    levelId: 1 | 2 | 3 | 4 | 5,
    studentMsg: ChatMessage,
    mentorReply: ChatMessage,
    spoilerTriggered: boolean
  ) => Promise<void>;
  unlockHintTier: (levelId: 1 | 2 | 3 | 4 | 5, hint: HintUnlockRecord) => Promise<void>;
  recordTicketScreenshot: (levelId: 1 | 2 | 3 | 4 | 5, submission: ScreenshotSubmission) => Promise<void>;
  toggleCompTIAStepCheck: (levelId: 1 | 2 | 3 | 4 | 5, stepNumber: number) => Promise<void>;
  saveLevel4DocResult: (docForm: Level4DocumentationForm) => Promise<void>;
  saveLevel5EscalationResult: (escForm: Level5EscalationForm) => Promise<void>;
  recordLevel5TrapClick: () => Promise<void>;
  updateReferenceScreen: (screen: ReferenceScreenConfig) => Promise<void>;
  resetReferenceScreens: () => Promise<void>;
  regenerateCertificateFeedback: () => Promise<void>;
}

const LabProgressContext = createContext<LabProgressContextValue | null>(null);

function roundHalf(n: number): number {
  return Math.round(n * 2) / 2;
}

/**
 * Pure deterministic 100-point rubric recalculator.
 * - Level 0: 10 pts total (all 6 stations confirmed; proportional while in progress)
 * - Levels 1-5: 18 pts each (10 screenshot + 4 interview + 4 mastery/docs/escalation minus hint deductions)
 */
function recalculateScores(draft: StudentLabRecord): StudentLabRecord {
  const next: StudentLabRecord = structuredClone(draft);

  // Level 0
  const doneStations = [1, 2, 3, 4, 5, 6].filter((id) => next.level0.stations[id]?.completed).length;
  next.level0.completed = doneStations === 6;
  next.level0.score = doneStations === 6 ? 10 : Math.round((doneStations / 6) * 10 * 10) / 10;
  if (next.level0.completed && !next.level0.completedAt) {
    next.level0.completedAt = new Date().toISOString();
  }

  const badges = new Set<string>(next.earnedBadges || []);
  if (next.level0.completed) {
    badges.add('Topology Scout');
  }

  let ticketsTotal = 0;

  ([1, 2, 3, 4, 5] as const).forEach((lvlId) => {
    const lvl = next.levels[lvlId];
    const spec = TICKET_LEVELS.find((t) => t.levelId === lvlId)!;
    const hintDeductions = lvl.unlockedHints.reduce((sum, h) => sum + h.pointDeduction, 0);
    const screenshotPassed = Boolean(lvl.screenshotSubmission?.passed);
    lvl.screenshotScore = screenshotPassed ? 10 : 0;

    // Interview score (0..4)
    const interview = Math.max(0, Math.min(4, roundHalf(lvl.interviewScore || 0)));
    lvl.interviewScore = interview;

    // Level completion & Mastery (0..4)
    if (lvlId === 4) {
      const docPassed = Boolean(lvl.level4Doc?.passed);
      const baseMastery = docPassed ? lvl.level4Doc?.aiScore ?? 3.5 : 0;
      lvl.masteryScore = docPassed ? Math.max(0, Math.min(4, roundHalf(baseMastery - hintDeductions))) : 0;
      lvl.completed = screenshotPassed && docPassed;
    } else if (lvlId === 5) {
      const escPassed = Boolean(lvl.level5Escalation?.passed);
      const baseMastery = escPassed ? lvl.level5Escalation?.aiScore ?? 3.5 : 0;
      lvl.masteryScore = escPassed ? Math.max(0, Math.min(4, roundHalf(baseMastery - hintDeductions))) : 0;
      lvl.completed = screenshotPassed && escPassed;
    } else {
      lvl.masteryScore = screenshotPassed ? Math.max(0, Math.min(4, roundHalf(4 - hintDeductions))) : 0;
      lvl.completed = screenshotPassed;
    }

    if (lvl.completed) {
      if (!lvl.completedAt) lvl.completedAt = new Date().toISOString();
      badges.add(spec.badgeTitle);
    }

    lvl.totalLevelScore = Math.min(18, Math.round((lvl.screenshotScore + lvl.interviewScore + lvl.masteryScore) * 10) / 10);
    ticketsTotal += lvl.totalLevelScore;
  });

  next.totalScore = Math.min(100, Math.round((next.level0.score + ticketsTotal) * 10) / 10);
  next.earnedBadges = Array.from(badges);

  // Gamified XP calculation (score * 10 + badge bonus + clean interview bonuses)
  next.xp = Math.round(next.totalScore * 10 + next.earnedBadges.length * 40);
  next.lastActiveAt = new Date().toISOString();

  const allCompleted =
    next.level0.completed && ([1, 2, 3, 4, 5] as const).every((id) => next.levels[id].completed);
  if (allCompleted && !next.completedAt) {
    next.completedAt = new Date().toISOString();
  }

  // Keep already-minted certificate score & breakdown synchronized if the student finishes extra interview questions
  if (next.certificate) {
    next.certificate = {
      ...next.certificate,
      finalScore: next.totalScore,
      level0Score: next.level0.score,
      levelScores: {
        1: next.levels[1].totalLevelScore,
        2: next.levels[2].totalLevelScore,
        3: next.levels[3].totalLevelScore,
        4: next.levels[4].totalLevelScore,
        5: next.levels[5].totalLevelScore,
      },
    };
  }

  return next;
}

export function LabProgressProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [record, setRecord] = useState<StudentLabRecord | null>(null);
  const [referenceScreens, setReferenceScreens] = useState<ReferenceScreenConfig[]>(
    DEFAULT_REFERENCE_SCREENS
  );
  const [activeView, setActiveViewState] = useState<ActiveView>('level0');
  const [deviceMode, setDeviceModeState] = useState<DeviceMode>(() => {
    const saved = localStorage.getItem(DEVICE_MODE_KEY);
    if (saved === 'desktop' || saved === 'mobile') return saved;
    if (typeof window !== 'undefined' && window.innerWidth < 768) return 'mobile';
    return 'desktop';
  });
  const deviceModeRef = useRef<DeviceMode>(deviceMode);
  const setDeviceMode = useCallback((mode: DeviceMode) => {
    deviceModeRef.current = mode;
    setDeviceModeState(mode);
    try {
      localStorage.setItem(DEVICE_MODE_KEY, mode);
    } catch {
      // ignore
    }
  }, []);
  const [sessionDeltaSeconds, setSessionDeltaSeconds] = useState(0);
  const [geminiLive, setGeminiLive] = useState(false);
  const [geminiModel, setGeminiModel] = useState('offline-simulator');

  const recordRef = useRef<StudentLabRecord | null>(null);
  const sessionStartRef = useRef<string>(new Date().toISOString());
  const sessionDeltaRef = useRef<number>(0);

  const setActiveView = useCallback(
    (view: ActiveView) => {
      setActiveViewState(view);
      if (user?.uid) {
        try {
          localStorage.setItem(`${ACTIVE_VIEW_PREFIX}${user.uid}`, view);
        } catch {
          // ignore
        }
      }
    },
    [user?.uid]
  );

  useEffect(() => {
    recordRef.current = record;
  }, [record]);

  useEffect(() => {
    sessionDeltaRef.current = sessionDeltaSeconds;
  }, [sessionDeltaSeconds]);

  // Check Gemini backend status & load reference screens
  useEffect(() => {
    checkAiBackendHealth().then((h) => {
      setGeminiLive(h.geminiLive);
      setGeminiModel(h.model);
    });
    loadReferenceScreens().then(setReferenceScreens);
  }, []);

  // Load user's lab progress whenever signed-in user changes & restore exact saved spot
  useEffect(() => {
    if (!user) {
      setRecord(null);
      setSessionDeltaSeconds(0);
      return;
    }

    let cancelled = false;
    sessionStartRef.current = new Date().toISOString();
    setSessionDeltaSeconds(0);

    (async () => {
      const existing = await loadStudentProgress(user.uid);
      if (cancelled) return;
      const loaded =
        existing ||
        createEmptyStudentRecord({
          uid: user.uid,
          fullName: user.fullName,
          email: '',
          studentId: '',
          role: 'student',
        });

      const normalized = recalculateScores(loaded);
      setRecord(normalized);
      await saveStudentProgress(normalized);

      // Restore exact page/level the student was on before refreshing
      const savedView = localStorage.getItem(`${ACTIVE_VIEW_PREFIX}${user.uid}`) as ActiveView | null;
      const canOpenSavedView = (v: ActiveView | null): v is ActiveView => {
        if (!v || !VALID_VIEWS.includes(v)) return false;
        if (v === 'level0') return true;
        if (v === 'certificate') {
          return (
            normalized.level0.completed &&
            ([1, 2, 3, 4, 5] as const).every((id) => normalized.levels[id].completed)
          );
        }
        const lvlNum = Number(v.replace('level', '')) as 1 | 2 | 3 | 4 | 5;
        if (!normalized.level0.completed) return false;
        if (lvlNum === 1) return true;
        return Boolean(normalized.levels[(lvlNum - 1) as 1 | 2 | 3 | 4]?.completed);
      };

      if (canOpenSavedView(savedView)) {
        setActiveViewState(savedView);
      } else if (normalized.certificate) {
        setActiveViewState('certificate');
      } else if (!normalized.level0.completed) {
        setActiveViewState('level0');
      } else {
        const nextIncomplete = ([1, 2, 3, 4, 5] as const).find(
          (id) => !normalized.levels[id].completed
        );
        setActiveViewState(nextIncomplete ? (`level${nextIncomplete}` as ActiveView) : 'certificate');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user]);

  // Accurate multi-session elapsed timer (ticks every 1s, flushes locally every 5s + on visibility/pagehide/unload)
  useEffect(() => {
    if (!user) return;

    const tick = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setSessionDeltaSeconds((s) => s + 1);
      }
    }, 1000);

    const flushTimer = () => {
      const curr = recordRef.current;
      const delta = sessionDeltaRef.current;
      if (!curr || delta <= 0) return;

      const nowIso = new Date().toISOString();
      const updated: StudentLabRecord = {
        ...curr,
        accumulatedSeconds: curr.accumulatedSeconds + delta,
        lastActiveAt: nowIso,
        sessions: [
          ...(curr.sessions || []),
          {
            startedAt: sessionStartRef.current,
            endedAt: nowIso,
            durationSeconds: delta,
          },
        ].slice(-30),
      };
      sessionStartRef.current = nowIso;
      sessionDeltaRef.current = 0;
      setSessionDeltaSeconds(0);
      setRecord(updated);
      void saveStudentProgress(updated);
    };

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushTimer();
    };

    const periodicFlush = window.setInterval(flushTimer, 5000);
    window.addEventListener('beforeunload', flushTimer);
    window.addEventListener('pagehide', flushTimer);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(tick);
      window.clearInterval(periodicFlush);
      window.removeEventListener('beforeunload', flushTimer);
      window.removeEventListener('pagehide', flushTimer);
      document.removeEventListener('visibilitychange', onVisibility);
      flushTimer();
    };
  }, [user]);

  const issueCertificateIfReady = useCallback(async (candidate: StudentLabRecord): Promise<StudentLabRecord> => {
    const allDone =
      candidate.level0.completed &&
      ([1, 2, 3, 4, 5] as const).every((id) => candidate.levels[id].completed);
    if (!allDone || candidate.certificate) return candidate;

    const totalElapsed = candidate.accumulatedSeconds + sessionDeltaRef.current;
    const nowIso = new Date().toISOString();
    const withElapsed: StudentLabRecord = {
      ...candidate,
      accumulatedSeconds: totalElapsed,
      completedAt: candidate.completedAt || nowIso,
      lastActiveAt: nowIso,
    };
    sessionDeltaRef.current = 0;
    setSessionDeltaSeconds(0);
    sessionStartRef.current = nowIso;

    const feedback = await generateCertificateFeedback(withElapsed);
    const cert: CertificateRecord = {
      verificationId: generateVerificationId(withElapsed.fullName),
      userId: withElapsed.userId,
      studentName: withElapsed.fullName,
      studentEmail: withElapsed.email,
      studentId: withElapsed.studentId,
      courseName: 'CBIS 15 — Chapter 18 Network Troubleshooting',
      institution: 'Barstow Community College',
      issuedAt: nowIso,
      firstStartedAt: withElapsed.firstStartedAt,
      completedAt: withElapsed.completedAt || nowIso,
      totalElapsedSeconds: totalElapsed,
      finalScore: withElapsed.totalScore,
      level0Score: withElapsed.level0.score,
      levelScores: {
        1: withElapsed.levels[1].totalLevelScore,
        2: withElapsed.levels[2].totalLevelScore,
        3: withElapsed.levels[3].totalLevelScore,
        4: withElapsed.levels[4].totalLevelScore,
        5: withElapsed.levels[5].totalLevelScore,
      },
      qualitativeFeedback: {
        headline: feedback.headline,
        strengthsSummary: feedback.strengthsSummary,
        growthTips: feedback.growthTips,
      },
    };

    const finalized: StudentLabRecord = { ...withElapsed, certificate: cert };
    await saveCertificateRecord(cert);
    await saveStudentProgress(finalized);
    trackLabComplete({
      userId: finalized.userId,
      scorePercent: cert.finalScore,
      totalElapsedSeconds: cert.totalElapsedSeconds,
      labMode: deviceModeRef.current,
    });
    return finalized;
  }, []);

  const commitRecord = useCallback(
    async (mutator: (prev: StudentLabRecord) => StudentLabRecord) => {
      const curr = recordRef.current;
      if (!curr) return;
      const mutated = recalculateScores(mutator(curr));
      setRecord(mutated);
      await saveStudentProgress(mutated);

      if (!curr.level0.completed && mutated.level0.completed) {
        trackLabProgress({
          userId: mutated.userId,
          levelLabel: 'Level 0',
          labMode: deviceModeRef.current,
        });
      }
      for (const lvlId of [1, 2, 3, 4, 5] as const) {
        if (!curr.levels[lvlId].completed && mutated.levels[lvlId].completed) {
          trackLabProgress({
            userId: mutated.userId,
            levelLabel: `Level ${lvlId}`,
            labMode: deviceModeRef.current,
          });
        }
      }

      const maybeCert = await issueCertificateIfReady(mutated);
      if (maybeCert !== mutated) {
        setRecord(maybeCert);
      }
    },
    [issueCertificateIfReady]
  );

  const isLevelUnlocked = useCallback(
    (levelId: 1 | 2 | 3 | 4 | 5) => {
      if (!record) return false;
      if (user?.role === 'instructor') return true;
      if (!record.level0.completed) return false;
      if (levelId === 1) return true;
      return Boolean(record.levels[(levelId - 1) as 1 | 2 | 3 | 4]?.completed);
    },
    [record, user]
  );

  const isCertificateUnlocked = Boolean(
    record &&
      record.level0.completed &&
      ([1, 2, 3, 4, 5] as const).every((id) => record.levels[id].completed)
  );

  const completeLevel0Station = useCallback(
    async (stationId: number, submission: ScreenshotSubmission) => {
      await commitRecord((prev) => {
        const next = structuredClone(prev);
        next.level0.stations[stationId] = {
          stationId,
          completed: submission.passed || Boolean(next.level0.stations[stationId]?.completed),
          completedAt: submission.passed
            ? new Date().toISOString()
            : next.level0.stations[stationId]?.completedAt,
          submission,
        };
        return next;
      });
    },
    [commitRecord]
  );

  const appendHelpDeskExchange = useCallback(
    async (
      levelId: 1 | 2 | 3 | 4 | 5,
      studentMsg: ChatMessage,
      userReply: ChatMessage,
      interviewScore: number,
      discoveredClues: string[],
      interviewTip: string
    ) => {
      await commitRecord((prev) => {
        const next = structuredClone(prev);
        const lvl = next.levels[levelId];
        if (!lvl.startedAt) lvl.startedAt = new Date().toISOString();
        lvl.helpDeskChat.push(studentMsg, userReply);
        lvl.interviewScore = Math.max(lvl.interviewScore, interviewScore);
        lvl.discoveredClues = Array.from(new Set([...lvl.discoveredClues, ...discoveredClues]));
        lvl.interviewTip = interviewTip;
        return next;
      });
    },
    [commitRecord]
  );

  const appendMentorExchange = useCallback(
    async (
      levelId: 1 | 2 | 3 | 4 | 5,
      studentMsg: ChatMessage,
      mentorReply: ChatMessage,
      spoilerTriggered: boolean
    ) => {
      await commitRecord((prev) => {
        const next = structuredClone(prev);
        const lvl = next.levels[levelId];
        lvl.mentorChat.push(studentMsg, mentorReply);
        if (spoilerTriggered) {
          lvl.spoilerBlocksCount = (lvl.spoilerBlocksCount || 0) + 1;
        }
        return next;
      });
    },
    [commitRecord]
  );

  const unlockHintTier = useCallback(
    async (levelId: 1 | 2 | 3 | 4 | 5, hint: HintUnlockRecord) => {
      await commitRecord((prev) => {
        const next = structuredClone(prev);
        const lvl = next.levels[levelId];
        if (lvl.unlockedHints.some((h) => h.tier === hint.tier)) return next;
        lvl.unlockedHints.push(hint);
        if (hint.tier === 2) lvl.tier2UnlockedAt = Date.now();
        if (hint.tier === 3) lvl.tier3UnlockedAt = Date.now();
        lvl.mentorChat.push({
          id: `hint-tier-${hint.tier}-${Date.now()}`,
          sender: 'mentor',
          text: hint.hintContent,
          timestamp: hint.unlockedAt,
          meta: { tier: hint.tier },
        });
        return next;
      });
    },
    [commitRecord]
  );

  const recordTicketScreenshot = useCallback(
    async (levelId: 1 | 2 | 3 | 4 | 5, submission: ScreenshotSubmission) => {
      await commitRecord((prev) => {
        const next = structuredClone(prev);
        const lvl = next.levels[levelId];
        // Don't overwrite an already-passing submission with a failing retry
        if (!lvl.screenshotSubmission?.passed || submission.passed) {
          lvl.screenshotSubmission = submission;
        }
        return next;
      });
    },
    [commitRecord]
  );

  const toggleCompTIAStepCheck = useCallback(
    async (levelId: 1 | 2 | 3 | 4 | 5, stepNumber: number) => {
      await commitRecord((prev) => {
        const next = structuredClone(prev);
        const lvl = next.levels[levelId];
        const set = new Set(lvl.checkedSteps || []);
        if (set.has(stepNumber)) set.delete(stepNumber);
        else set.add(stepNumber);
        lvl.checkedSteps = Array.from(set).sort((a, b) => a - b);
        return next;
      });
    },
    [commitRecord]
  );

  const saveLevel4DocResult = useCallback(
    async (docForm: Level4DocumentationForm) => {
      await commitRecord((prev) => {
        const next = structuredClone(prev);
        next.levels[4].level4Doc = docForm;
        return next;
      });
    },
    [commitRecord]
  );

  const saveLevel5EscalationResult = useCallback(
    async (escForm: Level5EscalationForm) => {
      await commitRecord((prev) => {
        const next = structuredClone(prev);
        next.levels[5].level5Escalation = escForm;
        return next;
      });
    },
    [commitRecord]
  );

  const recordLevel5TrapClick = useCallback(async () => {
    await commitRecord((prev) => {
      const next = structuredClone(prev);
      const curr = next.levels[5].level5Escalation || {
        problemSummary: '',
        diagnosticFindings: '',
        verifiedWorking: '',
        requestedAction: '',
        localTrapTriggeredCount: 0,
      };
      next.levels[5].level5Escalation = {
        ...curr,
        localTrapTriggeredCount: (curr.localTrapTriggeredCount || 0) + 1,
      };
      return next;
    });
  }, [commitRecord]);

  const updateReferenceScreen = useCallback(async (screen: ReferenceScreenConfig) => {
    const saved = await saveReferenceScreen(screen);
    setReferenceScreens((prev) =>
      prev.map((item) => (item.screenIndex === saved.screenIndex ? saved : item))
    );
  }, []);

  const resetReferenceScreens = useCallback(async () => {
    const defaults = await resetReferenceScreensToDefaults();
    setReferenceScreens(defaults);
  }, []);

  const regenerateCertificateFeedback = useCallback(async () => {
    const curr = recordRef.current;
    if (!curr || !curr.certificate) return;
    const feedback = await generateCertificateFeedback(curr);
    const updatedCert: CertificateRecord = {
      ...curr.certificate,
      qualitativeFeedback: {
        headline: feedback.headline,
        strengthsSummary: feedback.strengthsSummary,
        growthTips: feedback.growthTips,
      },
    };
    const updatedRecord: StudentLabRecord = { ...curr, certificate: updatedCert };
    setRecord(updatedRecord);
    await saveCertificateRecord(updatedCert);
    await saveStudentProgress(updatedRecord);
  }, []);

  const liveElapsedSeconds = (record?.accumulatedSeconds || 0) + sessionDeltaSeconds;

  return (
    <LabProgressContext.Provider
      value={{
        record,
        referenceScreens,
        activeView,
        setActiveView,
        deviceMode,
        setDeviceMode,
        liveElapsedSeconds,
        geminiLive,
        geminiModel,
        isLevelUnlocked,
        isCertificateUnlocked,
        completeLevel0Station,
        appendHelpDeskExchange,
        appendMentorExchange,
        unlockHintTier,
        recordTicketScreenshot,
        toggleCompTIAStepCheck,
        saveLevel4DocResult,
        saveLevel5EscalationResult,
        recordLevel5TrapClick,
        updateReferenceScreen,
        resetReferenceScreens,
        regenerateCertificateFeedback,
      }}
    >
      {children}
    </LabProgressContext.Provider>
  );
}

export function useLabProgress() {
  const ctx = useContext(LabProgressContext);
  if (!ctx) throw new Error('useLabProgress must be used inside LabProgressContext');
  return ctx;
}
