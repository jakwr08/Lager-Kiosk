import { useEffect, useMemo, useState } from "react";
import { Alert, Box, Button, Divider, Snackbar, Stack, Typography } from "@mui/material";
import { v4 as uuid } from "uuid";
import ChildPicker, { ChildOption } from "../components/ChildPicker";
import ProductTiles, { Product } from "../components/ProductTiles";
import CartPanel, { CartLine } from "../components/CartPanel";
import DepositDialog from "../components/DepositDialog";
import { formatEUR } from "../lib/money";

const Cashier = () => {
  const [children, setChildren] = useState<ChildOption[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedChild, setSelectedChild] = useState<ChildOption | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [depositOpen, setDepositOpen] = useState(false);
  const [snackbar, setSnackbar] = useState<string | null>(null);

  useEffect(() => {
    window.api.children.list().then(setChildren);
    window.api.products.list({ activeOnly: true }).then(setProducts);
  }, []);

  const currentBalance = useMemo(() => {
    if (!selectedChild) return 0;
    const child = children.find((item) => item.child_id === selectedChild.child_id);
    return child?.balance_cents ?? 0;
  }, [children, selectedChild]);

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product_id === product.product_id);
      if (existing) {
        return prev.map((item) =>
          item.product_id === product.product_id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prev, { product_id: product.product_id, name: product.name, unit_price_cents: product.current_price_cents, qty: 1 }];
    });
  };

  const updateQty = (product_id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.product_id === product_id ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const handleCheckout = async () => {
    if (!selectedChild) return;
    const checkout_id = uuid();
    try {
      await window.api.checkout.commit({
        checkout_id,
        child_id: selectedChild.child_id,
        cart: cart.map((item) => ({ product_id: item.product_id, qty: item.qty }))
      });
      setSnackbar("Checkout abgeschlossen");
      setCart([]);
      const updated = await window.api.children.list();
      setChildren(updated);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Fehler beim Checkout";
      setSnackbar(message);
    }
  };

  return (
    <Stack spacing={3}>
      <Typography variant="h4">Kasse</Typography>
      <Stack direction={{ xs: "column", lg: "row" }} spacing={3}>
        <Stack spacing={2} sx={{ minWidth: 280 }}>
          <ChildPicker value={selectedChild} onChange={setSelectedChild} />
          <Typography variant="subtitle1">Guthaben: {formatEUR(currentBalance)}</Typography>
          <Button variant="outlined" onClick={() => setDepositOpen(true)} disabled={!selectedChild}>
            Einzahlung buchen
          </Button>
          <Divider />
          <CartPanel items={cart} onChangeQty={updateQty} />
          <Button variant="contained" onClick={handleCheckout} disabled={!selectedChild || cart.length === 0}>
            Checkout
          </Button>
        </Stack>
        <Box sx={{ flexGrow: 1 }}>
          <ProductTiles products={products} onSelect={addToCart} />
        </Box>
      </Stack>
      <DepositDialog
        open={depositOpen}
        onClose={() => setDepositOpen(false)}
        onSave={async (amount) => {
          if (!selectedChild) return;
          await window.api.children.addDeposit({ child_id: selectedChild.child_id, amount_cents: amount });
          const updated = await window.api.children.list();
          setChildren(updated);
          setDepositOpen(false);
        }}
      />
      <Snackbar open={Boolean(snackbar)} autoHideDuration={4000} onClose={() => setSnackbar(null)}>
        <Alert severity="info" onClose={() => setSnackbar(null)}>
          {snackbar}
        </Alert>
      </Snackbar>
    </Stack>
  );
};

export default Cashier;
