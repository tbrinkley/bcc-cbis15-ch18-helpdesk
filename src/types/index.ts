export type UserRole = 'student' | 'instructor';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  studentId: string;
  role: UserRole;
  createdAt: string;
  lastLoginAt: string;
}

export interface ChatMessage {
  id: string;
  sender: 'student' | 'user' | 'mentor' | 'system';
  text: string;
  timestamp: string;
  meta?: {
    tier?: number;
    spoilerGuardTriggered?: boolean;
    cluesUnlocked?: string[];
  };
}

export interface HintUnlockRecord {
  tier: 1 | 2 | 3 | 4;
  levelId: number;
  unlockedAt: string;
  pointDeduction: number;
  studentReflection?: string; // Tier 3: "what they already tried"
  pastedDiagnosticOutput?: string; // Tier 4: pasted show/ipconfig output
  hintContent: string;
}

export interface ScreenshotSubmission {
  imageDataUrl: string; // Data URL (or Firebase Storage download URL)
  storagePath?: string;
  fileName: string;
  uploadedAt: string;
  passed: boolean;
  score: number; // 0-100 for Level 0 station, 0-10 for Levels 1-5
  feedback: string;
  detectedEvidence: string[];
  imageFingerprint?: string;
  aiSource: 'gemini-live' | 'local-ocr-vision' | 'sandbox-simulator';
}

export interface Level0StationProgress {
  stationId: number; // 1..6 (matching Station 0.1..0.6)
  completed: boolean;
  completedAt?: string;
  submission?: ScreenshotSubmission;
}

export interface Level4DocumentationForm {
  rootCause: string;
  exactFix: string;
  verificationTest: string;
  preventiveMeasure: string;
  submittedAt?: string;
  passed?: boolean;
  aiScore?: number; // 0..4
  aiFeedback?: string;
  fieldFeedback?: {
    rootCause: string;
    exactFix: string;
    verificationTest: string;
    preventiveMeasure: string;
  };
}

export interface Level5EscalationForm {
  problemSummary: string;
  diagnosticFindings: string;
  verifiedWorking: string;
  requestedAction: string;
  submittedAt?: string;
  passed?: boolean;
  aiScore?: number; // 0..4
  aiFeedback?: string;
  strengths?: string[];
  improvements?: string[];
  localTrapTriggeredCount: number;
}

export interface TicketLevelProgress {
  levelId: 1 | 2 | 3 | 4 | 5;
  startedAt?: string;
  completed: boolean;
  completedAt?: string;
  helpDeskChat: ChatMessage[];
  discoveredClues: string[];
  interviewScore: number; // max 4
  interviewTip?: string;
  mentorChat: ChatMessage[];
  unlockedHints: HintUnlockRecord[];
  spoilerBlocksCount: number;
  tier2UnlockedAt?: number; // epoch ms for 60s Tier 3 cooldown
  tier3UnlockedAt?: number; // epoch ms for 90s Tier 4 cooldown
  screenshotSubmission?: ScreenshotSubmission;
  screenshotScore: number; // max 10
  masteryScore: number; // max 4 (after hint deductions & L4/L5 form grading)
  totalLevelScore: number; // max 18
  checkedSteps: number[]; // CompTIA steps 1..7 checked in student's field guide
  level4Doc?: Level4DocumentationForm;
  level5Escalation?: Level5EscalationForm;
}

export interface SessionInterval {
  startedAt: string;
  endedAt: string;
  durationSeconds: number;
}

export interface CertificateRecord {
  verificationId: string;
  userId: string;
  studentName: string;
  studentEmail: string;
  studentId: string;
  courseName: string;
  institution: string;
  issuedAt: string;
  firstStartedAt: string;
  completedAt: string;
  totalElapsedSeconds: number;
  finalScore: number; // out of 100
  level0Score: number;
  levelScores: Record<number, number>;
  qualitativeFeedback: {
    headline: string;
    strengthsSummary: string;
    growthTips: string[];
  };
}

export interface StudentLabRecord {
  userId: string;
  fullName: string;
  email: string;
  studentId: string;
  role: UserRole;
  firstStartedAt: string;
  lastActiveAt: string;
  completedAt?: string;
  accumulatedSeconds: number;
  sessions: SessionInterval[];
  level0: {
    completed: boolean;
    completedAt?: string;
    score: number; // 0..10
    stations: Record<number, Level0StationProgress>;
  };
  levels: Record<1 | 2 | 3 | 4 | 5, TicketLevelProgress>;
  totalScore: number; // 0..100
  xp: number;
  earnedBadges: string[];
  certificate?: CertificateRecord;
}

export interface ReferenceScreenConfig {
  screenIndex: number; // 0..6
  stationLabel: string; // 'Screen 0' or 'Station 0.1'..'Station 0.6'
  title: string;
  deviceName: string;
  imageUrl: string;
  verified: boolean;
  confidence?: number;
  confirmationMessage: string;
  observedDetails?: string[];
  updatedAt: string;
  source: 'archive' | 'instructor-upload';
}

export interface Level0StationSpec {
  stationId: number; // 1..6
  screenIndex: number; // 1..6
  code: string; // '0.1'..'0.6'
  title: string;
  deviceName: string;
  deviceModel: string;
  deviceRole: string;
  plainEnglishBriefing: string;
  whyItMatters: string;
  clickPath: string[];
  expectedObservation: string;
  defaultImageUrl: string;
}

export interface TicketLevelSpec {
  levelId: 1 | 2 | 3 | 4 | 5;
  ticketNumber: string;
  title: string;
  subtitle: string;
  pktFileName: string;
  pktPath: string;
  estimatedMinutes: string;
  priority: 'P1 - Critical' | 'P2 - High' | 'P3 - Standard';
  lammleStepsLabel: string;
  primarySteps: number[];
  recommendedApproach: 'Bottom-Up' | 'Top-Down' | 'Divide & Conquer';
  osiFocus: string;
  callerName: string;
  callerRole: string;
  callerInitials: string;
  callerDepartment: string;
  openingMessage: string;
  ticketSummary: string;
  quickInterviewPrompts: string[];
  visionCheckSummary: string;
  requiresStep7Doc?: boolean;
  requiresEscalation?: boolean;
  badgeTitle: string;
  badgeIcon: string;
  hints: {
    tier1: string;
    tier2: string;
    tier3: string;
    tier4: string;
  };
}
