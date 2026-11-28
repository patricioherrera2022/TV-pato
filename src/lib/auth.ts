import crypto from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export interface StoredUser {
  id: string;
  username: string;
  displayName: string;
  passwordHash: string;
  salt: string;
  createdAt: number;
}

export interface PublicUser {
  id: string;
  username: string;
  displayName: string;
}

export const SESSION_COOKIE_NAME = "tvpato_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const SESSION_SECRET =
  process.env.TVPATO_AUTH_SECRET || "tv-pato-local-secret-key-change-in-prod-2026";

const DATA_DIR =
  process.env.VERCEL === "1"
    ? path.join("/tmp", "tvpato-data")
    : path.join(process.cwd(), "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
let memoryUsersCache: StoredUser[] | null = null;

export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, actualSalt, 64).toString("hex");
  return { hash, salt: actualSalt };
}

export function verifyPassword(password: string, storedHash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const target = Buffer.from(storedHash, "hex");
  if (derived.length !== target.length) return false;
  return crypto.timingSafeEqual(derived, target);
}

async function ensureDefaultUsers(): Promise<StoredUser[]> {
  if (memoryUsersCache && memoryUsersCache.length > 0) {
    return memoryUsersCache;
  }
  try {
    const raw = await readFile(USERS_FILE, "utf-8");
    const parsed = JSON.parse(raw) as StoredUser[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      memoryUsersCache = parsed;
      return parsed;
    }
  } catch {
    // File does not exist yet
  }

  const { hash, salt } = hashPassword("pato1234");
  const defaultUsers: StoredUser[] = [
    {
      id: "usr_admin",
      username: "admin",
      displayName: "Admin TV Pato",
      passwordHash: hash,
      salt,
      createdAt: Date.now(),
    },
  ];

  memoryUsersCache = defaultUsers;
  try {
    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(USERS_FILE, JSON.stringify(defaultUsers, null, 2), "utf-8");
  } catch {
    // Ignore read-only filesystem errors on serverless hosts
  }
  return defaultUsers;
}

export async function getUsers(): Promise<StoredUser[]> {
  return ensureDefaultUsers();
}

export async function saveUsers(users: StoredUser[]): Promise<void> {
  memoryUsersCache = users;
  try {
    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(USERS_FILE, JSON.stringify(users, null, 2), "utf-8");
  } catch {
    // Ignore read-only filesystem errors on serverless hosts
  }
}

export function toPublicUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
  };
}

export function createSessionToken(user: PublicUser): string {
  const payload = {
    sub: user.id,
    username: user.username,
    displayName: user.displayName,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token?: string): PublicUser | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf-8")) as {
      sub: string;
      username: string;
      displayName: string;
      exp: number;
    };
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return {
      id: payload.sub,
      username: payload.username,
      displayName: payload.displayName,
    };
  } catch {
    return null;
  }
}

export function getSessionCookieOptions() {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
    secure: process.env.NODE_ENV === "production",
  };
}
