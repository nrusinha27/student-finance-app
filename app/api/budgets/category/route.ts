import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getUserIdFromRequest } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const result = await query("SELECT * FROM category_budgets WHERE user_id = $1", [userId]);
  return NextResponse.json(result.rows);
}

export async function POST(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const { category, amount, month } = await req.json();
  const currentMonth = month || new Date().toISOString().slice(0, 7);

  const result = await query(
    `INSERT INTO category_budgets (user_id, category, amount, month)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id, category, month) DO UPDATE SET amount = EXCLUDED.amount
     RETURNING *`,
    [userId, category, amount, currentMonth],
  );
  return NextResponse.json(result.rows[0]);
}
