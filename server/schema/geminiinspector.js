import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { PcbInspectionReportSchema } from "../schema/pcbinpection.js";
import { isDemoMode } from "../utils/gemini.js";

function getClient() {
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}

function formatZodIssues(error) {
  return error.issues
    .map((issue, i) => {
      const path = issue.path.length > 0 ? issue.path.join(".") : "root";
      return `${i + 1}) At "${path}": ${issue.message}`;
    })
    .join("\n");
}

function demoInspectionReport(boardId, inspectionNotes) {
  return {
    data: {
      boardId,
      components: [
        {
          designator: "R1",
          partNumber: "DEMO-RES-10K",
          packageType: "0603",
          quantity: 1,
          verified: false,
        },
      ],
      solderJointChecks: [
        {
          jointId: "J1",
          designator: "R1",
          status: "PASS",
          confidence: 0.5,
          notes: `Demo mode fallback. Input summary: ${inspectionNotes.slice(0, 120)}`,
        },
      ],
      traceAnomalies: [],
    },
    attemptsUsed: 1,
    demo: true,
  };
}

export async function inspectPcbWithZod({
  boardId,
  inspectionNotes,
  model = process.env.GEMINI_MODEL || "gemini-2.5-flash",
  maxRetries = 2,
}) {
  if (isDemoMode()) {
    return demoInspectionReport(boardId, inspectionNotes);
  }

  const ai = getClient();

  const basePrompt = `
Analyze the PCB inspection data for board "${boardId}" and return structured results for:
1. components (designator, partNumber, packageType, quantity, verified)
2. solderJointChecks (jointId, designator, status, confidence from 0 to 1, notes)
3. traceAnomalies (netOrTraceId, anomalyType, severity, locationHint, recommendedAction)

Inspection input:
${inspectionNotes}
`.trim();

  const jsonSchema = z.toJSONSchema(PcbInspectionReportSchema);
  let prompt = basePrompt;
  let lastError = "";

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseJsonSchema: jsonSchema,
        temperature: 0.1,
      },
    });

    const rawText = (response.text || "").trim();

    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      lastError = `Invalid JSON returned on attempt ${attempt + 1}`;
      prompt = [
        basePrompt,
        `Your previous response was not valid JSON:\n${rawText}`,
        "Return ONLY valid JSON matching the schema.",
      ].join("\n\n");
      continue;
    }

    const result = PcbInspectionReportSchema.safeParse(parsed);
    if (result.success) {
      return { data: result.data, attemptsUsed: attempt + 1, demo: false };
    }

    const issuesText = formatZodIssues(result.error);
    lastError = issuesText;
    prompt = [
      basePrompt,
      `Your previous JSON failed Zod validation:\n${issuesText}`,
      `Previous JSON:\n${JSON.stringify(parsed, null, 2)}`,
      "Fix every error above and return ONLY the corrected JSON.",
    ].join("\n\n");
  }

  const err = new Error(
    `PCB inspection failed validation after ${maxRetries + 1} attempts: ${lastError}`
  );
  err.status = 422;
  err.statusCode = 422;
  throw err;
}