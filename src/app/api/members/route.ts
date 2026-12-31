import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { memberSchema } from "@/lib/domain/validators";
import { guardApi, handleApiError } from "@/lib/http/api";

export async function GET(request: NextRequest) {
  const auth = await guardApi();
  if (auth.error) return auth.error;

  try {
    const sp = request.nextUrl.searchParams;
    const q = sp.get("q")?.trim() ?? "";
    const status = sp.get("status") ?? "all";

    const members = await prisma.member.findMany({
      where: {
        ...(status === "active" || status === "inactive" ? { status } : {}),
        ...(q ? { OR: [{ memberName: { contains: q } }, { email: { contains: q } }, { phone: { contains: q } }] } : {}),
      },
      include: { loans: { include: { loanDetails: true } } },
      orderBy: { memberName: "asc" },
    });

    const today = new Date();
    const todayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());

    return NextResponse.json({
      members: members.map((m) => {
        const allItems = m.loans.flatMap((l) => l.loanDetails.map((d) => ({ ...d, dueDate: l.dueDate })));
        return {
          memberId: m.memberId,
          memberName: m.memberName,
          phone: m.phone,
          email: m.email,
          status: m.status,
          activeLoans: allItems.filter((i) => i.returnDate === null).length,
          overdueLoans: allItems.filter((i) => i.returnDate === null && i.dueDate.getTime() < todayUtc).length,
          totalBorrows: allItems.length,
          totalFines: Math.round(allItems.reduce((sum, i) => sum + Number(i.fineAmount), 0) * 100) / 100,
        };
      }),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  const auth = await guardApi();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = memberSchema.parse(body);
    const created = await prisma.member.create({ data: parsed });
    return NextResponse.json(
      { member: { ...created, activeLoans: 0, overdueLoans: 0, totalBorrows: 0, totalFines: 0 } },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
