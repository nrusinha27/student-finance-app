import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getUserIdFromRequest } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const result = await query("SELECT * FROM ious WHERE user_id = $1 ORDER BY created_at DESC", [userId]);
    return NextResponse.json(result.rows);
  } catch (err: any) {
    console.error("DB Error /api/ious GET:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { type, person_name, amount, due_date } = body;

    if (!type || !person_name || amount === undefined) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    await query(
      `INSERT INTO ious (user_id, type, person_name, amount, due_date)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, type, person_name, amount, due_date || null],
    );
    
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DB Error /api/ious POST:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Missing id" }, { status: 400 });
    }

    await query("DELETE FROM ious WHERE id = $1 AND user_id = $2", [id, userId]);
    
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DB Error /api/ious DELETE:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
