import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "lms_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 12;

export type StaffRole = "Admin" | "Librarian";

export interface SessionPayload {
  userId: number;
  username: string;
  role: StaffRole;
}

function getSecretKey(): Uint8Array {
  const secret =
    process.env.SESSION_SECRET ||
    "dev-library-management-session-secret-change-in-production-32chars";
  return new TextEncoder().encode(secret);
}

/**
 * Demo member session. Members are plain MEMBERS rows (no USERS row), so this
 * token is deliberately a separate shape: `verifySessionToken` (staff) rejects
 * it, which keeps every staff page and API closed to member sessions.
 */
export interface MemberSessionPayload {
  memberId: number;
  memberName: string;
  email: string;
}

export type AnySession =
  | { kind: "staff"; staff: SessionPayload }
  | { kind: "member"; member: MemberSessionPayload };

export async function signMemberSessionToken(
  payload: MemberSessionPayload
): Promise<string> {
  return new SignJWT({
    role: "Member",
    memberId: payload.memberId,
    memberName: payload.memberName,
    email: payload.email,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifyAnySessionToken(
  token: string | undefined
): Promise<AnySession | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      payload.role === "Member" &&
      typeof payload.memberId === "number" &&
      typeof payload.memberName === "string" &&
      typeof payload.email === "string"
    ) {
      return {
        kind: "member",
        member: {
          memberId: payload.memberId,
          memberName: payload.memberName,
          email: payload.email,
        },
      };
    }
  } catch {
    return null;
  }
  const staff = await verifySessionToken(token);
  return staff ? { kind: "staff", staff } : null;
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    username: payload.username,
    role: payload.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string | undefined
): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.userId !== "number" ||
      typeof payload.username !== "string" ||
      (payload.role !== "Admin" && payload.role !== "Librarian")
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      username: payload.username,
      role: payload.role,
    };
  } catch {
    return null;
  }
}
