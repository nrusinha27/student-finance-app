import { Pool, types } from "pg";
import fs from "fs";
<<<<<<< HEAD
import path from "path";
=======
import bcrypt from "bcryptjs";
import { DEMO_ACCOUNT_EMAIL, DEMO_ACCOUNT_PASSWORD } from "@/lib/demoAccount";
>>>>>>> b72654c (Fix authentication and database integration)

type QueryResult<Row> = {
  rows: Row[];
  rowCount: number | null;
};

type PreparedQuery = {
  get: (...params: unknown[]) => Promise<any>;
  all: (...params: unknown[]) => Promise<any[]>;
  run: (...params: unknown[]) => Promise<{ changes: number }>;
};

declare global {
  // eslint-disable-next-line no-var
  var _postgresPool: Pool | undefined;
}

// Keep PostgreSQL DATE values as strings, matching the API's previous SQLite output.
types.setTypeParser(1082, (value) => value);

const pool =
  global._postgresPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 2,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  });

const demoPasswordHash = bcrypt.hashSync(DEMO_ACCOUNT_PASSWORD, 10);
db.prepare(`
  INSERT INTO users (email, password_hash)
  VALUES (?, ?)
  ON CONFLICT(email) DO UPDATE SET password_hash = excluded.password_hash
`).run(DEMO_ACCOUNT_EMAIL, demoPasswordHash);

const demoUser = db.prepare("SELECT id FROM users WHERE email = ?").get(DEMO_ACCOUNT_EMAIL) as
  | { id: string }
  | undefined;

if (demoUser) {
  const transactionCount = db.prepare(
    "SELECT COUNT(*) AS count FROM transactions WHERE user_id = ?"
  ).get(demoUser.id) as { count: number };

  if (transactionCount.count === 0) {
    const dateForDaysAgo = (daysAgo: number) => {
      const date = new Date();
      date.setDate(date.getDate() - daysAgo);
      return date.toISOString().slice(0, 10);
    };
    const insertTransaction = db.prepare(`
      INSERT INTO transactions (user_id, description, amount, type, category, txn_date, is_recurring, recurring_frequency)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertDemoData = db.transaction(() => {
      const demoTransactions: [string, number, string, string, number, number, string | null][] = [
        ["Campus job paycheck", 820, "income", "Income", 24, 0, null],
        ["Monthly rent", 760, "expense", "Rent", 8, 1, "monthly"],
        ["Grocery store", 64.35, "expense", "Groceries", 5, 0, null],
        ["Textbooks", 52.99, "expense", "Education", 14, 0, null],
        ["Campus cafe", 12.5, "expense", "Food", 2, 0, null],
        ["Spotify", 10.99, "expense", "Entertainment", 30, 1, "monthly"],
        ["Electric bill", 38.4, "expense", "Utilities", 11, 1, "monthly"],
        ["Scholarship award", 1200, "income", "Scholarship", 20, 0, null],
      ];
      demoTransactions.forEach(([description, amount, type, category, daysAgo, recurring, frequency]) => {
        insertTransaction.run(
          demoUser.id,
          description,
          amount,
          type,
          category,
          dateForDaysAgo(daysAgo),
          recurring,
          frequency
        );
      });

      const month = new Date().toISOString().slice(0, 7);
      db.prepare("INSERT OR IGNORE INTO budgets (user_id, month, amount) VALUES (?, ?, ?)").run(
        demoUser.id,
        month,
        1500
      );
      const insertCategoryBudget = db.prepare(
        "INSERT OR IGNORE INTO category_budgets (user_id, category, month, amount) VALUES (?, ?, ?, ?)"
      );
      const categoryBudgets: [string, number][] = [
        ["Rent", 800],
        ["Groceries", 250],
        ["Food", 120],
        ["Utilities", 100],
      ];
      categoryBudgets.forEach(([category, amount]) => {
        insertCategoryBudget.run(demoUser.id, category, month, amount);
      });

      db.prepare(`
        INSERT INTO savings_goals (user_id, title, target_amount, saved_amount, target_date)
        VALUES (?, ?, ?, ?, ?)
      `).run(demoUser.id, "Emergency fund", 2000, 650, dateForDaysAgo(-180));
    });

    insertDemoData();
  }
}

if (process.env.NODE_ENV !== "production") {
  global._postgresPool = pool;
}

let schemaReady: Promise<void> | undefined;

async function ensureSchema() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL must be configured to connect to PostgreSQL.");
  }

  if (!schemaReady) {
    schemaReady = fs.promises
      .readFile(path.join(process.cwd(), "db", "schema.sql"), "utf8")
      .then((schema) => pool.query(schema).then(() => undefined))
      .catch((error) => {
        schemaReady = undefined;
        throw error;
      });
  }

  await schemaReady;
}

function toPostgresPlaceholders(sql: string) {
  let parameterIndex = 0;
  return sql.replace(/\?/g, () => `$${++parameterIndex}`);
}

async function query<Row = Record<string, unknown>>(
  sql: string,
  params: unknown[] = [],
): Promise<QueryResult<Row>> {
  await ensureSchema();
  return pool.query(toPostgresPlaceholders(sql), params) as Promise<QueryResult<Row>>;
}

export const db = {
  prepare(sql: string): PreparedQuery {
    const statement = toPostgresPlaceholders(sql);
    return {
      get: async (...params) => {
        await ensureSchema();
        const result = await pool.query(statement, params);
        return result.rows[0];
      },
      all: async (...params) => {
        await ensureSchema();
        const result = await pool.query(statement, params);
        return result.rows;
      },
      run: async (...params) => {
        await ensureSchema();
        const result = await pool.query(statement, params);
        return { changes: result.rowCount ?? 0 };
      },
    };
  },
  async exec(sql: string) {
    await ensureSchema();
    await pool.query(sql);
  },
  async query<Row = Record<string, unknown>>(sql: string, params: unknown[] = []) {
    return query<Row>(sql, params);
  },
};
