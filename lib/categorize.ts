// Simple keyword-based categorizer.
// Good enough for a solo 1-2 month build; swap for a trained classifier later
// (e.g. a small scikit-learn model served from a Python endpoint) without
// touching any calling code, since categorize() has a stable signature.

import Groq from "groq-sdk";

export type Category =
  | "Food"
  | "Transport"
  | "Rent"
  | "Utilities"
  | "Entertainment"
  | "Education"
  | "Shopping"
  | "Health"
  | "Other";

const KEYWORD_MAP: Record<Category, string[]> = {
  Food: ["swiggy", "zomato", "restaurant", "cafe", "coffee", "grocery", "mess", "canteen"],
  Transport: ["uber", "ola", "rapido", "metro", "bus", "fuel", "petrol", "diesel"],
  Rent: ["rent", "hostel fee", "pg fee", "landlord"],
  Utilities: ["electricity", "wifi", "broadband", "recharge", "mobile bill", "water bill"],
  Entertainment: ["netflix", "spotify", "prime video", "movie", "bookmyshow", "hotstar"],
  Education: ["udemy", "coursera", "tuition", "book", "course", "exam fee", "library"],
  Shopping: ["amazon", "flipkart", "myntra", "mall", "store"],
  Health: ["pharmacy", "hospital", "clinic", "doctor", "medicine"],
  Other: [],
};

const apiKey = process.env.GROQ_API_KEY;
const groq = apiKey ? new Groq({ apiKey }) : null;

export async function categorize(description: string): Promise<Category> {
  const desc = description.toLowerCase();

  // 1. Try keyword match first (fastest)
  for (const [category, keywords] of Object.entries(KEYWORD_MAP) as [Category, string[]][]) {
    if (keywords.some((kw) => desc.includes(kw))) {
      return category;
    }
  }

  // 2. Fallback to Groq LLM for unknown descriptions
  if (groq) {
    try {
      const chatCompletion = await groq.chat.completions.create({
        messages: [{
          role: "user",
          content: `Categorize this transaction: "${description}". You must reply with EXACTLY ONE of the following words and nothing else: Food, Transport, Rent, Utilities, Entertainment, Education, Shopping, Health, Other.`
        }],
        model: "llama-3.1-8b-instant",
        temperature: 0.1,
      });
      const text = (chatCompletion.choices[0]?.message?.content || "").trim() as Category;
      if (Object.keys(KEYWORD_MAP).includes(text)) {
        return text;
      }
    } catch (e) {
      console.error("Groq Categorization error", e);
    }
  }

  return "Other";
}

// Overspend check used by the dashboard "insight" panel.
// Deliberately simple and explainable — this is what you present in the demo.
export function budgetInsight(
  spent: number, 
  budget: number, 
  daysLeftInMonth: number,
  categoryBudgets?: Record<string, number>,
  byCategory?: Record<string, number>
): string {
  if (budget <= 0) return "Set a monthly budget to see insights here.";

  // Check for category overspending first (Smart Recommendation)
  if (categoryBudgets && byCategory) {
    let highestOverspendPct = 0;
    let worstCategory = "";
    
    for (const [cat, limit] of Object.entries(categoryBudgets)) {
      const catSpent = byCategory[cat] || 0;
      if (limit > 0 && catSpent > limit) {
        const overPct = ((catSpent - limit) / limit) * 100;
        if (overPct > highestOverspendPct) {
          highestOverspendPct = overPct;
          worstCategory = cat;
        }
      }
    }

    if (worstCategory) {
      if (worstCategory === "Food") {
        return `You spent ${highestOverspendPct.toFixed(0)}% above your Food budget this month — try cooking more to save money.`;
      } else {
        return `Your highest overspending category is ${worstCategory} (${highestOverspendPct.toFixed(0)}% over budget) — consider setting a stricter budget or cutting back.`;
      }
    }
  }

  const pctUsed = (spent / budget) * 100;

  if (pctUsed >= 100) {
    return `You've gone over your overall budget by ₹${(spent - budget).toFixed(0)} this month.`;
  }
  if (pctUsed >= 80 && daysLeftInMonth > 7) {
    return `You've used ${pctUsed.toFixed(0)}% of your budget with ${daysLeftInMonth} days left — consider slowing down on non-essentials.`;
  }
  if (pctUsed < 50 && daysLeftInMonth < 10) {
    return `Nice pace — you're under budget with ${daysLeftInMonth} days left. Consider moving the surplus to savings.`;
  }
  return `You've used ${pctUsed.toFixed(0)}% of your budget so far this month.`;
}

export function spendingForecast(spent: number, budget: number, daysPassedInMonth: number, totalDaysInMonth: number): string | null {
  if (budget <= 0 || daysPassedInMonth <= 0) return null;
  if (spent <= 0) return null;

  const dailyBurnRate = spent / daysPassedInMonth;
  const projectedEndMonth = dailyBurnRate * totalDaysInMonth;
  const daysRemaining = totalDaysInMonth - daysPassedInMonth;

  // Last day of month — daysRemaining is 0, cannot project a cut amount
  if (daysRemaining === 0) {
    if (spent > budget) {
      return `Month is over. You spent ₹${spent.toFixed(0)} total — ₹${(spent - budget).toFixed(0)} over your budget.`;
    }
    return `Month is over. You spent ₹${spent.toFixed(0)} total, staying within your ₹${budget} budget. Great job!`;
  }

  if (projectedEndMonth > budget) {
    const overshoot = projectedEndMonth - budget;
    const remainingBudget = Math.max(budget - spent, 0);
    const requiredDaily = remainingBudget / daysRemaining;
    const cutAmount = dailyBurnRate - requiredDaily;
    
    return `At your current rate, you'll spend ₹${projectedEndMonth.toFixed(0)} by month-end. You'll overshoot your budget by ₹${overshoot.toFixed(0)} unless you cut spending by ₹${cutAmount.toFixed(0)}/day.`;
  } else {
    return `At your current rate, you'll spend ₹${projectedEndMonth.toFixed(0)} by month-end, keeping you safely under your ₹${budget} budget.`;
  }
}
