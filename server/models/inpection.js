import mongoose from "mongoose";

const InspectionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    boardId: { type: String, required: true, index: true },
    attemptsUsed: { type: Number, required: true },
    demo: { type: Boolean, default: false },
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

export const Inspection =
  mongoose.models.Inspection || mongoose.model("Inspection", InspectionSchema);