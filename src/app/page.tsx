import { redirect } from "next/navigation";
import { getAnySession } from "@/lib/auth/session";

export default async function HomePage() {
  const session = await getAnySession();
  if (!session) redirect("/login");
  redirect(session.kind === "member" ? "/my" : "/dashboard");
}
