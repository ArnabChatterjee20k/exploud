import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

export function str(v) {
  if (v === undefined || v === null) return null;
  const s = String(v).trim();
  return s || null;
}

export function readJson(req) {
  try {
    const v = typeof req.bodyJson === 'object' && req.bodyJson ? req.bodyJson : JSON.parse(req.bodyText || '{}');
    return typeof v === 'object' && v ? v : null;
  } catch {
    return null;
  }
}

export function safeEqual(a, b) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export const sha256 = (s) => createHash('sha256').update(s).digest('hex');

export const secret = (prefix) => prefix + randomBytes(32).toString('base64url');

// No 0/O or 1/I/L, so the code reads the same in a terminal and on the phone.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function userCode(length = 6) {
  let s = '';
  for (let i = 0; i < length; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return s;
}
