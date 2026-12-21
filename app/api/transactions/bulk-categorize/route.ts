import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getUserIdFromRequest } from "@/lib/auth";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rateLimit";

const VALID_CATEGORIES = [
  "Food",
  "Transport",
  "Rent",
  "Utilities",
  "Entertainment",
  "Education",
  "Shopping",
  "Health",
  "Other",
];

/**
 * Bulk categorize transactions
 * POST /api/transactions/bulk-categorize
 */
export async function POST(req: NextRequest) {
  // Rate limiting: 20 requests per minute
  if (!checkRateLimit(req, 20, 60000)) {
    return createRateLimitResponse(60);
  }

  const userId = getUserIdFromRequest(req);
  if (!userId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { ids, category } = await req.json();

  if (!Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json(
      { error: "ids must be a non-empty array" },
      { status: 400 }
    );
  }

  if (!category || !VALID_CATEGORIES.includes(category)) {
    return NextResponse.json(
      { error: "Invalid category" },
      { status: 400 }
    );
  }

  if (ids.length > 100) {
    return NextResponse.json(
      { error: "Cannot categorize more than 100 transactions at once" },
      { status: 400 }
    );
  }

  try {
    // Verify all transactions belong to this user
    const placeholders = ids.map(() => "?").join(",");
    const existing = await db
      .prepare(
        `SELECT COUNT(*) as count FROM transactions WHERE id IN (${placeholders}) AND user_id = ?`
      )
      .get(...ids, userId) as any;

    if (Number(existing.count) !== ids.length) {
      return NextResponse.json(
        { error: "Some transactions not found or unauthorized" },
        { status: 403 }
      );
    }

    // Update category
    const updateStmt = db.prepare(
      `UPDATE transactions SET category = ? WHERE id = ? AND user_id = ?`
    );

    let updated = 0;
    for (const id of ids) {
      const result = await updateStmt.run(category, id, userId);
      updated += result.changes;
    }

    return NextResponse.json({
      success: true,
      updated,
      category,
    });
  } catch (error) {
    console.error("Bulk categorize error:", error);
    return NextResponse.json(
      { error: "Failed to categorize transactions" },
      { status: 500 }
    );
  }
}
