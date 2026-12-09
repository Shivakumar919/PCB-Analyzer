// ---------------------------------------------------------------------------
// Gemini API wrapper (Google AI Studio) using plain fetch - no extra SDK needed.
//
// DEMO MODE: when GEMINI_API_KEY is empty / placeholder, the app still works end
// to end and returns clearly-labelled placeholder results. Add a real key to
// server/.env to get real analysis.
//
// CHANGE: switch model with GEMINI_MODEL in .env. To use another AI provider,
// replace the two exported functions below and keep their return shapes.
// ---------------------------------------------------------------------------
import fs from 'fs';

const API_ROOT = 'https://generativelanguage.googleapis.com/v1beta/models';

export function isDemoMode() {
  const k = process.env.GEMINI_API_KEY;
  return !k || k.startsWith('your_');
}

async function callGemini(body) {
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  let res;
  try {
    res = await fetch(`${API_ROOT}/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify(body),
    });
  } catch (networkErr) {
    const err = new Error(`AI service unreachable: ${networkErr.cause?.message || networkErr.message}`);
    err.status = 502;
    throw err;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || `Gemini request failed (${res.status})`;
    const err = new Error(`AI error: ${msg}`);
    err.status = res.status === 429 ? 429 : 502;
    throw err;
  }
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
  if (!text) throw Object.assign(new Error('AI returned an empty response'), { status: 502 });
  return text;
}

// ---- 1. Image analysis -> structured object --------------------------------
export async function analyzeImage({ filePath, mimeType, prompt }) {
  if (isDemoMode()) return demoAnalysis();

  const data = fs.readFileSync(filePath).toString('base64');
  const text = await callGemini({
    contents: [{ role: 'user', parts: [{ text: prompt }, { inlineData: { mimeType, data } }] }],
    generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
  });

  try {
    return { ...JSON.parse(text), demo: false };
  } catch {
    // Model occasionally wraps JSON in ``` fences - strip and retry once.
    const cleaned = text.replace(/```json|```/g, '').trim();
    return { ...JSON.parse(cleaned), demo: false };
  }
}

// ---- 2. Chat -> plain text reply -------------------------------------------
// history: [{ role: 'user'|'model', text }]  (oldest first, last item = new question)
export async function chatReply({ system, history }) {
  if (isDemoMode()) {
    const lastUser = [...history].reverse().find((m) => m.role === 'user')?.text || '';
    const hasBoard = system.includes('The user is asking about this analysed PCB:');
    return (
      `DEMO MODE (no GEMINI_API_KEY configured in server/.env)\n\n` +
      `Received your question: "${lastUser.slice(0, 120)}${lastUser.length > 120 ? '…' : ''}"\n\n` +
      (hasBoard
        ? `- Context loaded: Your uploaded PCB inspection report is attached to this thread.\n`
        : `- Tip: Attach a PCB photo using the + button to run a structured visual inspection.\n`) +
      `- To enable real Gemini AI technical answers, add your \`GEMINI_API_KEY\` in \`server/.env\` and restart the server.`
    );
  }
  return callGemini({
    systemInstruction: { parts: [{ text: system }] },
    contents: history.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
    generationConfig: { temperature: 0.5 },
  });
}

function demoAnalysis() {
  return {
    demo: true,
    boardType: 'Demo result (no AI key configured)',
    summary:
      'This is a placeholder analysis generated in demo mode because GEMINI_API_KEY is not set. Add your key to server/.env and analyse the image again to get a real AI inspection.',
    components: [
      { name: 'Example: resistor', count: 12, location: 'placeholder' },
      { name: 'Example: capacitor', count: 6, location: 'placeholder' },
      { name: 'Example: IC', count: 2, location: 'placeholder' },
    ],
    issues: [{ severity: 'low', title: 'Demo data', detail: 'These values are not from a real image analysis.' }],
    recommendations: ['Set GEMINI_API_KEY in server/.env, restart the server, then re-run the analysis.'],
    qualityScore: 50,
  };
}
