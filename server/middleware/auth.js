// ---------------------------------------------------------------------------
// JWT authentication middleware.
// Clients send:  Authorization: Bearer <token>
// On success, req.user holds the logged-in user document.
// ---------------------------------------------------------------------------
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export async function protect(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ message: 'Not authorised: no token' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) return res.status(401).json({ message: 'Not authorised: user not found' });

    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: 'Not authorised: invalid or expired token' });
  }
}
