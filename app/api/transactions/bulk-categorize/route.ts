import { NextRequest, NextResponse } from "next/server";
import { withTransaction } from "@/lib/db";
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
    const updated = await withTransaction(async (client) => {
      const existing = await client.query(
        "SELECT id FROM transactions WHERE id = ANY($1::text[]) AND user_id = $2 FOR UPDATE",
        [ids, userId],
      );
      if (existing.rowCount !== ids.length) return null;

      const result = await client.query(
        "UPDATE transactions SET category = $1 WHERE id = ANY($2::text[]) AND user_id = $3 RETURNING id",
        [category, ids, userId],
      );
      return result.rowCount ?? 0;
    });

    if (updated === null) {
      return NextResponse.json(
        { error: "Some transactions not found or unauthorized" },
        { status: 403 }
      );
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
