import { withTransaction } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { DEMO_ACCOUNT_EMAIL, DEMO_ACCOUNT_PASSWORD } from "@/lib/demoAccount";

export async function createDemoAccountIfMissing(): Promise<string | null> {
  const passwordHash = await hashPassword(DEMO_ACCOUNT_PASSWORD);

  return withTransaction(async (client) => {
    const user = await client.query<{ id: string }>(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       ON CONFLICT (email) DO NOTHING
       RETURNING id`,
      [DEMO_ACCOUNT_EMAIL, passwordHash],
    );
    const userId = user.rows[0]?.id;
    if (!userId) return null;

    const today = new Date();
    const dateForDaysAgo = (daysAgo: number) => {
      const date = new Date(today);
      date.setDate(date.getDate() - daysAgo);
      return date.toISOString().slice(0, 10);
    };
    const transactions = [
      ["Campus job paycheck", 820, "income", "Income", 24, 0, null],
      ["Monthly rent", 760, "expense", "Rent", 8, 1, "monthly"],
      ["Grocery store", 64.35, "expense", "Groceries", 5, 0, null],
      ["Textbooks", 52.99, "expense", "Education", 14, 0, null],
      ["Campus cafe", 12.5, "expense", "Food", 2, 0, null],
      ["Spotify", 10.99, "expense", "Entertainment", 30, 1, "monthly"],
      ["Electric bill", 38.4, "expense", "Utilities", 11, 1, "monthly"],
      ["Scholarship award", 1200, "income", "Scholarship", 20, 0, null],
    ] as const;

    for (const [description, amount, type, category, daysAgo, recurring, frequency] of transactions) {
      await client.query(
        `INSERT INTO transactions
          (user_id, description, amount, type, category, txn_date, is_recurring, recurring_frequency)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [userId, description, amount, type, category, dateForDaysAgo(daysAgo), recurring, frequency],
      );
    }

    const month = today.toISOString().slice(0, 7);
    await client.query(
      "INSERT INTO budgets (user_id, month, amount) VALUES ($1, $2, $3) ON CONFLICT (user_id, month) DO NOTHING",
      [userId, month, 1500],
    );

    for (const [category, amount] of [["Rent", 800], ["Groceries", 250], ["Food", 120], ["Utilities", 100]]) {
      await client.query(
        `INSERT INTO category_budgets (user_id, category, month, amount)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, category, month) DO NOTHING`,
        [userId, category, month, amount],
      );
    }

    await client.query(
      `INSERT INTO savings_goals (user_id, title, target_amount, saved_amount, target_date)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, "Emergency fund", 2000, 650, dateForDaysAgo(-180)],
    );

    return userId;
  });
}
