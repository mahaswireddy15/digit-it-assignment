import type { NextRequest } from "next/server";
import { finishExpired } from "@/lib/attempts";
import { requireRole } from "@/lib/auth";
import { formatDate } from "@/lib/dates";
import { reportFilters, resultRows } from "@/lib/reports";

/** Quotes a value for CSV. */
function cell(value: string | number): string {
  let text = String(value);
  // A name such as "=1+1" would run as a formula in Excel. The apostrophe makes it plain text.
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

/** Downloads the results matching the filters shown on the reports page. */
export async function GET(request: NextRequest) {
  const user = await requireRole("instructor");
  await finishExpired({});
  const rows = await resultRows(user.id, reportFilters(Object.fromEntries(request.nextUrl.searchParams)));

  const lines = [
    ["Student", "Email", "Course", "Assessment", "Score", "Total", "Percent", "Outcome", "Submitted (IST)"],
    ...rows.map((r) => [
      r.student, r.email, r.course, r.assessment, r.score, r.total, r.percent,
      r.passed ? "Passed" : "Not passed", formatDate(r.submitted_at),
    ]),
  ];
  // The leading \uFEFF tells Excel the file is UTF-8, so names in any script display correctly.
  return new Response("\uFEFF" + lines.map((line) => line.map(cell).join(",")).join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="results.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
