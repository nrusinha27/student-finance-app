import { db } from "./db";

/**
 * Initialize database indexes for better query performance
 */
export function initializeDatabaseIndexes() {
  try {
    // Transactions indexes
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_transactions_user_type 
      ON transactions(user_id, type);
      
      CREATE INDEX IF NOT EXISTS idx_transactions_user_category 
      ON transactions(user_id, category);
      
      CREATE INDEX IF NOT EXISTS idx_transactions_user_date 
      ON transactions(user_id, txn_date DESC);
      
      CREATE INDEX IF NOT EXISTS idx_transactions_user_recurring 
      ON transactions(user_id, is_recurring);
    `);

    // Budgets indexes
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_budgets_user_month 
      ON budgets(user_id, month);
      
      CREATE INDEX IF NOT EXISTS idx_category_budgets_user_month 
      ON category_budgets(user_id, month);
    `);

    // Savings goals indexes
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_savings_goals_user 
      ON savings_goals(user_id);
    `);

    // IOUs indexes
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_ious_user 
      ON ious(user_id);
    `);

    console.log("Database indexes initialized successfully");
  } catch (error) {
    console.error("Failed to initialize database indexes:", error);
  }
}

/**
 * Optimize database by running ANALYZE
 */
export function optimizeDatabase() {
  try {
    db.exec("ANALYZE;");
    console.log("Database optimized");
  } catch (error) {
    console.error("Failed to optimize database:", error);
  }
}

/**
 * Get database statistics
 */
export function getDatabaseStats() {
  try {
    const stats = {
      tables: [] as any[],
    };

    // Get table info
    const tables = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
      )
      .all();

    for (const table of tables) {
      const tableName = (table as any).name;
      const count = db
        .prepare(`SELECT COUNT(*) as count FROM "${tableName}"`)
        .get() as any;
      const size = db
        .prepare(
          `SELECT page_count * page_size as size FROM pragma_page_count(), pragma_page_size()`
        )
        .get() as any;

      stats.tables.push({
        name: tableName,
        rowCount: count?.count || 0,
        size: size?.size || 0,
      });
    }

    return stats;
  } catch (error) {
    console.error("Failed to get database stats:", error);
    return null;
  }
}

/**
 * Cleanup old records (older than retention period)
 */
export function cleanupOldRecords(retentionDays: number = 365) {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
    const cutoffDateStr = cutoffDate.toISOString().split("T")[0];

    // Archive/Delete old transactions (optional - just archive)
    const deletedCount = db
      .prepare(
        "DELETE FROM transactions WHERE txn_date < ? AND is_recurring = 0"
      )
      .run(cutoffDateStr).changes;

    console.log(`Cleanup: Deleted ${deletedCount} old transactions`);

    // Optimize after cleanup
    optimizeDatabase();

    return { deletedTransactions: deletedCount };
  } catch (error) {
    console.error("Failed to cleanup old records:", error);
    return null;
  }
}

/**
 * Validate database integrity
 */
export function validateDatabaseIntegrity(): { isValid: boolean; issues: string[] } {
  const issues: string[] = [];

  try {
    // Check foreign key constraints
    const fkCheck = db.prepare("PRAGMA foreign_key_check").all();
    if (fkCheck.length > 0) {
      issues.push("Foreign key constraint violations detected");
    }

    // Check for orphaned records
    const orphanedTransactions = db
      .prepare(
        "SELECT COUNT(*) as count FROM transactions WHERE user_id NOT IN (SELECT id FROM users)"
      )
      .get() as any;

    if (orphanedTransactions?.count > 0) {
      issues.push(
        `${orphanedTransactions.count} orphaned transactions found`
      );
    }

    // Check for invalid amounts
    const invalidAmounts = db
      .prepare("SELECT COUNT(*) as count FROM transactions WHERE amount < 0")
      .get() as any;

    if (invalidAmounts?.count > 0) {
      issues.push(`${invalidAmounts.count} transactions with negative amounts`);
    }
  } catch (error) {
    issues.push(`Database validation error: ${error}`);
  }

  return {
    isValid: issues.length === 0,
    issues,
  };
}

/**
 * Backup database (returns JSON)
 */
export function backupDatabase() {
  try {
    const backup: Record<string, any[]> = {};

    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table'")
      .all();

    for (const table of tables) {
      const tableName = (table as any).name;
      backup[tableName] = db.prepare(`SELECT * FROM "${tableName}"`).all();
    }

    return backup;
  } catch (error) {
    console.error("Failed to backup database:", error);
    return null;
  }
}
