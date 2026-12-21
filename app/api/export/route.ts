import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getUserIdFromRequest } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const format = req.nextUrl.searchParams.get("format") || "csv";
  const category = req.nextUrl.searchParams.get("category");
  const type = req.nextUrl.searchParams.get("type");
  const startDate = req.nextUrl.searchParams.get("startDate");
  const endDate = req.nextUrl.searchParams.get("endDate");

  try {
    // Build query
    let sql = "SELECT * FROM transactions WHERE user_id = $1";
    const params: any[] = [userId];

    if (category && category !== "All") {
      params.push(category);
      sql += ` AND category = $${params.length}`;
    }

    if (type && type !== "All") {
      params.push(type);
      sql += ` AND type = $${params.length}`;
    }

    if (startDate) {
      params.push(startDate);
      sql += ` AND txn_date >= $${params.length}`;
    }

    if (endDate) {
      params.push(endDate);
      sql += ` AND txn_date <= $${params.length}`;
    }

    sql += " ORDER BY txn_date DESC";

    const result = await query(sql, params);
    const transactions = result.rows;

    if (format === "json") {
      return NextResponse.json(transactions);
    }

    // CSV format
    if (transactions.length === 0) {
      return NextResponse.json(
        { error: "No transactions to export" },
        { status: 400 }
      );
    }

    const headers = Object.keys(transactions[0]);
    const csvRows = [
      headers.join(","),
      ...transactions.map((txn: any) =>
        headers
          .map((header) => {
            const value = txn[header];
            // Escape quotes in CSV
            if (typeof value === "string" && (value.includes(",") || value.includes('"'))) {
              return `"${value.replace(/"/g, '""')}"`;
            }
            return value ?? "";
          })
          .join(",")
      ),
    ];

    const csv = csvRows.join("\n");
    const filename = `transactions_${new Date().toISOString().split("T")[0]}.csv`;

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("Export error:", error);
    return NextResponse.json(
      { error: "Failed to export transactions" },
      { status: 500 }
    );
  }
}
