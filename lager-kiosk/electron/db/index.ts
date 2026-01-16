import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { app } from "electron";
import { v4 as uuid } from "uuid";

export type CartItem = { product_id: string; qty: number };

const nowIso = () => new Date().toISOString();

export class KioskDb {
  private db: Database.Database;

  constructor() {
    const dbPath = path.join(app.getPath("userData"), "kiosk.db");
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    this.db = new Database(dbPath);
    this.db.pragma("journal_mode = WAL");
    this.db.pragma("foreign_keys = ON");
    this.runMigrations();
  }

  getDbPath(): string {
    const stmt = this.db.prepare("PRAGMA database_list");
    const row = stmt.get() as { file: string } | undefined;
    return row?.file ?? "";
  }

  private runMigrations(): void {
    this.db.exec(
      "CREATE TABLE IF NOT EXISTS _migrations (id TEXT PRIMARY KEY, applied_at TEXT NOT NULL)"
    );
    const applied = new Set(
      this.db
        .prepare("SELECT id FROM _migrations")
        .all()
        .map((row: { id: string }) => row.id)
    );

    const baseDir =
      app.isPackaged && process.resourcesPath
        ? path.join(process.resourcesPath, "electron", "db", "migrations")
        : path.join(__dirname, "..", "db", "migrations");

    const files = fs
      .readdirSync(baseDir)
      .filter((file) => file.endsWith(".sql"))
      .sort();

    for (const file of files) {
      if (applied.has(file)) continue;
      const sql = fs.readFileSync(path.join(baseDir, file), "utf8");
      this.db.exec(sql);
      this.db
        .prepare("INSERT INTO _migrations (id, applied_at) VALUES (?, ?)")
        .run(file, nowIso());
    }
  }

  listChildren(query?: string) {
    const filter = query ? `%${query}%` : null;
    const stmt = this.db.prepare(
      `
      SELECT c.*, COALESCE(SUM(l.amount_cents), 0) AS balance_cents
      FROM children c
      LEFT JOIN ledger_entries l ON l.child_id = c.child_id
      WHERE (? IS NULL OR c.first_name LIKE ? OR c.last_name LIKE ?)
      GROUP BY c.child_id
      ORDER BY c.last_name, c.first_name
    `
    );
    return stmt.all(filter, filter, filter);
  }

  createChild(input: {
    first_name: string;
    last_name: string;
    group_name?: string;
    notes?: string;
  }) {
    const child_id = uuid();
    this.db
      .prepare(
        `
        INSERT INTO children (child_id, first_name, last_name, group_name, notes, status, created_at)
        VALUES (?, ?, ?, ?, ?, 'active', ?)
      `
      )
      .run(child_id, input.first_name, input.last_name, input.group_name ?? null, input.notes ?? null, nowIso());
    return { child_id };
  }

  updateChild(input: {
    child_id: string;
    first_name?: string;
    last_name?: string;
    group_name?: string;
    notes?: string;
    status?: string;
  }) {
    const existing = this.db
      .prepare("SELECT * FROM children WHERE child_id = ?")
      .get(input.child_id);
    if (!existing) throw new Error("Child not found");
    this.db
      .prepare(
        `
        UPDATE children
        SET first_name = COALESCE(?, first_name),
            last_name = COALESCE(?, last_name),
            group_name = COALESCE(?, group_name),
            notes = COALESCE(?, notes),
            status = COALESCE(?, status)
        WHERE child_id = ?
      `
      )
      .run(
        input.first_name ?? null,
        input.last_name ?? null,
        input.group_name ?? null,
        input.notes ?? null,
        input.status ?? null,
        input.child_id
      );
    return { ok: true };
  }

  getChildDetail(child_id: string) {
    const child = this.db
      .prepare("SELECT * FROM children WHERE child_id = ?")
      .get(child_id);
    if (!child) throw new Error("Child not found");
    const balance = this.getBalance(child_id);
    const ledger = this.db
      .prepare(
        `
        SELECT * FROM ledger_entries
        WHERE child_id = ?
        ORDER BY created_at DESC
      `
      )
      .all(child_id);
    const transactions = this.db
      .prepare(
        `
        SELECT * FROM transactions
        WHERE child_id = ?
        ORDER BY created_at DESC
      `
      )
      .all(child_id);
    return { child, balance_cents: balance, ledger, transactions };
  }

  addDeposit(input: { child_id: string; amount_cents: number; note?: string }) {
    if (input.amount_cents <= 0) throw new Error("Deposit must be positive");
    this.db
      .prepare(
        `
        INSERT INTO ledger_entries (entry_id, child_id, entry_type, amount_cents, created_at, note)
        VALUES (?, ?, 'DEPOSIT', ?, ?, ?)
      `
      )
      .run(uuid(), input.child_id, input.amount_cents, nowIso(), input.note ?? null);
    return { ok: true };
  }

  listProducts(input: { activeOnly?: boolean; query?: string }) {
    const filter = input.query ? `%${input.query}%` : null;
    const activeOnly = input.activeOnly ? 1 : null;
    const stmt = this.db.prepare(
      `
      SELECT p.*, pp.price_cents AS current_price_cents
      FROM products p
      LEFT JOIN product_prices pp
        ON p.product_id = pp.product_id AND pp.valid_to IS NULL
      WHERE (? IS NULL OR p.active = ?) AND (? IS NULL OR p.name LIKE ?)
      ORDER BY p.name
    `
    );
    return stmt.all(activeOnly, activeOnly, filter, filter);
  }

  createProduct(input: { name: string; category?: string; icon?: string; price_cents: number }) {
    if (input.price_cents <= 0) throw new Error("Price must be positive");
    const product_id = uuid();
    const product_price_id = uuid();
    const created_at = nowIso();
    const tx = this.db.transaction(() => {
      this.db
        .prepare(
          `
          INSERT INTO products (product_id, name, category, icon, active, created_at)
          VALUES (?, ?, ?, ?, 1, ?)
        `
        )
        .run(product_id, input.name, input.category ?? null, input.icon ?? null, created_at);
      this.db
        .prepare(
          `
          INSERT INTO product_prices (product_price_id, product_id, price_cents, valid_from, valid_to, created_at)
          VALUES (?, ?, ?, ?, NULL, ?)
        `
        )
        .run(product_price_id, product_id, input.price_cents, created_at, created_at);
    });
    tx();
    return { product_id };
  }

  updateProduct(input: { product_id: string; name?: string; category?: string; icon?: string }) {
    this.db
      .prepare(
        `
        UPDATE products
        SET name = COALESCE(?, name),
            category = COALESCE(?, category),
            icon = COALESCE(?, icon)
        WHERE product_id = ?
      `
      )
      .run(input.name ?? null, input.category ?? null, input.icon ?? null, input.product_id);
    return { ok: true };
  }

  setProductActive(input: { product_id: string; active: boolean }) {
    this.db
      .prepare("UPDATE products SET active = ? WHERE product_id = ?")
      .run(input.active ? 1 : 0, input.product_id);
    return { ok: true };
  }

  changePrice(input: { product_id: string; new_price_cents: number }) {
    if (input.new_price_cents <= 0) throw new Error("Price must be positive");
    const now = nowIso();
    const tx = this.db.transaction(() => {
      this.db
        .prepare(
          "UPDATE product_prices SET valid_to = ? WHERE product_id = ? AND valid_to IS NULL"
        )
        .run(now, input.product_id);
      this.db
        .prepare(
          `
          INSERT INTO product_prices (product_price_id, product_id, price_cents, valid_from, valid_to, created_at)
          VALUES (?, ?, ?, ?, NULL, ?)
        `
        )
        .run(uuid(), input.product_id, input.new_price_cents, now, now);
    });
    tx();
    return { ok: true };
  }

  priceHistory(product_id: string) {
    return this.db
      .prepare(
        `
        SELECT * FROM product_prices
        WHERE product_id = ?
        ORDER BY valid_from DESC
      `
      )
      .all(product_id);
  }

  checkoutPreview(input: { child_id: string; cart: CartItem[] }) {
    const items = input.cart.map((item) => {
      const priceRow = this.db
        .prepare(
          `
          SELECT p.name, pp.price_cents, pp.product_price_id
          FROM products p
          JOIN product_prices pp ON pp.product_id = p.product_id
          WHERE p.product_id = ? AND p.active = 1 AND pp.valid_to IS NULL
        `
        )
        .get(item.product_id) as
        | { name: string; price_cents: number; product_price_id: string }
        | undefined;
      if (!priceRow) throw new Error("Product not available");
      return {
        ...item,
        product_name: priceRow.name,
        unit_price_cents: priceRow.price_cents,
        line_total_cents: priceRow.price_cents * item.qty,
        product_price_id: priceRow.product_price_id
      };
    });
    const total_cents = items.reduce((sum, item) => sum + item.line_total_cents, 0);
    const balance_cents = this.getBalance(input.child_id);
    return {
      items,
      total_cents,
      remaining_cents: balance_cents - total_cents
    };
  }

  checkoutCommit(input: {
    checkout_id: string;
    child_id: string;
    cart: CartItem[];
    note?: string;
  }) {
    const existing = this.db
      .prepare("SELECT transaction_id FROM checkout_requests WHERE checkout_id = ?")
      .get(input.checkout_id) as { transaction_id: string } | undefined;
    if (existing) return { transaction_id: existing.transaction_id };

    const preview = this.checkoutPreview({ child_id: input.child_id, cart: input.cart });
    if (preview.remaining_cents < 0) throw new Error("Insufficient balance");

    const transaction_id = uuid();
    const tx = this.db.transaction(() => {
      this.db
        .prepare(
          `
          INSERT INTO transactions (
            transaction_id, child_id, transaction_type, status, total_cents, note, original_transaction_id, created_at
          ) VALUES (?, ?, 'SALE', 'COMPLETED', ?, ?, NULL, ?)
        `
        )
        .run(transaction_id, input.child_id, preview.total_cents, input.note ?? null, nowIso());

      const itemStmt = this.db.prepare(
        `
        INSERT INTO transaction_items (
          transaction_item_id, transaction_id, product_id, product_name_snapshot,
          unit_price_cents_snapshot, quantity, line_total_cents, product_price_id_snapshot
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `
      );

      for (const item of preview.items) {
        itemStmt.run(
          uuid(),
          transaction_id,
          item.product_id,
          item.product_name,
          item.unit_price_cents,
          item.qty,
          item.line_total_cents,
          item.product_price_id
        );
      }

      this.db
        .prepare(
          `
          INSERT INTO ledger_entries (entry_id, child_id, entry_type, amount_cents, created_at, transaction_id)
          VALUES (?, ?, 'PURCHASE', ?, ?, ?)
        `
        )
        .run(uuid(), input.child_id, -preview.total_cents, nowIso(), transaction_id);

      this.db
        .prepare(
          "INSERT INTO checkout_requests (checkout_id, transaction_id, created_at) VALUES (?, ?, ?)"
        )
        .run(input.checkout_id, transaction_id, nowIso());
    });
    tx();
    return { transaction_id };
  }

  listTransactions(input: { limit: number; from?: string; to?: string; child_id?: string }) {
    const stmt = this.db.prepare(
      `
      SELECT t.*, c.first_name, c.last_name
      FROM transactions t
      JOIN children c ON c.child_id = t.child_id
      WHERE (? IS NULL OR t.created_at >= ?) AND (? IS NULL OR t.created_at <= ?)
        AND (? IS NULL OR t.child_id = ?)
      ORDER BY t.created_at DESC
      LIMIT ?
    `
    );
    return stmt.all(input.from ?? null, input.from ?? null, input.to ?? null, input.to ?? null, input.child_id ?? null, input.child_id ?? null, input.limit);
  }

  getTransaction(transaction_id: string) {
    const tx = this.db
      .prepare(
        `
        SELECT t.*, c.first_name, c.last_name
        FROM transactions t
        JOIN children c ON c.child_id = t.child_id
        WHERE t.transaction_id = ?
      `
      )
      .get(transaction_id);
    if (!tx) throw new Error("Transaction not found");
    const items = this.db
      .prepare(
        `
        SELECT * FROM transaction_items
        WHERE transaction_id = ?
      `
      )
      .all(transaction_id);
    return { transaction: tx, items };
  }

  reverseFull(input: { transaction_id: string; note?: string }) {
    const original = this.db
      .prepare("SELECT * FROM transactions WHERE transaction_id = ?")
      .get(input.transaction_id) as
      | { transaction_id: string; child_id: string; total_cents: number; status: string }
      | undefined;
    if (!original) throw new Error("Transaction not found");
    if (original.status === "REVERSED") throw new Error("Already reversed");

    const items = this.db
      .prepare("SELECT * FROM transaction_items WHERE transaction_id = ?")
      .all(input.transaction_id) as Array<{
      transaction_item_id: string;
      product_id: string;
      product_name_snapshot: string;
      unit_price_cents_snapshot: number;
      quantity: number;
      line_total_cents: number;
      product_price_id_snapshot: string | null;
    }>;
    if (items.length === 0) throw new Error("No items to reverse");

    const reversal_id = uuid();
    const tx = this.db.transaction(() => {
      this.db
        .prepare(
          `
          INSERT INTO transactions (
            transaction_id, child_id, transaction_type, status, total_cents, note, original_transaction_id, created_at
          ) VALUES (?, ?, 'REVERSAL', 'COMPLETED', ?, ?, ?, ?)
        `
        )
        .run(reversal_id, original.child_id, -original.total_cents, input.note ?? null, original.transaction_id, nowIso());

      const itemStmt = this.db.prepare(
        `
        INSERT INTO transaction_items (
          transaction_item_id, transaction_id, product_id, product_name_snapshot,
          unit_price_cents_snapshot, quantity, line_total_cents, product_price_id_snapshot
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `
      );

      for (const item of items) {
        itemStmt.run(
          uuid(),
          reversal_id,
          item.product_id,
          item.product_name_snapshot,
          -item.unit_price_cents_snapshot,
          item.quantity,
          -item.line_total_cents,
          item.product_price_id_snapshot
        );
      }

      this.db
        .prepare("UPDATE transactions SET status = 'REVERSED' WHERE transaction_id = ?")
        .run(original.transaction_id);

      this.db
        .prepare(
          `
          INSERT INTO ledger_entries (entry_id, child_id, entry_type, amount_cents, created_at, transaction_id)
          VALUES (?, ?, 'REFUND', ?, ?, ?)
        `
        )
        .run(uuid(), original.child_id, original.total_cents, nowIso(), reversal_id);
    });
    tx();
    return { transaction_id: reversal_id };
  }

  reversePartial(input: {
    transaction_id: string;
    items: Array<{ transaction_item_id: string; qty: number }>;
    note?: string;
  }) {
    const original = this.db
      .prepare("SELECT * FROM transactions WHERE transaction_id = ?")
      .get(input.transaction_id) as
      | { transaction_id: string; child_id: string; status: string }
      | undefined;
    if (!original) throw new Error("Transaction not found");

    const originalItems = this.db
      .prepare("SELECT * FROM transaction_items WHERE transaction_id = ?")
      .all(input.transaction_id) as Array<{
      transaction_item_id: string;
      product_id: string;
      product_name_snapshot: string;
      unit_price_cents_snapshot: number;
      quantity: number;
      line_total_cents: number;
      product_price_id_snapshot: string | null;
    }>;

    const reversedByItem = new Map<string, number>();
    const reversedItems = this.db
      .prepare(
        `
        SELECT ti.product_id, SUM(ti.quantity) AS qty
        FROM transaction_items ti
        JOIN transactions t ON t.transaction_id = ti.transaction_id
        WHERE t.original_transaction_id = ?
        GROUP BY ti.product_id
      `
      )
      .all(input.transaction_id) as Array<{ product_id: string; qty: number }>;

    for (const row of reversedItems) {
      reversedByItem.set(row.product_id, row.qty ?? 0);
    }

    const requestById = new Map(input.items.map((item) => [item.transaction_item_id, item.qty]));
    const selectedItems = originalItems.filter((item) => requestById.has(item.transaction_item_id));
    if (selectedItems.length === 0) throw new Error("No items selected");

    let reversalTotal = 0;
    for (const item of selectedItems) {
      const requestQty = requestById.get(item.transaction_item_id) ?? 0;
      const reversedQty = reversedByItem.get(item.product_id) ?? 0;
      const remainingQty = item.quantity - reversedQty;
      if (requestQty <= 0 || requestQty > remainingQty) {
        throw new Error("Invalid reversal quantity");
      }
      reversalTotal += item.unit_price_cents_snapshot * requestQty;
    }

    const reversalId = uuid();
    const tx = this.db.transaction(() => {
      this.db
        .prepare(
          `
          INSERT INTO transactions (
            transaction_id, child_id, transaction_type, status, total_cents, note, original_transaction_id, created_at
          ) VALUES (?, ?, 'REVERSAL', 'COMPLETED', ?, ?, ?, ?)
        `
        )
        .run(reversalId, original.child_id, -reversalTotal, input.note ?? null, original.transaction_id, nowIso());

      const itemStmt = this.db.prepare(
        `
        INSERT INTO transaction_items (
          transaction_item_id, transaction_id, product_id, product_name_snapshot,
          unit_price_cents_snapshot, quantity, line_total_cents, product_price_id_snapshot
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `
      );

      for (const item of selectedItems) {
        const requestQty = requestById.get(item.transaction_item_id) ?? 0;
        itemStmt.run(
          uuid(),
          reversalId,
          item.product_id,
          item.product_name_snapshot,
          -item.unit_price_cents_snapshot,
          requestQty,
          -(item.unit_price_cents_snapshot * requestQty),
          item.product_price_id_snapshot
        );
      }

      const remaining = this.getRemainingReversible(original.transaction_id);
      const status = remaining.every((row) => row.remaining_qty === 0)
        ? "REVERSED"
        : "PARTIALLY_REVERSED";
      this.db
        .prepare("UPDATE transactions SET status = ? WHERE transaction_id = ?")
        .run(status, original.transaction_id);

      this.db
        .prepare(
          `
          INSERT INTO ledger_entries (entry_id, child_id, entry_type, amount_cents, created_at, transaction_id)
          VALUES (?, ?, 'REFUND', ?, ?, ?)
        `
        )
        .run(uuid(), original.child_id, reversalTotal, nowIso(), reversalId);
    });
    tx();
    return { transaction_id: reversalId };
  }

  getRemainingReversible(transaction_id: string) {
    const originalItems = this.db
      .prepare("SELECT product_id, quantity FROM transaction_items WHERE transaction_id = ?")
      .all(transaction_id) as Array<{ product_id: string; quantity: number }>;
    const reversedItems = this.db
      .prepare(
        `
        SELECT ti.product_id, SUM(ti.quantity) AS qty
        FROM transaction_items ti
        JOIN transactions t ON t.transaction_id = ti.transaction_id
        WHERE t.original_transaction_id = ?
        GROUP BY ti.product_id
      `
      )
      .all(transaction_id) as Array<{ product_id: string; qty: number }>;
    const reversedMap = new Map(reversedItems.map((row) => [row.product_id, row.qty ?? 0]));
    return originalItems.map((item) => ({
      product_id: item.product_id,
      remaining_qty: item.quantity - (reversedMap.get(item.product_id) ?? 0)
    }));
  }

  exportCsv(entity: string) {
    const allowed = new Set([
      "children",
      "products",
      "product_prices",
      "transactions",
      "transaction_items",
      "ledger_entries"
    ]);
    if (!allowed.has(entity)) {
      throw new Error("Unsupported export entity");
    }
    const exportsDir = path.join(app.getPath("userData"), "exports");
    fs.mkdirSync(exportsDir, { recursive: true });
    const filename = `${entity}-${Date.now()}.csv`;
    const filepath = path.join(exportsDir, filename);

    const data = this.db.prepare(`SELECT * FROM ${entity}`).all();
    if (data.length === 0) {
      fs.writeFileSync(filepath, "");
      return { filepath };
    }
    const headers = Object.keys(data[0]);
    const rows = data.map((row) => headers.map((h) => JSON.stringify(row[h] ?? "")).join(","));
    fs.writeFileSync(filepath, [headers.join(","), ...rows].join("\n"), "utf8");
    return { filepath };
  }

  createBackup() {
    const dbPath = this.getDbPath();
    const exportsDir = path.join(app.getPath("userData"), "exports");
    fs.mkdirSync(exportsDir, { recursive: true });
    const target = path.join(exportsDir, `backup-${Date.now()}.db`);
    fs.copyFileSync(dbPath, target);
    return { filepath: target };
  }

  restoreBackup(filepath: string) {
    const dbPath = this.getDbPath();
    fs.copyFileSync(filepath, dbPath);
    return { ok: true };
  }

  private getBalance(child_id: string) {
    const row = this.db
      .prepare("SELECT COALESCE(SUM(amount_cents), 0) AS balance FROM ledger_entries WHERE child_id = ?")
      .get(child_id) as { balance: number } | undefined;
    return row?.balance ?? 0;
  }
}
