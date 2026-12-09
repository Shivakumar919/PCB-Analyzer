// ---------------------------------------------------------------------------
// ChatMessage model - stores messages within a ChatSession (and optionally
// linked to a specific Analysis for rich inline PCB inspection cards).
// ---------------------------------------------------------------------------
import mongoose from 'mongoose';

const chatMessageSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    session: { type: mongoose.Schema.Types.ObjectId, ref: 'ChatSession', default: null, index: true },
    analysis: { type: mongoose.Schema.Types.ObjectId, ref: 'Analysis', default: null, index: true },
    attachmentAnalysis: { type: mongoose.Schema.Types.ObjectId, ref: 'Analysis', default: null },
    kind: { type: String, enum: ['text', 'analysis'], default: 'text' },
    role: { type: String, enum: ['user', 'model'], required: true },
    text: { type: String, required: true },
  },
  { timestamps: true }
);

export default mongoose.model('ChatMessage', chatMessageSchema);
