import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Button,
  List,
  ListItem,
  ListItemText
} from "@mui/material";
import { formatEUR } from "../lib/money";

const PriceHistoryDialog = ({
  open,
  onClose,
  rows
}: {
  open: boolean;
  onClose: () => void;
  rows: Array<{ product_price_id: string; price_cents: number; valid_from: string; valid_to?: string | null }>;
}) => {
  return (
    <Dialog open={open} onClose={onClose} fullWidth>
      <DialogTitle>Preisverlauf</DialogTitle>
      <DialogContent>
        <List>
          {rows.map((row) => (
            <ListItem key={row.product_price_id} divider>
              <ListItemText
                primary={formatEUR(row.price_cents)}
                secondary={`von ${row.valid_from}${row.valid_to ? ` bis ${row.valid_to}` : " (aktuell)"}`}
              />
            </ListItem>
          ))}
        </List>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Schließen</Button>
      </DialogActions>
    </Dialog>
  );
};

export default PriceHistoryDialog;
