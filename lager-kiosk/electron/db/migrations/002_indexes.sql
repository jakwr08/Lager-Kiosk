CREATE UNIQUE INDEX IF NOT EXISTS idx_product_prices_active
  ON product_prices(product_id)
  WHERE valid_to IS NULL;

CREATE INDEX IF NOT EXISTS idx_transaction_items_transaction
  ON transaction_items(transaction_id);

CREATE INDEX IF NOT EXISTS idx_ledger_entries_child
  ON ledger_entries(child_id);
