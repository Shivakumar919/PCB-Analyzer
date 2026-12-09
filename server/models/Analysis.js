// ---------------------------------------------------------------------------
// Analysis model - one document per uploaded PCB image.
// The same document is used for the "Reports" page and the PDF download.
// CHANGE: to store more AI output, add a field here AND to the JSON schema
// prompt in utils/prompts.js, then show it in the client Analysis page.
// ---------------------------------------------------------------------------
import mongoose from 'mongoose';

const componentSchema = new mongoose.Schema(
  {
    name: String, // e.g. "Electrolytic capacitor"
    count: Number, // approximate count
    location: String, // e.g. "top-left near the connector"
  },
  { _id: false }
);

const issueSchema = new mongoose.Schema(
  {
    severity: { type: String, enum: ['low', 'medium', 'high'], default: 'low' },
    title: String,
    detail: String,
  },
  { _id: false }
);

const analysisSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    originalName: String,
    imageFile: { type: String, required: true }, // file name inside server/uploads/pcb
    mimeType: String,
    status: { type: String, enum: ['uploaded', 'analyzed', 'failed'], default: 'uploaded' },
    demo: { type: Boolean, default: false }, // true when produced without a real AI call

    summary: String,
    boardType: String,
    components: [componentSchema],
    issues: [issueSchema],
    recommendations: [String],
    qualityScore: Number, // 0-100
    errorMessage: String,
  },
  { timestamps: true }
);

export default mongoose.model('Analysis', analysisSchema);
