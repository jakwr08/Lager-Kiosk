import { useState } from "react";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from "@mui/material";
import { parseEURToCents } from "../lib/money";

const DepositDialog = ({
  open,
  onClose,
  onSave
}: {
  open: boolean;
  onClose: () => void;
  onSave: (amount_cents: number) => void;
}) => {
  const [amount, setAmount] = useState("");

  return (
    <Dialog open={open} onClose={onClose} fullWidth>
      <DialogTitle>Einzahlung buchen</DialogTitle>
      <DialogContent>
        <TextField
          label="Betrag"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          fullWidth
          margin="normal"
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Abbrechen</Button>
        <Button
          variant="contained"
          onClick={() => {
            onSave(parseEURToCents(amount));
            setAmount("");
          }}
        >
          Buchen
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default DepositDialog;
