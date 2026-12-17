import { NextRequest, NextResponse } from "next/server";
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

  const { text } = await req.json();

  if (!text || text.trim().length === 0) {
    return NextResponse.json({ error: "No text provided." }, { status: 400 });
  }

const prompt = `
You are an AI receipt parser. Analyze the following raw OCR text extracted from a receipt image.
Extract the merchant name, the total amount (as a number), a standard category (e.g., Food, Groceries, Transport, Shopping, Entertainment, Health, Utilities, Education, Rent, Other), and a line-by-line itemized list of what was purchased.

Rules:
1. "merchant": The name of the store or restaurant. Do not include address details.
2. "amount": The final total amount on the receipt. It must be a number (e.g. 450.50). Ignore tax breakdowns unless it's the final total.
3. "category": Pick the best fit category from: Food, Groceries, Transport, Shopping, Entertainment, Health, Utilities, Education, Rent, Other.
4. "items": An array of objects, each containing a "name" (string) and "price" (number). Try to capture all clearly legible purchased items. Ignore subtotals and taxes here.
5. If you absolutely cannot find a merchant, use "Unknown Merchant". If you cannot find an amount, use 0. If you cannot find individual items, return an empty array for "items".
6. Return ONLY a JSON object.

Raw OCR Text:
"""
${text}
"""

Response Format (JSON exactly like this):
{
  "merchant": "Starbucks",
  "amount": 250.00,
  "category": "Food",
  "items": [
    { "name": "Latte", "price": 120.00 },
    { "name": "Sandwich", "price": 130.00 }
  ]
}
`;

  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [{ role: "user", content: prompt }],
      model: "llama-3.3-70b-versatile",
      temperature: 0.1,
      response_format: { type: "json_object" }
    });

    let result = chatCompletion.choices[0]?.message?.content || '{"merchant":"Unknown","amount":0,"category":"Other"}';
    let parsed = JSON.parse(result);

    return NextResponse.json(parsed);
  } catch (e) {
    console.error("LLM Receipt Scan Error", e);
    return NextResponse.json({ error: "Failed to process receipt." }, { status: 500 });
  }
}
