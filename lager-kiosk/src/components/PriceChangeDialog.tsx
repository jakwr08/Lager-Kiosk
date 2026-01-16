import { useState } from "react";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from "@mui/material";
import { parseEURToCents } from "../lib/money";

const PriceChangeDialog = ({
  open,
  onClose,
  onSave
}: {
  open: boolean;
  onClose: () => void;
  onSave: (price_cents: number) => void;
}) => {
  const [price, setPrice] = useState("");

  return (
    <Dialog open={open} onClose={onClose} fullWidth>
      <DialogTitle>Preis ändern</DialogTitle>
      <DialogContent>
        <TextField
          label="Neuer Preis"
          value={price}
          onChange={(event) => setPrice(event.target.value)}
          fullWidth
          margin="normal"
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Abbrechen</Button>
        <Button
          variant="contained"
          onClick={() => {
            onSave(parseEURToCents(price));
            setPrice("");
          }}
        >
          Speichern
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default PriceChangeDialog;
