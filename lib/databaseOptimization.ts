import { query } from "./db";

const TABLES = [
  "users",
  "transactions",
  "budgets",
  "category_budgets",
  "savings_goals",
  "grants",
  "ious",
];

export async function initializeDatabaseIndexes() {
  await query(`
    CREATE INDEX IF NOT EXISTS idx_transactions_user_type ON transactions(user_id, type);
    CREATE INDEX IF NOT EXISTS idx_transactions_user_category ON transactions(user_id, category);
    CREATE INDEX IF NOT EXISTS idx_transactions_user_recurring ON transactions(user_id, is_recurring);
    CREATE INDEX IF NOT EXISTS idx_budgets_user_month ON budgets(user_id, month);
    CREATE INDEX IF NOT EXISTS idx_category_budgets_user_month ON category_budgets(user_id, month);
    CREATE INDEX IF NOT EXISTS idx_savings_goals_user ON savings_goals(user_id);
    CREATE INDEX IF NOT EXISTS idx_ious_user ON ious(user_id);
  `);
}

export async function optimizeDatabase() {
  await query("ANALYZE");
}

export async function getDatabaseStats() {
  const tableResult = await query<{ name: string }>(
    "SELECT tablename AS name FROM pg_tables WHERE schemaname = current_schema() ORDER BY tablename",
  );
  const tables = tableResult.rows;

  const stats = await Promise.all(
    tables
      .filter(({ name }) => TABLES.includes(name))
      .map(async ({ name }) => {
        const [count, size] = await Promise.all([
          query<{ count: string }>(`SELECT COUNT(*) AS count FROM "${name}"`),
          query<{ size: string }>("SELECT pg_total_relation_size($1::regclass) AS size", [name]),
        ]);
        return { name, rowCount: Number(count.rows[0].count), size: Number(size.rows[0].size) };
      }),
  );

  return { tables: stats };
}

export async function cleanupOldRecords(retentionDays = 365) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
  const cutoffDateStr = cutoffDate.toISOString().split("T")[0];
  const result = await query(
    "DELETE FROM transactions WHERE txn_date < $1 AND is_recurring = 0",
    [cutoffDateStr],
  );

  await optimizeDatabase();
  return { deletedTransactions: result.rowCount ?? 0 };
}

export async function validateDatabaseIntegrity(): Promise<{
  isValid: boolean;
  issues: string[];
}> {
  const issues: string[] = [];

  const orphanedResult = await query<{ count: string }>(
    "SELECT COUNT(*) AS count FROM transactions WHERE user_id NOT IN (SELECT id FROM users)",
  );
  const orphanedTransactions = orphanedResult.rows[0];
  if (Number(orphanedTransactions.count) > 0) {
    issues.push(`${orphanedTransactions.count} orphaned transactions found`);
  }

  const invalidAmountsResult = await query<{ count: string }>(
    "SELECT COUNT(*) AS count FROM transactions WHERE amount < 0",
  );
  const invalidAmounts = invalidAmountsResult.rows[0];
  if (Number(invalidAmounts.count) > 0) {
    issues.push(`${invalidAmounts.count} transactions with negative amounts`);
  }

  return { isValid: issues.length === 0, issues };
}

export async function backupDatabase() {
  const backup: Record<string, any[]> = {};
  await Promise.all(
    TABLES.map(async (tableName) => {
      const result = await query(`SELECT * FROM "${tableName}"`);
      backup[tableName] = result.rows;
    }),
  );
  return backup;
}
