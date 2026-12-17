import { z } from "zod";
import { inspectPcbWithZod } from "../schema/geminiinspector.js";
import { Inspection } from "../models/inpection.js";

const RequestBodySchema = z.object({
  boardId: z.string().trim().min(1, "boardId is required"),
  inspectionNotes: z.string().trim().min(5, "inspectionNotes must be at least 5 characters"),
});

export async function createInspection(req, res) {
  const bodyCheck = RequestBodySchema.safeParse(req.body);
  if (!bodyCheck.success) {
    return res.status(400).json({
      message: "Invalid request payload",
      error: "Invalid request payload",
      details: bodyCheck.error.flatten(),
    });
  }

  const { data, attemptsUsed, demo } = await inspectPcbWithZod(bodyCheck.data);

  const saved = await Inspection.create({
    ...data,
    userId: req.user._id,
    attemptsUsed,
    demo,
  });

  return res.status(201).json({ inspection: saved });
}