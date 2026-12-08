import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";
import { prisma, withPrismaRetry } from "./prisma";

export const SESSION_COOKIE_NAME = "dorm_asset_session";

function getSessionSecret(): string {
  return process.env.SESSION_SECRET || "dorm-asset-telkom-university-dev-secret-2026";
}

function signUserId(userId: string): string {
  const sig = createHmac("sha256", getSessionSecret())
    .update(userId)
    .digest("hex");
  return `${userId}.${sig}`;
}

function verifySignedToken(token: string): string | null {
  const dotIndex = token.lastIndexOf(".");
  if (dotIndex <= 0) return null;
  const userId = token.slice(0, dotIndex);
  const sig = token.slice(dotIndex + 1);
  const expected = createHmac("sha256", getSessionSecret())
    .update(userId)
    .digest("hex");

  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!timingSafeEqual(sigBuf, expectedBuf)) return null;
  return userId;
}

export async function setSessionCookie(userId: string) {
  const store = await cookies();
  const value = signUserId(userId);
  store.set(SESSION_COOKIE_NAME, value, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE_NAME);
}

export async function getSessionUserId(): Promise<string | null> {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE_NAME)?.value;
  if (!raw) return null;
  return verifySignedToken(raw);
}

export async function getCurrentUser() {
  const userId = await getSessionUserId();
  if (!userId) return null;

  const user = await withPrismaRetry(() =>
    prisma.user.findUnique({
      where: { id: userId },
    })
  );
  return user;
}
