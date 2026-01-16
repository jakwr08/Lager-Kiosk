import { contextBridge, ipcRenderer } from "electron";

const api = {
  children: {
    list: (payload?: { query?: string }) => ipcRenderer.invoke("children.list", payload),
    create: (payload: { first_name: string; last_name: string; group_name?: string; notes?: string }) =>
      ipcRenderer.invoke("children.create", payload),
    update: (payload: { child_id: string } & Record<string, unknown>) =>
      ipcRenderer.invoke("children.update", payload),
    getDetail: (payload: { child_id: string }) => ipcRenderer.invoke("children.getDetail", payload),
    addDeposit: (payload: { child_id: string; amount_cents: number; note?: string }) =>
      ipcRenderer.invoke("children.addDeposit", payload)
  },
  products: {
    list: (payload?: { activeOnly?: boolean; query?: string }) => ipcRenderer.invoke("products.list", payload),
    create: (payload: { name: string; category?: string; icon?: string; price_cents: number }) =>
      ipcRenderer.invoke("products.create", payload),
    update: (payload: { product_id: string; name?: string; category?: string; icon?: string }) =>
      ipcRenderer.invoke("products.update", payload),
    setActive: (payload: { product_id: string; active: boolean }) => ipcRenderer.invoke("products.setActive", payload),
    changePrice: (payload: { product_id: string; new_price_cents: number }) =>
      ipcRenderer.invoke("products.changePrice", payload),
    priceHistory: (payload: { product_id: string }) => ipcRenderer.invoke("products.priceHistory", payload)
  },
  checkout: {
    preview: (payload: { child_id: string; cart: Array<{ product_id: string; qty: number }> }) =>
      ipcRenderer.invoke("checkout.preview", payload),
    commit: (payload: { checkout_id: string; child_id: string; cart: Array<{ product_id: string; qty: number }>; note?: string }) =>
      ipcRenderer.invoke("checkout.commit", payload)
  },
  transactions: {
    list: (payload: { limit: number; from?: string; to?: string; child_id?: string }) =>
      ipcRenderer.invoke("transactions.list", payload),
    get: (payload: { transaction_id: string }) => ipcRenderer.invoke("transactions.get", payload),
    reverseFull: (payload: { transaction_id: string; note?: string }) =>
      ipcRenderer.invoke("transactions.reverseFull", payload),
    reversePartial: (payload: { transaction_id: string; items: Array<{ transaction_item_id: string; qty: number }>; note?: string }) =>
      ipcRenderer.invoke("transactions.reversePartial", payload)
  },
  export: {
    csv: (payload: { entity: string; from?: string; to?: string }) => ipcRenderer.invoke("export.csv", payload)
  },
  backup: {
    create: () => ipcRenderer.invoke("backup.create"),
    restore: (payload: { filePath: string }) => ipcRenderer.invoke("backup.restore", payload)
  },
  app: {
    dbPath: () => ipcRenderer.invoke("app.dbPath")
  }
};

contextBridge.exposeInMainWorld("api", api);
