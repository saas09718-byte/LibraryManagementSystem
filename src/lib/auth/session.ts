import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { verifyPassword } from "@/lib/auth/password";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  signSessionToken,
  signMemberSessionToken,
  verifySessionToken,
  verifyAnySessionToken,
  type AnySession,
  type MemberSessionPayload,
  type SessionPayload,
  type StaffRole,
} from "@/lib/auth/token";

export {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
  type SessionPayload,
  type StaffRole,
};

export async function authenticateCredentials(
  username: string,
  password: string
): Promise<SessionPayload | null> {
  const user = await prisma.user.findUnique({
    where: { username: username.trim() },
  });
  if (!user) return null;
  if (!verifyPassword(password, user.passwordHash)) return null;

  const role: StaffRole = user.role === "Admin" ? "Admin" : "Librarian";
  return {
    userId: user.userId,
    username: user.username,
    role,
  };
}

/**
 * Demo member sign-in. MEMBERS has no credential column (the ERD is fixed at
 * 6 tables), so demo members sign in with their registered e-mail plus one
 * shared demo password. Off by default in production.
 */
export const DEMO_MEMBER_PASSWORD = "member123";

export function isDemoMemberLoginEnabled(): boolean {
  const flag = process.env.DEMO_MEMBER_LOGIN?.toLowerCase();
  if (flag === "on") return true;
  if (flag === "off") return false;
  return process.env.NODE_ENV !== "production";
}

export async function authenticateMember(
  identifier: string,
  password: string
): Promise<MemberSessionPayload | null> {
  if (!isDemoMemberLoginEnabled()) return null;
  if (password !== DEMO_MEMBER_PASSWORD) return null;
  const email = identifier.trim();
  const member = await prisma.member.findFirst({
    where: { email, status: "active" },
  });
  if (!member) return null;
  return {
    memberId: member.memberId,
    memberName: member.memberName,
    email: member.email,
  };
}

async function writeCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function setMemberSessionCookie(
  payload: MemberSessionPayload
): Promise<void> {
  await writeCookie(await signMemberSessionToken(payload));
}

export async function getAnySession(): Promise<AnySession | null> {
  const cookieStore = await cookies();
  return verifyAnySessionToken(cookieStore.get(SESSION_COOKIE_NAME)?.value);
}

/** For member pages: returns the member only if the member still exists and is active. */
export async function requireMemberSession(): Promise<MemberSessionPayload> {
  const session = await getAnySession();
  if (!session) redirect("/login?next=/my");
  if (session.kind === "staff") redirect("/dashboard");
  const member = await prisma.member.findUnique({
    where: { memberId: session.member.memberId },
  });
  if (!member || member.status !== "active") redirect("/login");
  return {
    memberId: member.memberId,
    memberName: member.memberName,
    email: member.email,
  };
}

export async function setSessionCookie(payload: SessionPayload): Promise<string> {
  const token = await signSessionToken(payload);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return token;
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function requireSession(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) {
    const any = await getAnySession();
    redirect(any?.kind === "member" ? "/my" : "/login");
  }
  return session;
}

export async function requireApiSession(): Promise<SessionPayload | null> {
  const session = await getSession();
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { userId: session.userId },
    select: { userId: true, username: true, role: true },
  });
  if (!user) return null;
  return {
    userId: user.userId,
    username: user.username,
    role: user.role === "Admin" ? "Admin" : "Librarian",
  };
}
