import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// Em produção o servidor não sobe sem JWT_SECRET (sem fallback inseguro).
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error("FATAL: variável de ambiente JWT_SECRET é obrigatória.");
  process.exit(1);
}

const JWT_EXPIRES = "30d";
const COOKIE_NAME = "tf_token";
const COOKIE_MAX_AGE = 30 * 24 * 60 * 60 * 1000; // 30 dias
const isProd = process.env.NODE_ENV === "production";

export function hashPassword(plain) {
  return bcrypt.hash(plain, 10);
}

export function verifyPassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

export function signToken(userId) {
  return jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
}

// Define o cookie de sessão HttpOnly (não acessível por JS → reduz risco de XSS).
export function setAuthCookie(res, userId) {
  res.cookie(COOKIE_NAME, signToken(userId), {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
  });
}

// Aceita o cookie HttpOnly (navegador) ou Authorization: Bearer (clientes/testes).
export function requireAuth(req, res, next) {
  const fromCookie = req.cookies ? req.cookies[COOKIE_NAME] : null;
  const header = req.headers.authorization || "";
  const fromHeader = header.startsWith("Bearer ") ? header.slice(7) : null;
  const token = fromCookie || fromHeader;
  if (!token) return res.status(401).json({ error: "Não autenticado." });
  try {
    req.userId = jwt.verify(token, JWT_SECRET).sub;
    next();
  } catch {
    return res.status(401).json({ error: "Sessão inválida." });
  }
}
