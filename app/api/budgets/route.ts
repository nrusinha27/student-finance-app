import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getUserIdFromRequest } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const month = new Date().toISOString().slice(0, 7); // 'YYYY-MM'
  const result = await db.prepare(
    "select * from budgets where user_id = ? and month = ?"
  ).get(userId, month) as any;
  return NextResponse.json(result ?? { amount: 0, month });
}

export async function POST(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const { amount } = await req.json();
  const month = new Date().toISOString().slice(0, 7);

  const result = await db.prepare(`
    insert into budgets (user_id, month, amount)
    values (?, ?, ?)
    on conflict (user_id, month) do update set amount = excluded.amount
    returning *
  `).get(userId, month, amount);
  return NextResponse.json(result);
}
