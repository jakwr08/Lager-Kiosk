import { ipcMain, app } from "electron";
import { KioskDb } from "./db";

export const registerIpcHandlers = (db: KioskDb) => {
  ipcMain.handle("children.list", (_event, payload) => db.listChildren(payload?.query));
  ipcMain.handle("children.create", (_event, payload) => db.createChild(payload));
  ipcMain.handle("children.update", (_event, payload) => db.updateChild(payload));
  ipcMain.handle("children.getDetail", (_event, payload) => db.getChildDetail(payload.child_id));
  ipcMain.handle("children.addDeposit", (_event, payload) => db.addDeposit(payload));

  ipcMain.handle("products.list", (_event, payload) => db.listProducts(payload ?? {}));
  ipcMain.handle("products.create", (_event, payload) => db.createProduct(payload));
  ipcMain.handle("products.update", (_event, payload) => db.updateProduct(payload));
  ipcMain.handle("products.setActive", (_event, payload) => db.setProductActive(payload));
  ipcMain.handle("products.changePrice", (_event, payload) => db.changePrice(payload));
  ipcMain.handle("products.priceHistory", (_event, payload) => db.priceHistory(payload.product_id));

  ipcMain.handle("checkout.preview", (_event, payload) => db.checkoutPreview(payload));
  ipcMain.handle("checkout.commit", (_event, payload) => db.checkoutCommit(payload));

  ipcMain.handle("transactions.list", (_event, payload) => db.listTransactions(payload));
  ipcMain.handle("transactions.get", (_event, payload) => db.getTransaction(payload.transaction_id));
  ipcMain.handle("transactions.reverseFull", (_event, payload) => db.reverseFull(payload));
  ipcMain.handle("transactions.reversePartial", (_event, payload) => db.reversePartial(payload));

  ipcMain.handle("export.csv", (_event, payload) => db.exportCsv(payload.entity));
  ipcMain.handle("backup.create", () => db.createBackup());
  ipcMain.handle("backup.restore", async (_event, payload) => {
    const result = db.restoreBackup(payload.filePath);
    app.relaunch();
    app.exit();
    return result;
  });
  ipcMain.handle("app.dbPath", () => db.getDbPath());
};
