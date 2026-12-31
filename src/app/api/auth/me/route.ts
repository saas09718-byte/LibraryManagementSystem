import { NextResponse } from "next/server";
import { guardApi } from "@/lib/http/api";

export async function GET() {
  const auth = await guardApi();
  if (auth.error) return auth.error;
  return NextResponse.json({ user: auth.session });
}
