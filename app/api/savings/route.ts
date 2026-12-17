import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getUserIdFromRequest } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const rows = await db.prepare(
    "select * from savings_goals where user_id = ? order by created_at"
  ).all(userId);
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const { title, target_amount, target_date } = await req.json();
  if (!title || !target_amount) {
    return NextResponse.json({ error: "Title and target amount are required." }, { status: 400 });
  }

  const result = await db.prepare(`
    insert into savings_goals (user_id, title, target_amount, target_date)
    values (?, ?, ?, ?) returning *
  `).get(userId, title, target_amount, target_date || null);
  return NextResponse.json(result);
}

export async function PATCH(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const { id, addAmount } = await req.json();
  if (!id || addAmount == null) {
    return NextResponse.json({ error: "id and addAmount are required." }, { status: 400 });
  }

  const result = await db.prepare(`
    update savings_goals
    set saved_amount = saved_amount + ?
    where id = ? and user_id = ?
    returning *
  `).get(addAmount, id, userId);

  if (!result) {
    return NextResponse.json({ error: "Goal not found." }, { status: 404 });
  }
  return NextResponse.json(result);
}

export async function DELETE(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const { id } = await req.json();
  if (!id) return NextResponse.json({ error: "id is required." }, { status: 400 });

  const result = await db.prepare(
    "DELETE FROM savings_goals WHERE id = ? AND user_id = ? RETURNING *"
  ).get(id, userId);

  if (!result) return NextResponse.json({ error: "Goal not found." }, { status: 404 });
  return NextResponse.json({ deleted: true });
}

