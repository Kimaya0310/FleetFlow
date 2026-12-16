import { AuthenticationError } from '../utils/AppError.js';
import { verifyAccessToken } from '../helpers/jwt.js';

export function authenticate(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AuthenticationError('Missing or invalid Authorization header'));
  }

  const token = authHeader.slice(7).trim();
  try {
    const decoded = verifyAccessToken(token);
    req.user = {
      id: decoded.sub,
      email: decoded.email,
      role: decoded.role,
      riderId: decoded.riderId || null,
    };
    return next();
  } catch {
    return next(new AuthenticationError('Invalid or expired JWT token'));
  }
}
