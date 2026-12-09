// ---------------------------------------------------------------------------
// All AI prompts live here so you can tune the AI's behaviour in ONE place.
// CHANGE: edit the wording below to change what the AI looks for or how it talks.
// If you add fields to the JSON schema, also add them to models/Analysis.js.
// ---------------------------------------------------------------------------

export const ANALYSIS_PROMPT = `You are an expert electronics engineer inspecting a photo of a printed circuit board (PCB).
Analyse the image and answer ONLY with valid JSON in exactly this shape:
{
  "boardType": "short description, e.g. 'Arduino-style microcontroller board'",
  "summary": "3-5 sentence overview of the board and its likely purpose",
  "components": [ { "name": "component type", "count": 1, "location": "where on the board" } ],
  "issues": [ { "severity": "low | medium | high", "title": "short title", "detail": "what is wrong and why it matters" } ],
  "recommendations": [ "actionable suggestion" ],
  "qualityScore": 0
}
Rules:
- qualityScore is an integer 0-100 (100 = no visible defects).
- Look for: cold/bridged solder joints, lifted pads, burnt or discoloured areas, missing or misaligned components, corrosion, cracked traces, flux residue.
- If something is not clearly visible, say so instead of guessing. Never invent part numbers.
- If the image is not a PCB, return an empty components list, an issue explaining that, and qualityScore 0.`;

export function buildAnalysisPrompt(customPrompt) {
  const focus = typeof customPrompt === 'string' ? customPrompt.trim() : '';
  if (!focus) return ANALYSIS_PROMPT;
  return `${ANALYSIS_PROMPT}\n\nAdditional user question or inspection focus (address this directly inside summary, issues, or recommendations while still returning valid JSON):\n${focus}`;
}

export const CHAT_SYSTEM_PROMPT = `You are a friendly, precise PCB and electronics engineering assistant.
Answer questions about PCB design, inspection, soldering, debugging, layout, and components.
Keep answers clear, structured, and practical; use short bullet lists, numbered steps, or code/table snippets when helpful.
If the user asks about something unrelated to electronics, politely steer back to PCBs.`;

// Builds extra context so the chat assistant "knows" the board the user uploaded.
export function analysisContext(a) {
  if (!a) return '';
  const comps = (a.components || []).map((c) => `${c.name} x${c.count ?? '?'} (${c.location || 'n/a'})`).join('; ') || 'none listed';
  const issues = (a.issues || []).map((i) => `[${i.severity}] ${i.title}: ${i.detail}`).join('\n') || 'none listed';
  const recs = (a.recommendations || []).join('; ') || 'none listed';
  return `\n\nThe user is asking about this analysed PCB:\nFile: ${a.originalName || 'PCB image'}\nType: ${a.boardType}\nQuality Score: ${a.qualityScore ?? 'n/a'}/100\nSummary: ${a.summary}\nComponents: ${comps}\nIssues:\n${issues}\nRecommendations: ${recs}`;
}
