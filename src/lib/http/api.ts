import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { DomainError } from "@/lib/domain/circulation";
import { formatZodError } from "@/lib/domain/validators";
import { requireApiSession, type SessionPayload, type StaffRole } from "@/lib/auth/session";

export function jsonError(message: string, status = 400, code?: string) {
  return NextResponse.json({ error: message, code }, { status });
}

export async function guardApi(
  requiredRole?: StaffRole
): Promise<{ session: SessionPayload; error?: never } | { session?: never; error: NextResponse }> {
  const session = await requireApiSession();
  if (!session) {
    return { error: jsonError("Authentication required. Please sign in to continue.", 401, "UNAUTHORIZED") };
  }
  if (requiredRole && session.role !== requiredRole) {
    return { error: jsonError(`This action requires ${requiredRole} privileges.`, 403, "FORBIDDEN") };
  }
  return { session };
}

export function handleApiError(err: unknown) {
  if (err instanceof DomainError) {
    return jsonError(err.message, err.status, err.code);
  }
  if (err instanceof ZodError) {
    return jsonError(formatZodError(err), 400, "VALIDATION_ERROR");
  }
  if (err && typeof err === "object" && "code" in err) {
    const prismaCode = (err as { code?: string }).code;
    if (prismaCode === "P2002") return jsonError("A record with this unique value already exists.", 409, "UNIQUE_CONFLICT");
    if (prismaCode === "P2003") return jsonError("Cannot complete this change because related records depend on it.", 409, "FK_CONSTRAINT");
    if (prismaCode === "P2025") return jsonError("Requested record was not found.", 404, "NOT_FOUND");
  }
  console.error("API route error:", err);
  return jsonError("An unexpected server error occurred.", 500, "INTERNAL_ERROR");
}
