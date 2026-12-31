import { NextRequest, NextResponse } from "next/server";
import { getLibraryPolicy, libraryPolicySchema, saveLibraryPolicy } from "@/lib/domain/policy";
import { guardApi, handleApiError } from "@/lib/http/api";

export async function GET() {
  const auth = await guardApi();
  if (auth.error) return auth.error;

  try {
    const policy = await getLibraryPolicy();
    return NextResponse.json({ policy });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await guardApi("Admin");
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = libraryPolicySchema.parse(body);
    const saved = await saveLibraryPolicy(parsed);
    return NextResponse.json({ policy: saved });
  } catch (err) {
    return handleApiError(err);
  }
}
