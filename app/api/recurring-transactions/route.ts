
import { NextRequest, NextResponse } from "next/server";
import { query, withTransaction } from "@/lib/db";

interface RecurringTransaction {
  id: string;
  user_id: string;
  description: string;
  amount: number;
  category: string;
  type: string;
  recurring_frequency: string;
  txn_date: string;
}

interface InsertResult {
  id: string;
}

export async function POST(req: NextRequest) {
  try {
    const now = new Date();
    const today = now.toISOString().slice(0, 10);

    // Get all users with recurring transactions
    const recurringResult = await query<RecurringTransaction>(
      `SELECT id, user_id, description, amount, category, type,
                recurring_frequency, txn_date
         FROM transactions
         WHERE is_recurring = 1
         AND recurring_frequency IS NOT NULL
         ORDER BY user_id, txn_date`
    );
    const recurringTxns = recurringResult.rows;

    const processed: {
      id: string;
      description: string;
      amount: number;
      nextDate: string;
    }[] = [];

    const errors: {
      txnId: string;
      error: string;
    }[] = [];

    for (const txn of recurringTxns) {
      try {
        const lastDate = new Date(txn.txn_date);
        const nextDate = calculateNextDate(
          lastDate,
          txn.recurring_frequency
        );

        // Only create new transaction if it's time
        if (nextDate <= now) {
          const result = await withTransaction(async (client) => {
            const parent = await client.query<{ txn_date: string }>(
              "SELECT txn_date FROM transactions WHERE id = $1 FOR UPDATE",
              [txn.id],
            );
            if (parent.rowCount === 0) return null;

            const currentLastDate = new Date(parent.rows[0].txn_date);
            if (calculateNextDate(currentLastDate, txn.recurring_frequency) > now) return null;

            const inserted = await client.query<InsertResult>(
              `INSERT INTO transactions
                (user_id, description, amount, type, category,
                 is_recurring, recurring_frequency, txn_date, created_at)
               VALUES ($1, $2, $3, $4, $5, 1, $6, $7, CURRENT_TIMESTAMP)
               RETURNING id`,
              [
                txn.user_id,
                txn.description,
                txn.amount,
                txn.type,
                txn.category,
                txn.recurring_frequency,
                today,
              ],
            );
            await client.query("UPDATE transactions SET txn_date = $1 WHERE id = $2", [today, txn.id]);
            return inserted.rows[0] ?? null;
          });

          if (!result) continue;

          processed.push({
            id: result.id,
            description: txn.description,
            amount: txn.amount,
            nextDate: nextDate.toISOString().slice(0, 10),
          });
        }
      } catch (err) {
        errors.push({
          txnId: txn.id,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    return NextResponse.json({
      success: true,
      processed: processed.length,
      processedTransactions: processed,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (err) {
    console.error("Error processing recurring transactions:", err);

    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to process recurring transactions",
      },
      { status: 500 }
    );
  }
}

/**
 * Calculate the next occurrence date based on frequency
 */
function calculateNextDate(
  lastDate: Date,
  frequency: string
): Date {
  const next = new Date(lastDate);

  switch (frequency.toLowerCase()) {
    case "daily":
      next.setDate(next.getDate() + 1);
      break;

    case "weekly":
      next.setDate(next.getDate() + 7);
      break;

    case "biweekly":
      next.setDate(next.getDate() + 14);
      break;

    case "monthly":
      next.setMonth(next.getMonth() + 1);
      break;

    case "quarterly":
      next.setMonth(next.getMonth() + 3);
      break;

    case "yearly":
      next.setFullYear(next.getFullYear() + 1);
      break;

    default:
      next.setMonth(next.getMonth() + 1);
  }

  return next;
}
