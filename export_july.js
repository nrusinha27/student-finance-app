const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const db = new Database(path.join(process.cwd(), 'finance.db'));

const rows = db.prepare(
  "SELECT txn_date, description, amount FROM transactions WHERE txn_date LIKE '2026-07%' AND type != 'income' ORDER BY txn_date DESC"
).all();

// Use lowercase headers so the app's CSV uploader can re-import this file
const headers = 'date,description,amount';
const lines = [headers];

for (const r of rows) {
  lines.push([
    r.txn_date.slice(0, 10),
    '"' + (r.description || '').replace(/"/g, '""') + '"',
    r.amount
  ].join(','));
}

const out = lines.join('\n');
fs.writeFileSync('wealth-report-2026-07.csv', out, 'utf-8');
console.log('Done. Expense rows:', rows.length);
console.log(out);
