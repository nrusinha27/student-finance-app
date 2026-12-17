import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getUserIdFromRequest } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const stmt = db.prepare(`SELECT * FROM ious WHERE user_id = ? ORDER BY created_at DESC`);
    const records = await stmt.all(userId);
    return NextResponse.json(records);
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

    const stmt = db.prepare(`
      INSERT INTO ious (user_id, type, person_name, amount, due_date)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    await stmt.run(userId, type, person_name, amount, due_date || null);
    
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

    const stmt = db.prepare(`DELETE FROM ious WHERE id = ? AND user_id = ?`);
    await stmt.run(id, userId);
    
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DB Error /api/ious DELETE:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
