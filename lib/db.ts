import { Pool, types } from "pg";
import fs from "fs";
import path from "path";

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
