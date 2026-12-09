const crypto = require('crypto');

const COOKIE_NAME = 'fitzone_session';
const FLASH_COOKIE = 'fitzone_flash';

function getSecret() {
  return process.env.SESSION_SECRET || 'fitzone-dev-secret-change-in-vercel';
}

function signPayload(payloadObj) {
  const json = JSON.stringify(payloadObj);
  const b64 = Buffer.from(json, 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(b64).digest('base64url');
  return `${b64}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [b64, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', getSecret()).update(b64).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(b64, 'base64url').toString('utf8'));
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function setSessionCookie(res, user) {
  const token = signPayload({
    id: user.id,
    email: user.email,
    fullName: user.full_name,
    role: user.role,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000
  });
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

function setFlash(res, type, message) {
  const token = signPayload({ type, message, exp: Date.now() + 5 * 60 * 1000 });
  res.cookie(FLASH_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 5 * 60 * 1000
  });
}

function attachLocals(req, res, next) {
  const sessionToken = req.cookies ? req.cookies[COOKIE_NAME] : null;
  req.user = verifyToken(sessionToken);
  res.locals.currentUser = req.user;
  res.locals.currentPath = req.path;

  const flashToken = req.cookies ? req.cookies[FLASH_COOKIE] : null;
  const flash = verifyToken(flashToken);
  if (flashToken) {
    res.clearCookie(FLASH_COOKIE, { path: '/' });
  }
  res.locals.successMessage = flash && flash.type === 'success' ? flash.message : null;
  res.locals.errorMessage = flash && flash.type === 'error' ? flash.message : null;
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.redirect('/login');
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).render('access-denied');
    }
    next();
  };
}

function dashboardPathForRole(role) {
  if (role === 'ADMIN') return '/admin/dashboard';
  if (role === 'TRAINER') return '/trainer/dashboard';
  return '/member/dashboard';
}

module.exports = {
  setSessionCookie,
  clearSessionCookie,
  setFlash,
  attachLocals,
  requireRole,
  dashboardPathForRole
};
