export {};

declare global {
  interface Window {
    api: {
      children: {
        list: (payload?: { query?: string }) => Promise<any[]>;
        create: (payload: { first_name: string; last_name: string; group_name?: string; notes?: string }) => Promise<{ child_id: string }>;
        update: (payload: { child_id: string } & Record<string, unknown>) => Promise<{ ok: boolean }>;
        getDetail: (payload: { child_id: string }) => Promise<any>;
        addDeposit: (payload: { child_id: string; amount_cents: number; note?: string }) => Promise<{ ok: boolean }>;
      };
      products: {
        list: (payload?: { activeOnly?: boolean; query?: string }) => Promise<any[]>;
        create: (payload: { name: string; category?: string; icon?: string; price_cents: number }) => Promise<{ product_id: string }>;
        update: (payload: { product_id: string; name?: string; category?: string; icon?: string }) => Promise<{ ok: boolean }>;
        setActive: (payload: { product_id: string; active: boolean }) => Promise<{ ok: boolean }>;
        changePrice: (payload: { product_id: string; new_price_cents: number }) => Promise<{ ok: boolean }>;
        priceHistory: (payload: { product_id: string }) => Promise<any[]>;
      };
      checkout: {
        preview: (payload: { child_id: string; cart: Array<{ product_id: string; qty: number }> }) => Promise<any>;
        commit: (payload: { checkout_id: string; child_id: string; cart: Array<{ product_id: string; qty: number }>; note?: string }) => Promise<{ transaction_id: string }>;
      };
      transactions: {
        list: (payload: { limit: number; from?: string; to?: string; child_id?: string }) => Promise<any[]>;
        get: (payload: { transaction_id: string }) => Promise<any>;
        reverseFull: (payload: { transaction_id: string; note?: string }) => Promise<{ transaction_id: string }>;
        reversePartial: (payload: { transaction_id: string; items: Array<{ transaction_item_id: string; qty: number }>; note?: string }) => Promise<{ transaction_id: string }>;
      };
      export: {
        csv: (payload: { entity: string; from?: string; to?: string }) => Promise<{ filepath: string }>;
      };
      backup: {
        create: () => Promise<{ filepath: string }>;
        restore: (payload: { filePath: string }) => Promise<{ ok: boolean }>;
      };
      app: {
        dbPath: () => Promise<string>;
      };
    };
  }
}
