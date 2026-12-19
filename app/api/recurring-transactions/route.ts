
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

interface RecurringTransaction {
  id: number;
  user_id: number;
  description: string;
  amount: number;
  category: string;
  type: string;
  recurring_frequency: string;
  txn_date: string;
}

interface InsertResult {
  id: number;
}

export async function POST(req: NextRequest) {
  try {
    const now = new Date();
    const today = now.toISOString().slice(0, 10);

    // Get all users with recurring transactions
    const recurringTxns = (await db
      .prepare(
        `SELECT id, user_id, description, amount, category, type,
                recurring_frequency, txn_date
         FROM transactions
         WHERE is_recurring = 1
         AND recurring_frequency IS NOT NULL
         ORDER BY user_id, txn_date`
      )
      .all()) as RecurringTransaction[];

    const processed: {
      id: number;
      description: string;
      amount: number;
      nextDate: string;
    }[] = [];

    const errors: {
      txnId: number;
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
          const stmt = db.prepare(
            `INSERT INTO transactions
              (user_id, description, amount, type, category,
               is_recurring, recurring_frequency, txn_date, created_at)
             VALUES (?, ?, ?, ?, ?, 1, ?, ?, CURRENT_TIMESTAMP)
             RETURNING id`
          );

          const result = (await stmt.get(
            txn.user_id,
            txn.description,
            txn.amount,
            txn.type,
            txn.category,
            txn.recurring_frequency,
            today
          )) as InsertResult | undefined;

          if (!result) {
            throw new Error("Failed to create recurring transaction");
          }

          // Update the parent transaction's last occurrence date
          await db
            .prepare(
              `UPDATE transactions SET txn_date = ? WHERE id = ?`
            )
            .run(today, txn.id);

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
