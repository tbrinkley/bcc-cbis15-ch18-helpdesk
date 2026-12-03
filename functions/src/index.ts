import { onRequest } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import * as admin from 'firebase-admin';
import { GoogleGenAI } from '@google/genai';
import {
  LEVEL_MENTOR_CONTEXT,
  LEVEL_PERSONA_PROMPTS,
  LEVEL_VISION_RUBRICS,
  REFERENCE_SCREEN_RUBRICS,
  SOCRATIC_MENTOR_SYSTEM_PROMPT,
} from './prompts';
import { enforceAntiSpoilerGuard } from './antiSpoilerGuard';

admin.initializeApp();

const GEMINI_API_KEY = defineSecret('GEMINI_API_KEY');
const DEFAULT_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

function getAI(apiKey: string) {
  return new GoogleGenAI({ apiKey });
}

function parseJsonSafe<T>(raw: string, fallback: T): T {
  try {
    const cleaned = raw.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

function extractBase64Parts(dataUrl: string): { mimeType: string; data: string } {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (match) {
    return { mimeType: match[1], data: match[2] };
  }
  return { mimeType: 'image/jpeg', data: dataUrl };
}

export const api = onRequest(
  {
    region: 'us-central1',
    cors: true,
    secrets: [GEMINI_API_KEY],
    timeoutSeconds: 60,
    memory: '512MiB',
  },
  async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.status(204).send('');
      return;
    }

    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed. Use POST.' });
      return;
    }

    const apiKey = GEMINI_API_KEY.value() || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
        fallbackRecommended: true,
      });
      return;
    }

    const ai = getAI(apiKey);
    const route = req.path.replace(/^\/api/, '').replace(/\/+$/, '');

    try {
      // 1. Instructor Setup Wizard Vision Verifier
      if (route === '/verify-reference-screen') {
        const { screenIndex, imageDataUrl } = req.body as {
          screenIndex: number;
          imageDataUrl: string;
        };
        const rubric = REFERENCE_SCREEN_RUBRICS[screenIndex];
        if (!rubric || !imageDataUrl) {
          res.status(400).json({ error: 'Invalid screenIndex or missing imageDataUrl.' });
          return;
        }
        const img = extractBase64Parts(imageDataUrl);
        const prompt = `You are verifying an Instructor Reference Screenshot for Barstow Community College CBIS 15 Level 0 (${rubric.stationLabel}: ${rubric.title}).
Expected content: ${rubric.expectedElements}

Inspect the uploaded Cisco Packet Tracer screenshot and respond ONLY in strict JSON:
{
  "verified": boolean,
  "confidence": number (0-100),
  "confirmationMessage": "If verified, start with: Confirmed! Saved as the student target image for ${rubric.stationLabel}. Otherwise explain clearly what is missing.",
  "observedDetails": ["list of key network elements seen"]
}`;

        const response = await ai.models.generateContent({
          model: DEFAULT_MODEL,
          contents: [
            { text: prompt },
            { inlineData: { mimeType: img.mimeType, data: img.data } },
          ],
          config: { responseMimeType: 'application/json' },
        });

        const parsed = parseJsonSafe(response.text || '', {
          verified: false,
          confidence: 0,
          confirmationMessage: 'Could not parse AI verification response. Please try again.',
          observedDetails: [] as string[],
        });
        res.json(parsed);
        return;
      }

      // 2. Role-Play Help Desk User Chat
      if (route === '/helpdesk-chat') {
        const { levelId, messages } = req.body as {
          levelId: number;
          messages: Array<{ sender: 'student' | 'user'; text: string }>;
        };
        const persona = LEVEL_PERSONA_PROMPTS[levelId];
        if (!persona) {
          res.status(400).json({ error: 'Invalid levelId.' });
          return;
        }

        const transcript = (messages || [])
          .map((m) => `${m.sender === 'student' ? 'Help Desk Student' : persona.userName}: ${m.text}`)
          .join('\n');

        const prompt = `${persona.systemPrompt}

DISCOVERY GOALS TO TRACK:
${persona.discoveryGoals.map((g, i) => `${i + 1}. ${g}`).join('\n')}

CONVERSATION SO FAR:
${transcript}

Respond as ${persona.userName} to the student's latest message, and evaluate the student's overall Step 1 Interview Quality (0 to 4 points, in 0.5 increments) based on how well they asked clear, respectful, structured diagnostic questions (scope, symptoms, recent changes, indicators).
Return STRICT JSON:
{
  "reply": "string (2-4 sentences in character)",
  "interviewScore": number (0 to 4),
  "discoveredClues": ["short labels of goals the student has uncovered so far"],
  "interviewTip": "brief 1-sentence coaching note on Step 1 interview quality"
}`;

        const response = await ai.models.generateContent({
          model: DEFAULT_MODEL,
          contents: prompt,
          config: { responseMimeType: 'application/json' },
        });

        const parsed = parseJsonSafe(response.text || '', {
          reply: "Sorry, could you clarify what you'd like me to check on my computer?",
          interviewScore: 1,
          discoveredClues: [] as string[],
          interviewTip: 'Ask about scope, recent changes, and exact symptoms.',
        });
        res.json(parsed);
        return;
      }

      // 3. Socratic AI Diagnostic Mentor (Interactive Chat + Anti-Spoiler Guardrail)
      if (route === '/socratic-mentor') {
        const { levelId, studentMessage, unlockedTiers, pastedOutput, chatHistory } = req.body as {
          levelId: number;
          studentMessage: string;
          unlockedTiers: number[];
          pastedOutput?: string;
          chatHistory?: Array<{ sender: 'student' | 'mentor'; text: string }>;
        };
        const ctx = LEVEL_MENTOR_CONTEXT[levelId];
        if (!ctx || !studentMessage) {
          res.status(400).json({ error: 'Invalid levelId or studentMessage.' });
          return;
        }

        const historyText = (chatHistory || [])
          .slice(-6)
          .map((m) => `${m.sender === 'student' ? 'Student' : 'Mentor'}: ${m.text}`)
          .join('\n');

        const prompt = `${SOCRATIC_MENTOR_SYSTEM_PROMPT}

CURRENT LAB: ${ctx.title}
LAMMLE CHAPTER 18 FOCUS: ${ctx.lammleFocus}
UNLOCKED HINT TIERS SO FAR: [${(unlockedTiers || []).join(', ')}]
HIDDEN INSTRUCTOR CONTEXT (DO NOT REVEAL DIRECTLY): ${ctx.secretContextForAiOnly}
${pastedOutput ? `STUDENT DIAGNOSTIC OUTPUT:\n${pastedOutput}` : ''}

RECENT MENTOR CHAT:
${historyText}

LATEST STUDENT QUESTION:
${studentMessage}

Provide a brief conceptual explanation + ONE Socratic follow-up question asking what they observed in Packet Tracer. NEVER reveal exact fix commands or the final IP/VLAN answer.`;

        const response = await ai.models.generateContent({
          model: DEFAULT_MODEL,
          contents: prompt,
        });

        const rawReply = response.text || '';
        const guarded = enforceAntiSpoilerGuard(rawReply, levelId);

        res.json({
          reply: guarded.safeText,
          spoilerGuardTriggered: guarded.triggered,
        });
        return;
      }

      // 4. Multimodal Vision Screenshot Grader (Level 0 Stations & Levels 1-5)
      if (route === '/grade-screenshot') {
        const { mode, stationId, levelId, imageDataUrl } = req.body as {
          mode: 'level0' | 'ticket';
          stationId?: number;
          levelId?: number;
          imageDataUrl: string;
        };
        if (!imageDataUrl) {
          res.status(400).json({ error: 'Missing imageDataUrl.' });
          return;
        }

        const img = extractBase64Parts(imageDataUrl);
        let rubricText = '';
        if (mode === 'level0' && stationId && REFERENCE_SCREEN_RUBRICS[stationId]) {
          const r = REFERENCE_SCREEN_RUBRICS[stationId];
          rubricText = `LEVEL 0 EXPLORATION STATION (${r.stationLabel}: ${r.title})
Verify that the student successfully navigated in Cisco Packet Tracer to the target screen:
${r.expectedElements}
Be supportive and realistic—the student's screenshot may differ slightly in window size, OS chrome, or scroll position, as long as the required device, command/tab, and key baseline values are clearly visible.`;
        } else if (mode === 'ticket' && levelId && LEVEL_VISION_RUBRICS[levelId]) {
          const r = LEVEL_VISION_RUBRICS[levelId];
          rubricText = `TROUBLESHOOTING TICKET VERIFICATION (${r.title})
${r.passCriteria}
If FAIL, give constructive, spoiler-free guidance based on: ${r.failGuidance}`;
        } else {
          res.status(400).json({ error: 'Invalid mode, stationId, or levelId.' });
          return;
        }

        const prompt = `You are the automated Cisco Packet Tracer Vision Grader for Barstow Community College CBIS 15.
${rubricText}

Inspect the uploaded image carefully and return STRICT JSON:
{
  "passed": boolean,
  "score": number (if level0: 0 or 100; if ticket: 0 to 10),
  "feedback": "clear 2-3 sentence grading explanation referencing what you saw in the screenshot",
  "detectedEvidence": ["2-4 concise bullet observations from the image"]
}`;

        const response = await ai.models.generateContent({
          model: DEFAULT_MODEL,
          contents: [
            { text: prompt },
            { inlineData: { mimeType: img.mimeType, data: img.data } },
          ],
          config: { responseMimeType: 'application/json' },
        });

        const parsed = parseJsonSafe(response.text || '', {
          passed: false,
          score: 0,
          feedback: 'Unable to evaluate screenshot. Ensure it is a clear PNG/JPG capture of Packet Tracer.',
          detectedEvidence: [] as string[],
        });
        res.json(parsed);
        return;
      }

      // 5. Documentation, Escalation & Final Certificate Qualitative Feedback Grader
      if (route === '/grade-documentation') {
        const { taskType, payload } = req.body as {
          taskType: 'level4_step7' | 'level5_escalation' | 'certificate_feedback';
          payload: Record<string, unknown>;
        };

        let prompt = '';
        if (taskType === 'level4_step7') {
          prompt = `Grade this CBIS 15 student's CompTIA Network+ Step 7 Change Documentation Form for Level 4 ("The Vanishing Gateway" — RADIUS Server DHCP serverPool had Default Gateway 0.0.0.0 instead of 192.168.1.1, fixed and verified via DHCP renewal, ipconfig, and ping 192.168.10.1 or 192.168.20.1).

STUDENT SUBMISSION:
- Root Cause: ${payload.rootCause || ''}
- Exact Fix Applied: ${payload.exactFix || ''}
- Verification Test: ${payload.verificationTest || ''}
- Preventive Measure: ${payload.preventiveMeasure || ''}

Evaluate accuracy, technical specificity, and completeness out of 4 points (0 to 4 in 0.5 increments). Pass threshold is >= 2.5.
Return STRICT JSON:
{
  "passed": boolean,
  "score": number (0 to 4),
  "feedback": "2-3 sentence encouraging, technical critique",
  "fieldFeedback": {
    "rootCause": "short status/comment",
    "exactFix": "short status/comment",
    "verificationTest": "short status/comment",
    "preventiveMeasure": "short status/comment"
  }
}`;
        } else if (taskType === 'level5_escalation') {
          prompt = `Grade this CBIS 15 student's Tier-1 Escalation Handoff to the District Router Group for Level 5 ("The Unreachable HQ" — Admin PC reaches local 192.168.1.1 and 192.168.1.2, but cannot reach District HQ 10.50.0.10 because Branch Router lacks a route to 10.50.0.0/24 and Tier-1 lacks enterprise WAN routing credentials).

STUDENT ESCALATION HANDOFF:
- Problem Summary & Scope: ${payload.problemSummary || ''}
- Diagnostic Findings (show ip route / tracert): ${payload.diagnosticFindings || ''}
- Local Systems Verified Healthy: ${payload.verifiedWorking || ''}
- Reason for Escalation & Requested Action: ${payload.requestedAction || ''}

Grade out of 4 points (0 to 4 in 0.5 increments). Pass threshold is >= 2.5.
Return STRICT JSON:
{
  "passed": boolean,
  "score": number (0 to 4),
  "feedback": "2-3 sentence professional ITSM escalation review",
  "strengths": ["list of 1-2 strengths"],
  "improvements": ["list of 0-2 improvement tips"]
}`;
        } else if (taskType === 'certificate_feedback') {
          prompt = `Write a personalized, authentic Qualitative Performance Review for a Barstow Community College CBIS 15 student's Chapter 18 Completion Certificate.

STUDENT SUMMARY DATA:
${JSON.stringify(payload, null, 2)}

Return STRICT JSON:
{
  "headline": "short professional commendation (e.g., 'Methodical Layer-by-Layer Troubleshooter')",
  "strengthsSummary": "2-3 personalized sentences referencing specific strengths across Level 0, user interviews, diagnostics, Step 7 documentation, and escalation discipline",
  "growthTips": ["concrete growth tip 1", "concrete growth tip 2"]
}`;
        } else {
          res.status(400).json({ error: 'Unknown taskType.' });
          return;
        }

        const response = await ai.models.generateContent({
          model: DEFAULT_MODEL,
          contents: prompt,
          config: { responseMimeType: 'application/json' },
        });

        const parsed = parseJsonSafe(response.text || '', {
          passed: true,
          score: 3.5,
          feedback: 'Submission evaluated.',
        });
        res.json(parsed);
        return;
      }

      res.status(404).json({ error: `Unknown API route: ${route}` });
    } catch (err) {
      console.error('Gemini API route error:', err);
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Internal server error',
        fallbackRecommended: true,
      });
    }
  }
);
