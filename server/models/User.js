// ---------------------------------------------------------------------------
// User model
// CHANGE: add fields here (e.g. role, company) and expose them in
// controllers/authController.js -> publicUser().
// ---------------------------------------------------------------------------
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false }, // hidden by default
    avatar: { type: String, default: '' }, // file name inside server/uploads/avatars
  },
  { timestamps: true }
);

// Hash the password automatically whenever it changes.
// (Mongoose 9: async hooks no longer take a `next` callback.)
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.matchPassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

export default mongoose.model('User', userSchema);
