import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getUserIdFromRequest } from "@/lib/auth";
import Groq from "groq-sdk";

const apiKey = process.env.GROQ_API_KEY;
const groq = apiKey ? new Groq({ apiKey }) : null;

export async function GET(req: NextRequest) {
  const userId = getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  if (!groq) {
    return NextResponse.json({ error: "Groq API key not configured." }, { status: 500 });
  }

  // Fetch the last ~180 days of expenses to give the LLM enough data to spot patterns
  const result = await query(`
    SELECT description, amount, txn_date, category, is_recurring 
    FROM transactions 
    WHERE user_id = $1 AND type = 'expense'
    ORDER BY txn_date DESC
  `, [userId]);
  const rows = result.rows as any[];

  if (rows.length === 0) {
    return NextResponse.json({ subscriptions: [] });
  }

  // Filter out those already marked as recurring so we only detect *new* zombies
  const candidates = rows.filter(r => r.is_recurring === 0);
  
  if (candidates.length === 0) {
    return NextResponse.json({ subscriptions: [] });
  }

  // Simplify the data for the prompt to save tokens
  const txnsForPrompt = candidates.map(r => ({
    d: r.txn_date,
    m: r.description,
    a: r.amount,
    c: r.category
  }));

  const prompt = `
You are an AI financial assistant. Analyze the following user transaction history (JSON format) and detect any "zombie subscriptions" or recurring payments.

Rules:
1. SEMANTIC DETECTION: If you see a transaction for a known subscription service (e.g., Netflix, Spotify, Prime Video, Gym, ChatGPT, etc.), immediately flag it as a monthly subscription, even if there is only one transaction in the history. Use your worldly knowledge!
2. PATTERN DETECTION: For unknown merchants, flag them if you see multiple transactions separated by a clear, consistent time gap (~30 days, ~7 days, ~365 days).
3. IGNORING DAILY/GROCERY: Ignore daily purchases (like milk/coffee) and ignore transactions in categories like Food, Groceries, or Transport unless it is explicitly named like a subscription.
4. PRICE HIKES: The amount might change slightly over time (e.g. Netflix price hike from 399 to 499). Group them as the same subscription and use the *latest* amount as the estimated amount.
5. Return a JSON object with a single key "subscriptions" containing an array of detected subscription objects. If you find NO subscriptions, return an empty array [].

Response Format (JSON exactly like this):
{
  "subscriptions": [
    { "merchant": "Netflix", "frequency": "monthly", "estimated_amount": 499, "next_due_date": "2026-08-15" }
  ]
}

Transaction History:
${JSON.stringify(txnsForPrompt)}
`;

  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [{ role: "user", content: prompt }],
      model: "llama-3.3-70b-versatile",
      temperature: 0.0,
      response_format: { type: "json_object" }
    });

    let text = chatCompletion.choices[0]?.message?.content || '{"subscriptions":[]}';
    let parsed = JSON.parse(text);

    return NextResponse.json({ subscriptions: parsed.subscriptions || [] });
  } catch (e) {
    console.error("LLM Scan Error", e);
    return NextResponse.json({ error: "Failed to process transactions." }, { status: 500 });
  }
}
