import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getUserIdFromRequest } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const month = new Date().toISOString().slice(0, 7);
  const transactions = await db.prepare(
    "select * from transactions where user_id = ? order by txn_date desc"
  ).all(userId);
  const budget = await db.prepare(
    "select * from budgets where user_id = ? and month = ?"
  ).get(userId, month) as { amount?: number } | undefined;
  const categoryBudgets = await db.prepare(
    "select * from category_budgets where user_id = ? and month = ?"
  ).all(userId, month);
  const ious = await db.prepare(
    "select * from ious where user_id = ? order by created_at desc"
  ).all(userId);

  return NextResponse.json({
    transactions,
    budget: budget ?? { amount: 0, month },
    categoryBudgets,
    ious,
  });
}
