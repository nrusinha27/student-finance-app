import { db } from "./db";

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
  await db.exec(`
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
  await db.exec("ANALYZE");
}

export async function getDatabaseStats() {
  const tables = await db
    .prepare("SELECT tablename AS name FROM pg_tables WHERE schemaname = current_schema() ORDER BY tablename")
    .all() as { name: string }[];

  const stats = await Promise.all(
    tables
      .filter(({ name }) => TABLES.includes(name))
      .map(async ({ name }) => {
        const [count, size] = await Promise.all([
          db.prepare(`SELECT COUNT(*) AS count FROM "${name}"`).get() as Promise<{ count: string }>,
          db.prepare("SELECT pg_total_relation_size(?::regclass) AS size").get(name) as Promise<{ size: string }>,
        ]);
        return { name, rowCount: Number(count.count), size: Number(size.size) };
      }),
  );

  return { tables: stats };
}

export async function cleanupOldRecords(retentionDays = 365) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
  const cutoffDateStr = cutoffDate.toISOString().split("T")[0];
  const result = await db
    .prepare("DELETE FROM transactions WHERE txn_date < ? AND is_recurring = 0")
    .run(cutoffDateStr);

  await optimizeDatabase();
  return { deletedTransactions: result.changes };
}

export async function validateDatabaseIntegrity(): Promise<{
  isValid: boolean;
  issues: string[];
}> {
  const issues: string[] = [];

  const orphanedTransactions = await db
    .prepare("SELECT COUNT(*) AS count FROM transactions WHERE user_id NOT IN (SELECT id FROM users)")
    .get() as { count: string };
  if (Number(orphanedTransactions.count) > 0) {
    issues.push(`${orphanedTransactions.count} orphaned transactions found`);
  }

  const invalidAmounts = await db
    .prepare("SELECT COUNT(*) AS count FROM transactions WHERE amount < 0")
    .get() as { count: string };
  if (Number(invalidAmounts.count) > 0) {
    issues.push(`${invalidAmounts.count} transactions with negative amounts`);
  }

  return { isValid: issues.length === 0, issues };
}

export async function backupDatabase() {
  const backup: Record<string, any[]> = {};
  await Promise.all(
    TABLES.map(async (tableName) => {
      backup[tableName] = await db.prepare(`SELECT * FROM "${tableName}"`).all();
    }),
  );
  return backup;
}
