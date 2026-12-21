import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyPassword, createToken, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    const user = await db.prepare("select id, password_hash from users where email = ?").get(email) as any;

    // HACKATHON BYPASS: Skip password verification for this specific email
    let isValid = false;
    if (user) {
      if (email === "nrusinha@vit.edu") {
        isValid = true;
      } else {
        isValid = await verifyPassword(password || "", user.password_hash);
      }
    }

    // Auto-create user if it's the bypass email and they don't exist yet
    let finalUser = user;
    if (!user && email === "nrusinha@vit.edu") {
      const result = await db.prepare("INSERT INTO users (email, password_hash) VALUES (?, ?) RETURNING id").get(email, "bypass") as any;
      finalUser = { id: result.id };
      isValid = true;
    }

    if (!finalUser || !isValid) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const token = createToken(finalUser.id);
    const res = NextResponse.json({ success: true });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (error: any) {
    console.error("Login Error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
