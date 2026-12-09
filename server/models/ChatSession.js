// ---------------------------------------------------------------------------
// ChatSession model - represents one conversation thread in History.
// Can be a general PCB Q&A thread (kind: 'chat') or linked to a PCB image
// analysis (kind: 'analysis').
// ---------------------------------------------------------------------------
import mongoose from 'mongoose';

const chatSessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    kind: { type: String, enum: ['analysis', 'chat'], default: 'chat' },
    analysis: { type: mongoose.Schema.Types.ObjectId, ref: 'Analysis', default: null, index: true },
    lastMessageAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

export default mongoose.model('ChatSession', chatSessionSchema);
