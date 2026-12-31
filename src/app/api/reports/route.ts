import { NextRequest, NextResponse } from "next/server";
import { generateReport, type ReportType } from "@/lib/domain/reports";
import { guardApi, handleApiError } from "@/lib/http/api";

const VALID_TYPES: ReportType[] = ["inventory", "loans", "fines", "summary"];

export async function GET(request: NextRequest) {
  const auth = await guardApi();
  if (auth.error) return auth.error;

  try {
    const sp = request.nextUrl.searchParams;
    const rawType = sp.get("type") ?? "inventory";
    const type: ReportType = VALID_TYPES.includes(rawType as ReportType) ? (rawType as ReportType) : "inventory";
    const categoryParam = sp.get("categoryId");
    const categoryId = categoryParam && categoryParam !== "all" && Number.isFinite(Number(categoryParam)) ? Number(categoryParam) : undefined;
    const dateFrom = sp.get("dateFrom") || undefined;
    const dateTo = sp.get("dateTo") || undefined;
    const format = sp.get("format") ?? "json";

    const report = await generateReport({ type, categoryId, dateFrom, dateTo });

    if (format === "csv") {
      const dateStamp = new Date().toISOString().slice(0, 10);
      return new NextResponse(report.csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="library-${type}-report-${dateStamp}.csv"`,
        },
      });
    }

    return NextResponse.json({ ...report, generatedBy: auth.session.username });
  } catch (err) {
    return handleApiError(err);
  }
}
