import "server-only";
import crypto from "crypto";
import { cookies } from "next/headers";
import { serverEnv } from "@/lib/env";
import { connectToDatabase } from "@/lib/db/mongodb";
import { StoreSettingsModel, UserModel, type UserRole } from "@/models";
import {
  hasPermission,
  isAdminRole,
  type AdminPermission,
} from "@/lib/auth/permissions";

const SESSION_COOKIE_NAME = "atelier_session";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  exp: number;
}

function signPayload(data: string): string {
  return crypto
    .createHmac("sha256", serverEnv.authSecret)
    .update(data)
    .digest("base64url");
}

export function createSessionToken(
  payload: Omit<SessionPayload, "exp">,
  ttlSeconds = 60 * 60 * 24 * 7
): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString("base64url");
  const signature = signPayload(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encoded, signature] = parts;
  const expected = signPayload(encoded);
  if (
    signature.length !== expected.length ||
    !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
  ) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;

    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return decoded;
  } catch {
    return null;
  }
}

export async function getCurrentSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function requireAdminSession(): Promise<SessionPayload> {
  const session = await getCurrentSession();
  if (!session || !isAdminRole(session.role)) {
    throw new Error("UNAUTHORIZED_ADMIN");
  }
  return session;
}

export async function requireAdminPermission(
  permission: AdminPermission
): Promise<SessionPayload> {
  const session = await getCurrentSession();
  if (!session || !isAdminRole(session.role)) {
    throw new Error("UNAUTHORIZED_ADMIN");
  }

  await connectToDatabase();
  const user = await UserModel.findById(session.userId).lean();
  if (!user || !user.isActive || !isAdminRole(user.role)) {
    throw new Error("UNAUTHORIZED_ADMIN");
  }

  const settings = await StoreSettingsModel.findOne({ key: "default" }).lean();
  if (!hasPermission(user.role, permission, settings?.rolePermissions)) {
    throw new Error("FORBIDDEN_ADMIN");
  }

  return {
    ...session,
    role: user.role,
    name: user.name,
  };
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, originalHex] = storedHash.split(":");
  if (!salt || !originalHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, "hex");
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

export { SESSION_COOKIE_NAME };
