import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const ADMIN_COOKIE = "odiprep_admin";

function getAdminPassword() {
  return process.env.ADMIN_PASSWORD?.trim() || "";
}

function getAuthSecret() {
  return process.env.ADMIN_AUTH_SECRET?.trim() || getAdminPassword();
}

function createToken() {
  const secret = getAuthSecret();
  if (!secret) return "";
  return createHmac("sha256", secret).update("odiprep-admin").digest("hex");
}

function safeCompare(a: string, b: string) {
  const aBuffer = Buffer.from(a);
  const bBuffer = Buffer.from(b);
  return aBuffer.length === bBuffer.length && timingSafeEqual(aBuffer, bBuffer);
}

export function verifyAdminPassword(password: string) {
  const expected = getAdminPassword();
  return Boolean(expected) && safeCompare(password, expected);
}

export function adminCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "strict" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  };
}

export function getAdminSessionToken() {
  return createToken();
}

export async function isAdminRequest(req?: Request) {
  const token = createToken();
  if (!token) return false;

  const headerSecret = req?.headers.get("x-admin-secret")?.trim();
  if (headerSecret && verifyAdminPassword(headerSecret)) return true;

  const cookieStore = await cookies();
  const cookieToken = cookieStore.get(ADMIN_COOKIE)?.value || "";
  return Boolean(cookieToken) && safeCompare(cookieToken, token);
}

export { ADMIN_COOKIE };
