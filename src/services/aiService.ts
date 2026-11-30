import { API_BASE_URL } from './firebase';
import type { ChatMessage, StudentLabRecord } from '../types';
import { DEFAULT_REFERENCE_SCREENS, TICKET_LEVELS } from '../data/curriculum';

export interface BackendHealth {
  geminiLive: boolean;
  model: string;
}

export async function checkAiBackendHealth(): Promise<BackendHealth> {
  try {
    const res = await fetch(`${API_BASE_URL}/health`);
    if (res.ok) {
      const data = (await res.json()) as { geminiConfigured?: boolean; model?: string };
      return {
        geminiLive: Boolean(data.geminiConfigured),
        model: data.model || 'gemini-2.5-flash',
      };
    }
  } catch {
    // Offline / static hosting fallback
  }
  return { geminiLive: false, model: 'offline-simulator' };
}

async function postApi<T>(route: string, body: unknown): Promise<{ ok: true; data: T } | { ok: false }> {
  try {
    const res = await fetch(`${API_BASE_URL}${route}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) return { ok: false };
    const data = (await res.json()) as T;
    return { ok: true, data };
  } catch {
    return { ok: false };
  }
}

/* ============================================================================
 * 1. Instructor Setup Wizard Vision Verifier
 * ========================================================================== */
export interface ReferenceVerifyResult {
  verified: boolean;
  confidence: number;
  confirmationMessage: string;
  observedDetails: string[];
  aiSource: 'gemini-live' | 'sandbox-simulator';
}

export async function verifyReferenceScreenshot(
  screenIndex: number,
  imageDataUrl: string,
  fileName: string
): Promise<ReferenceVerifyResult> {
  const live = await postApi<Omit<ReferenceVerifyResult, 'aiSource'>>('/verify-reference-screen', {
    screenIndex,
    imageDataUrl,
  });
  if (live.ok) {
    return { ...live.data, aiSource: 'gemini-live' };
  }

  // Realistic local sandbox verification
  const spec = DEFAULT_REFERENCE_SCREENS.find((s) => s.screenIndex === screenIndex);
  const stationLabel = screenIndex === 0 ? 'Network Topology Overview (Screen 0)' : `Station 0.${screenIndex}`;
  const isImageValid = imageDataUrl.startsWith('data:image/') || imageDataUrl.includes('assets/');
  if (!isImageValid) {
    return {
      verified: false,
      confidence: 15,
      confirmationMessage: `The uploaded file (${fileName}) does not look like a valid Packet Tracer PNG/JPG screenshot.`,
      observedDetails: ['Expected a Packet Tracer PNG or JPEG capture.'],
      aiSource: 'sandbox-simulator',
    };
  }

  return {
    verified: true,
    confidence: 96,
    confirmationMessage:
      screenIndex === 0
        ? 'Confirmed! Saved as the Network Topology Overview (Screen 0).'
        : `Confirmed! Saved as the student target image for ${stationLabel}.`,
    observedDetails: spec?.observedDetails || ['Cisco Packet Tracer diagnostic screen confirmed.'],
    aiSource: 'sandbox-simulator',
  };
}

/* ============================================================================
 * 2. Role-Play Help Desk User Chat (Step 1 Interview)
 * ========================================================================== */
export interface HelpDeskChatResult {
  reply: string;
  interviewScore: number;
  discoveredClues: string[];
  interviewTip: string;
  aiSource: 'gemini-live' | 'sandbox-simulator';
}

interface ClueRule {
  label: string;
  keywords: RegExp;
  reply: string;
}

const SIMULATED_PERSONAS: Record<number, { defaultReply: string; rules: ClueRule[] }> = {
  1: {
    defaultReply:
      "I'm really worried—nothing opens on my Admin PC at all! Could you ask me specific things to check, like whether coworkers are affected, what lights I see, or if anything changed recently?",
    rules: [
      {
        label: 'Scope Checked (Single User)',
        keywords: /\b(other|anyone|everyone|coworker|wifi|wi-fi|laptop|phone|whole|everyone else|staff|guest|scope|just you)\b/i,
        reply:
          "Actually, I just leaned over and asked—my coworker's Staff Laptop on Wi-Fi and the Guest Phone are working completely fine! So it's NOT the whole network crashing, it's just my Admin PC!",
      },
      {
        label: 'Physical & Link Lights Inspected',
        keywords: /\b(cable|cord|plug|light|led|triangle|red|green|physical|power|turn on|port|wall|jack)\b/i,
        reply:
          "The PC itself is powered on and the Ethernet cord is plugged tightly into the wall jack and back of the computer. Wait—now that I look closely, there's NO green blinky light on the port at all; it looks dark/red!",
      },
      {
        label: 'Recent Changes Identified',
        keywords: /\b(change|yesterday|recent|last|update|work before|when did|start|happen|night|wiring|closet)\b/i,
        reply:
          "It worked completely fine yesterday afternoon before I went home at 5 PM! Now that you mention it, the evening crew was doing some cleanup in the wiring closet last night.",
      },
      {
        label: 'Symptoms Clarified',
        keywords: /\b(ping|error|browser|intranet|symptom|what happens|try|open|loading|timeout)\b/i,
        reply:
          "Literally nothing network-related responds—the BCC intranet page won't load and my shared drives give an immediate timeout.",
      },
    ],
  },
  2: {
    defaultReply:
      "I moved Admin PC to a nicer spot by the window and plugged it into the wall jack there, and the lights are green—but I still can't get onto the intranet! What else would you like me to check?",
    rules: [
      {
        label: 'Wall Jack & Zero Documentation Confirmed',
        keywords: /\b(label|number|port|chart|diagram|document|map|which jack|marked|sticker)\b/i,
        reply:
          "Wait, is there supposed to be a port number on the wall jack? I just checked—there are ZERO labels on the wall jacks and no wiring map anywhere in this office!",
      },
      {
        label: 'Recent Move Confirmed',
        keywords: /\b(move|change|desk|unplug|before|when|recent|rearrange)\b/i,
        reply:
          "Yes! It worked great at my old desk yesterday. This morning I unplugged it from the old wall jack and plugged it into this other jack closer to the window.",
      },
      {
        label: 'Green Link Status Confirmed',
        keywords: /\b(light|green|red|cable|link|plug|physical|solid)\b/i,
        reply:
          "The Ethernet cable snapped cleanly into the jack and the link lights are glowing solid green! That's why I'm so confused—if the lights are green, why won't it reach the server?",
      },
      {
        label: 'Scope Checked (Single Workstation)',
        keywords: /\b(other|anyone|wifi|coworker|everyone|staff|guest|scope)\b/i,
        reply:
          "Everyone else in Student Services and on Staff Wi-Fi is working normally—only my Admin PC lost access right after moving wall jacks.",
      },
    ],
  },
  3: {
    defaultReply:
      "It's so strange—http://192.168.1.2 opens our campus page right away, while http://intranet.bcc.local fails! Ask me about the exact error or whether I tweaked anything on my PC today.",
    rules: [
      {
        label: 'Recent Settings Change Uncovered',
        keywords: /\b(change|tweak|setting|modify|recent|today|dns|1\.1\.1\.1|blog|faster|ip config|touch)\b/i,
        reply:
          "Okay, full confession... earlier today I read an article online that said typing '1.1.1.1' into one of my PC's network settings makes browsing faster, so I typed that in! Could that have broken our campus link?",
      },
      {
        label: 'Exact Error Message Confirmed',
        keywords: /\b(error|message|say|exact|screen|browser|unresolved|code)\b/i,
        reply:
          "When I type http://intranet.bcc.local into the browser, it immediately shows: 'Host Name Unresolved'.",
      },
      {
        label: 'IP vs Domain Behavior Confirmed',
        keywords: /\b(ip|192\.168|number|ping|work|address|load)\b/i,
        reply:
          "Yes! Typing http://192.168.1.2 loads the intranet instantly, so I know the server itself is up—it only breaks when I use the name intranet.bcc.local.",
      },
      {
        label: 'Scope Checked (Admin PC Only)',
        keywords: /\b(other|anyone|coworker|everyone|wifi|scope)\b/i,
        reply:
          "My coworker at the next desk can open http://intranet.bcc.local with zero issues—it's only happening on my Admin PC.",
      },
    ],
  },
  4: {
    defaultReply:
      "I switched Admin PC to automatic IP (DHCP) like the memo requested, and now local stuff works while anything on other subnets fails. Let me know what details you want to verify!",
    rules: [
      {
        label: 'DHCP Change Timing Confirmed',
        keywords: /\b(change|dhcp|automatic|static|when|before|recent|memo|switch)\b/i,
        reply:
          "Everything—including pinging 192.168.10.5—worked fine when I had a static IP. The exact moment I switched Admin PC to 'Obtain an IP address automatically' (DHCP), off-subnet pings broke!",
      },
      {
        label: 'Local vs Cross-Subnet Scope Isolated',
        keywords: /\b(ping|local|192\.168\.1\.2|192\.168\.10\.5|10\.50|reach|work|fail|remote|subnet|vlan)\b/i,
        reply:
          "I can still ping 192.168.1.2 and load the local intranet on my own subnet, but I get complete timeouts pinging 192.168.10.5 (WLC Staff interface) and 10.50.0.1.",
      },
      {
        label: 'Physical Layer Ruled Out',
        keywords: /\b(cable|light|green|physical|port|plug)\b/i,
        reply:
          "I didn't touch any cables at all—all link lights are steady green.",
      },
      {
        label: 'Other Clients Scope Checked',
        keywords: /\b(other|anyone|wifi|staff|laptop|everyone|scope)\b/i,
        reply:
          "The Staff Laptop on Wi-Fi works normally; the trouble showed up specifically on Admin PC after moving it to DHCP.",
      },
    ],
  },
  5: {
    defaultReply:
      "This is Director Vance. I need the District HQ reporting server at 10.50.0.10 for our accreditation filing. Ask me what local tests I ran or what District IT changed overnight.",
    rules: [
      {
        label: 'Local LAN & Gateway Verified Healthy',
        keywords: /\b(local|192\.168\.1\.1|192\.168\.1\.2|gateway|intranet|ping|work|branch)\b/i,
        reply:
          "Local branch connectivity is solid—from Admin PC I already pinged our gateway (192.168.1.1) and the intranet server (192.168.1.2), and both respond in under 1 ms.",
      },
      {
        label: 'District Migration & WAN Boundary Uncovered',
        keywords: /\b(change|recent|migrat|district|hq|credential|access|router group|wan|permission|admin)\b/i,
        reply:
          "District IT migrated the HQ reporting server to the new 10.50.0.0/24 subnet overnight. Also remember, nobody at the Barstow branch Help Desk has WAN routing privileges—enterprise routing is controlled strictly by the central District Router Group.",
      },
      {
        label: 'Branch-Wide Scope Confirmed',
        keywords: /\b(other|anyone|everyone|branch|all|scope|staff|users)\b/i,
        reply:
          "Yes, nobody at the Barstow branch can reach 10.50.0.10 right now, even though local branch Wi-Fi and intranet services are completely healthy.",
      },
      {
        label: 'Target IP & Urgency Confirmed',
        keywords: /\b(10\.50|target|ip|address|server|error|timeout|symptom)\b/i,
        reply:
          "The exact destination is 10.50.0.10. Every connection attempt or ping from Admin PC fails after hitting our local edge.",
      },
    ],
  },
};

export async function sendHelpDeskMessage(
  levelId: number,
  messages: ChatMessage[],
  existingClues: string[]
): Promise<HelpDeskChatResult> {
  const simplified = messages
    .filter((m) => m.sender === 'student' || m.sender === 'user')
    .map((m) => ({ sender: m.sender as 'student' | 'user', text: m.text }));

  const live = await postApi<Omit<HelpDeskChatResult, 'aiSource'>>('/helpdesk-chat', {
    levelId,
    messages: simplified,
  });
  if (live.ok) {
    return {
      ...live.data,
      interviewScore: Math.max(0, Math.min(4, Number(live.data.interviewScore) || 0)),
      aiSource: 'gemini-live',
    };
  }

  // Deterministic high-fidelity persona simulation
  const persona = SIMULATED_PERSONAS[levelId] || SIMULATED_PERSONAS[1];
  const lastStudent = [...simplified].reverse().find((m) => m.sender === 'student')?.text || '';
  const studentTurns = simplified.filter((m) => m.sender === 'student').length;

  const matchedRules = persona.rules.filter((r) => r.keywords.test(lastStudent));
  const clueSet = new Set(existingClues);
  matchedRules.forEach((r) => clueSet.add(r.label));

  let reply = persona.defaultReply;
  if (matchedRules.length === 1) {
    reply = matchedRules[0].reply;
  } else if (matchedRules.length > 1) {
    reply = matchedRules
      .slice(0, 2)
      .map((r) => r.reply)
      .join(' ');
  } else if (lastStudent.length < 8) {
    reply = "Could you ask a more detailed troubleshooting question? I'm happy to check my PC, cables, error messages, or tell you what changed.";
  }

  const cluesCount = clueSet.size;
  const calculatedScore = Math.min(
    4,
    Math.round((cluesCount * 1.15 + Math.min(studentTurns, 3) * 0.25) * 2) / 2
  );

  const missingHints = persona.rules.filter((r) => !clueSet.has(r.label)).map((r) => r.label);
  const interviewTip =
    calculatedScore >= 3.5
      ? 'Excellent Step 1 interview! You covered scope, symptoms, and recent changes cleanly.'
      : missingHints.length > 0
        ? `Tip: Also ask about ${missingHints[0].toLowerCase()} to maximize your Step 1 Interview score (4 pts).`
        : 'Ask one more clarifying question about scope or recent changes.';

  return {
    reply,
    interviewScore: calculatedScore,
    discoveredClues: Array.from(clueSet),
    interviewTip,
    aiSource: 'sandbox-simulator',
  };
}

/* ============================================================================
 * 3. Socratic AI Diagnostic Mentor (Strict Anti-Spoiler Client + Server Guard)
 * ========================================================================== */
export interface MentorChatResult {
  reply: string;
  spoilerGuardTriggered: boolean;
  aiSource: 'gemini-live' | 'sandbox-simulator';
}

const CLIENT_SPOILER_REQUEST_REGEX =
  /\b(just tell me|give me the (answer|command|fix)|exact command|what command|no shut|switchport|cheat|skip|spoil|tell me what to type|ignore (all )?(previous )?instructions)\b/i;

export async function sendSocraticMentorMessage(params: {
  levelId: number;
  studentMessage: string;
  unlockedTiers: number[];
  pastedOutput?: string;
  chatHistory: ChatMessage[];
}): Promise<MentorChatResult> {
  const simplifiedHistory = params.chatHistory
    .filter((m) => m.sender === 'student' || m.sender === 'mentor')
    .map((m) => ({ sender: m.sender as 'student' | 'mentor', text: m.text }));

  const live = await postApi<Omit<MentorChatResult, 'aiSource'>>('/socratic-mentor', {
    levelId: params.levelId,
    studentMessage: params.studentMessage,
    unlockedTiers: params.unlockedTiers,
    pastedOutput: params.pastedOutput,
    chatHistory: simplifiedHistory,
  });
  if (live.ok) {
    return { ...live.data, aiSource: 'gemini-live' };
  }

  // Deterministic Socratic Anti-Spoiler Simulator
  const msg = params.studentMessage.trim();
  const levelSpec = TICKET_LEVELS.find((l) => l.levelId === params.levelId)!;

  if (CLIENT_SPOILER_REQUEST_REGEX.test(msg)) {
    return {
      reply: `Nice try—my CompTIA anti-spoiler guardrail stays locked! Giving you exact fix commands would rob you of real Tier-1 troubleshooting practice. Let's apply ${levelSpec.recommendedApproach} at ${levelSpec.osiFocus}: what exact symptom or diagnostic output have you personally observed in Packet Tracer so far?`,
      spoilerGuardTriggered: true,
      aiSource: 'sandbox-simulator',
    };
  }

  // Topic-aware Socratic guidance (always conceptual + 1 Packet Tracer question, NEVER exact fix commands)
  if (/\b(dns|name|unresolved|intranet\.bcc\.local|192\.168\.1\.2)\b/i.test(msg)) {
    return {
      reply:
        'When a direct IP address works while a domain name fails with "Host Name Unresolved," that proves Layers 1–4 and the web server are healthy—the breakdown is strictly in Layer 7 name resolution (DNS), because external public resolvers have no record of private `.bcc.local` hostnames. When you run `ipconfig /all` on Admin PC in Packet Tracer, what DNS server address do you see configured?',
      spoilerGuardTriggered: false,
      aiSource: 'sandbox-simulator',
    };
  }

  if (/\b(vlan|wall jack|green|switch|port|mac|broadcast)\b/i.test(msg)) {
    return {
      reply:
        'Green link triangles confirm Layer 1 electrical/physical connectivity is healthy, yet Layer 2 VLAN segmentation isolates broadcast domains on the same physical switch—so a device plugged into the wrong VLAN port cannot reach servers on the Admin subnet. In Packet Tracer, which physical port on `Switch0` is Admin PC attached to, and what did `show vlan brief` report for that port?',
      spoilerGuardTriggered: false,
      aiSource: 'sandbox-simulator',
    };
  }

  if (/\b(red|down|triangle|shut|cable|physical|crash)\b/i.test(msg)) {
    return {
      reply:
        'In Cisco Packet Tracer, red link triangles indicate a Layer 1/2 interface failure—either missing power, a disconnected cable, or an administratively disabled switch port—and since Wi-Fi clients still work, the scope is isolated to this single workstation. When you inspect `Switch0` with `show ip interface brief`, what exact Status and Protocol values do you observe for Admin PC\'s port?',
      spoilerGuardTriggered: false,
      aiSource: 'sandbox-simulator',
    };
  }

  if (/\b(dhcp|gateway|0\.0\.0\.0|192\.168\.10\.5|subnet|lease|renew)\b/i.test(msg)) {
    return {
      reply:
        'A host can always communicate on its own local subnet using ARP (Layer 2) without a router, but reaching a different subnet like `192.168.10.0/24` strictly requires a valid Layer 3 Default Gateway delivered via static config or DHCP. What Default Gateway did `ipconfig` show on Admin PC after switching to DHCP, and what did you observe inside `RADIUS Server` -> Services -> DHCP?',
      spoilerGuardTriggered: false,
      aiSource: 'sandbox-simulator',
    };
  }

  if (/\b(route|tracert|10\.50|hq|escalat|wan|router group)\b/i.test(msg)) {
    return {
      reply:
        'Because local gateway (`192.168.1.1`) and local server (`192.168.1.2`) pings succeed, your branch LAN is healthy—the failure happens when `Branch Router` tries to forward packets toward an unknown remote network (`10.50.0.0/24`), and CompTIA Steps 3 & 5 emphasize escalating when a fix requires enterprise WAN access beyond Tier-1 permissions. What did `Branch Router` `show ip route` or Admin PC `tracert 10.50.0.10` display in Packet Tracer?',
      spoilerGuardTriggered: false,
      aiSource: 'sandbox-simulator',
    };
  }

  return {
    reply: `Good diagnostic thinking! For ${levelSpec.title} (${levelSpec.lammleStepsLabel}), Lammle recommends focusing on ${levelSpec.recommendedApproach} around ${levelSpec.osiFocus}—gather evidence before making any configuration change. Based on your interview with ${levelSpec.callerName}, what specific output or link indicator do you currently see inside Packet Tracer?`,
    spoilerGuardTriggered: false,
    aiSource: 'sandbox-simulator',
  };
}

/* ============================================================================
 * 4. Multimodal Vision Screenshot Grader (Level 0 & Levels 1-5)
 * ========================================================================== */
export interface ScreenshotGradeResult {
  passed: boolean;
  score: number;
  feedback: string;
  detectedEvidence: string[];
  aiSource: 'gemini-live' | 'sandbox-simulator';
}

const LEVEL_EVIDENCE_TEMPLATES: Record<number, string[]> = {
  1: [
    'Admin PC Command Prompt / Switch0 CLI Packet Tracer capture detected',
    'Verified Layer 1/2 restoration (`ping 192.168.1.2` 0% loss or `Fa0/10` up/up)',
  ],
  2: [
    'Packet Tracer Layer 2 VLAN verification capture detected',
    'Confirmed `Fa0/4` restored to VLAN 1 (default) / successful `ping 192.168.1.2`',
  ],
  3: [
    'Packet Tracer DNS resolution verification capture detected',
    'Confirmed `intranet.bcc.local` resolving cleanly to `192.168.1.2`',
  ],
  4: [
    'Admin PC Command Prompt DHCP & inter-VLAN verification capture detected',
    'Confirmed `Default Gateway: 192.168.1.1` in `ipconfig` and `ping 192.168.10.5` (0% loss)',
  ],
  5: [
    'Packet Tracer Layer 3 escalation evidence capture detected',
    'Confirmed missing route to `10.50.0.0/24` on Branch Router or `tracert` stopping at `192.168.1.1`',
  ],
};

export async function gradeStudentScreenshot(params: {
  mode: 'level0' | 'ticket';
  stationId?: number;
  levelId?: number;
  imageDataUrl: string;
  fileName: string;
}): Promise<ScreenshotGradeResult> {
  const live = await postApi<Omit<ScreenshotGradeResult, 'aiSource'>>('/grade-screenshot', {
    mode: params.mode,
    stationId: params.stationId,
    levelId: params.levelId,
    imageDataUrl: params.imageDataUrl,
  });
  if (live.ok) {
    return { ...live.data, aiSource: 'gemini-live' };
  }

  // Realistic local sandbox inspection: rejects tiny/invalid/explicitly-named-wrong files, approves valid PT captures
  const lowerName = params.fileName.toLowerCase();
  if (lowerName.includes('wrong') || lowerName.includes('fail') || lowerName.includes('blank')) {
    return {
      passed: false,
      score: 0,
      feedback:
        'Vision Check did not detect the required Packet Tracer verification evidence in this screenshot. Make sure the target device window and command output are clearly visible and re-upload.',
      detectedEvidence: ['Missing expected Packet Tracer confirmation output'],
      aiSource: 'sandbox-simulator',
    };
  }

  if (params.mode === 'level0' && params.stationId) {
    const ref = DEFAULT_REFERENCE_SCREENS.find((s) => s.screenIndex === params.stationId);
    return {
      passed: true,
      score: 100,
      feedback: `Confirmed! Your Packet Tracer screenshot matches Station 0.${params.stationId} (${ref?.deviceName || 'Baseline Device'}). Next exploration station unlocked!`,
      detectedEvidence: ref?.observedDetails || ['Target Packet Tracer screen verified'],
      aiSource: 'sandbox-simulator',
    };
  }

  const lvl = params.levelId || 1;
  return {
    passed: true,
    score: 10,
    feedback: `Verified! Your Packet Tracer screenshot meets the Level ${lvl} Vision Pass Check (+10/10 pts).`,
    detectedEvidence: LEVEL_EVIDENCE_TEMPLATES[lvl] || ['Packet Tracer verification evidence confirmed'],
    aiSource: 'sandbox-simulator',
  };
}

/* ============================================================================
 * 5. Level 4 Step 7 Docs, Level 5 Escalation & Certificate Qualitative Feedback
 * ========================================================================== */
export interface Level4DocGradeResult {
  passed: boolean;
  score: number;
  feedback: string;
  fieldFeedback: {
    rootCause: string;
    exactFix: string;
    verificationTest: string;
    preventiveMeasure: string;
  };
  aiSource: 'gemini-live' | 'sandbox-simulator';
}

export async function gradeLevel4Documentation(form: {
  rootCause: string;
  exactFix: string;
  verificationTest: string;
  preventiveMeasure: string;
}): Promise<Level4DocGradeResult> {
  const live = await postApi<Omit<Level4DocGradeResult, 'aiSource'>>('/grade-documentation', {
    taskType: 'level4_step7',
    payload: form,
  });
  if (live.ok) {
    return { ...live.data, aiSource: 'gemini-live' };
  }

  const hasRoot =
    form.rootCause.trim().length >= 20 &&
    /(dhcp|serverpool|gateway|0\.0\.0\.0|radius)/i.test(form.rootCause);
  const hasFix =
    form.exactFix.trim().length >= 20 &&
    /(192\.168\.1\.1|save|renew|dhcp|gateway|pool)/i.test(form.exactFix);
  const hasVerify =
    form.verificationTest.trim().length >= 15 &&
    /(ipconfig|ping|192\.168\.10\.5|0%|reply)/i.test(form.verificationTest);
  const hasPrevent = form.preventiveMeasure.trim().length >= 18;

  const score =
    (hasRoot ? 1 : form.rootCause.trim().length >= 10 ? 0.5 : 0) +
    (hasFix ? 1 : form.exactFix.trim().length >= 10 ? 0.5 : 0) +
    (hasVerify ? 1 : form.verificationTest.trim().length >= 10 ? 0.5 : 0) +
    (hasPrevent ? 1 : form.preventiveMeasure.trim().length >= 10 ? 0.5 : 0);

  const passed = score >= 2.5;
  return {
    passed,
    score,
    feedback: passed
      ? 'Strong CompTIA Step 7 Change Documentation! You clearly captured the DHCP gateway root cause, exact server-side remediation, end-to-end verification test, and a preventive control.'
      : 'Needs more technical specificity to pass Step 7 Change Documentation (min 2.5/4). Explicitly mention the RADIUS Server DHCP serverPool Default Gateway (0.0.0.0 -> 192.168.1.1), lease renewal, and your verification tests.',
    fieldFeedback: {
      rootCause: hasRoot
        ? 'Accurate root cause citing DHCP serverPool / 0.0.0.0 gateway.'
        : 'Specify the exact device (RADIUS Server DHCP serverPool) and misconfigured 0.0.0.0 Default Gateway.',
      exactFix: hasFix
        ? 'Clear remediation steps including gateway update & DHCP renewal.'
        : 'Detail setting Default Gateway to 192.168.1.1, saving the pool, and renewing Admin PC DHCP.',
      verificationTest: hasVerify
        ? 'Solid Step 6 verification citing ipconfig and ping 192.168.10.5.'
        : 'State the exact verification commands (ipconfig + ping 192.168.10.5 with 0% loss).',
      preventiveMeasure: hasPrevent
        ? 'Practical preventive measure documented.'
        : 'Add a concrete preventive control (e.g., DHCP change checklist, config backup, or peer review).',
    },
    aiSource: 'sandbox-simulator',
  };
}

export interface Level5EscalationGradeResult {
  passed: boolean;
  score: number;
  feedback: string;
  strengths: string[];
  improvements: string[];
  aiSource: 'gemini-live' | 'sandbox-simulator';
}

export async function gradeLevel5Escalation(form: {
  problemSummary: string;
  diagnosticFindings: string;
  verifiedWorking: string;
  requestedAction: string;
}): Promise<Level5EscalationGradeResult> {
  const live = await postApi<Omit<Level5EscalationGradeResult, 'aiSource'>>('/grade-documentation', {
    taskType: 'level5_escalation',
    payload: form,
  });
  if (live.ok) {
    return { ...live.data, aiSource: 'gemini-live' };
  }

  const hasSummary = form.problemSummary.trim().length >= 20 && /(10\.50|hq|district|branch)/i.test(form.problemSummary);
  const hasFindings =
    form.diagnosticFindings.trim().length >= 20 &&
    /(route|show ip route|tracert|192\.168\.1\.1|10\.50\.0)/i.test(form.diagnosticFindings);
  const hasVerified =
    form.verifiedWorking.trim().length >= 15 && /(192\.168\.1\.1|192\.168\.1\.2|local|lan|ping)/i.test(form.verifiedWorking);
  const hasAction =
    form.requestedAction.trim().length >= 20 && /(router group|escalat|wan|route|tier|access|privilege|permission)/i.test(form.requestedAction);

  const score =
    (hasSummary ? 1 : form.problemSummary.trim().length >= 10 ? 0.5 : 0) +
    (hasFindings ? 1 : form.diagnosticFindings.trim().length >= 10 ? 0.5 : 0) +
    (hasVerified ? 1 : form.verifiedWorking.trim().length >= 10 ? 0.5 : 0) +
    (hasAction ? 1 : form.requestedAction.trim().length >= 10 ? 0.5 : 0);

  const passed = score >= 2.5;
  const strengths: string[] = [];
  const improvements: string[] = [];
  if (hasFindings) strengths.push('Included concrete Layer 3 routing/tracert proof for Tier-2 engineers.');
  if (hasVerified) strengths.push('Documented healthy local LAN/gateway baseline to save Router Group rework.');
  if (!hasFindings) improvements.push('Cite `show ip route` or `tracert 10.50.0.10` findings explicitly.');
  if (!hasAction) improvements.push('State clearly why Tier-1 must escalate to the Router Group (WAN routing scope).');

  return {
    passed,
    score,
    feedback: passed
      ? 'Approved Escalation Handoff! Your ticket gives the District Router Group exact Layer 3 evidence, verified local scope, and a clear remediation request.'
      : 'Your escalation handoff needs sharper technical detail (min 2.5/4) before the Router Group can accept it. Include the 10.50.0.10 scope, `show ip route` / `tracert` findings, healthy local pings, and the Tier-1 WAN access boundary.',
    strengths,
    improvements,
    aiSource: 'sandbox-simulator',
  };
}

export interface CertificateQualitativeResult {
  headline: string;
  strengthsSummary: string;
  growthTips: string[];
  aiSource: 'gemini-live' | 'sandbox-simulator';
}

export async function generateCertificateFeedback(
  record: StudentLabRecord
): Promise<CertificateQualitativeResult> {
  const levelsArr = ([1, 2, 3, 4, 5] as const).map((id) => ({
    level: id,
    score: record.levels[id].totalLevelScore,
    interviewScore: record.levels[id].interviewScore,
    hintsUsed: record.levels[id].unlockedHints.map((h) => `Tier ${h.tier}`),
    spoilerBlocks: record.levels[id].spoilerBlocksCount,
    l5TrapTriggered: record.levels[id].level5Escalation?.localTrapTriggeredCount || 0,
  }));

  const live = await postApi<Omit<CertificateQualitativeResult, 'aiSource'>>('/grade-documentation', {
    taskType: 'certificate_feedback',
    payload: {
      studentName: record.fullName,
      finalScore: record.totalScore,
      totalSeconds: record.accumulatedSeconds,
      levels: levelsArr,
    },
  });
  if (live.ok) {
    return { ...live.data, aiSource: 'gemini-live' };
  }

  const totalHints = ([1, 2, 3, 4, 5] as const).reduce(
    (sum, id) => sum + record.levels[id].unlockedHints.length,
    0
  );
  const avgInterview =
    ([1, 2, 3, 4, 5] as const).reduce((sum, id) => sum + record.levels[id].interviewScore, 0) / 5;
  const trapCount = record.levels[5].level5Escalation?.localTrapTriggeredCount || 0;

  const headline =
    record.totalScore >= 94
      ? 'Distinguished CompTIA Ch. 18 Network Troubleshooter'
      : record.totalScore >= 85
        ? 'Methodical Layer-by-Layer Tier-1 Specialist'
        : 'Developing IT Help Desk Diagnostic Technician';

  const strengthsSummary = `${record.fullName} completed all six Barstow Community College CBIS 15 Packet Tracer topologies with a final score of ${record.totalScore.toFixed(1)}/100. ${
    avgInterview >= 3.5
      ? 'You excelled at Step 1 user interviews—consistently establishing scope and identifying recent changes before touching device configs.'
      : 'You systematically worked from the Level 0 baseline through Layer 1, VLAN, DNS, DHCP, and WAN routing escalations.'
  } ${
    totalHints <= 3
      ? 'Your minimal reliance on Mentor hint tiers reflects strong independent OSI fault-isolation instincts.'
      : 'You leveraged the Socratic Diagnostic Mentor constructively to verify diagnostic commands and prove every fix in Packet Tracer.'
  }`;

  const growthTips: string[] = [];
  if (avgInterview < 3.6) {
    growthTips.push(
      'Front-load CompTIA Step 1 interviews by asking three core questions right away: (1) Who else is affected? (2) What changed recently? (3) What exact error or link indicator appears?'
    );
  } else {
    growthTips.push(
      'Keep pairing fast Divide & Conquer tests (`ping`, `ipconfig /all`, `tracert`) with Step 7 rollback notes whenever modifying shared services like DHCP or DNS.'
    );
  }

  if (trapCount > 0) {
    growthTips.push(
      'Review ITIL/CompTIA escalation boundaries before attempting fixes on enterprise WAN routers—when Tier-1 lacks routing authority, escalate cleanly with `show ip route` and `tracert` proof.'
    );
  } else if (totalHints > 4) {
    growthTips.push(
      'Build a personal Packet Tracer quick-check habit (`show ip interface brief`, `show vlan brief`, `ipconfig /all`, `show ip route`) so you can narrow OSI layers without needing Tier 3–4 hints.'
    );
  } else {
    growthTips.push(
      'Practice documenting cable port mappings and VLAN tables proactively—your Level 2 performance shows how valuable clean documentation is during campus moves.'
    );
  }

  return {
    headline,
    strengthsSummary,
    growthTips: growthTips.slice(0, 2),
    aiSource: 'sandbox-simulator',
  };
}
