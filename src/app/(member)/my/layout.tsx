import * as React from "react";
import { requireMemberSession } from "@/lib/auth/session";
import { getLibraryPolicy } from "@/lib/domain/policy";
import { MemberShell } from "@/components/layout/MemberShell";

export default async function MemberLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [member, policy] = await Promise.all([
    requireMemberSession(),
    getLibraryPolicy(),
  ]);

  return (
    <MemberShell memberName={member.memberName} libraryName={policy.libraryName}>
      {children}
    </MemberShell>
  );
}
