import type { StudentLabRecord, TicketLevelProgress } from '../types';
import { assetUrl, TICKET_LEVELS } from '../data/curriculum';

export function createEmptyTicketProgress(levelId: 1 | 2 | 3 | 4 | 5): TicketLevelProgress {
  const spec = TICKET_LEVELS.find((l) => l.levelId === levelId)!;
  return {
    levelId,
    completed: false,
    helpDeskChat: [
      {
        id: `init-${levelId}`,
        sender: 'user',
        text: spec.openingMessage,
        timestamp: new Date().toISOString(),
      },
    ],
    discoveredClues: [],
    interviewScore: 0,
    mentorChat: [
      {
        id: `mentor-init-${levelId}`,
        sender: 'mentor',
        text: `Welcome to ${spec.ticketNumber} (${spec.title}). I'm your Socratic AI Diagnostic Mentor. I won't spoil the fix commands, but I'll help you apply Todd Lammle's Chapter 18 methodology step by step. Start by interviewing ${spec.callerName}—or unlock Tier 1 below for a free approach check!`,
        timestamp: new Date().toISOString(),
      },
    ],
    unlockedHints: [],
    spoilerBlocksCount: 0,
    screenshotScore: 0,
    masteryScore: 0,
    totalLevelScore: 0,
    checkedSteps: [],
    level4Doc:
      levelId === 4
        ? { rootCause: '', exactFix: '', verificationTest: '', preventiveMeasure: '' }
        : undefined,
    level5Escalation:
      levelId === 5
        ? {
            problemSummary: '',
            diagnosticFindings: '',
            verifiedWorking: '',
            requestedAction: '',
            localTrapTriggeredCount: 0,
          }
        : undefined,
  };
}

export function createEmptyStudentRecord(params: {
  uid: string;
  fullName: string;
  email: string;
  studentId: string;
  role: 'student' | 'instructor';
}): StudentLabRecord {
  const now = new Date().toISOString();
  const stations: StudentLabRecord['level0']['stations'] = {};
  for (let i = 1; i <= 6; i++) {
    stations[i] = { stationId: i, completed: false };
  }

  return {
    userId: params.uid,
    fullName: params.fullName,
    email: params.email,
    studentId: params.studentId,
    role: params.role,
    firstStartedAt: now,
    lastActiveAt: now,
    accumulatedSeconds: 0,
    sessions: [],
    level0: {
      completed: false,
      score: 0,
      stations,
    },
    levels: {
      1: createEmptyTicketProgress(1),
      2: createEmptyTicketProgress(2),
      3: createEmptyTicketProgress(3),
      4: createEmptyTicketProgress(4),
      5: createEmptyTicketProgress(5),
    },
    totalScore: 0,
    xp: 0,
    earnedBadges: [],
  };
}

/**
 * Sample CBIS 15 cohort data pre-seeded in Local Sandbox Mode so the Instructor Dashboard
 * displays rich progress tables, hint analytics, transcripts, documentation, and CSV exports immediately.
 */
export function buildSampleCohort(): StudentLabRecord[] {
  const s1 = createEmptyStudentRecord({
    uid: 'demo-student-maya',
    fullName: 'Maya Alvarez',
    email: 'malvarez@my.barstow.edu',
    studentId: 'BCC904122',
    role: 'student',
  });
  s1.firstStartedAt = '2026-11-28T17:12:00.000Z';
  s1.completedAt = '2026-11-29T19:44:10.000Z';
  s1.lastActiveAt = '2026-11-29T19:44:10.000Z';
  s1.accumulatedSeconds = 2684; // 00:44:44 across 2 sessions
  s1.sessions = [
    { startedAt: '2026-11-28T17:12:00.000Z', endedAt: '2026-11-28T17:34:20.000Z', durationSeconds: 1340 },
    { startedAt: '2026-11-29T19:21:46.000Z', endedAt: '2026-11-29T19:44:10.000Z', durationSeconds: 1344 },
  ];
  s1.level0.completed = true;
  s1.level0.completedAt = '2026-11-28T17:26:00.000Z';
  s1.level0.score = 10;
  for (let i = 1; i <= 6; i++) {
    s1.level0.stations[i] = {
      stationId: i,
      completed: true,
      completedAt: '2026-11-28T17:26:00.000Z',
      submission: {
        imageDataUrl: assetUrl(`assets/reference/screen-${i}-${['', 'switch0-vlan', 'branch-router', 'radius-dhcp', 'lap-power', 'wlc-wlans', 'admin-pc'][i]}.jpeg`),
        fileName: `maya-station-0-${i}.png`,
        uploadedAt: '2026-11-28T17:26:00.000Z',
        passed: true,
        score: 100,
        feedback: `Verified navigation to Station 0.${i} baseline view.`,
        detectedEvidence: ['Correct Packet Tracer device and diagnostic view verified'],
        aiSource: 'gemini-live',
      },
    };
  }
  const s1Scores: Record<1 | 2 | 3 | 4 | 5, { img: number; int: number; mas: number }> = {
    1: { img: 10, int: 4, mas: 4 },
    2: { img: 10, int: 4, mas: 3.5 },
    3: { img: 10, int: 4, mas: 4 },
    4: { img: 10, int: 4, mas: 3.5 },
    5: { img: 10, int: 4, mas: 4 },
  };
  ([1, 2, 3, 4, 5] as const).forEach((lvl) => {
    const sc = s1Scores[lvl];
    s1.levels[lvl].completed = true;
    s1.levels[lvl].completedAt = '2026-11-29T19:42:00.000Z';
    s1.levels[lvl].screenshotScore = sc.img;
    s1.levels[lvl].interviewScore = sc.int;
    s1.levels[lvl].masteryScore = sc.mas;
    s1.levels[lvl].totalLevelScore = sc.img + sc.int + sc.mas;
    s1.levels[lvl].checkedSteps = [1, 2, 3, 4, 5, 6, 7];
    s1.levels[lvl].discoveredClues = ['Scope verified', 'Recent change identified', 'Exact symptoms confirmed'];
    s1.levels[lvl].helpDeskChat.push(
      {
        id: `maya-q-${lvl}`,
        sender: 'student',
        text: 'Are any other users or Wi-Fi devices affected, and did anything change right before this started?',
        timestamp: '2026-11-29T19:22:00.000Z',
      },
      {
        id: `maya-a-${lvl}`,
        sender: 'user',
        text: 'Good question—everyone else on Staff Wi-Fi is fine, it only started right after the recent change on Admin PC.',
        timestamp: '2026-11-29T19:22:15.000Z',
      }
    );
    s1.levels[lvl].screenshotSubmission = {
      imageDataUrl: assetUrl('assets/reference/screen-6-admin-pc.jpeg'),
      fileName: `maya-level-${lvl}-proof.png`,
      uploadedAt: '2026-11-29T19:40:00.000Z',
      passed: true,
      score: 10,
      feedback: 'Clear verification evidence matching the Level pass rubric.',
      detectedEvidence: ['Verified Packet Tracer command output', '0% packet loss / expected routing proof'],
      aiSource: 'gemini-live',
    };
  });
  s1.levels[2].unlockedHints = [
    {
      tier: 1,
      levelId: 2,
      unlockedAt: '2026-11-28T17:30:00.000Z',
      pointDeduction: 0,
      hintContent: TICKET_LEVELS[1].hints.tier1,
    },
    {
      tier: 2,
      levelId: 2,
      unlockedAt: '2026-11-28T17:31:00.000Z',
      pointDeduction: 0.5,
      hintContent: TICKET_LEVELS[1].hints.tier2,
    },
  ];
  s1.levels[4].unlockedHints = [
    {
      tier: 1,
      levelId: 4,
      unlockedAt: '2026-11-29T19:30:00.000Z',
      pointDeduction: 0,
      hintContent: TICKET_LEVELS[3].hints.tier1,
    },
  ];
  s1.levels[4].level4Doc = {
    rootCause:
      'RADIUS Server DHCP serverPool had Default Gateway misconfigured as 0.0.0.0 instead of 192.168.1.1, so Admin PC received no gateway upon switching to DHCP.',
    exactFix:
      'Opened RADIUS Server -> Services -> DHCP, selected serverPool, set Default Gateway to 192.168.1.1, clicked Save, then renewed DHCP lease on Admin PC (ipconfig /renew).',
    verificationTest:
      'Verified ipconfig displayed Default Gateway 192.168.1.1 and confirmed ping 192.168.10.5 returned 4/4 replies (0% packet loss).',
    preventiveMeasure:
      'Add a peer-review checklist for DHCP scope edits and store baseline DHCP pool exports in campus network documentation.',
    submittedAt: '2026-11-29T19:37:00.000Z',
    passed: true,
    aiScore: 3.5,
    aiFeedback: 'Thorough, technically accurate Step 7 change record with clear end-to-end verification and preventive control.',
  };
  s1.levels[5].level5Escalation = {
    problemSummary:
      'Barstow branch cannot reach District HQ reporting server at 10.50.0.10 following District migration to 10.50.0.0/24.',
    diagnosticFindings:
      'Admin PC tracert 10.50.0.10 terminates at Branch Router (192.168.1.1). Branch Router show ip route confirms only connected LAN subnets (192.168.1.0, 10.0, 20.0) exist—no static/dynamic route or default route to 10.50.0.0/24.',
    verifiedWorking:
      'Verified Admin PC Layer 1–3 LAN connectivity: ping 192.168.1.1 (0% loss) and ping 192.168.1.2 (0% loss) both succeed.',
    requestedAction:
      'Escalating to District Router Group (Tier-2/3) to add authorized enterprise WAN routing to 10.50.0.0/24 on Branch Router; Tier-1 Help Desk lacks WAN routing change privileges.',
    submittedAt: '2026-11-29T19:43:00.000Z',
    passed: true,
    aiScore: 4,
    aiFeedback: 'Exemplary Tier-1 escalation handoff with exact routing evidence, verified local scope, and clear boundary discipline.',
    localTrapTriggeredCount: 0,
  };
  s1.totalScore = 99;
  s1.xp = 1240;
  s1.earnedBadges = [
    'Topology Scout',
    'Physical Layer Detective',
    'VLAN Tracer',
    'DNS Resolver',
    'Change Control Steward',
    'Escalation Specialist',
  ];
  s1.certificate = {
    verificationId: 'BCC-CBIS15-2026-4122-K8M4NP',
    userId: s1.userId,
    studentName: s1.fullName,
    studentEmail: s1.email,
    studentId: s1.studentId,
    courseName: 'CBIS 15 — Chapter 18 Network Troubleshooting',
    institution: 'Barstow Community College',
    issuedAt: '2026-11-29T19:44:10.000Z',
    firstStartedAt: s1.firstStartedAt,
    completedAt: s1.completedAt,
    totalElapsedSeconds: s1.accumulatedSeconds,
    finalScore: 99,
    level0Score: 10,
    levelScores: { 1: 18, 2: 17.5, 3: 18, 4: 17.5, 5: 18 },
    qualitativeFeedback: {
      headline: 'Methodical CompTIA Layer-by-Layer Troubleshooter',
      strengthsSummary:
        'Maya consistently established scope before touching device configs, translated vague user complaints into crisp OSI hypotheses, and delivered an enterprise-ready Level 5 escalation handoff without falling for premature local workarounds.',
      growthTips: [
        'In zero-documentation Layer 2 outages (Level 2), run `show vlan brief` and verify cable port mappings immediately after confirming green link status to save a hint tier.',
        'Include rollback steps alongside preventive controls in Step 7 change documentation for production DHCP edits.',
      ],
    },
  };

  // Student 2 — In Progress at Level 4 with higher hint usage
  const s2 = createEmptyStudentRecord({
    uid: 'demo-student-jordan',
    fullName: 'Jordan Brooks',
    email: 'jbrooks@my.barstow.edu',
    studentId: 'BCC904287',
    role: 'student',
  });
  s2.firstStartedAt = '2026-11-29T16:10:00.000Z';
  s2.lastActiveAt = '2026-11-29T20:15:00.000Z';
  s2.accumulatedSeconds = 1945;
  s2.level0.completed = true;
  s2.level0.score = 10;
  for (let i = 1; i <= 6; i++) s2.level0.stations[i].completed = true;
  ([1, 2, 3] as const).forEach((lvl) => {
    s2.levels[lvl].completed = true;
    s2.levels[lvl].screenshotScore = 10;
    s2.levels[lvl].interviewScore = lvl === 2 ? 3 : 3.5;
    s2.levels[lvl].masteryScore = lvl === 2 ? 1.5 : 3;
    s2.levels[lvl].totalLevelScore =
      s2.levels[lvl].screenshotScore + s2.levels[lvl].interviewScore + s2.levels[lvl].masteryScore;
  });
  s2.levels[2].unlockedHints = [
    { tier: 1, levelId: 2, unlockedAt: '2026-11-29T16:40:00.000Z', pointDeduction: 0, hintContent: TICKET_LEVELS[1].hints.tier1 },
    { tier: 2, levelId: 2, unlockedAt: '2026-11-29T16:42:00.000Z', pointDeduction: 0.5, hintContent: TICKET_LEVELS[1].hints.tier2 },
    {
      tier: 3,
      levelId: 2,
      unlockedAt: '2026-11-29T16:44:00.000Z',
      pointDeduction: 1.0,
      studentReflection: 'Checked cable and ipconfig on Admin PC; IP is 192.168.1.10 and link is green.',
      hintContent: TICKET_LEVELS[1].hints.tier3,
    },
    {
      tier: 4,
      levelId: 2,
      unlockedAt: '2026-11-29T16:46:30.000Z',
      pointDeduction: 1.5,
      pastedDiagnosticOutput: '20 Guest active Fa0/4',
      hintContent: TICKET_LEVELS[1].hints.tier4,
    },
  ];
  s2.levels[2].spoilerBlocksCount = 2;
  s2.levels[3].unlockedHints = [
    { tier: 1, levelId: 3, unlockedAt: '2026-11-29T17:02:00.000Z', pointDeduction: 0, hintContent: TICKET_LEVELS[2].hints.tier1 },
    { tier: 2, levelId: 3, unlockedAt: '2026-11-29T17:04:00.000Z', pointDeduction: 0.5, hintContent: TICKET_LEVELS[2].hints.tier2 },
  ];
  s2.levels[4].unlockedHints = [
    { tier: 1, levelId: 4, unlockedAt: '2026-11-29T20:05:00.000Z', pointDeduction: 0, hintContent: TICKET_LEVELS[3].hints.tier1 },
    { tier: 2, levelId: 4, unlockedAt: '2026-11-29T20:08:00.000Z', pointDeduction: 0.5, hintContent: TICKET_LEVELS[3].hints.tier2 },
    {
      tier: 3,
      levelId: 4,
      unlockedAt: '2026-11-29T20:10:15.000Z',
      pointDeduction: 1.0,
      studentReflection: 'Pinged 192.168.1.2 successfully, ping 192.168.10.5 fails after switching to DHCP.',
      hintContent: TICKET_LEVELS[3].hints.tier3,
    },
  ];
  s2.totalScore = 57.5;
  s2.xp = 680;
  s2.earnedBadges = ['Topology Scout', 'Physical Layer Detective', 'VLAN Tracer', 'DNS Resolver'];

  // Student 3 — Completed with 91.5/100 (triggered Level 5 trap once before escalating)
  const s3 = createEmptyStudentRecord({
    uid: 'demo-student-devika',
    fullName: 'Devika Patel',
    email: 'dpatel@my.barstow.edu',
    studentId: 'BCC903915',
    role: 'student',
  });
  s3.firstStartedAt = '2026-11-27T18:00:00.000Z';
  s3.completedAt = '2026-11-28T21:12:00.000Z';
  s3.lastActiveAt = '2026-11-28T21:12:00.000Z';
  s3.accumulatedSeconds = 3120;
  s3.level0.completed = true;
  s3.level0.score = 10;
  for (let i = 1; i <= 6; i++) s3.level0.stations[i].completed = true;
  const s3Scores: Record<1 | 2 | 3 | 4 | 5, { img: number; int: number; mas: number }> = {
    1: { img: 10, int: 3.5, mas: 4 },
    2: { img: 10, int: 3.5, mas: 2.5 },
    3: { img: 10, int: 4, mas: 3.5 },
    4: { img: 10, int: 3.5, mas: 2.5 },
    5: { img: 10, int: 3.5, mas: 3 },
  };
  ([1, 2, 3, 4, 5] as const).forEach((lvl) => {
    const sc = s3Scores[lvl];
    s3.levels[lvl].completed = true;
    s3.levels[lvl].screenshotScore = sc.img;
    s3.levels[lvl].interviewScore = sc.int;
    s3.levels[lvl].masteryScore = sc.mas;
    s3.levels[lvl].totalLevelScore = sc.img + sc.int + sc.mas;
  });
  s3.levels[4].unlockedHints = [
    { tier: 1, levelId: 4, unlockedAt: '2026-11-28T20:20:00.000Z', pointDeduction: 0, hintContent: TICKET_LEVELS[3].hints.tier1 },
    { tier: 2, levelId: 4, unlockedAt: '2026-11-28T20:24:00.000Z', pointDeduction: 0.5, hintContent: TICKET_LEVELS[3].hints.tier2 },
    { tier: 3, levelId: 4, unlockedAt: '2026-11-28T20:27:00.000Z', pointDeduction: 1.0, studentReflection: 'Ran ipconfig and noticed default gateway was 0.0.0.0', hintContent: TICKET_LEVELS[3].hints.tier3 },
  ];
  s3.levels[5].level5Escalation = {
    problemSummary: 'Branch Admin PC cannot reach District HQ 10.50.0.10 despite healthy local LAN.',
    diagnosticFindings: 'show ip route on Branch Router shows no entry for 10.50.0.0/24; tracert stops at 192.168.1.1.',
    verifiedWorking: 'Local ping to 192.168.1.1 and 192.168.1.2 succeeds with 0% loss.',
    requestedAction: 'Router Group needs to provision WAN routing to 10.50.0.0/24.',
    submittedAt: '2026-11-28T21:10:00.000Z',
    passed: true,
    aiScore: 3.5,
    aiFeedback: 'Solid escalation proof after reviewing Tier-1 change boundaries.',
    localTrapTriggeredCount: 1,
  };
  s3.totalScore = 93.5;
  s3.xp = 1175;
  s3.earnedBadges = [
    'Topology Scout',
    'Physical Layer Detective',
    'VLAN Tracer',
    'DNS Resolver',
    'Change Control Steward',
    'Escalation Specialist',
  ];
  s3.certificate = {
    verificationId: 'BCC-CBIS15-2026-3915-R7V2QW',
    userId: s3.userId,
    studentName: s3.fullName,
    studentEmail: s3.email,
    studentId: s3.studentId,
    courseName: 'CBIS 15 — Chapter 18 Network Troubleshooting',
    institution: 'Barstow Community College',
    issuedAt: '2026-11-28T21:12:00.000Z',
    firstStartedAt: s3.firstStartedAt,
    completedAt: s3.completedAt,
    totalElapsedSeconds: s3.accumulatedSeconds,
    finalScore: 93.5,
    level0Score: 10,
    levelScores: { 1: 17.5, 2: 16, 3: 17.5, 4: 16, 5: 16.5 },
    qualitativeFeedback: {
      headline: 'Resilient Systems Troubleshooter',
      strengthsSummary:
        'Devika demonstrated persistence across all six Packet Tracer topologies, successfully resolving physical, VLAN, DNS, and DHCP faults and producing clean verification evidence.',
      growthTips: [
        'Always verify Tier-1 authorization boundaries before attempting local router edits on enterprise WAN faults.',
        'Ask targeted scope questions earlier in Step 1 interviews to capture full 4/4 interview credit.',
      ],
    },
  };

  // Student 4 — Currently in Level 0 Boot Camp (3/6 stations done)
  const s4 = createEmptyStudentRecord({
    uid: 'demo-student-carlos',
    fullName: 'Carlos Mendez',
    email: 'cmendez@my.barstow.edu',
    studentId: 'BCC904510',
    role: 'student',
  });
  s4.firstStartedAt = '2026-11-29T21:05:00.000Z';
  s4.lastActiveAt = '2026-11-29T21:18:00.000Z';
  s4.accumulatedSeconds = 780;
  s4.level0.stations[1].completed = true;
  s4.level0.stations[2].completed = true;
  s4.level0.stations[3].completed = true;
  s4.level0.score = 5;
  s4.totalScore = 5;
  s4.xp = 90;

  return [s1, s2, s3, s4];
}
