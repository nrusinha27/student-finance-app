import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getUserIdFromRequest } from "@/lib/auth";
import { categorize } from "@/lib/categorize";

export async function GET(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const rows = db.prepare(
    "select * from transactions where user_id = ? order by txn_date desc"
  ).all(userId);
  return NextResponse.json(rows);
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
      split_amount: body.split_amount
    },
  ];

  const inserted = [];
  const stmt = db.prepare(`
    insert into transactions (
      user_id, description, amount, type, category, is_recurring, recurring_frequency, txn_date, 
      tags, is_split, split_with, split_amount
    )
    values (?, ?, ?, ?, ?, ?, ?, coalesce(?, current_date), ?, ?, ?, ?)
    returning *
  `);

  for (const row of rows) {
    if (!row.description || row.amount == null) continue;
    const category = await categorize(row.description);
    const type = row.type || "expense";
    const isRecurring = row.is_recurring ? 1 : 0;
    const frequency = row.recurring_frequency || null;
    const isSplit = row.is_split ? 1 : 0;
    
    const result = stmt.get(
      userId, row.description, row.amount, type, category, isRecurring, frequency, row.date || null,
      row.tags || null, isSplit, row.split_with || null, row.split_amount || null
    );
    inserted.push(result);
  }

  return NextResponse.json({ inserted });
}

export async function PATCH(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const { id, action } = await req.json();
  
  if (action === "settle_split") {
    const result = db.prepare("UPDATE transactions SET split_settled = 1 WHERE id = ? AND user_id = ? RETURNING *").get(id, userId);
    if (!result) return NextResponse.json({ error: "Transaction not found." }, { status: 404 });
    return NextResponse.json(result);
  }

  if (action === "confirm_subscription") {
    const { merchant, frequency } = await req.json();
    if (!merchant || !frequency) return NextResponse.json({ error: "Missing merchant or frequency." }, { status: 400 });

    // Using lowercased LIKE to match past and future transactions
    const result = db.prepare(`
      UPDATE transactions 
      SET is_recurring = 1, recurring_frequency = ? 
      WHERE user_id = ? AND lower(description) LIKE '%' || lower(?) || '%'
      RETURNING *
    `).all(frequency, userId, merchant);
    
    return NextResponse.json({ updated: result.length });
  }
  
  return NextResponse.json({ error: "Invalid action." }, { status: 400 });
}
