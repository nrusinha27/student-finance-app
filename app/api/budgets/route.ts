import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getUserIdFromRequest } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const month = new Date().toISOString().slice(0, 7); // 'YYYY-MM'
  const result = await query(
    "SELECT * FROM budgets WHERE user_id = $1 AND month = $2",
    [userId, month],
  );
  return NextResponse.json(result.rows[0] ?? { amount: 0, month });
}

export async function POST(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const { amount } = await req.json();
  const month = new Date().toISOString().slice(0, 7);

  const result = await query(
    `INSERT INTO budgets (user_id, month, amount)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, month) DO UPDATE SET amount = EXCLUDED.amount
     RETURNING *`,
    [userId, month, amount],
  );
  return NextResponse.json(result.rows[0]);
}
