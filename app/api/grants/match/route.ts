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

  const { grants, course, income } = await req.json();

  if (!grants || !Array.isArray(grants)) {
    return NextResponse.json({ error: "No grants provided." }, { status: 400 });
  }

  // Fetch student's spending summary to provide context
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
You are an expert AI scholarship advisor. I will give you a student's profile and a list of grants they are looking at.
Analyze the student's profile against each grant. Return an AI match score (0-100) and a short 1-sentence personalized reason explaining WHY they are a good match, specifically referencing their spending habits or profile if relevant.

Student Profile:
Course: ${course || "Unknown"}
Family Income: ₹${income || "Unknown"}
Recent Spending Habits: ${spendingSummary}

Grants List:
${JSON.stringify(grants.map((g: any) => ({ id: g.id, title: g.title, description: g.description })))}

Response Format (JSON EXACTLY like this):
{
  "matches": [
    { "id": "grant_id_here", "score": 95, "reason": "Because you spend heavily on Education, this tuition grant is highly relevant to offset your costs." }
  ]
}
`;

  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [{ role: "user", content: prompt }],
      model: "llama-3.3-70b-versatile",
      temperature: 0.2,
      response_format: { type: "json_object" }
    });

    let text = chatCompletion.choices[0]?.message?.content || '{"matches":[]}';
    let parsed = JSON.parse(text);

    return NextResponse.json({ matches: parsed.matches || [] });
  } catch (e) {
    console.error("LLM Grant Match Error", e);
    return NextResponse.json({ error: "Failed to process matches." }, { status: 500 });
  }
}
