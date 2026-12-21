import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getUserIdFromRequest } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const month = new Date().toISOString().slice(0, 7);
  const [transactions, budget, categoryBudgets, ious] = await Promise.all([
    query("SELECT * FROM transactions WHERE user_id = $1 ORDER BY txn_date DESC", [userId]),
    query<{ amount: number }>("SELECT * FROM budgets WHERE user_id = $1 AND month = $2", [userId, month]),
    query("SELECT * FROM category_budgets WHERE user_id = $1 AND month = $2", [userId, month]),
    query("SELECT * FROM ious WHERE user_id = $1 ORDER BY created_at DESC", [userId]),
  ]);

  return NextResponse.json({
    transactions: transactions.rows,
    budget: budget.rows[0] ?? { amount: 0, month },
    categoryBudgets: categoryBudgets.rows,
    ious: ious.rows,
  });
}
