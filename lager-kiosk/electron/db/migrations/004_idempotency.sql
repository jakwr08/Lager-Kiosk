CREATE TABLE IF NOT EXISTS checkout_requests (
  checkout_id TEXT PRIMARY KEY,
  transaction_id TEXT NOT NULL,
  created_at TEXT NOT NULL
);
