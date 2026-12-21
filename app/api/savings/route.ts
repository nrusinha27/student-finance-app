import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getUserIdFromRequest } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const result = await query(
    "SELECT * FROM savings_goals WHERE user_id = $1 ORDER BY created_at",
    [userId],
  );
  return NextResponse.json(result.rows);
}

export async function POST(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const { title, target_amount, target_date } = await req.json();
  if (!title || !target_amount) {
    return NextResponse.json({ error: "Title and target amount are required." }, { status: 400 });
  }

  const result = await query(
    `INSERT INTO savings_goals (user_id, title, target_amount, target_date)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [userId, title, target_amount, target_date || null],
  );
  return NextResponse.json(result.rows[0]);
}

export async function PATCH(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const { id, addAmount } = await req.json();
  if (!id || addAmount == null) {
    return NextResponse.json({ error: "id and addAmount are required." }, { status: 400 });
  }

  const result = await query(
    `UPDATE savings_goals
     SET saved_amount = saved_amount + $1
     WHERE id = $2 AND user_id = $3
     RETURNING *`,
    [addAmount, id, userId],
  );

  if (result.rows.length === 0) {
    return NextResponse.json({ error: "Goal not found." }, { status: 404 });
  }
  return NextResponse.json(result.rows[0]);
}

export async function DELETE(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const { id } = await req.json();
  if (!id) return NextResponse.json({ error: "id is required." }, { status: 400 });

  const result = await query(
    "DELETE FROM savings_goals WHERE id = $1 AND user_id = $2 RETURNING *",
    [id, userId],
  );

  if (result.rows.length === 0) return NextResponse.json({ error: "Goal not found." }, { status: 404 });
  return NextResponse.json({ deleted: true });
}

