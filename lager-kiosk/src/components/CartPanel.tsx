import { IconButton, List, ListItem, ListItemText, Stack, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import { formatEUR } from "../lib/money";

export type CartLine = {
  product_id: string;
  name: string;
  unit_price_cents: number;
  qty: number;
};

const CartPanel = ({
  items,
  onChangeQty
}: {
  items: CartLine[];
  onChangeQty: (product_id: string, delta: number) => void;
}) => {
  const total = items.reduce((sum, item) => sum + item.unit_price_cents * item.qty, 0);
  return (
    <Stack spacing={2}>
      <Typography variant="h6">Warenkorb</Typography>
      <List>
        {items.map((item) => (
          <ListItem key={item.product_id} secondaryAction={
            <Stack direction="row" spacing={1} alignItems="center">
              <IconButton onClick={() => onChangeQty(item.product_id, -1)} size="small">
                <RemoveIcon />
              </IconButton>
              <Typography>{item.qty}</Typography>
              <IconButton onClick={() => onChangeQty(item.product_id, 1)} size="small">
                <AddIcon />
              </IconButton>
            </Stack>
          }>
            <ListItemText
              primary={item.name}
              secondary={`${formatEUR(item.unit_price_cents)} / Stk`}
            />
          </ListItem>
        ))}
      </List>
      <Typography variant="subtitle1">Summe: {formatEUR(total)}</Typography>
    </Stack>
  );
};

export default CartPanel;
