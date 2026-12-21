import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { verifyPassword, createToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { DEMO_ACCOUNT_EMAIL, DEMO_ACCOUNT_PASSWORD } from "@/lib/demoAccount";
import { createDemoAccountIfMissing } from "@/lib/seedDemoAccount";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    if (typeof email !== "string" || typeof password !== "string") {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    let result = await query<{ id: string; password_hash: string }>(
      "SELECT id, password_hash FROM users WHERE email = $1",
      [email],
    );
    if (
      result.rows.length === 0 &&
      email === DEMO_ACCOUNT_EMAIL &&
      password === DEMO_ACCOUNT_PASSWORD
    ) {
      await createDemoAccountIfMissing();
      result = await query<{ id: string; password_hash: string }>(
        "SELECT id, password_hash FROM users WHERE email = $1",
        [email],
      );
    }
    const user = result.rows[0];

    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const token = createToken(user.id);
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
