import { NextRequest, NextResponse } from "next/server";
import { query, withTransaction } from "@/lib/db";
import { getUserIdFromRequest } from "@/lib/auth";
import { categorize } from "@/lib/categorize";

export async function GET(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const result = await query(
    "SELECT * FROM transactions WHERE user_id = $1 ORDER BY txn_date DESC",
    [userId],
  );
  return NextResponse.json(result.rows);
}

export async function POST(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const body = await req.json();

  // Supports either a single transaction { description, amount, txn_date }
  // or a bulk array for CSV uploads: { rows: [{ description, amount, date }, ...] }
  const rows = body.rows ?? [
    { 
      description: body.description, 
      amount: body.amount, 
      type: body.type,
      is_recurring: body.is_recurring,
      recurring_frequency: body.recurring_frequency,
      date: body.txn_date,
      tags: body.tags,
      is_split: body.is_split,
      split_with: body.split_with,
      split_amount: body.split_amount,
      items: body.items
    },
  ];

  const categorizedRows = [];
  for (const row of rows) {
    if (!row.description || row.amount == null) continue;
    categorizedRows.push({ ...row, category: await categorize(row.description) });
  }

  const inserted = await withTransaction(async (client) => {
    const insertedRows = [];
    for (const row of categorizedRows) {
      const type = row.type || "expense";
      const isRecurring = row.is_recurring ? 1 : 0;
      const frequency = row.recurring_frequency || null;
      const isSplit = row.is_split ? 1 : 0;
      const itemsJson = row.items && Array.isArray(row.items) && row.items.length > 0
        ? JSON.stringify(row.items)
        : null;

      const result = await client.query(`
        INSERT INTO transactions (
          user_id, description, amount, type, category, is_recurring, recurring_frequency, txn_date,
          tags, is_split, split_with, split_amount, items
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, COALESCE($8, CURRENT_DATE), $9, $10, $11, $12, $13)
        RETURNING *
      `, [
          userId, row.description, row.amount, type, row.category, isRecurring, frequency, row.date || null,
          row.tags || null, isSplit, row.split_with || null, row.split_amount || null, itemsJson,
        ]);

      if (isSplit && row.split_with && row.split_amount) {
        const friends = row.split_with.split(",").map((friend: string) => friend.trim()).filter(Boolean);
        if (friends.length > 0) {
          const amountPerPerson = (row.split_amount / friends.length).toFixed(2);
          for (const friend of friends) {
            await client.query(
              "INSERT INTO ious (user_id, type, person_name, amount) VALUES ($1, 'paid_by_me', $2, $3)",
              [userId, friend, amountPerPerson],
            );
          }
        }
      }

      insertedRows.push(result.rows[0]);
    }

    return insertedRows;
  });
  return NextResponse.json({ inserted });
}

export async function PATCH(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const { id, action, merchant, frequency } = await req.json();
  
  if (action === "settle_split") {
    const result = await query(
      "UPDATE transactions SET split_settled = 1 WHERE id = $1 AND user_id = $2 RETURNING *",
      [id, userId],
    );
    if (result.rows.length === 0) return NextResponse.json({ error: "Transaction not found." }, { status: 404 });
    return NextResponse.json(result.rows[0]);
  }

  if (action === "confirm_subscription") {
    if (!merchant || !frequency) return NextResponse.json({ error: "Missing merchant or frequency." }, { status: 400 });

    const result = await query(`
      UPDATE transactions 
      SET is_recurring = 1, recurring_frequency = $1
      WHERE user_id = $2 AND lower(description) LIKE '%' || lower($3) || '%'
      RETURNING *
    `, [frequency, userId, merchant]);
    
    return NextResponse.json({ updated: result.rowCount ?? 0 });
  }
  
  return NextResponse.json({ error: "Invalid action." }, { status: 400 });
}
