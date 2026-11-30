import type { Plugin } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { GoogleGenAI } from '@google/genai';
import {
  LEVEL_MENTOR_CONTEXT,
  LEVEL_PERSONA_PROMPTS,
  LEVEL_VISION_RUBRICS,
  REFERENCE_SCREEN_RUBRICS,
  SOCRATIC_MENTOR_SYSTEM_PROMPT,
} from '../functions/src/prompts';
import { enforceAntiSpoilerGuard } from '../functions/src/antiSpoilerGuard';

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? (JSON.parse(text) as Record<string, unknown>) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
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

/**
 * Local Vite middleware exposing the exact same /api/* routes as Firebase Cloud Functions.
 * Keeps GEMINI_API_KEY strictly server-side (never exposed to browser code).
 */
export function localGeminiApiPlugin(): Plugin {
  return {
    name: 'bcc-cbis15-local-gemini-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/')) {
          next();
          return;
        }

        const route = req.url.split('?')[0].replace(/^\/api/, '').replace(/\/+$/, '');

        if (route === '/health') {
          sendJson(res, 200, {
            ok: true,
            geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
            model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
          });
          return;
        }

        if (req.method !== 'POST') {
          sendJson(res, 405, { error: 'Method not allowed' });
          return;
        }

        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
          sendJson(res, 503, {
            error: 'GEMINI_API_KEY not configured locally — using built-in simulation engine.',
            fallbackRecommended: true,
          });
          return;
        }

        const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
        const ai = new GoogleGenAI({ apiKey });

        try {
          const body = await readJsonBody(req);

          if (route === '/verify-reference-screen') {
            const screenIndex = Number(body.screenIndex);
            const imageDataUrl = String(body.imageDataUrl || '');
            const rubric = REFERENCE_SCREEN_RUBRICS[screenIndex];
            if (!rubric || !imageDataUrl) {
              sendJson(res, 400, { error: 'Invalid screenIndex or imageDataUrl' });
              return;
            }
            const img = extractBase64Parts(imageDataUrl);
            const prompt = `You are verifying an Instructor Reference Screenshot for Barstow Community College CBIS 15 Level 0 (${rubric.stationLabel}: ${rubric.title}).
Expected content: ${rubric.expectedElements}
Return STRICT JSON:
{
  "verified": boolean,
  "confidence": number (0-100),
  "confirmationMessage": "If verified, start with: Confirmed! Saved as the student target image for ${rubric.stationLabel}. Otherwise explain what is missing.",
  "observedDetails": ["key visual elements observed"]
}`;
            const response = await ai.models.generateContent({
              model,
              contents: [{ text: prompt }, { inlineData: { mimeType: img.mimeType, data: img.data } }],
              config: { responseMimeType: 'application/json' },
            });
            sendJson(
              res,
              200,
              parseJsonSafe(response.text || '', {
                verified: false,
                confidence: 0,
                confirmationMessage: 'Unable to verify image.',
                observedDetails: [],
              })
            );
            return;
          }

          if (route === '/helpdesk-chat') {
            const levelId = Number(body.levelId);
            const messages = (body.messages as Array<{ sender: 'student' | 'user'; text: string }>) || [];
            const persona = LEVEL_PERSONA_PROMPTS[levelId];
            if (!persona) {
              sendJson(res, 400, { error: 'Invalid levelId' });
              return;
            }
            const transcript = messages
              .map((m) => `${m.sender === 'student' ? 'Help Desk Student' : persona.userName}: ${m.text}`)
              .join('\n');
            const prompt = `${persona.systemPrompt}

DISCOVERY GOALS:
${persona.discoveryGoals.map((g, i) => `${i + 1}. ${g}`).join('\n')}

TRANSCRIPT:
${transcript}

Return STRICT JSON:
{
  "reply": "string (2-4 sentences in character)",
  "interviewScore": number (0 to 4 in 0.5 increments),
  "discoveredClues": ["short labels of goals uncovered"],
  "interviewTip": "brief 1-sentence coaching tip"
}`;
            const response = await ai.models.generateContent({
              model,
              contents: prompt,
              config: { responseMimeType: 'application/json' },
            });
            sendJson(
              res,
              200,
              parseJsonSafe(response.text || '', {
                reply: 'Could you clarify what you want me to check?',
                interviewScore: 1,
                discoveredClues: [],
                interviewTip: 'Ask about scope, symptoms, and recent changes.',
              })
            );
            return;
          }

          if (route === '/socratic-mentor') {
            const levelId = Number(body.levelId);
            const studentMessage = String(body.studentMessage || '');
            const unlockedTiers = (body.unlockedTiers as number[]) || [];
            const pastedOutput = body.pastedOutput ? String(body.pastedOutput) : '';
            const chatHistory =
              (body.chatHistory as Array<{ sender: 'student' | 'mentor'; text: string }>) || [];
            const ctx = LEVEL_MENTOR_CONTEXT[levelId];
            if (!ctx || !studentMessage) {
              sendJson(res, 400, { error: 'Invalid levelId or studentMessage' });
              return;
            }
            const historyText = chatHistory
              .slice(-6)
              .map((m) => `${m.sender === 'student' ? 'Student' : 'Mentor'}: ${m.text}`)
              .join('\n');
            const prompt = `${SOCRATIC_MENTOR_SYSTEM_PROMPT}
CURRENT LAB: ${ctx.title}
FOCUS: ${ctx.lammleFocus}
UNLOCKED TIERS: [${unlockedTiers.join(', ')}]
HIDDEN INSTRUCTOR CONTEXT (NEVER LEAK): ${ctx.secretContextForAiOnly}
${pastedOutput ? `STUDENT OUTPUT:\n${pastedOutput}` : ''}
RECENT CHAT:\n${historyText}
LATEST QUESTION: ${studentMessage}`;
            const response = await ai.models.generateContent({ model, contents: prompt });
            const guarded = enforceAntiSpoilerGuard(response.text || '', levelId);
            sendJson(res, 200, {
              reply: guarded.safeText,
              spoilerGuardTriggered: guarded.triggered,
            });
            return;
          }

          if (route === '/grade-screenshot') {
            const mode = String(body.mode || '');
            const stationId = body.stationId ? Number(body.stationId) : undefined;
            const levelId = body.levelId ? Number(body.levelId) : undefined;
            const imageDataUrl = String(body.imageDataUrl || '');
            const img = extractBase64Parts(imageDataUrl);
            let rubricText = '';
            if (mode === 'level0' && stationId && REFERENCE_SCREEN_RUBRICS[stationId]) {
              const r = REFERENCE_SCREEN_RUBRICS[stationId];
              rubricText = `LEVEL 0 (${r.stationLabel}: ${r.title})\nExpected: ${r.expectedElements}`;
            } else if (mode === 'ticket' && levelId && LEVEL_VISION_RUBRICS[levelId]) {
              const r = LEVEL_VISION_RUBRICS[levelId];
              rubricText = `TICKET (${r.title})\n${r.passCriteria}\nFail guidance: ${r.failGuidance}`;
            } else {
              sendJson(res, 400, { error: 'Invalid mode/id' });
              return;
            }
            const prompt = `Grade this Cisco Packet Tracer screenshot for BCC CBIS 15.\n${rubricText}\nReturn STRICT JSON:\n{"passed": boolean, "score": number, "feedback": "string", "detectedEvidence": ["string"]}`;
            const response = await ai.models.generateContent({
              model,
              contents: [{ text: prompt }, { inlineData: { mimeType: img.mimeType, data: img.data } }],
              config: { responseMimeType: 'application/json' },
            });
            sendJson(
              res,
              200,
              parseJsonSafe(response.text || '', {
                passed: false,
                score: 0,
                feedback: 'Could not grade screenshot.',
                detectedEvidence: [],
              })
            );
            return;
          }

          if (route === '/grade-documentation') {
            const taskType = String(body.taskType || '');
            const payload = (body.payload as Record<string, unknown>) || {};
            let prompt = '';
            if (taskType === 'level4_step7') {
              prompt = `Grade this CompTIA Step 7 Change Documentation Form for Level 4 (RADIUS DHCP serverPool default gateway 0.0.0.0 -> 192.168.1.1, renewed DHCP, verified ipconfig + ping 192.168.10.5).\n${JSON.stringify(payload)}\nReturn STRICT JSON: {"passed": boolean, "score": number (0-4), "feedback": "string", "fieldFeedback": {"rootCause": "string", "exactFix": "string", "verificationTest": "string", "preventiveMeasure": "string"}}`;
            } else if (taskType === 'level5_escalation') {
              prompt = `Grade this Tier-1 Escalation Handoff for Level 5 (District HQ 10.50.0.10 unreachable; Branch Router has no route to 10.50.0.0/24; escalate to Router Group).\n${JSON.stringify(payload)}\nReturn STRICT JSON: {"passed": boolean, "score": number (0-4), "feedback": "string", "strengths": ["string"], "improvements": ["string"]}`;
            } else {
              prompt = `Generate a personalized Certificate Qualitative Feedback review for this CBIS 15 student:\n${JSON.stringify(payload)}\nReturn STRICT JSON: {"headline": "string", "strengthsSummary": "string", "growthTips": ["string", "string"]}`;
            }
            const response = await ai.models.generateContent({
              model,
              contents: prompt,
              config: { responseMimeType: 'application/json' },
            });
            sendJson(res, 200, parseJsonSafe(response.text || '', { passed: true, score: 3.5, feedback: 'Evaluated.' }));
            return;
          }

          sendJson(res, 404, { error: 'Not found' });
        } catch (err) {
          sendJson(res, 500, {
            error: err instanceof Error ? err.message : 'Server error',
            fallbackRecommended: true,
          });
        }
      });
    },
  };
}
