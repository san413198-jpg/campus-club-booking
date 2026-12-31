import crypto from 'node:crypto';

const TOKEN_SECRET = process.env.CLUBHUB_TOKEN_SECRET || 'clubhub-campus-secret-2026';

export interface AuthPayload {
  sub: number;
  studentId: string;
  name: string;
  role: 'student' | 'club_leader' | 'admin';
  exp: number;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function signToken(payload: Omit<AuthPayload, 'exp'>, ttlSeconds = 60 * 60 * 24 * 7): string {
  const full: AuthPayload = { ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds };
  const data = Buffer.from(JSON.stringify(full)).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifyToken(token: string): AuthPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  if (!data || !sig) return null;
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as AuthPayload;
    if (typeof parsed.sub !== 'number' || typeof parsed.exp !== 'number') return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function calcRemainingSeats(capacity: number, bookedCount: number): number {
  return Math.max(0, capacity - bookedCount);
}

export function hasTimeOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function normalizeDateTime(dt: string): string {
  const normalized = dt.trim().replace('T', ' ');
  return normalized.length >= 16 ? normalized.slice(0, 16) : normalized;
}

export function hasDateTimeOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
): boolean {
  const naStart = normalizeDateTime(aStart);
  const naEnd = normalizeDateTime(aEnd);
  const nbStart = normalizeDateTime(bStart);
  const nbEnd = normalizeDateTime(bEnd);
  return naStart < nbEnd && nbStart < naEnd;
}

export function sanitizeUser<T extends { passwordHash?: string }>(user: T): Omit<T, 'passwordHash'> {
  const { passwordHash: _removed, ...safe } = user;
  return safe;
}

export type ParticipantRole = 'general' | 'performer' | 'audience';
export type RecommendationLevel = 'recommended' | 'acceptable' | 'not_recommended' | 'audience' | 'none';

export interface ScreeningAnswer {
  question: string;
  matched: boolean;
}

export function parseScreeningQuestions(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map((item) => String(item).trim()).filter(Boolean);
    }
  } catch {
    // ignore malformed json
  }
  return [];
}

export function parseScreeningAnswers(raw: string | null | undefined): ScreeningAnswer[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed
        .filter((item) => item && typeof item.question === 'string')
        .map((item) => ({
          question: String(item.question).trim(),
          matched: Boolean(item.matched),
        }));
    }
  } catch {
    // ignore malformed json
  }
  return [];
}

export function computeRecommendationLevel(
  enableRoleScreening: boolean,
  participantRole: ParticipantRole,
  answers: ScreeningAnswer[],
): RecommendationLevel {
  if (!enableRoleScreening || participantRole === 'general') {
    return 'none';
  }
  if (participantRole === 'audience') {
    return 'audience';
  }
  if (answers.length === 0) {
    return 'recommended';
  }
  const matchedCount = answers.filter((a) => a.matched).length;
  if (matchedCount === answers.length) {
    return 'recommended';
  }
  if (matchedCount > 0) {
    return 'acceptable';
  }
  return 'not_recommended';
}

