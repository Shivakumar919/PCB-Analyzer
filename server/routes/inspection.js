import express from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { inspectPcbWithZod } from "../services/geminiInspector.js";

const router = express.Router();

const InspectionSchema = new mongoose.Schema(
  {
    boardId: { type: String, required: true, index: true },
    attemptsUsed: { type: Number, required: true },
    components: [
      {
        designator: String,
        partNumber: String,
        packageType: String,
        quantity: Number,
        verified: Boolean,
      },
    ],
    solderJointChecks: [
      {
        jointId: String,
        designator: String,
        status: String,
        confidence: Number,
        notes: String,
      },
    ],
    traceAnomalies: [
      {
        netOrTraceId: String,
        anomalyType: String,
        severity: String,
        locationHint: String,
        recommendedAction: String,
      },
    ],
  },
  { timestamps: true }
);

const Inspection = mongoose.models.Inspection || mongoose.model("Inspection", InspectionSchema);

const RequestBodySchema = z.object({
  boardId: z.string().trim().min(1, "boardId is required"),
  inspectionNotes: z.string().trim().min(5, "inspectionNotes must be at least 5 characters"),
});

router.post("/api/inspections", async (req, res) => {
  const bodyCheck = RequestBodySchema.safeParse(req.body);
  if (!bodyCheck.success) {
    return res.status(400).json({
      error: "Invalid request payload",
      details: bodyCheck.error.flatten(),
    });
  }

  try {
    const { data, attemptsUsed } = await inspectPcbWithZod(bodyCheck.data);
    const saved = await Inspection.create({ ...data, attemptsUsed });
    return res.status(201).json({ inspection: saved });
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({
      error: err.message || "Inspection failed",
    });
  }
});

export default router;