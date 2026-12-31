import { NextRequest, NextResponse } from "next/server";
import {
  authenticateCredentials,
  authenticateMember,
  setMemberSessionCookie,
  setSessionCookie,
} from "@/lib/auth/session";
import { loginSchema } from "@/lib/domain/validators";
import { handleApiError, jsonError } from "@/lib/http/api";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { username, password } = loginSchema.parse(body);

    const staff = await authenticateCredentials(username, password);
    if (staff) {
      await setSessionCookie(staff);
      return NextResponse.json({ user: staff, redirectTo: "/dashboard" });
    }

    const member = await authenticateMember(username, password);
    if (member) {
      await setMemberSessionCookie(member);
      return NextResponse.json({
        user: { role: "Member", ...member },
        redirectTo: "/my",
      });
    }

    return jsonError("Invalid username or password. Check your credentials and try again.", 401, "INVALID_CREDENTIALS");
  } catch (err) {
    return handleApiError(err);
  }
}
