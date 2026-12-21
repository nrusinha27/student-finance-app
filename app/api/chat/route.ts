import { NextRequest, NextResponse } from "next/server";
import Groq from "groq-sdk";
import { getUserIdFromRequest } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rateLimit";

const apiKey = process.env.GROQ_API_KEY;
const groq = apiKey ? new Groq({ apiKey }) : null;

export async function POST(req: NextRequest) {
  // Rate limiting: 20 requests per minute per IP
  if (!checkRateLimit(req, 20, 60000)) {
    return createRateLimitResponse(60);
  }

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

  const transactions = await db.prepare(
    "SELECT txn_date, description, category, amount, type FROM transactions WHERE user_id = ? ORDER BY txn_date DESC LIMIT 50"
  ).all(userId);

  let txnContext = "User has no transactions yet.";
  if (transactions.length > 0) {
    txnContext = transactions
      .map((t: any) => `- ${t.txn_date}: ${t.description} (${t.category}) for ${t.type === 'income' ? '+' : '-'}₹${t.amount}`)
      .join("\n");
  }

  // Predictive Cash-Flow Math
  const today = new Date();
  const currentMonth = today.toISOString().slice(0, 7);
  
  const budgetRow: any = await db.prepare("SELECT amount FROM budgets WHERE user_id = ? AND month = ?").get(userId, currentMonth);
  const totalBudget = budgetRow ? budgetRow.amount : 0;

  const monthStart = `${currentMonth}-01`;
  const spendRow: any = await db.prepare(
    "SELECT sum(amount) as total FROM transactions WHERE user_id = ? AND type = 'expense' AND txn_date >= ?::date AND txn_date < (?::date + INTERVAL '1 month')"
  ).get(userId, monthStart, monthStart);
  const totalSpent = spendRow && spendRow.total ? spendRow.total : 0;

  const totalDaysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const daysPassed = today.getDate();
  const daysLeft = totalDaysInMonth - daysPassed;
  
  const dailyBurnRate = daysPassed > 0 ? (totalSpent / daysPassed) : 0;
  const projectedTotal = totalSpent + (dailyBurnRate * daysLeft);

  const mathContext = `
--- Current Financial Status ---
Current Date: ${today.toISOString().slice(0, 10)}
Days Left in Month: ${daysLeft}
Monthly Budget: ₹${totalBudget}
Total Spent This Month: ₹${totalSpent}
Average Daily Spend: ₹${dailyBurnRate.toFixed(2)}/day
Projected Total Spend by end of month: ₹${projectedTotal.toFixed(2)}
--------------------------------
`;

  const systemPrompt = `You are an intelligent, empathetic financial coach for a university student.
They are using a student finance app.
Here is their mathematical cash-flow trajectory:
${mathContext}

Here is a list of their recent transactions:
${txnContext}

Please answer their questions based on their transaction history and cash-flow trajectory. 
CRITICAL RULE: If their "Projected Total Spend" exceeds their "Monthly Budget", you MUST proactively warn them that they are on track to run out of money before the end of the month based on their daily burn rate. Be mathematical but empathetic.
Keep your response concise, helpful, and formatted in Markdown.`;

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
