# Codex-Briefing: LagerKiosk Desktop-App (Windows, fancy UI, offline, persistent)

## Ziel
Erzeuge ein vollständiges Repository `lager-kiosk/` für eine **Windows Desktop-App** zur Kioskverwaltung auf einem Lager.

**Must-have:**
- Desktop-App: **Electron + React + TypeScript + Vite**
- Fancy UI: **Material UI (MUI)** + Icons + DataGrid
- Persistente Daten: **SQLite** Datei im **Electron userData** Pfad (`app.getPath("userData")`) → Daten bleiben nach Schließen erhalten
- Kinder: anlegen/bearbeiten, Einzahlungen buchen, Guthaben berechnen
- Produkte: anlegen/bearbeiten/deaktivieren, Kategorien, Icons, **Preis-Historie** (Preise ändern ohne Rückwirkung)
- Kasse: Kind auswählen, Produktkacheln nach Kategorie mit Icons, Warenkorb, Checkout (Guthabenprüfung)
- Transaktionen: Liste + Detail, **vollständiges Storno** und **Teilstorno** (mengenweise), jede Transaktion stornierbar über **Gegenbuchung**
- Exporte: CSV Export für Kinder, Produkte, Ledger, Transaktionen, Transaktionsitems
- Backup/Restore: DB-Datei exportieren (kopieren) + Restore (DB ersetzen, App neu starten)
- Fehlerresistenz: Idempotenz bei Checkout (Doppelklick erzeugt nicht 2 Verkäufe), atomare DB-Transactions

---

## 1) Repository-Struktur (Dateien müssen vollständig generiert werden)

Erzeuge exakt folgenden File-Tree:

```txt
lager-kiosk/
  package.json
  vite.config.ts
  tsconfig.json
  index.html

  electron/
    tsconfig.json
    main.ts
    preload.ts
    ipc.ts
    db/
      index.ts
      migrations/
        001_init.sql
        002_indexes.sql
        003_partial_reversal.sql
        004_idempotency.sql

  src/
    global.d.ts
    main.tsx
    theme.ts
    App.tsx
    lib/
      money.ts
      icons.ts
      csv.ts
    pages/
      Cashier.tsx
      Children.tsx
      ChildDetail.tsx
      Products.tsx
      Transactions.tsx
      TransactionDetail.tsx
      Settings.tsx
    components/
      TopBar.tsx
      SideNav.tsx
      ChildPicker.tsx
      ProductTiles.tsx
      CartPanel.tsx
      DepositDialog.tsx
      ProductDialog.tsx
      PriceChangeDialog.tsx
      ConfirmDialog.tsx
      TxItemsTable.tsx
```

**Alle Dateien müssen existieren** und lauffähig sein.

---

## 2) Tech/Build Requirements

### package.json scripts
- `npm run dev`: startet Vite + Electron parallel (concurrently + wait-on)
- `npm run build`: baut renderer + transpiliert electron ts → js
- `npm run dist`: erstellt Windows installer via `electron-builder` (NSIS one-click)

### Dependencies (Minimum)
- `electron`, `electron-builder`, `concurrently`, `wait-on`
- `react`, `react-dom`, `vite`, `typescript`, `@vitejs/plugin-react`
- `@mui/material`, `@mui/icons-material`, `@mui/x-data-grid`, `@emotion/react`, `@emotion/styled`
- `better-sqlite3`
- `uuid`
- optional: `dayjs`, `zod`

### Output
- Build output renderer: `dist-renderer/`
- Electron compiled: `electron/dist/`
- electron-builder must package migrations into resources

---

## 3) Datenbank (SQLite) – Schema & Regeln

### Persistenz
DB-Datei muss liegen unter:

```
const dbPath = path.join(app.getPath("userData"), "kiosk.db")
```

### Tabellen (verpflichtend)
- `children`
- `products`
- `product_prices` (Preis-Historie, nur 1 aktiver Preis pro Produkt)
- `transactions` (SALE/REVERSAL, status: COMPLETED/REVERSED/PARTIALLY_REVERSED)
- `transaction_items` (speichert Snapshot: product_name_snapshot, unit_price_cents_snapshot, product_price_id_snapshot)
- `ledger_entries` (DEPOSIT, PURCHASE, REFUND, ADJUSTMENT optional)
- `checkout_requests` (Idempotenz: checkout_id -> transaction_id)

### Preisänderungsregel (kritisch)
**Wenn Preis geändert wird, dürfen alte Transaktionen NICHT beeinflusst werden.**
→ `transaction_items` muss Snapshot-Preis speichern.

### Storno-Regel
- Vollstorno: Erzeuge REVERSAL-Transaktion mit negativen line totals + Ledger REFUND
- Teilstorno: Nur ausgewählte Items/Mengen, Originalstatus wird PARTIALLY_REVERSED
- Es darf nicht möglich sein, mehr zu stornieren als ursprünglich gekauft minus bereits storniert.

### Migrations
- `001_init.sql`: Basistabellen
- `002_indexes.sql`: Indizes + unique „one active price per product“ (partial unique index)
- `003_partial_reversal.sql`: status CHECK erweitert
- `004_idempotency.sql`: Tabelle `checkout_requests(checkout_id PRIMARY KEY, transaction_id, created_at)`

### DB pragmas
- `journal_mode=WAL`, `foreign_keys=ON`

---

## 4) IPC API (Renderer ↔ Main) – muss implementiert werden

Expose über `preload.ts` als `window.api`.

### Children
- `children.list({query?}) -> list with balance_cents`
- `children.create({first_name,last_name,group_name?,notes?})`
- `children.update({child_id, ...fields})`
- `children.getDetail({child_id}) -> child, balance, ledger[], transactions[]`
- `children.addDeposit({child_id, amount_cents, note?})`

### Products
- `products.list({activeOnly?, query?}) -> includes current price_cents`
- `products.create({name, category, icon, price_cents})`
- `products.update({product_id, name, category, icon})`
- `products.setActive({product_id, active})`
- `products.changePrice({product_id, new_price_cents})`
- `products.priceHistory({product_id})`

### Checkout
- `checkout.preview({child_id, cart:[{product_id, qty}]}) -> items with current prices + totals + remaining`
- `checkout.commit({checkout_id, child_id, cart, note?}) -> transaction_id`
  - Must be atomic
  - Must enforce idempotency using `checkout_requests`

### Transactions
- `transactions.list({limit, from?, to?, child_id?})`
- `transactions.get({transaction_id}) -> tx + items + child`
- `transactions.reverseFull({transaction_id, note?})`
- `transactions.reversePartial({transaction_id, items:[{transaction_item_id, qty}], note?})`
- Must compute reversible remaining qty per item.

### Export / Backup
- `export.csv({entity, from?, to?}) -> filePath` (write to userData/exports/ + open folder optional)
- `backup.create() -> filePath` (copy kiosk.db to user-selected location or to exports)
- `backup.restore({filePath}) -> ok` (replace db and relaunch app)

---

## 5) UI/UX Requirements (Fancy MUI)

### Layout
- `App.tsx` uses MUI `AppBar` + `Drawer` sidebar navigation
- Theme: rounded corners, nice spacing, optional light mode

### Pages
1. **Cashier**
   - left: child picker + balance + deposit button
   - right: product **tiles grouped by category** with **icons**
   - cart panel with +/− qty
   - checkout button with loading state, snackbar on success/error
2. **Children**
   - DataGrid listing children with balance
   - Create/edit child dialogs
   - Button to open ChildDetail
3. **ChildDetail**
   - shows child info, current balance, ledger table, transactions table
   - deposit dialog
4. **Products**
   - DataGrid with product fields + current price + active
   - create/edit product dialog
   - change price dialog showing note: affects only future tx
   - show price history
5. **Transactions**
   - DataGrid of latest tx
   - open TransactionDetail
6. **TransactionDetail**
   - show items with snapshot prices
   - buttons: Full reversal, Partial reversal (select quantities)
7. **Settings**
   - show DB path
   - buttons: open DB folder, export CSV, create backup, restore backup

### Icon mapping
Create `src/lib/icons.ts` which maps string keys (saved in DB) to actual MUI Icons.
Examples keys: `LocalDrink`, `LunchDining`, `Cookie`, `Icecream`, `Fastfood`, etc.
`ProductTiles` uses this mapping.

---

## 6) Money handling rules
- All money stored in integer **cents**
- UI shows Euro formatted `x.xx €`
- Parsing from input accepts comma or dot.

Create `src/lib/money.ts`:
- `formatEUR(cents)`
- `parseEURToCents(string)`

---

## 7) Safety / Correctness

### Atomicity
Checkout + Reversal must run inside SQLite transaction.

### Idempotency
`checkout_id` must be unique; if seen, return existing transaction id, do not create new transaction.

### No hard delete
Products are deactivated, children archived.

### Snapshot rule
transaction_items store:
- `product_name_snapshot`
- `unit_price_cents_snapshot`
- `product_price_id_snapshot`
and those are never changed.

---

## 8) Acceptance Tests (Codex must ensure these pass manually)

After `npm install && npm run dev`:
1. App starts, no crashes, DB created in userData.
2. Create child “Max Müller”, add deposit 10€.
3. Create product “Cola” category “Getränke” icon “LocalDrink” price 1.50€.
4. Checkout 2x Cola → balance reduces by 3.00€.
5. Change Cola price to 2.00€.
6. Old transaction still shows 1.50€ snapshot, new transaction uses 2.00€.
7. Full reversal of first transaction restores 3.00€.
8. Partial reversal of second transaction (reverse 1 of 2) restores 2.00€ only.
9. CSV export creates file and includes rows.
10. Close app, reopen: all data still present.

---

## 9) Implementation Notes (Codex must follow)
- Use IPC, not HTTP server.
- `preload.ts` exposes a **safe whitelist** only.
- Use `better-sqlite3` and prepared statements.
- Use `db.transaction(() => { ... })()` for atomic operations.
- Migrations runner: store applied migrations in `_migrations` table.
- Ensure packaged app can locate migrations (use `process.resourcesPath` fallback).
- Provide meaningful error messages to renderer; show them as Snackbars.

---

## Deliverable
Return the complete repository content with all files above. Ensure `npm run dev` works and UI is present with all pages/routes (stateful navigation ok, no react-router required but allowed).
