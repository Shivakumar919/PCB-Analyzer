import { z } from "zod";

export const ComponentItemSchema = z.object({
  designator: z.string().regex(/^[A-Z]+\d+$/, "Expected designator like R12 or U3"),
  partNumber: z.string().min(1),
  packageType: z.string().min(1),
  quantity: z.number().int().positive(),
  verified: z.boolean(),
});

export const SolderJointCheckSchema = z.object({
  jointId: z.string().min(1),
  designator: z.string().min(1),
  status: z.enum(["PASS", "INSUFFICIENT_SOLDER", "BRIDGE", "COLD_JOINT", "TOMBSTONE"]),
  confidence: z.number().min(0).max(1),
  notes: z.string().max(300),
});

export const TraceAnomalySchema = z.object({
  netOrTraceId: z.string().min(1),
  anomalyType: z.enum(["OPEN_CIRCUIT", "SHORT_RISK", "CLEARANCE_VIOLATION", "ETCH_DAMAGE"]),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  locationHint: z.string().min(1),
  recommendedAction: z.string().min(1),
});

export const PcbInspectionReportSchema = z.object({
  boardId: z.string().min(1),
  components: z.array(ComponentItemSchema),
  solderJointChecks: z.array(SolderJointCheckSchema),
  traceAnomalies: z.array(TraceAnomalySchema),
});