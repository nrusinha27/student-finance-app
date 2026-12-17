import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getUserIdFromRequest } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const rows = await db.prepare("select * from category_budgets where user_id = ?").all(userId);
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const { category, amount, month } = await req.json();
  const currentMonth = month || new Date().toISOString().slice(0, 7);

  const stmt = db.prepare(`
    insert into category_budgets (user_id, category, amount, month)
    values (?, ?, ?, ?)
    on conflict(user_id, category, month) do update set amount = excluded.amount
    returning *
  `);
  
  const result = await stmt.get(userId, category, amount, currentMonth);
  return NextResponse.json(result);
}
