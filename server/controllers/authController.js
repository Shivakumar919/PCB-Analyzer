// ---------------------------------------------------------------------------
// Authentication: signup, login, "who am I".
// CHANGE: password rules / token lifetime (JWT_EXPIRES_IN in .env) live here.
// ---------------------------------------------------------------------------
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { HttpError } from '../middleware/error.js';

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

// What the client is allowed to see about a user (never the password hash).
export const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  hasAvatar: Boolean(u.avatar),
  createdAt: u.createdAt,
});

export async function signup(req, res) {
  const { name, email, password } = req.body;
  if (!name || !email || !password) throw new HttpError(400, 'Name, email and password are required');
  if (password.length < 6) throw new HttpError(400, 'Password must be at least 6 characters');

  if (await User.findOne({ email: email.toLowerCase() })) throw new HttpError(409, 'Email already registered');

  const user = await User.create({ name, email, password });
  res.status(201).json({ token: signToken(user._id), user: publicUser(user) });
}

export async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) throw new HttpError(400, 'Email and password are required');

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password))) throw new HttpError(401, 'Invalid email or password');

  res.json({ token: signToken(user._id), user: publicUser(user) });
}

export async function me(req, res) {
  res.json({ user: publicUser(req.user) });
}
