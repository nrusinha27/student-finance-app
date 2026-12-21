import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getUserIdFromRequest } from "@/lib/auth";
import Groq from "groq-sdk";

const apiKey = process.env.GROQ_API_KEY;
const groq = apiKey ? new Groq({ apiKey }) : null;

export async function POST(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  if (!groq) {
    return NextResponse.json({ error: "Groq API key not configured." }, { status: 500 });
  }

  const { grant, course, income } = await req.json();

  if (!grant) {
    return NextResponse.json({ error: "No grant provided." }, { status: 400 });
  }

  const result = await query<{ category: string; total: number }>(`
    SELECT category, SUM(amount) AS total
    FROM transactions
    WHERE user_id = $1 AND type = 'expense'
    GROUP BY category
  `, [userId]);
  const rows = result.rows;

  const spendingSummary = rows.length > 0 
    ? rows.map(r => `${r.category}: ₹${r.total}`).join(", ") 
    : "No spending data yet.";

  const prompt = `
You are an expert AI scholarship advisor helping a student write a compelling essay/application for a grant.
Write a 3-paragraph draft application for the student based on their financial profile and the specific grant details.

Student Profile:
Course: ${course || "Unknown"}
Family Income: ₹${income || "Unknown"}
Recent Spending Habits: ${spendingSummary}

Grant Being Applied For:
Title: ${grant.title}
Provider: ${grant.provider}
Description: ${grant.description}
Amount: ${grant.amount}

Instructions:
1. Make it professional, persuasive, and empathetic.
2. In the second paragraph, specifically mention their financial background (income and spending habits) to justify their need for the grant.
3. Keep it under 250 words.
4. Output ONLY the raw essay text. Do not output any Markdown formatting or JSON.
`;

  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [{ role: "user", content: prompt }],
      model: "llama-3.3-70b-versatile",
      temperature: 0.6,
    });

    const text = chatCompletion.choices[0]?.message?.content || "Could not generate draft.";

    return NextResponse.json({ draft: text });
  } catch (e) {
    console.error("LLM Draft Error", e);
    return NextResponse.json({ error: "Failed to generate draft." }, { status: 500 });
  }
}
