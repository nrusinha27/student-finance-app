import { NextRequest, NextResponse } from "next/server";
import Groq from "groq-sdk";
import { getUserIdFromRequest } from "@/lib/auth";
import { db } from "@/lib/db";

const apiKey = process.env.GROQ_API_KEY;
const groq = apiKey ? new Groq({ apiKey }) : null;

export async function POST(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  if (!groq) {
    return NextResponse.json(
      { error: "GROQ_API_KEY is not set in .env.local" },
      { status: 500 }
    );
  }

  const { message } = await req.json();
  if (!message) return NextResponse.json({ error: "Message is required" }, { status: 400 });

  const transactions = db.prepare(
    "SELECT txn_date, description, category, amount FROM transactions WHERE user_id = ? ORDER BY txn_date DESC LIMIT 50"
  ).all(userId);

  let txnContext = "User has no transactions yet.";
  if (transactions.length > 0) {
    txnContext = transactions
      .map((t: any) => `- ${t.txn_date}: ${t.description} (${t.category}) for ₹${t.amount}`)
      .join("\n");
  }

  const systemPrompt = `You are an intelligent, empathetic financial coach for a university student.
They are using a student finance app.
Here is a list of their recent transactions:
${txnContext}

Please answer their questions based on their transaction history if relevant. Keep your response concise, helpful, and formatted in Markdown. Do not give generic advice if you can give specific advice based on their spending.`;

  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message }
      ],
      model: "llama-3.1-8b-instant",
      temperature: 0.7,
    });

    return NextResponse.json({ response: chatCompletion.choices[0]?.message?.content || "" });
  } catch (error: any) {
    console.error("Groq API Error:", error);
    return NextResponse.json({ error: "Failed to generate response." }, { status: 500 });
  }
}
